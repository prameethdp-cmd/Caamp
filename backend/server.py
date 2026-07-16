from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import logging
import secrets
import string
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

import bcrypt
import jwt
from bson import ObjectId
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict


# =====================
# Setup
# =====================

logging.basicConfig(level=logging.INFO,
                    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALG = "HS256"
ACCESS_TOKEN_HOURS = 24 * 30  # long-lived for PWA UX

Role = Literal["coach", "athlete", "parent", "academy_owner"]

app = FastAPI(title="CAAMP API", version="0.1.0")
api = APIRouter(prefix="/api")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

bearer_scheme = HTTPBearer(auto_error=False)


# =====================
# Helpers
# =====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    if not hashed:
        return False
    return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_HOURS),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def gen_code(length: int = 6) -> str:
    alphabet = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(alphabet) for _ in range(length))


def public_user(u: dict) -> dict:
    return {
        "id": str(u["_id"]),
        "email": u["email"],
        "name": u.get("name", ""),
        "role": u.get("role", "coach"),
        "country": u.get("country", "US"),
        "photo_url": u.get("photo_url"),
        "auth_provider": u.get("auth_provider", "password"),
        "created_at": u.get("created_at").isoformat() if isinstance(u.get("created_at"), datetime) else u.get("created_at"),
    }


async def get_current_user(request: Request,
                           credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme)) -> dict:
    token = None
    if credentials and credentials.scheme.lower() == "bearer":
        token = credentials.credentials
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    try:
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token subject")
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def require_role(*roles: str):
    async def dep(user: dict = Depends(get_current_user)):
        if user.get("role") not in roles:
            raise HTTPException(status_code=403, detail=f"Role not authorized. Requires: {roles}")
        return user
    return dep


# =====================
# Models
# =====================

class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1)
    role: Role
    country: str = "US"


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class GoogleLoginIn(BaseModel):
    # Emergent-style stub: accept identity claims and issue a token
    email: EmailStr
    name: str
    role: Optional[Role] = None
    country: str = "US"
    google_sub: Optional[str] = None
    photo_url: Optional[str] = None


class AuthOut(BaseModel):
    token: str
    user: dict


class TeamCreateIn(BaseModel):
    name: str
    sport: str


class TeamOut(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    sport: str
    joining_code: str
    coach_id: str
    athlete_count: int = 0
    created_at: str


class JoinTeamIn(BaseModel):
    code: str


class SessionCreateIn(BaseModel):
    team_id: str
    scheduled_at: datetime
    duration_minutes: int = 60
    note: Optional[str] = None


class AttendanceMark(BaseModel):
    athlete_id: str
    status: Literal["present", "late", "absent", "excused"]


class AttendanceBatchIn(BaseModel):
    session_id: str
    marks: List[AttendanceMark]


class TaskCreateIn(BaseModel):
    team_id: str
    title: str
    description: Optional[str] = None
    assignee_ids: List[str]
    due_at: Optional[datetime] = None


class TaskUpdateIn(BaseModel):
    athlete_id: str
    completed: bool
    feedback: Optional[str] = None


class FeeCreateIn(BaseModel):
    team_id: str
    athlete_id: str
    amount: float
    currency: str = "USD"
    period: str  # e.g. "2026-02"


class FeeUpdateIn(BaseModel):
    paid: bool
    paid_at: Optional[datetime] = None


# =====================
# Startup
# =====================

@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.teams.create_index("joining_code", unique=True)
    await db.teams.create_index("coach_id")
    await db.team_members.create_index([("team_id", 1), ("athlete_id", 1)], unique=True)
    await db.sessions.create_index([("team_id", 1), ("scheduled_at", 1)])
    await db.attendance.create_index([("session_id", 1), ("athlete_id", 1)], unique=True)
    await db.tasks.create_index("team_id")
    await db.fees.create_index([("team_id", 1), ("athlete_id", 1), ("period", 1)], unique=True)

    # Seed a demo coach & athlete if not present (for testing)
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@caamp.app")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin123!")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Demo Coach",
            "role": "coach",
            "country": "US",
            "auth_provider": "password",
            "created_at": datetime.now(timezone.utc),
        })

    # Seed a demo athlete + parent + academy owner
    demo_users = [
        ("athlete@caamp.app", "Athlete123!", "Demo Athlete", "athlete"),
        ("parent@caamp.app", "Parent123!", "Demo Parent", "parent"),
        ("academy@caamp.app", "Academy123!", "Demo Academy", "academy_owner"),
    ]
    for em, pw, nm, rl in demo_users:
        if not await db.users.find_one({"email": em}):
            await db.users.insert_one({
                "email": em,
                "password_hash": hash_password(pw),
                "name": nm,
                "role": rl,
                "country": "US",
                "auth_provider": "password",
                "created_at": datetime.now(timezone.utc),
            })

    # write test credentials file
    try:
        mem_dir = Path("/app/memory")
        mem_dir.mkdir(parents=True, exist_ok=True)
        (mem_dir / "test_credentials.md").write_text(
            "# CAAMP Test Credentials\n\n"
            f"- Coach:  {admin_email} / {admin_password}\n"
            "- Athlete: athlete@caamp.app / Athlete123!\n"
            "- Parent:  parent@caamp.app  / Parent123!\n"
            "- Academy: academy@caamp.app / Academy123!\n\n"
            "## Auth endpoints\n"
            "- POST /api/auth/register\n"
            "- POST /api/auth/login\n"
            "- POST /api/auth/google  (stub, accepts email+name+role)\n"
            "- GET  /api/auth/me\n"
        )
    except Exception as e:
        logger.warning(f"Could not write credentials file: {e}")

    logger.info("CAAMP API startup complete")


@app.on_event("shutdown")
async def shutdown():
    client.close()


# =====================
# Auth
# =====================

@api.get("/")
async def root():
    return {"service": "CAAMP", "status": "ok"}


@api.post("/auth/register", response_model=AuthOut)
async def register(body: RegisterIn):
    email = body.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    now = datetime.now(timezone.utc)
    user_doc = {
        "email": email,
        "password_hash": hash_password(body.password),
        "name": body.name.strip(),
        "role": body.role,
        "country": body.country,
        "auth_provider": "password",
        "created_at": now,
    }
    result = await db.users.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id
    token = create_access_token(str(result.inserted_id), email, body.role)
    return {"token": token, "user": public_user(user_doc)}


@api.post("/auth/login", response_model=AuthOut)
async def login(body: LoginIn):
    email = body.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(str(user["_id"]), email, user.get("role", "coach"))
    return {"token": token, "user": public_user(user)}


@api.post("/auth/google", response_model=AuthOut)
async def google_login(body: GoogleLoginIn):
    """Emergent-managed Google sign-in stub.

    In production this endpoint would verify a Google ID token / session
    coming from the Emergent auth service. For scaffolded v1 it accepts the
    identity claims directly and creates or logs in the user.
    """
    email = body.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user:
        if not body.role:
            raise HTTPException(status_code=400, detail="role_required")
        now = datetime.now(timezone.utc)
        user_doc = {
            "email": email,
            "password_hash": None,
            "name": body.name.strip() or email.split("@")[0],
            "role": body.role,
            "country": body.country,
            "auth_provider": "google",
            "google_sub": body.google_sub,
            "photo_url": body.photo_url,
            "created_at": now,
        }
        result = await db.users.insert_one(user_doc)
        user_doc["_id"] = result.inserted_id
        user = user_doc
    token = create_access_token(str(user["_id"]), email, user.get("role", "coach"))
    return {"token": token, "user": public_user(user)}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return public_user(user)


@api.post("/auth/logout")
async def logout(user: dict = Depends(get_current_user)):
    # Bearer-token clients simply drop the token client-side.
    return {"ok": True}


# =====================
# Teams
# =====================

async def _team_athlete_count(team_id: str) -> int:
    return await db.team_members.count_documents({"team_id": team_id})


def _team_out(t: dict, athlete_count: int) -> dict:
    return {
        "id": str(t["_id"]),
        "name": t["name"],
        "sport": t["sport"],
        "joining_code": t["joining_code"],
        "coach_id": t["coach_id"],
        "athlete_count": athlete_count,
        "created_at": t["created_at"].isoformat() if isinstance(t.get("created_at"), datetime) else t.get("created_at"),
    }


@api.post("/teams", response_model=TeamOut)
async def create_team(body: TeamCreateIn, user: dict = Depends(require_role("coach"))):
    # generate unique joining code
    for _ in range(10):
        code = gen_code(6)
        if not await db.teams.find_one({"joining_code": code}):
            break
    else:
        raise HTTPException(status_code=500, detail="Could not generate code")
    doc = {
        "name": body.name.strip(),
        "sport": body.sport.strip(),
        "coach_id": str(user["_id"]),
        "joining_code": code,
        "created_at": datetime.now(timezone.utc),
    }
    result = await db.teams.insert_one(doc)
    doc["_id"] = result.inserted_id
    return _team_out(doc, 0)


@api.get("/teams", response_model=List[TeamOut])
async def list_teams(user: dict = Depends(get_current_user)):
    role = user.get("role")
    teams = []
    if role == "coach":
        cursor = db.teams.find({"coach_id": str(user["_id"])}).sort("created_at", -1)
        async for t in cursor:
            teams.append(_team_out(t, await _team_athlete_count(str(t["_id"]))))
    elif role == "athlete":
        mem_cursor = db.team_members.find({"athlete_id": str(user["_id"])})
        team_ids = []
        async for m in mem_cursor:
            team_ids.append(m["team_id"])
        for tid in team_ids:
            try:
                t = await db.teams.find_one({"_id": ObjectId(tid)})
                if t:
                    teams.append(_team_out(t, await _team_athlete_count(tid)))
            except Exception:
                pass
    return teams


@api.post("/teams/{team_id}/regenerate-code", response_model=TeamOut)
async def regen_code(team_id: str, user: dict = Depends(require_role("coach"))):
    t = await db.teams.find_one({"_id": ObjectId(team_id)})
    if not t or t["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Team not found")
    for _ in range(10):
        code = gen_code(6)
        if not await db.teams.find_one({"joining_code": code}):
            break
    await db.teams.update_one({"_id": ObjectId(team_id)}, {"$set": {"joining_code": code}})
    t["joining_code"] = code
    return _team_out(t, await _team_athlete_count(team_id))


@api.post("/teams/join")
async def join_team(body: JoinTeamIn, user: dict = Depends(require_role("athlete"))):
    code = body.code.upper().strip()
    t = await db.teams.find_one({"joining_code": code})
    if not t:
        raise HTTPException(status_code=404, detail="Invalid joining code")
    tid = str(t["_id"])
    exists = await db.team_members.find_one({"team_id": tid, "athlete_id": str(user["_id"])})
    if exists:
        return {"ok": True, "team": _team_out(t, await _team_athlete_count(tid)), "already_member": True}
    await db.team_members.insert_one({
        "team_id": tid,
        "athlete_id": str(user["_id"]),
        "joined_at": datetime.now(timezone.utc),
    })
    return {"ok": True, "team": _team_out(t, await _team_athlete_count(tid)), "already_member": False}


@api.get("/teams/{team_id}/roster")
async def get_roster(team_id: str, user: dict = Depends(get_current_user)):
    t = await db.teams.find_one({"_id": ObjectId(team_id)})
    if not t:
        raise HTTPException(status_code=404, detail="Team not found")
    # coach owns or athlete is member
    is_coach = user.get("role") == "coach" and t["coach_id"] == str(user["_id"])
    is_member = await db.team_members.find_one({"team_id": team_id, "athlete_id": str(user["_id"])})
    if not (is_coach or is_member):
        raise HTTPException(status_code=403, detail="Not authorized for this team")
    members = []
    async for m in db.team_members.find({"team_id": team_id}):
        try:
            u = await db.users.find_one({"_id": ObjectId(m["athlete_id"])})
            if not u:
                continue
            # compute attendance percent
            total = await db.attendance.count_documents({"team_id": team_id, "athlete_id": m["athlete_id"]})
            present = await db.attendance.count_documents({
                "team_id": team_id,
                "athlete_id": m["athlete_id"],
                "status": {"$in": ["present", "late"]},
            })
            pct = round((present / total) * 100) if total else 0
            members.append({
                "id": str(u["_id"]),
                "name": u.get("name", ""),
                "email": u.get("email", ""),
                "photo_url": u.get("photo_url"),
                "attendance_pct": pct,
                "joined_at": m["joined_at"].isoformat() if isinstance(m.get("joined_at"), datetime) else m.get("joined_at"),
            })
        except Exception:
            continue
    members.sort(key=lambda x: x["name"].lower())
    return {"team": _team_out(t, len(members)), "members": members}


# =====================
# Practice sessions & Attendance
# =====================

@api.post("/sessions")
async def create_session(body: SessionCreateIn, user: dict = Depends(require_role("coach"))):
    t = await db.teams.find_one({"_id": ObjectId(body.team_id)})
    if not t or t["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Team not found")
    doc = {
        "team_id": body.team_id,
        "scheduled_at": body.scheduled_at,
        "duration_minutes": body.duration_minutes,
        "note": body.note,
        "created_by": str(user["_id"]),
        "created_at": datetime.now(timezone.utc),
    }
    result = await db.sessions.insert_one(doc)
    return {
        "id": str(result.inserted_id),
        "team_id": body.team_id,
        "scheduled_at": body.scheduled_at.isoformat(),
        "duration_minutes": body.duration_minutes,
        "note": body.note,
    }


@api.get("/sessions")
async def list_sessions(team_id: str, user: dict = Depends(get_current_user)):
    t = await db.teams.find_one({"_id": ObjectId(team_id)})
    if not t:
        raise HTTPException(status_code=404, detail="Team not found")
    is_coach = user.get("role") == "coach" and t["coach_id"] == str(user["_id"])
    is_member = await db.team_members.find_one({"team_id": team_id, "athlete_id": str(user["_id"])})
    if not (is_coach or is_member):
        raise HTTPException(status_code=403, detail="Not authorized")
    out = []
    now = datetime.now(timezone.utc)
    async for s in db.sessions.find({"team_id": team_id}).sort("scheduled_at", -1).limit(50):
        sched = s["scheduled_at"]
        if isinstance(sched, str):
            sched_dt = datetime.fromisoformat(sched.replace("Z", "+00:00"))
        else:
            sched_dt = sched.replace(tzinfo=timezone.utc) if sched.tzinfo is None else sched
        out.append({
            "id": str(s["_id"]),
            "team_id": s["team_id"],
            "scheduled_at": sched_dt.isoformat(),
            "duration_minutes": s.get("duration_minutes", 60),
            "note": s.get("note"),
            "is_active": sched_dt <= now,
        })
    return out


@api.post("/attendance/batch")
async def batch_attendance(body: AttendanceBatchIn, user: dict = Depends(require_role("coach"))):
    sess = await db.sessions.find_one({"_id": ObjectId(body.session_id)})
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    t = await db.teams.find_one({"_id": ObjectId(sess["team_id"])})
    if not t or t["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=403, detail="Not your team")
    if not body.marks:
        raise HTTPException(status_code=400, detail="No attendance marks provided")

    saved = []
    for m in body.marks:
        doc = {
            "session_id": body.session_id,
            "team_id": sess["team_id"],
            "athlete_id": m.athlete_id,
            "status": m.status,
            "marked_by": str(user["_id"]),
            "marked_at": datetime.now(timezone.utc),
        }
        await db.attendance.update_one(
            {"session_id": body.session_id, "athlete_id": m.athlete_id},
            {"$set": doc},
            upsert=True,
        )
        saved.append({"athlete_id": m.athlete_id, "status": m.status})
    return {"ok": True, "saved": saved}


@api.get("/attendance/session/{session_id}")
async def session_attendance(session_id: str, user: dict = Depends(require_role("coach"))):
    out = []
    async for a in db.attendance.find({"session_id": session_id}):
        out.append({
            "athlete_id": a["athlete_id"],
            "status": a["status"],
            "marked_at": a["marked_at"].isoformat() if isinstance(a.get("marked_at"), datetime) else a.get("marked_at"),
        })
    return out


# =====================
# Tasks
# =====================

@api.post("/tasks")
async def create_task(body: TaskCreateIn, user: dict = Depends(require_role("coach"))):
    t = await db.teams.find_one({"_id": ObjectId(body.team_id)})
    if not t or t["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Team not found")
    doc = {
        "team_id": body.team_id,
        "coach_id": str(user["_id"]),
        "title": body.title.strip(),
        "description": (body.description or "").strip(),
        "due_at": body.due_at,
        "created_at": datetime.now(timezone.utc),
        "assignees": [
            {"athlete_id": aid, "completed": False, "feedback": None, "completed_at": None}
            for aid in body.assignee_ids
        ],
    }
    result = await db.tasks.insert_one(doc)
    doc["_id"] = result.inserted_id
    return _task_out(doc)


def _task_out(t: dict) -> dict:
    return {
        "id": str(t["_id"]),
        "team_id": t["team_id"],
        "title": t["title"],
        "description": t.get("description", ""),
        "due_at": t["due_at"].isoformat() if isinstance(t.get("due_at"), datetime) else t.get("due_at"),
        "created_at": t["created_at"].isoformat() if isinstance(t.get("created_at"), datetime) else t.get("created_at"),
        "assignees": t.get("assignees", []),
    }


@api.get("/tasks")
async def list_tasks(team_id: str, user: dict = Depends(get_current_user)):
    t = await db.teams.find_one({"_id": ObjectId(team_id)})
    if not t:
        raise HTTPException(status_code=404, detail="Team not found")
    is_coach = user.get("role") == "coach" and t["coach_id"] == str(user["_id"])
    is_member = await db.team_members.find_one({"team_id": team_id, "athlete_id": str(user["_id"])})
    if not (is_coach or is_member):
        raise HTTPException(status_code=403, detail="Not authorized")
    out = []
    async for task in db.tasks.find({"team_id": team_id}).sort("created_at", -1):
        if is_coach:
            out.append(_task_out(task))
        else:
            # only include this athlete's assignment
            mine = [a for a in task.get("assignees", []) if a["athlete_id"] == str(user["_id"])]
            if mine:
                d = _task_out(task)
                d["assignees"] = mine
                out.append(d)
    return out


@api.patch("/tasks/{task_id}")
async def update_task(task_id: str, body: TaskUpdateIn, user: dict = Depends(require_role("coach"))):
    task = await db.tasks.find_one({"_id": ObjectId(task_id)})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=403, detail="Not your task")

    assignees = task.get("assignees", [])
    updated = False
    for a in assignees:
        if a["athlete_id"] == body.athlete_id:
            a["completed"] = body.completed
            if body.feedback is not None:
                a["feedback"] = body.feedback
            a["completed_at"] = datetime.now(timezone.utc) if body.completed else None
            updated = True
            break
    if not updated:
        raise HTTPException(status_code=404, detail="Athlete not assigned to this task")
    await db.tasks.update_one({"_id": ObjectId(task_id)}, {"$set": {"assignees": assignees}})
    task["assignees"] = assignees
    return _task_out(task)


# =====================
# Fees
# =====================

@api.post("/fees")
async def create_fee(body: FeeCreateIn, user: dict = Depends(require_role("coach"))):
    t = await db.teams.find_one({"_id": ObjectId(body.team_id)})
    if not t or t["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Team not found")
    doc = {
        "team_id": body.team_id,
        "athlete_id": body.athlete_id,
        "amount": body.amount,
        "currency": body.currency,
        "period": body.period,
        "paid": False,
        "paid_at": None,
        "created_by": str(user["_id"]),
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = await db.fees.insert_one(doc)
    except Exception:
        raise HTTPException(status_code=400, detail="Fee for this athlete/period already exists")
    return {
        "id": str(result.inserted_id),
        "team_id": doc["team_id"],
        "athlete_id": doc["athlete_id"],
        "amount": doc["amount"],
        "currency": doc["currency"],
        "period": doc["period"],
        "paid": doc["paid"],
        "paid_at": None,
        "created_at": doc["created_at"].isoformat(),
    }


@api.get("/fees")
async def list_fees(team_id: str, user: dict = Depends(require_role("coach"))):
    t = await db.teams.find_one({"_id": ObjectId(team_id)})
    if not t or t["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Team not found")
    out = []
    async for f in db.fees.find({"team_id": team_id}).sort("period", -1):
        out.append({
            "id": str(f["_id"]),
            "team_id": f["team_id"],
            "athlete_id": f["athlete_id"],
            "amount": f["amount"],
            "currency": f["currency"],
            "period": f["period"],
            "paid": f.get("paid", False),
            "paid_at": f["paid_at"].isoformat() if isinstance(f.get("paid_at"), datetime) else f.get("paid_at"),
        })
    return out


@api.patch("/fees/{fee_id}")
async def update_fee(fee_id: str, body: FeeUpdateIn, user: dict = Depends(require_role("coach"))):
    f = await db.fees.find_one({"_id": ObjectId(fee_id)})
    if not f:
        raise HTTPException(status_code=404, detail="Fee not found")
    t = await db.teams.find_one({"_id": ObjectId(f["team_id"])})
    if not t or t["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=403, detail="Not authorized")
    paid_at = body.paid_at
    if body.paid and paid_at is None:
        paid_at = datetime.now(timezone.utc)
    if not body.paid:
        paid_at = None
    await db.fees.update_one({"_id": ObjectId(fee_id)}, {"$set": {"paid": body.paid, "paid_at": paid_at}})
    return {"ok": True}


# =====================
# Athlete self endpoints
# =====================

@api.get("/athlete/summary")
async def athlete_summary(user: dict = Depends(require_role("athlete"))):
    aid = str(user["_id"])
    total_att = await db.attendance.count_documents({"athlete_id": aid})
    present_att = await db.attendance.count_documents({"athlete_id": aid, "status": {"$in": ["present", "late"]}})
    pct = round((present_att / total_att) * 100) if total_att else 0

    # streak — count consecutive most-recent sessions where status in present/late
    streak = 0
    best_streak = 0
    cur = 0
    async for a in db.attendance.find({"athlete_id": aid}).sort("marked_at", -1):
        if a.get("status") in ("present", "late"):
            cur += 1
            streak = max(streak, cur)
        else:
            best_streak = max(best_streak, cur)
            cur = 0
    best_streak = max(best_streak, streak)

    # tasks
    teams = []
    async for m in db.team_members.find({"athlete_id": aid}):
        teams.append(m["team_id"])
    tasks_open = 0
    tasks_done = 0
    for tid in teams:
        async for task in db.tasks.find({"team_id": tid}):
            for a in task.get("assignees", []):
                if a["athlete_id"] == aid:
                    if a.get("completed"):
                        tasks_done += 1
                    else:
                        tasks_open += 1

    return {
        "attendance_pct": pct,
        "attendance_total": total_att,
        "current_streak": streak,
        "best_streak": best_streak,
        "team_count": len(teams),
        "tasks_open": tasks_open,
        "tasks_done": tasks_done,
    }


# =====================
# Pricing (country-aware)
# =====================

@api.get("/pricing")
async def get_pricing(country: str = "US"):
    country = country.upper()
    # cost-of-living index approx (US=100). Very rough placeholder table.
    coli = {
        "US": 100, "CA": 78, "GB": 82, "DE": 78, "FR": 78, "ES": 65, "IT": 68,
        "IN": 24, "BR": 40, "MX": 45, "AU": 82, "JP": 82, "KR": 74, "CN": 55,
        "ZA": 38, "AE": 78, "SG": 90, "NG": 22, "AR": 30, "PL": 55, "PT": 60,
    }
    # euro zone
    euro = {"DE", "FR", "ES", "IT", "PT", "NL", "BE", "AT", "IE", "FI", "GR", "LU"}
    if country == "US":
        return {
            "country": "US", "currency": "USD", "symbol": "$",
            "coach": {"free_athletes": 5, "base_price": 49.99, "base_athletes": 25, "extra_per_athlete": 4.99, "trial_days": 45},
            "parent": {"price": 9.99},
        }
    if country in euro:
        return {
            "country": country, "currency": "EUR", "symbol": "€",
            "coach": {"free_athletes": 5, "base_price": 49.99, "base_athletes": 25, "extra_per_athlete": 4.99, "trial_days": 45},
            "parent": {"price": 9.99},
        }
    # currency map (very small starter)
    currency_map = {
        "IN": ("INR", "₹"), "BR": ("BRL", "R$"), "MX": ("MXN", "MX$"),
        "GB": ("GBP", "£"), "CA": ("CAD", "CA$"), "AU": ("AUD", "A$"),
        "JP": ("JPY", "¥"), "KR": ("KRW", "₩"), "CN": ("CNY", "¥"),
        "ZA": ("ZAR", "R"), "AE": ("AED", "AED"), "SG": ("SGD", "S$"),
        "NG": ("NGN", "₦"), "AR": ("ARS", "AR$"), "PL": ("PLN", "zł"),
    }
    idx = coli.get(country, 60)
    cur, sym = currency_map.get(country, ("USD", "$"))
    # cost-of-living adjusted price (in USD equivalent, displayed in local currency label)
    coach_base = round(49.99 * (idx / 100), 2)
    coach_extra = round(4.99 * (idx / 100), 2)
    parent_price = round(9.99 * (idx / 100), 2)
    return {
        "country": country, "currency": cur, "symbol": sym,
        "cost_of_living_index": idx,
        "note": "Prices shown are cost-of-living-adjusted (not FX-only conversion). Displayed values are USD equivalents rounded to local currency for demo.",
        "coach": {"free_athletes": 5, "base_price": coach_base, "base_athletes": 25, "extra_per_athlete": coach_extra, "trial_days": 45},
        "parent": {"price": parent_price},
    }


# =====================
# Register router
# =====================

app.include_router(api)
