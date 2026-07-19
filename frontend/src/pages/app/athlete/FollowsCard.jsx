import { UserPlus, Search, X } from "lucide-react";

export default function FollowsCard({
  follows,
  followSearch,
  setFollowSearch,
  followResults,
  onSearch,
  onFollow,
  onUnfollow,
}) {
  return (
    <div className="mt-8 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft" data-testid="athlete-follows">
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Follow athletes</p>
      <h2 className="mt-1 flex items-center gap-2 font-display text-3xl">
        <UserPlus size={22} className="text-[#2E7D6B]" /> Squad.
      </h2>
      <div className="mt-3 flex gap-2">
        <input
          value={followSearch}
          onChange={(e) => setFollowSearch(e.target.value)}
          placeholder="Search athletes by name or email"
          data-testid="follow-search-input"
          className="input-field"
        />
        <button type="button" onClick={onSearch} data-testid="follow-search-btn" className="btn-outline text-sm">
          <Search size={14} /> Search
        </button>
      </div>
      {followResults.length > 0 && (
        <div className="mt-3 space-y-2">
          {followResults.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg border border-[#E1D9C6] bg-[#FAFAF3] p-2">
              <span className="font-head text-sm">{r.name}</span>
              <button
                type="button"
                onClick={() => onFollow(r.id)}
                data-testid={`follow-btn-${r.id}`}
                className="inline-flex items-center gap-1 rounded-lg bg-[#2E7D6B] px-3 py-1 font-head text-xs font-bold uppercase text-white"
              >
                <UserPlus size={12} /> Follow
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="mt-4">
        <p className="font-mono text-xs uppercase text-[#4B5866]">Following ({follows.length})</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {follows.length === 0 ? (
            <p className="font-body text-sm text-[#4B5866]">Not following anyone yet.</p>
          ) : (
            follows.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onUnfollow(f.id)}
                data-testid={`unfollow-btn-${f.id}`}
                className="inline-flex items-center gap-1 rounded-full border border-[#E1D9C6] bg-white px-3 py-1 font-head text-xs"
              >
                {f.name} <X size={10} />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
