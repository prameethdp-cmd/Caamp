import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ChevronLeft, Camera, Save, Lock, Globe2, UserPlus, UserMinus,
  MapPin, Cake, Droplet, Phone, Mail, ShieldCheck, Trophy, Calendar,
  Users as UsersIcon, School, Baby, MailCheck, X as XIcon,
  Instagram, Facebook, Youtube, Navigation,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import AppHeader from "@/components/AppHeader";
import SubscriptionCard from "@/components/SubscriptionCard";

const BLOOD_GROUPS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const MAX_AVATAR_BYTES = 1_800_000;
const MAX_COVER_BYTES = 2_500_000;

const VIS_LABELS = [
  ["bio", "Bio"],
  ["dob", "Date of birth"],
  ["blood_group", "Blood group"],
  ["city_state", "City / state"],
  ["contact", "Email & phone"],
  ["followers", "Follower counts"],
  ["schedule", "Upcoming schedule"],
  ["history", "Tournament history"],
];

function toDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

const ROLE_META = {
  coach: { icon: ShieldCheck, chip: "Coach", bg: "#2E7D6B", fg: "#DDEEE9" },
  athlete: { icon: Trophy, chip: "Athlete", bg: "#E58A4C", fg: "#FDECDC" },
  parent: { icon: Baby, chip: "Parent", bg: "#4B5866", fg: "#E1D9C6" },
  academy_owner: { icon: School, chip: "Academy", bg: "#1A2530", fg: "#DDEEE9" },
};

export default function UserProfile() {
  const { userId } = useParams();
  const { user: me, refresh } = useAuth();
  const nav = useNavigate();
  const isMe = !userId || userId === "me" || (me && userId === me.id);
  const targetId = isMe ? me?.id : userId;

  const [profile, setProfile] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false); // private profile skeleton view
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});
  const [visibility, setVisibility] = useState({});

  const coverRef = useRef(null);
  const avatarRef = useRef(null);

  const load = async () => {
    if (!targetId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/users/${targetId}`);
      setProfile(data);
      setLocked(!!data.is_private && !isMe && !data._viewer_is_coach);
      if (isMe && data.pending_email) {
        setPending((prev) => prev || { pending_email: data.pending_email, code: null, expires_at: null });
      }
      if (data.role === "athlete" && !data._hide_schedule) {
        try {
          const sr = await api.get(`/users/${targetId}/schedule`);
          setSchedule(sr.data);
        } catch (e) { setSchedule(null); }
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || "Could not load profile");
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [targetId]);

  useEffect(() => {
    if (profile && isMe) {
      setForm({
        name: profile.name || "",
        email: profile.email || "",
        dob: profile.dob || "",
        blood_group: profile.blood_group || "",
        city: profile.city || "",
        state: profile.state || "",
        bio: profile.bio || "",
        phone: profile.phone || "",
        photo_url: profile.photo_url || "",
        cover_url: profile.cover_url || "",
        is_private: !!profile.is_private,
        instagram_url: profile.instagram_url || "",
        facebook_url: profile.facebook_url || "",
        youtube_url: profile.youtube_url || "",
        maps_url: profile.maps_url || "",
      });
      setVisibility({ ...(profile.visibility || {}) });
    }
  }, [profile, isMe]);

  const roleMeta = ROLE_META[profile?.role] || ROLE_META.coach;
  const RoleIcon = roleMeta.icon;

  const handleFollow = async () => {
    if (!profile) return;
    try {
      if (profile.is_following) {
        await api.delete(`/follows/${profile.id}`);
        setProfile((p) => ({ ...p, is_following: false, followers: Math.max(0, (p.followers || 1) - 1) }));
      } else {
        await api.post(`/follows`, { athlete_id: profile.id });
        setProfile((p) => ({ ...p, is_following: true, followers: (p.followers || 0) + 1 }));
      }
    } catch (e) { toast.error(e.response?.data?.detail || "Could not update follow"); }
  };

  const onPickImage = async (kind, file) => {
    if (!file) return;
    const maxBytes = kind === "photo_url" ? MAX_AVATAR_BYTES : MAX_COVER_BYTES;
    if (file.size > maxBytes) {
      toast.error(`Image too large. Max ${Math.round(maxBytes / 1024)}KB.`);
      return;
    }
    try {
      const url = await toDataUrl(file);
      setForm((f) => ({ ...f, [kind]: url }));
    } catch (e) { toast.error("Could not read image"); }
  };

  const [pending, setPending] = useState(null); // {pending_email, code, expires_at, ttl_minutes, demo_mode}
  const [verifyCode, setVerifyCode] = useState("");
  const [verifying, setVerifying] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...form, visibility };
      const { data } = await api.put("/user/profile", payload);
      setProfile((p) => ({ ...p, ...data }));
      await refresh();
      if (data.email_change_pending) {
        setPending(data.email_change_pending);
        toast.info(`Verify your new email — code sent (demo mode: ${data.email_change_pending.code})`);
      } else {
        toast.success("Profile updated");
        setEditing(false);
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || "Could not save profile");
    }
    setSaving(false);
  };

  const verifyEmailChange = async () => {
    setVerifying(true);
    try {
      const { data } = await api.post("/user/email-change/verify", { code: verifyCode.trim() });
      setProfile((p) => ({ ...p, ...data, email_change_pending: null }));
      setForm((f) => ({ ...f, email: data.email }));
      setPending(null);
      setVerifyCode("");
      await refresh();
      toast.success("Email verified & updated");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Verification failed");
    }
    setVerifying(false);
  };

  const cancelEmailChange = async () => {
    try {
      await api.post("/user/email-change/cancel");
      setPending(null);
      setVerifyCode("");
      setForm((f) => ({ ...f, email: profile.email }));
      await refresh();
      toast.success("Email change cancelled");
    } catch (e) { toast.error("Could not cancel"); }
  };

  const resendCode = async () => {
    if (!pending?.pending_email) return;
    try {
      const { data } = await api.post("/user/email-change/request", { new_email: pending.pending_email });
      setPending(data);
      toast.info(`New code generated (demo mode: ${data.code})`);
    } catch (e) { toast.error(e.response?.data?.detail || "Could not resend"); }
  };

  const followerDisplay = useMemo(() => {
    if (!profile || profile.role !== "athlete" || profile._hide_followers) return null;
    return { followers: profile.followers || 0, following: profile.following || 0 };
  }, [profile]);

  if (loading || !profile) {
    return (
      <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
        <AppHeader subtitle="Profile" />
        <div className="container-app py-6"><div className="h-96 skeleton" /></div>
      </div>
    );
  }

  const displayCover = (editing ? form.cover_url : profile.cover_url) || null;
  const displayAvatar = (editing ? form.photo_url : profile.photo_url) || null;

  return (
    <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
      <AppHeader subtitle="Profile" />
      <div className="container-app py-6">
        <button type="button" onClick={() => nav(-1)} className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="profile-back">
          <ChevronLeft size={16} /> Back
        </button>

        {isMe && pending && (
          <div className="mt-4 rounded-2xl border-2 border-[#E58A4C] bg-[#FDF3EA] p-5 shadow-soft" data-testid="email-verify-banner">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#E58A4C]">
                  <MailCheck size={14} /> Verify new email
                </p>
                <h3 className="mt-1 font-display text-xl">
                  Confirm the change to <span className="font-mono text-lg text-[#1A2530]">{pending.pending_email}</span>
                </h3>
                <p className="mt-1 font-body text-sm text-[#4B5866]">
                  Enter the 6-digit code below to complete the change. Your current email <span className="font-mono">{profile.email}</span> stays active until verification.
                </p>
                {pending.code && (
                  <p className="mt-3 inline-flex items-center gap-2 rounded-xl border border-dashed border-[#E58A4C] bg-white px-3 py-2 font-mono text-sm" data-testid="email-verify-demo-code">
                    Demo mode code: <span className="font-display text-2xl tracking-widest text-[#E58A4C]">{pending.code}</span>
                    <span className="font-mono text-[10px] uppercase text-[#4B5866]">In production this would be emailed. Expires in 15 minutes.</span>
                  </p>
                )}
              </div>
              <button type="button" onClick={cancelEmailChange} data-testid="email-verify-cancel" className="btn-outline text-sm">
                <XIcon size={16} /> Cancel change
              </button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <input
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                data-testid="email-verify-code-input"
                className="input-field !w-40 text-center font-mono text-xl tracking-widest"
              />
              <button
                type="button"
                onClick={verifyEmailChange}
                disabled={verifying || verifyCode.length !== 6}
                data-testid="email-verify-submit"
                className="btn-primary text-sm"
              >
                <MailCheck size={16} /> {verifying ? "Verifying…" : "Verify & switch"}
              </button>
              <button type="button" onClick={resendCode} data-testid="email-verify-resend" className="btn-outline text-sm">
                Resend code
              </button>
            </div>
          </div>
        )}

        {/* COVER + AVATAR */}
        <div className="relative mt-4 overflow-hidden rounded-3xl border border-[#E1D9C6] bg-white shadow-soft" data-testid="profile-hero">
          <div
            className="relative h-40 w-full bg-gradient-to-br from-[#2E7D6B] via-[#DDEEE9] to-[#EFEADF] sm:h-56"
            style={displayCover ? { backgroundImage: `url(${displayCover})`, backgroundSize: "cover", backgroundPosition: "center" } : {}}
            data-testid="profile-cover"
          >
            {editing && (
              <button
                type="button"
                onClick={() => coverRef.current?.click()}
                data-testid="profile-cover-upload"
                className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 font-head text-xs font-bold text-white backdrop-blur"
              >
                <Camera size={14} /> Change cover
              </button>
            )}
            <input ref={coverRef} type="file" accept="image/*" hidden onChange={(e) => onPickImage("cover_url", e.target.files?.[0])} />
          </div>

          <div className="relative px-6 pb-6 pt-0">
            <div className="-mt-14 flex flex-wrap items-end gap-4">
              <div className="relative" data-testid="profile-avatar-wrap">
                <div className="grid h-28 w-28 place-items-center overflow-hidden rounded-3xl border-4 border-white bg-[#DDEEE9] shadow-soft-lg sm:h-32 sm:w-32">
                  {displayAvatar ? (
                    <img src={displayAvatar} alt={profile.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-display text-4xl text-[#2E7D6B]">{(profile.name || "?").slice(0, 1).toUpperCase()}</span>
                  )}
                </div>
                {editing && (
                  <button type="button" onClick={() => avatarRef.current?.click()} data-testid="profile-avatar-upload" className="absolute bottom-1 right-1 grid h-9 w-9 place-items-center rounded-full bg-[#2E7D6B] text-white shadow-soft">
                    <Camera size={14} />
                  </button>
                )}
                <input ref={avatarRef} type="file" accept="image/*" hidden onChange={(e) => onPickImage("photo_url", e.target.files?.[0])} />
              </div>

              <div className="flex-1 pt-14 sm:pt-16">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-3xl leading-none sm:text-4xl" data-testid="profile-name">{profile.name}</h1>
                  <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-xs uppercase tracking-widest" style={{ backgroundColor: roleMeta.fg, color: roleMeta.bg }} data-testid="profile-role-chip">
                    <RoleIcon size={12} /> {roleMeta.chip}
                  </span>
                  {profile.is_private && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#4B5866] px-3 py-1 font-mono text-xs uppercase tracking-widest text-white" data-testid="profile-private-chip">
                      <Lock size={12} /> Private
                    </span>
                  )}
                </div>
                <p className="mt-2 max-w-2xl font-body text-sm text-[#4B5866]" data-testid="profile-bio">{profile.bio || (isMe ? "Add a short bio in edit mode." : "")}</p>
                <SocialLinks profile={profile} />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-14 sm:pt-16">
                {isMe ? (
                  editing ? (
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#E58A4C] bg-[#FDF3EA] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-[#E58A4C]" data-testid="profile-editing-chip">
                      <Save size={12} /> Editing — save at bottom
                    </span>
                  ) : (
                    <button type="button" onClick={() => setEditing(true)} data-testid="profile-edit" className="btn-primary text-sm">Edit profile</button>
                  )
                ) : profile.role === "athlete" && !profile._hide_followers ? (
                  <button
                    type="button"
                    onClick={handleFollow}
                    data-testid="profile-follow-toggle"
                    className={profile.is_following ? "btn-outline text-sm" : "btn-primary text-sm"}
                  >
                    {profile.is_following ? <><UserMinus size={16} /> Unfollow</> : <><UserPlus size={16} /> Follow</>}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {locked && (
          <div className="mt-6 rounded-2xl border border-dashed border-[#4B5866] bg-white p-6 text-center shadow-soft" data-testid="profile-locked">
            <Lock size={22} className="mx-auto text-[#4B5866]" />
            <p className="mt-3 font-head text-lg font-bold">This profile is private</p>
            <p className="mt-1 font-body text-sm text-[#4B5866]">{profile.name} has set their profile to private. Only they and their coach can see the details.</p>
          </div>
        )}

        {!locked && (
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {/* LEFT: personal + role details */}
            <div className="space-y-4 md:col-span-2">
              {editing ? <EditForm form={form} setForm={setForm} visibility={visibility} setVisibility={setVisibility} profile={profile} /> : <DetailsCard profile={profile} followerDisplay={followerDisplay} />}

              {profile.role === "athlete" && !profile._hide_schedule && schedule && (
                <ScheduleCard schedule={schedule} />
              )}
              {profile.role === "athlete" && !profile._hide_history && schedule && (
                <HistoryCard schedule={schedule} />
              )}
              {profile.role === "coach" && (
                <CoachExtrasCard profile={profile} />
              )}
              {isMe && (profile.role === "coach" || profile.role === "parent") && !editing && (
                <SubscriptionCard role={profile.role} />
              )}
              {profile.role === "academy_owner" && (
                <AcademyExtrasCard profile={profile} />
              )}
              {profile.role === "parent" && (
                <ParentExtrasCard profile={profile} />
              )}
            </div>

            {/* RIGHT: visibility toggles (self only, edit mode) OR quick stats + privacy status */}
            <div className="space-y-4">
              {editing ? (
                <VisibilityCard form={form} setForm={setForm} visibility={visibility} setVisibility={setVisibility} />
              ) : (
                <>
                  {isMe && (
                    <PrivacyStatusCard
                      profile={profile}
                      onEdit={() => setEditing(true)}
                      onQuickToggle={async () => {
                        try {
                          const { data } = await api.put("/user/profile", { is_private: !profile.is_private });
                          setProfile((p) => ({ ...p, ...data }));
                          await refresh();
                          toast.success(data.is_private ? "Profile is now private" : "Profile is now public");
                        } catch (e) { toast.error("Could not update privacy"); }
                      }}
                    />
                  )}
                  <QuickStatsCard profile={profile} followerDisplay={followerDisplay} schedule={schedule} />
                </>
              )}
            </div>
          </div>
        )}

        {isMe && editing && (
          <div
            className="sticky bottom-4 z-30 mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#E58A4C] bg-white p-4 shadow-soft-lg"
            data-testid="profile-edit-bottom-bar"
          >
            <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">
              You have unsaved edits. Review the sections above and hit Save.
            </p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => { setEditing(false); load(); }} data-testid="profile-cancel" className="btn-outline text-sm">
                Cancel
              </button>
              <button type="button" onClick={save} disabled={saving} data-testid="profile-save" className="btn-primary text-sm">
                <Save size={16} /> {saving ? "Saving…" : "Save profile"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DetailsCard({ profile, followerDisplay }) {
  const rows = [
    profile.dob && { icon: Cake, label: "Date of birth", value: profile.dob },
    profile.blood_group && { icon: Droplet, label: "Blood group", value: profile.blood_group },
    (profile.city || profile.state) && { icon: MapPin, label: "Location", value: [profile.city, profile.state].filter(Boolean).join(", ") },
    profile.email && { icon: Mail, label: "Email", value: profile.email },
    profile.phone && { icon: Phone, label: "Phone", value: profile.phone },
  ].filter(Boolean);

  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="profile-details-card">
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">About</p>
      <h2 className="mt-1 font-display text-2xl">Personal details</h2>
      {followerDisplay && (
        <div className="mt-4 flex gap-6 border-b border-[#E1D9C6] pb-4">
          <div><p className="font-display text-2xl">{followerDisplay.followers}</p><p className="font-mono text-xs uppercase text-[#4B5866]">Followers</p></div>
          <div><p className="font-display text-2xl">{followerDisplay.following}</p><p className="font-mono text-xs uppercase text-[#4B5866]">Following</p></div>
        </div>
      )}
      {rows.length === 0 ? (
        <p className="mt-4 font-body text-sm text-[#4B5866]">No public details shared yet.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((r) => (
            <li key={r.label} className="flex items-center gap-3">
              <r.icon size={16} className="text-[#2E7D6B]" />
              <span className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">{r.label}</span>
              <span className="ml-auto font-head text-sm font-bold">{r.value}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EditForm({ form, setForm, profile }) {
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const canSetMaps = profile?.role === "coach" || profile?.role === "academy_owner";
  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="profile-edit-form">
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Editing</p>
      <h2 className="mt-1 font-display text-2xl">Personal details</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Field label="Full name"><input required value={form.name || ""} onChange={set("name")} data-testid="profile-name-input" className="input-field mt-1" /></Field>
        <Field label="Email">
          <input required type="email" value={form.email || ""} onChange={set("email")} data-testid="profile-email-input" className="input-field mt-1" />
          <span className="mt-1 block font-body text-xs text-[#4B5866]" data-testid="profile-email-hint">Changing email sends a 6-digit code to the new address for verification.</span>
        </Field>
        <Field label="Bio (max 500 chars)"><textarea rows={3} maxLength={500} value={form.bio || ""} onChange={set("bio")} data-testid="profile-bio-input" className="input-field mt-1" /></Field>
        <Field label="Phone"><input value={form.phone || ""} onChange={set("phone")} data-testid="profile-phone-input" className="input-field mt-1" /></Field>
        <Field label="Date of birth"><input type="date" value={form.dob || ""} onChange={set("dob")} data-testid="profile-dob-input" className="input-field mt-1" /></Field>
        <Field label="Blood group">
          <select value={form.blood_group || ""} onChange={set("blood_group")} data-testid="profile-blood-input" className="input-field mt-1">
            {BLOOD_GROUPS.map((b) => <option key={b} value={b}>{b || "— Not set —"}</option>)}
          </select>
        </Field>
        <Field label="City"><input value={form.city || ""} onChange={set("city")} data-testid="profile-city-input" className="input-field mt-1" /></Field>
        <Field label="State / region"><input value={form.state || ""} onChange={set("state")} data-testid="profile-state-input" className="input-field mt-1" /></Field>
      </div>

      <div className="mt-6 border-t border-[#E1D9C6] pt-5">
        <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Social links</p>
        <h3 className="mt-1 font-display text-xl">Instagram, Facebook, YouTube</h3>
        <p className="mt-1 font-body text-xs text-[#4B5866]">Only these three networks are supported. Paste the full profile URL — we&apos;ll validate the domain.</p>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          <Field label="Instagram URL">
            <div className="mt-1 flex items-center gap-2">
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#E1D9C6] bg-white" style={{ color: "#E1306C" }}><Instagram size={16} /></span>
              <input value={form.instagram_url || ""} onChange={set("instagram_url")} placeholder="https://instagram.com/username" data-testid="profile-instagram-input" className="input-field !flex-1" />
            </div>
          </Field>
          <Field label="Facebook URL">
            <div className="mt-1 flex items-center gap-2">
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#E1D9C6] bg-white" style={{ color: "#1877F2" }}><Facebook size={16} /></span>
              <input value={form.facebook_url || ""} onChange={set("facebook_url")} placeholder="https://facebook.com/username" data-testid="profile-facebook-input" className="input-field !flex-1" />
            </div>
          </Field>
          <Field label="YouTube URL">
            <div className="mt-1 flex items-center gap-2">
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#E1D9C6] bg-white" style={{ color: "#FF0000" }}><Youtube size={16} /></span>
              <input value={form.youtube_url || ""} onChange={set("youtube_url")} placeholder="https://youtube.com/@channel" data-testid="profile-youtube-input" className="input-field !flex-1" />
            </div>
          </Field>
        </div>
      </div>

      {canSetMaps && (
        <div className="mt-6 border-t border-[#E1D9C6] pt-5">
          <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Location</p>
          <h3 className="mt-1 font-display text-xl">Google Maps link for directions</h3>
          <p className="mt-1 font-body text-xs text-[#4B5866]">
            Paste a Google Maps link (google.com/maps/..., maps.app.goo.gl/... or goo.gl/maps/...). Any user viewing your profile will see a <span className="font-bold">Get directions</span> button that opens Google Maps directly.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#E1D9C6] bg-[#DDEEE9] text-[#2E7D6B]"><Navigation size={16} /></span>
            <input
              value={form.maps_url || ""}
              onChange={set("maps_url")}
              placeholder="https://maps.app.goo.gl/..."
              data-testid="profile-maps-input"
              className="input-field !flex-1"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function VisibilityCard({ form, setForm, visibility, setVisibility }) {
  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="profile-visibility-card">
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Privacy</p>
      <h3 className="mt-1 font-display text-2xl">Who can see what</h3>

      <label className="mt-4 flex cursor-pointer items-center justify-between rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3">
        <span className="flex items-center gap-2 font-head text-sm font-bold">
          {form.is_private ? <Lock size={14} /> : <Globe2 size={14} />}
          {form.is_private ? "Private profile" : "Public profile"}
        </span>
        <input
          type="checkbox"
          checked={!!form.is_private}
          onChange={(e) => setForm((f) => ({ ...f, is_private: e.target.checked }))}
          data-testid="profile-private-toggle"
          className="h-5 w-5 accent-[#2E7D6B]"
        />
      </label>
      <p className="mt-2 font-body text-xs text-[#4B5866]">
        {form.is_private
          ? "Only you and coaches who manage you can see any details. Others see just your name and avatar."
          : "Anyone can find you. Use the per-field toggles below to fine-tune what they see."}
      </p>

      <div className="mt-4 space-y-2 border-t border-[#E1D9C6] pt-4">
        {VIS_LABELS.map(([k, label]) => (
          <label key={k} className={`flex cursor-pointer items-center justify-between rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3 ${form.is_private ? "opacity-50" : ""}`}>
            <span className="font-head text-sm">{label}</span>
            <input
              type="checkbox"
              disabled={form.is_private}
              checked={visibility[k] !== false && !(k === "contact" && visibility[k] !== true)}
              onChange={(e) => setVisibility((v) => ({ ...v, [k]: e.target.checked }))}
              data-testid={`profile-vis-${k}`}
              className="h-5 w-5 accent-[#2E7D6B]"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

function QuickStatsCard({ profile, followerDisplay, schedule }) {
  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="profile-quick-stats">
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">At a glance</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {followerDisplay && (
          <>
            <StatTile label="Followers" value={followerDisplay.followers} />
            <StatTile label="Following" value={followerDisplay.following} />
          </>
        )}
        {schedule && (
          <>
            <StatTile label="Upcoming" value={(schedule.upcoming_sessions.length || 0) + (schedule.upcoming_tournaments.length || 0)} />
            <StatTile label="History" value={(schedule.history.length || 0) + (schedule.results.length || 0)} />
          </>
        )}
        {profile.role === "coach" && (
          <>
            <StatTile label="Teams" value={(profile.teams_coached || []).length} />
            <StatTile label="Tournaments" value={(profile.tournaments_hosted || []).length} />
          </>
        )}
      </div>
    </div>
  );
}

function PrivacyStatusCard({ profile, onEdit, onQuickToggle }) {
  const isPrivate = !!profile.is_private;
  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="profile-privacy-status">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Privacy</p>
          <h3 className="mt-1 flex items-center gap-2 font-display text-2xl">
            {isPrivate ? <Lock size={18} /> : <Globe2 size={18} />}
            {isPrivate ? "Private" : "Public"}
          </h3>
        </div>
        <button
          type="button"
          onClick={onQuickToggle}
          data-testid="profile-privacy-quick-toggle"
          className={isPrivate ? "btn-outline text-xs" : "btn-primary text-xs"}
          title="Toggle public/private in one tap"
        >
          {isPrivate ? "Make public" : "Make private"}
        </button>
      </div>
      <p className="mt-3 font-body text-xs text-[#4B5866]">
        {isPrivate
          ? "Only you and coaches who manage you can see your bio, DOB, blood group, followers and schedule. Others see just your name and avatar."
          : "Anyone can find and view your profile. Open the editor to fine-tune what each field reveals."}
      </p>
      <button
        type="button"
        onClick={onEdit}
        data-testid="profile-privacy-open-editor"
        className="mt-3 inline-flex items-center gap-1 font-head text-xs font-bold uppercase text-[#2E7D6B]"
      >
        Open privacy settings →
      </button>
    </div>
  );
}

function StatTile({ label, value }) {
  return (
    <div className="rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3">
      <p className="font-display text-3xl leading-none">{value}</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-[#4B5866]">{label}</p>
    </div>
  );
}

function ScheduleCard({ schedule }) {
  const items = [
    ...schedule.upcoming_sessions.map((s) => ({ type: "practice", title: s.team_name, sub: s.note || "Practice session", when: s.scheduled_at })),
    ...schedule.upcoming_tournaments.map((t) => ({ type: "tournament", title: t.name, sub: `${t.sport} · Tournament`, when: t.start_date })),
  ].sort((a, b) => new Date(a.when) - new Date(b.when));
  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="profile-schedule-card">
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Upcoming</p>
      <h3 className="mt-1 font-display text-2xl">Practice matches &amp; tournaments</h3>
      {items.length === 0 ? (
        <p className="mt-4 font-body text-sm text-[#4B5866]">Nothing on the calendar yet.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {items.slice(0, 8).map((it, i) => (
            <li key={i} className="flex items-center gap-3 rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3">
              {it.type === "tournament" ? <Trophy size={16} className="text-[#E58A4C]" /> : <Calendar size={16} className="text-[#2E7D6B]" />}
              <div className="flex-1">
                <p className="font-head text-sm font-bold">{it.title}</p>
                <p className="font-mono text-xs uppercase text-[#4B5866]">{it.sub}</p>
              </div>
              <span className="font-mono text-xs uppercase text-[#4B5866]">{new Date(it.when).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function HistoryCard({ schedule }) {
  const all = [
    ...schedule.history.map((h) => ({ src: "self", title: h.tournament_name, sub: h.sport, when: h.date, placement: h.placement, verified: h.verified })),
    ...schedule.results.map((r) => ({ src: "coach", title: r.tournament_name, sub: `${r.sport} · Coach-recorded`, when: r.date, placement: r.placement, verified: true })),
  ].sort((a, b) => new Date(b.when) - new Date(a.when));
  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="profile-history-card">
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">History</p>
      <h3 className="mt-1 font-display text-2xl">Past matches &amp; tournaments</h3>
      {all.length === 0 ? (
        <p className="mt-4 font-body text-sm text-[#4B5866]">No history yet.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {all.slice(0, 10).map((h, i) => (
            <li key={i} className="flex items-center gap-3 rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3">
              <Trophy size={16} className="text-[#E58A4C]" />
              <div className="flex-1">
                <p className="font-head text-sm font-bold">{h.title}</p>
                <p className="font-mono text-xs uppercase text-[#4B5866]">{h.sub} {h.verified && <span className="ml-1 text-[#2E7D6B]">· Verified</span>}</p>
              </div>
              {h.placement && <span className="rounded-full bg-[#DDEEE9] px-2 py-1 font-mono text-xs font-bold uppercase text-[#2E7D6B]">#{h.placement}</span>}
              <span className="font-mono text-xs uppercase text-[#4B5866]">{new Date(h.when).toLocaleDateString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CoachExtrasCard({ profile }) {
  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="profile-coach-extras">
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Coaching</p>
      <h3 className="mt-1 font-display text-2xl">Teams &amp; tournaments</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <p className="font-mono text-xs uppercase text-[#4B5866]">Teams</p>
          {(profile.teams_coached || []).length === 0 ? <p className="mt-1 font-body text-sm text-[#4B5866]">None yet.</p> : (
            <ul className="mt-2 space-y-1">
              {profile.teams_coached.map((t) => <li key={t.id} className="flex items-center justify-between rounded-lg bg-[#FAFAF3] px-3 py-2"><span className="font-head text-sm font-bold">{t.name}</span><span className="font-mono text-xs uppercase text-[#4B5866]">{t.sport}</span></li>)}
            </ul>
          )}
        </div>
        <div>
          <p className="font-mono text-xs uppercase text-[#4B5866]">Tournaments hosted</p>
          {(profile.tournaments_hosted || []).length === 0 ? <p className="mt-1 font-body text-sm text-[#4B5866]">None yet.</p> : (
            <ul className="mt-2 space-y-1">
              {profile.tournaments_hosted.map((t) => <li key={t.id} className="flex items-center justify-between rounded-lg bg-[#FAFAF3] px-3 py-2"><span className="font-head text-sm font-bold">{t.name}</span><span className="font-mono text-xs uppercase text-[#4B5866]">{t.sport}</span></li>)}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function AcademyExtrasCard({ profile }) {
  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="profile-academy-extras">
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Academies</p>
      <h3 className="mt-1 font-display text-2xl">Owned by {profile.name}</h3>
      {(profile.academies || []).length === 0 ? (
        <p className="mt-4 font-body text-sm text-[#4B5866]">No academies registered yet.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {profile.academies.map((a) => (
            <li key={a.id} className="flex items-center justify-between rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3">
              <div>
                <p className="font-head text-sm font-bold">{a.name}</p>
                <p className="font-mono text-xs uppercase text-[#4B5866]">{a.sport} · {a.location}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ParentExtrasCard({ profile }) {
  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="profile-parent-extras">
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Linked children</p>
      <h3 className="mt-1 font-display text-2xl">Family</h3>
      {(profile.children || []).length === 0 ? (
        <p className="mt-4 font-body text-sm text-[#4B5866]">No linked children.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {profile.children.map((c) => (
            <li key={c.id}>
              <Link to={`/app/u/${c.id}`} className="flex items-center gap-3 rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3 transition hover:border-[#2E7D6B]">
                <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-[#DDEEE9]">
                  {c.photo_url ? <img src={c.photo_url} alt={c.name} className="h-full w-full object-cover" /> : <UsersIcon size={14} className="text-[#2E7D6B]" />}
                </div>
                <span className="font-head text-sm font-bold">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">{label}</span>
      {children}
    </label>
  );
}

function SocialLinks({ profile }) {
  const items = [
    profile.instagram_url && { icon: Instagram, url: profile.instagram_url, key: "instagram", label: "Instagram", color: "#E1306C" },
    profile.facebook_url && { icon: Facebook, url: profile.facebook_url, key: "facebook", label: "Facebook", color: "#1877F2" },
    profile.youtube_url && { icon: Youtube, url: profile.youtube_url, key: "youtube", label: "YouTube", color: "#FF0000" },
  ].filter(Boolean);
  const hasDirections = !!profile.maps_url && (profile.role === "coach" || profile.role === "academy_owner");
  if (items.length === 0 && !hasDirections) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2" data-testid="profile-social-strip">
      {items.map((it) => (
        <a
          key={it.key}
          href={it.url}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`profile-social-${it.key}`}
          aria-label={it.label}
          title={it.label}
          className="grid h-9 w-9 place-items-center rounded-full border border-[#E1D9C6] bg-white shadow-soft transition hover:scale-110"
          style={{ color: it.color }}
        >
          <it.icon size={16} />
        </a>
      ))}
      {hasDirections && (
        <a
          href={profile.maps_url}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="profile-get-directions"
          className="inline-flex items-center gap-2 rounded-full border border-[#2E7D6B] bg-[#DDEEE9] px-4 py-2 font-head text-xs font-bold uppercase text-[#2E7D6B] shadow-soft transition hover:scale-105"
        >
          <Navigation size={14} /> Get directions
        </a>
      )}
    </div>
  );
}

