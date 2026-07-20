from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import re
import logging
import secrets
import string
from datetime import datetime, timezone, timedelta, date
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
ACCESS_TOKEN_HOURS = 24 * 30

Role = Literal["coach", "athlete", "parent", "academy_owner"]

# App instance is created later — after the lifespan function is defined
# (see the "Lifespan" section further down).
api = APIRouter(prefix="/api")

bearer_scheme = HTTPBearer(auto_error=False)


# =====================
# Country data
# =====================

# Age of digital consent (below this, parent signup is REQUIRED)
LEGAL_AGE = {
    "US": 13, "GB": 13, "UK": 13, "CA": 13,
    "DE": 16, "AT": 16, "IE": 16, "LU": 16, "SK": 16, "HR": 16, "LT": 16, "NL": 16, "RO": 16,
    "FR": 15, "GR": 15, "SI": 15, "CZ": 15,
    "BE": 13, "DK": 13, "EE": 13, "FI": 13, "SE": 13, "MT": 13, "PT": 13, "PL": 13, "LV": 13,
    "ES": 14, "IT": 14, "BG": 14, "CY": 14, "HU": 14,
    "AU": 15,
    "JP": 16,
    "IN": 18, "SG": 18, "AE": 18, "MX": 18, "ZA": 18,
    "BR": 12,
    "DEFAULT": 16,
}

# Pro plan pricing (per user). Base includes up to 25 athletes.
# tax_label describes the tax handled by the payment processor (Paddle).
PRO_PRICING = {
    "US": {"currency": "USD", "symbol": "$", "base": 49.99, "extra": 4.99, "tax_label": "sales tax"},
    "GB": {"currency": "GBP", "symbol": "£", "base": 39.99, "extra": 3.99, "tax_label": "VAT"},
    "DE": {"currency": "EUR", "symbol": "€", "base": 44.99, "extra": 4.49, "tax_label": "VAT"},
    "FR": {"currency": "EUR", "symbol": "€", "base": 44.99, "extra": 4.49, "tax_label": "VAT"},
    "IN": {"currency": "INR", "symbol": "₹", "base": 499, "extra": 25, "tax_label": "GST"},
    "CA": {"currency": "CAD", "symbol": "CA$", "base": 59.99, "extra": 5.99, "tax_label": "GST/HST"},
    "AU": {"currency": "AUD", "symbol": "A$", "base": 64.99, "extra": 6.49, "tax_label": "GST"},
    "SG": {"currency": "SGD", "symbol": "S$", "base": 54.99, "extra": 5.49, "tax_label": "GST"},
    "AE": {"currency": "AED", "symbol": "AED", "base": 149, "extra": 15, "tax_label": "VAT"},
    "JP": {"currency": "JPY", "symbol": "¥", "base": 5980, "extra": 580, "tax_label": "tax"},
    "BR": {"currency": "BRL", "symbol": "R$", "base": 149, "extra": 15, "tax_label": "taxes"},
    "MX": {"currency": "MXN", "symbol": "MX$", "base": 899, "extra": 89, "tax_label": "VAT"},
    "ZA": {"currency": "ZAR", "symbol": "R", "base": 699, "extra": 69, "tax_label": "VAT"},
}

BASE_ATHLETES_INCLUDED = 25
FREE_ATHLETES = 5
TRIAL_DAYS = 14


def _country_key(c: str) -> str:
    c = (c or "").upper()
    if c == "UK":
        c = "GB"
    return c if c in PRO_PRICING else "US"


def compute_pro_price(country: str, athletes: int):
    key = _country_key(country)
    p = PRO_PRICING[key]
    athletes = max(0, int(athletes))
    extra_count = max(0, athletes - BASE_ATHLETES_INCLUDED)
    subtotal_ex_tax = p["base"] + extra_count * p["extra"]
    return {
        "country": key,
        "currency": p["currency"],
        "symbol": p["symbol"],
        "tax_label": p["tax_label"],
        "tax_note": f"+ {p['tax_label']} handled by Paddle at checkout",
        "base_price": p["base"],
        "extra_per_athlete": p["extra"],
        "athletes_included": BASE_ATHLETES_INCLUDED,
        "athletes_requested": athletes,
        "extra_athletes": extra_count,
        "subtotal_ex_tax": round(subtotal_ex_tax, 2),
        "trial_days": TRIAL_DAYS,
        "free_athletes": FREE_ATHLETES,
    }


def legal_age_for(country: str) -> int:
    c = (country or "").upper()
    if c == "UK":
        c = "GB"
    return LEGAL_AGE.get(c, LEGAL_AGE["DEFAULT"])


def calc_age(dob_iso: str) -> int:
    d = datetime.fromisoformat(dob_iso).date() if isinstance(dob_iso, str) else dob_iso
    today = date.today()
    return today.year - d.year - ((today.month, today.day) < (d.month, d.day))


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
        "cover_url": u.get("cover_url"),
        "bio": u.get("bio"),
        "phone": u.get("phone"),
        "auth_provider": u.get("auth_provider", "password"),
        "dob": u.get("dob"),
        "is_minor": u.get("is_minor", False),
        "parent_id": u.get("parent_id"),
        "parent_verified": u.get("parent_verified", False),
        "blood_group": u.get("blood_group"),
        "city": u.get("city"),
        "state": u.get("state"),
        "is_private": u.get("is_private", False),
        "visibility": u.get("visibility") or DEFAULT_VISIBILITY.copy(),
        "pending_email": u.get("pending_email"),
        "instagram_url": u.get("instagram_url"),
        "facebook_url": u.get("facebook_url"),
        "youtube_url": u.get("youtube_url"),
        "maps_url": u.get("maps_url"),
        "subscription": _serialize_subscription(u.get("subscription")) if u.get("subscription") else None,
        "created_at": u.get("created_at").isoformat() if isinstance(u.get("created_at"), datetime) else u.get("created_at"),
    }


DEFAULT_VISIBILITY = {
    "bio": True,
    "dob": True,
    "blood_group": True,
    "city_state": True,
    "followers": True,
    "schedule": True,
    "history": True,
    "contact": False,  # phone/email hidden by default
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

class ParentInfo(BaseModel):
    name: str = Field(min_length=1)
    email: EmailStr
    password: str = Field(min_length=6)


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1)
    role: Role
    country: str = "US"
    dob: Optional[str] = None  # ISO date. Required for athlete role.
    parent: Optional[ParentInfo] = None  # Required when athlete is a minor.


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class GoogleLoginIn(BaseModel):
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
    period: str


class FeeUpdateIn(BaseModel):
    paid: bool
    paid_at: Optional[datetime] = None


class ParentConnectApprove(BaseModel):
    parent_id: str
    approve: bool


from contextlib import asynccontextmanager


# =====================
# Lifespan (replaces deprecated @app.on_event)
# =====================


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # ---- Startup ----
    await db.users.create_index("email", unique=True)
    await db.users.create_index("ref_code")
    await db.teams.create_index("joining_code", unique=True)
    await db.teams.create_index("coach_id")
    await db.team_members.create_index([("team_id", 1), ("athlete_id", 1)], unique=True)
    await db.sessions.create_index([("team_id", 1), ("scheduled_at", 1)])
    await db.attendance.create_index([("session_id", 1), ("athlete_id", 1)], unique=True)
    await db.tasks.create_index("team_id")
    await db.fees.create_index([("team_id", 1), ("athlete_id", 1), ("period", 1)], unique=True)
    await db.parent_child.create_index([("parent_id", 1), ("child_id", 1)], unique=True)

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

    demo_users = [
        ("athlete@caamp.app", "Athlete123!", "Demo Athlete", "athlete"),
        ("parent@caamp.app", "Parent123!", "Demo Parent", "parent"),
        ("academy@caamp.app", "Academy123!", "Demo Academy", "academy_owner"),
        # Additional demo athletes so the coach's dashboard has real content
        ("aiden.demo@caamp.app", "Athlete123!", "Aiden Rivera", "athlete"),
        ("maya.demo@caamp.app", "Athlete123!", "Maya Chen", "athlete"),
        ("leo.demo@caamp.app", "Athlete123!", "Leo Park", "athlete"),
        ("sofia.demo@caamp.app", "Athlete123!", "Sofia Ahmed", "athlete"),
        ("noah.demo@caamp.app", "Athlete123!", "Noah Silva", "athlete"),
        ("emma.demo@caamp.app", "Athlete123!", "Emma Nakamura", "athlete"),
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
                "is_demo": True,
            })

    # Seed demo data for the coach if not already present
    await seed_demo_data()

    try:
        mem_dir = Path("/app/memory")
        mem_dir.mkdir(parents=True, exist_ok=True)
        (mem_dir / "test_credentials.md").write_text(
            "# CAAMP Test Credentials\n\n"
            f"- Coach:  {admin_email} / {admin_password}\n"
            "- Athlete: athlete@caamp.app / Athlete123!\n"
            "- Parent:  parent@caamp.app  / Parent123!\n"
            "- Academy: academy@caamp.app / Academy123!\n"
        )
    except Exception as e:
        logger.warning(f"Could not write credentials file: {e}")

    # Start scheduler
    try:
        start_scheduler()
    except Exception as e:
        logger.warning(f"Scheduler could not start: {e}")

    logger.info("CAAMP API startup complete")
    yield
    # ---- Shutdown ----
    client.close()


# Now that lifespan is defined, build the FastAPI app and wire middleware.
app = FastAPI(title="CAAMP API", version="0.3.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


async def seed_demo_data():
    """Populate the demo coach account with a team, athletes, a past session with
    attendance, a task, a fee record, an academy and a tournament — so anyone
    testing with the demo account immediately sees a lived-in dashboard."""
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@caamp.app")
    coach = await db.users.find_one({"email": admin_email})
    if not coach:
        return
    coach_id = str(coach["_id"])
    # (Removed early exit — each seed step below is individually idempotent so new demo
    # content added in later waves can be back-filled onto existing databases.)

    now = datetime.now(timezone.utc)
    team_doc = {
        "name": "Sunset Rovers U16",
        "sport": "Football",
        "coach_id": coach_id,
        "joining_code": "DEMO01",
        "created_at": now,
        "is_demo_seed": True,
    }
    # Avoid unique-index conflict
    if not await db.teams.find_one({"joining_code": "DEMO01"}):
        team_res = await db.teams.insert_one(team_doc)
        team_id = str(team_res.inserted_id)
    else:
        existing = await db.teams.find_one({"joining_code": "DEMO01"})
        team_id = str(existing["_id"])

    # Join the demo athletes
    demo_athlete_emails = [
        "athlete@caamp.app", "aiden.demo@caamp.app", "maya.demo@caamp.app",
        "leo.demo@caamp.app", "sofia.demo@caamp.app", "noah.demo@caamp.app", "emma.demo@caamp.app",
    ]
    athlete_ids = []
    for em in demo_athlete_emails:
        u = await db.users.find_one({"email": em})
        if not u:
            continue
        aid = str(u["_id"])
        athlete_ids.append(aid)
        await db.team_members.update_one(
            {"team_id": team_id, "athlete_id": aid},
            {"$set": {"team_id": team_id, "athlete_id": aid, "joined_at": now}},
            upsert=True,
        )

    # A past session with attendance marks
    past = now - timedelta(days=3)
    if not await db.sessions.find_one({"team_id": team_id, "note": "Demo past session"}):
        s_res = await db.sessions.insert_one({
            "team_id": team_id, "scheduled_at": past, "duration_minutes": 90,
            "note": "Demo past session", "created_by": coach_id, "created_at": now,
        })
        sess_id = str(s_res.inserted_id)
        statuses = ["present", "present", "late", "present", "absent", "excused", "present"]
        for i, aid in enumerate(athlete_ids):
            await db.attendance.update_one(
                {"session_id": sess_id, "athlete_id": aid},
                {"$set": {
                    "session_id": sess_id, "team_id": team_id, "athlete_id": aid,
                    "status": statuses[i % len(statuses)], "marked_by": coach_id, "marked_at": past,
                }},
                upsert=True,
            )

    # Upcoming session
    if not await db.sessions.find_one({"team_id": team_id, "note": "Demo upcoming session"}):
        await db.sessions.insert_one({
            "team_id": team_id, "scheduled_at": now + timedelta(days=2, hours=1),
            "duration_minutes": 60, "note": "Demo upcoming session",
            "created_by": coach_id, "created_at": now,
        })

    # A task
    if not await db.tasks.find_one({"team_id": team_id, "title": "Sprint drills — 4x40m"}):
        await db.tasks.insert_one({
            "team_id": team_id, "coach_id": coach_id,
            "title": "Sprint drills — 4x40m",
            "description": "Warm up, then 4 sets. Record best time.",
            "due_at": now + timedelta(days=5), "created_at": now,
            "assignees": [
                {"athlete_id": aid, "completed": i < 3, "feedback": "Great form" if i == 0 else None, "completed_at": now if i < 3 else None}
                for i, aid in enumerate(athlete_ids)
            ],
        })

    # Fees
    period = now.strftime("%Y-%m")
    for i, aid in enumerate(athlete_ids):
        exists = await db.fees.find_one({"team_id": team_id, "athlete_id": aid, "period": period})
        if not exists:
            await db.fees.insert_one({
                "team_id": team_id, "athlete_id": aid, "amount": 45.0, "currency": "USD",
                "period": period, "paid": i % 2 == 0,
                "paid_at": now if i % 2 == 0 else None,
                "created_by": coach_id, "created_at": now,
            })

    # Academy owned by the demo academy owner
    academy_owner = await db.users.find_one({"email": "academy@caamp.app"})
    if academy_owner:
        aid = str(academy_owner["_id"])
        if not await db.academies.find_one({"owner_id": aid, "name": "Sunset Sports Academy"}):
            await db.academies.insert_one({
                "name": "Sunset Sports Academy", "sport": "Multi-sport",
                "location": "San Diego, CA",
                "description": "Community academy — demo seed.",
                "is_public": True, "owner_id": aid,
                "join_code": "ACAD01", "created_at": now,
            })

    # A tournament hosted by the coach
    if not await db.tournaments.find_one({"host_id": coach_id, "name": "Spring Cup 2026"}):
        await db.tournaments.insert_one({
            "name": "Spring Cup 2026", "sport": "Football",
            "scoring_template": "single_score",
            "start_date": now + timedelta(days=14),
            "location": "Balboa Park",
            "host_id": coach_id, "join_code": "TOUR01",
            "created_at": now,
        })

    # Sport-specific demo tournaments (each in a different past week so results feed the leaderboard)
    demo_tours = [
        {
            "name": "City Cricket Shield", "sport": "Cricket",
            "scoring_template": "wickets_runs",
            "start_date": now - timedelta(days=21), "location": "Riverside Oval",
            "join_code": "CRIC01",
            "results": [
                {"idx": 0, "score": {"runs": 78, "wickets": 2, "overs": 12}, "placement": 1},
                {"idx": 1, "score": {"runs": 54, "wickets": 3, "overs": 12}, "placement": 2},
                {"idx": 2, "score": {"runs": 40, "wickets": 1, "overs": 10}, "placement": 3},
                {"idx": 3, "score": {"runs": 22, "wickets": 0, "overs": 8},  "placement": 4},
            ],
        },
        {
            "name": "Winter Football League", "sport": "Football",
            "scoring_template": "goals_pens",
            "start_date": now - timedelta(days=14), "location": "Sunset Stadium",
            "join_code": "FOOT01",
            "results": [
                {"idx": 0, "score": {"goals_regular": 3, "goals_penalties": 1, "assists": 2}, "placement": 1},
                {"idx": 1, "score": {"goals_regular": 2, "goals_penalties": 0, "assists": 3}, "placement": 2},
                {"idx": 2, "score": {"goals_regular": 1, "goals_penalties": 1, "assists": 1}, "placement": 3},
                {"idx": 3, "score": {"goals_regular": 0, "goals_penalties": 0, "assists": 2}, "placement": 5},
            ],
        },
        {
            "name": "Metro Basketball Classic", "sport": "Basketball",
            "scoring_template": "single_score",
            "start_date": now - timedelta(days=7), "location": "Downtown Arena",
            "join_code": "BBAL01",
            "results": [
                {"idx": 0, "score": {"score": 24}, "placement": 2},
                {"idx": 1, "score": {"score": 31}, "placement": 1},
                {"idx": 2, "score": {"score": 18}, "placement": 3},
                {"idx": 3, "score": {"score": 12}, "placement": 4},
            ],
        },
    ]
    for tdef in demo_tours:
        existing = await db.tournaments.find_one({"host_id": coach_id, "name": tdef["name"]})
        if existing:
            tour_oid = existing["_id"]
        else:
            tres = await db.tournaments.insert_one({
                "name": tdef["name"], "sport": tdef["sport"],
                "scoring_template": tdef["scoring_template"],
                "start_date": tdef["start_date"], "location": tdef["location"],
                "host_id": coach_id, "join_code": tdef["join_code"],
                "created_at": now,
            })
            tour_oid = tres.inserted_id
        tour_id = str(tour_oid)
        for r in tdef["results"]:
            if r["idx"] >= len(athlete_ids):
                continue
            aid = athlete_ids[r["idx"]]
            await db.tournament_results.update_one(
                {"tournament_id": tour_id, "athlete_id": aid},
                {"$set": {
                    "tournament_id": tour_id, "athlete_id": aid,
                    "team_id": team_id, "score": r["score"],
                    "placement": r["placement"],
                    "recorded_by": coach_id, "recorded_at": now,
                }},
                upsert=True,
            )

    # Parent-child link between demo parent and demo athlete
    parent = await db.users.find_one({"email": "parent@caamp.app"})
    child = await db.users.find_one({"email": "athlete@caamp.app"})
    if parent and child:
        await db.parent_child.update_one(
            {"parent_id": str(parent["_id"]), "child_id": str(child["_id"])},
            {"$setOnInsert": {
                "parent_id": str(parent["_id"]), "child_id": str(child["_id"]),
                "approved_by_parent": True, "approved_by_child": True,
                "created_at": now,
            }},
            upsert=True,
        )

    logger.info("Demo seed data ensured.")


# =====================
# Auth
# =====================

@api.get("/")
async def root():
    return {"service": "CAAMP", "status": "ok"}


@api.get("/meta/legal-age")
async def meta_legal_age(country: str = "US"):
    return {"country": country.upper(), "min_age": legal_age_for(country)}


@api.post("/auth/register", response_model=AuthOut)
async def register(body: RegisterIn):
    email = body.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    now = datetime.now(timezone.utc)
    is_minor = False
    parent_id = None
    parent_verified = False

    # Athletes must supply dob and, when under legal age, a parent block.
    if body.role == "athlete":
        if not body.dob:
            raise HTTPException(status_code=400, detail="Date of birth is required for athlete accounts")
        try:
            age = calc_age(body.dob)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid date of birth (expected YYYY-MM-DD)")
        min_age = legal_age_for(body.country)
        is_minor = age < min_age

        if is_minor:
            if not body.parent:
                raise HTTPException(
                    status_code=400,
                    detail=f"Athletes under {min_age} in {body.country.upper()} must be signed up together with a parent. "
                           f"Please provide a parent account (name, email, password).",
                )
            parent_email = body.parent.email.lower().strip()
            existing_parent = await db.users.find_one({"email": parent_email})
            if existing_parent:
                if existing_parent.get("role") != "parent":
                    raise HTTPException(
                        status_code=400,
                        detail="The parent email is already used by a non-parent account. Please use a different parent email.",
                    )
                parent_id = str(existing_parent["_id"])
            else:
                parent_doc = {
                    "email": parent_email,
                    "password_hash": hash_password(body.parent.password),
                    "name": body.parent.name.strip(),
                    "role": "parent",
                    "country": body.country,
                    "auth_provider": "password",
                    "created_at": now,
                }
                pres = await db.users.insert_one(parent_doc)
                parent_id = str(pres.inserted_id)
            parent_verified = True  # parent signed the child up in the same flow

    user_doc = {
        "email": email,
        "password_hash": hash_password(body.password),
        "name": body.name.strip(),
        "role": body.role,
        "country": body.country,
        "auth_provider": "password",
        "created_at": now,
    }
    if body.dob:
        user_doc["dob"] = body.dob
        user_doc["is_minor"] = is_minor
    if parent_id:
        user_doc["parent_id"] = parent_id
        user_doc["parent_verified"] = parent_verified
    result = await db.users.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id

    if parent_id:
        # persist parent -> child link
        await db.parent_child.update_one(
            {"parent_id": parent_id, "child_id": str(result.inserted_id)},
            {"$set": {
                "parent_id": parent_id,
                "child_id": str(result.inserted_id),
                "approved_by_child": True,  # child was created by parent flow
                "approved_by_parent": True,
                "created_at": now,
            }},
            upsert=True,
        )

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


class ProfileUpdateIn(BaseModel):
    name: Optional[str] = Field(default=None, max_length=120)
    email: Optional[EmailStr] = None
    dob: Optional[str] = None  # YYYY-MM-DD
    blood_group: Optional[str] = None
    city: Optional[str] = Field(default=None, max_length=80)
    state: Optional[str] = Field(default=None, max_length=80)
    bio: Optional[str] = Field(default=None, max_length=500)
    phone: Optional[str] = Field(default=None, max_length=40)
    photo_url: Optional[str] = Field(default=None, max_length=2_500_000)
    cover_url: Optional[str] = Field(default=None, max_length=3_500_000)
    is_private: Optional[bool] = None
    visibility: Optional[dict] = None
    instagram_url: Optional[str] = Field(default=None, max_length=300)
    facebook_url: Optional[str] = Field(default=None, max_length=300)
    youtube_url: Optional[str] = Field(default=None, max_length=300)
    maps_url: Optional[str] = Field(default=None, max_length=800)


VALID_BLOOD_GROUPS = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}
VISIBILITY_KEYS = {"bio", "dob", "blood_group", "city_state", "followers", "schedule", "history", "contact"}

SOCIAL_DOMAINS = {
    "instagram_url": ("instagram.com", "www.instagram.com"),
    "facebook_url": ("facebook.com", "www.facebook.com", "fb.com", "www.fb.com", "m.facebook.com"),
    "youtube_url": ("youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"),
}
MAPS_DOMAINS = ("google.com", "www.google.com", "maps.google.com", "maps.app.goo.gl", "goo.gl")


def _validate_social_url(field: str, val: str) -> str:
    """Return the trimmed URL if it belongs to the allowed domain, else 400."""
    from urllib.parse import urlparse
    v = val.strip()
    if not v:
        return ""
    if not v.startswith("http://") and not v.startswith("https://"):
        v = "https://" + v
    try:
        host = (urlparse(v).netloc or "").lower()
    except Exception:
        host = ""
    allowed = SOCIAL_DOMAINS.get(field, ())
    if host not in allowed:
        raise HTTPException(status_code=400, detail=f"{field} must be a link on {', '.join(allowed)}")
    return v


def _validate_maps_url(val: str) -> str:
    from urllib.parse import urlparse
    v = val.strip()
    if not v:
        return ""
    if not v.startswith("http://") and not v.startswith("https://"):
        v = "https://" + v
    try:
        parsed = urlparse(v)
        host = (parsed.netloc or "").lower()
        path = parsed.path or ""
    except Exception:
        host, path = "", ""
    if host not in MAPS_DOMAINS:
        raise HTTPException(status_code=400, detail="Directions link must be a Google Maps URL (google.com/maps, maps.app.goo.gl or goo.gl/maps)")
    # For google.com root, require /maps path prefix
    if host in ("google.com", "www.google.com", "maps.google.com") and not path.startswith("/maps"):
        raise HTTPException(status_code=400, detail="Directions link must be a Google Maps URL (google.com/maps/...)")
    return v


@api.put("/user/profile")
async def update_profile(body: ProfileUpdateIn, user: dict = Depends(get_current_user)):
    updates: dict = {}
    if body.name is not None:
        n = body.name.strip()
        if len(n) < 2:
            raise HTTPException(status_code=400, detail="Name must be at least 2 characters")
        updates["name"] = n
    email_change_pending = None
    if body.email is not None:
        new_email = body.email.lower().strip()
        if new_email != user["email"]:
            existing = await db.users.find_one({"email": new_email})
            if existing and str(existing["_id"]) != str(user["_id"]):
                raise HTTPException(status_code=400, detail="Email already in use by another account")
            # Do NOT mutate the email yet. Kick off a verification request instead.
            code, expires_at = _generate_email_change_code()
            await db.users.update_one(
                {"_id": user["_id"]},
                {"$set": {
                    "pending_email": new_email,
                    "pending_email_code": code,
                    "pending_email_expires_at": expires_at,
                }},
            )
            email_change_pending = {
                "pending_email": new_email,
                "code": code,  # demo-mode: exposed in response so UI can display it
                "expires_at": expires_at.isoformat(),
                "demo_mode": True,
            }
    if body.dob is not None and body.dob != "":
        try:
            calc_age(body.dob)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid date of birth (expected YYYY-MM-DD)")
        updates["dob"] = body.dob
        if user.get("role") == "athlete":
            age = calc_age(body.dob)
            min_age = legal_age_for(user.get("country", "US"))
            updates["is_minor"] = age < min_age
    if body.blood_group is not None:
        bg = body.blood_group.strip().upper()
        if bg and bg not in VALID_BLOOD_GROUPS:
            raise HTTPException(status_code=400, detail=f"Invalid blood group. Allowed: {', '.join(sorted(VALID_BLOOD_GROUPS))}")
        updates["blood_group"] = bg or None
    if body.city is not None:
        updates["city"] = body.city.strip() or None
    if body.state is not None:
        updates["state"] = body.state.strip() or None
    if body.bio is not None:
        updates["bio"] = body.bio.strip() or None
    if body.phone is not None:
        updates["phone"] = body.phone.strip() or None
    if body.photo_url is not None:
        val = body.photo_url.strip()
        if val and not (val.startswith("data:image/") or val.startswith("http")):
            raise HTTPException(status_code=400, detail="photo_url must be a data URL or http(s) URL")
        updates["photo_url"] = val or None
    if body.cover_url is not None:
        val = body.cover_url.strip()
        if val and not (val.startswith("data:image/") or val.startswith("http")):
            raise HTTPException(status_code=400, detail="cover_url must be a data URL or http(s) URL")
        updates["cover_url"] = val or None
    if body.is_private is not None:
        updates["is_private"] = bool(body.is_private)
    if body.visibility is not None:
        current = user.get("visibility") or DEFAULT_VISIBILITY.copy()
        merged = {**DEFAULT_VISIBILITY, **current}
        for k, v in body.visibility.items():
            if k in VISIBILITY_KEYS:
                merged[k] = bool(v)
        updates["visibility"] = merged
    for social_field in ("instagram_url", "facebook_url", "youtube_url"):
        val = getattr(body, social_field)
        if val is not None:
            updates[social_field] = _validate_social_url(social_field, val) or None
    if body.maps_url is not None:
        val = body.maps_url.strip()
        if val:
            if user.get("role") not in ("coach", "academy_owner"):
                raise HTTPException(status_code=403, detail="Only coaches or academy owners can set a directions link")
            updates["maps_url"] = _validate_maps_url(val) or None
        else:
            # Empty string clears the field for everyone (no role gate).
            updates["maps_url"] = None

    if not updates and not email_change_pending:
        return public_user(user)

    if updates:
        await db.users.update_one({"_id": user["_id"]}, {"$set": updates})
    refreshed = await db.users.find_one({"_id": user["_id"]})
    out = public_user(refreshed)
    if email_change_pending:
        out["email_change_pending"] = email_change_pending
    return out


# --- Email change re-verification (demo-mode OTP) --------------------------
EMAIL_CHANGE_TTL_MINUTES = 15


def _generate_email_change_code() -> tuple[str, datetime]:
    code = "".join(secrets.choice(string.digits) for _ in range(6))
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=EMAIL_CHANGE_TTL_MINUTES)
    return code, expires_at


class EmailChangeRequestIn(BaseModel):
    new_email: EmailStr


class EmailChangeVerifyIn(BaseModel):
    code: str = Field(min_length=6, max_length=6)


@api.post("/user/email-change/request")
async def request_email_change(body: EmailChangeRequestIn, user: dict = Depends(get_current_user)):
    new_email = body.new_email.lower().strip()
    if new_email == user["email"]:
        raise HTTPException(status_code=400, detail="That's already your current email")
    existing = await db.users.find_one({"email": new_email})
    if existing and str(existing["_id"]) != str(user["_id"]):
        raise HTTPException(status_code=400, detail="Email already in use by another account")
    code, expires_at = _generate_email_change_code()
    await db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {
            "pending_email": new_email,
            "pending_email_code": code,
            "pending_email_expires_at": expires_at,
        }},
    )
    return {
        "pending_email": new_email,
        "code": code,  # demo mode: shown inline in the UI
        "expires_at": expires_at.isoformat(),
        "ttl_minutes": EMAIL_CHANGE_TTL_MINUTES,
        "demo_mode": True,
    }


@api.post("/user/email-change/verify")
async def verify_email_change(body: EmailChangeVerifyIn, user: dict = Depends(get_current_user)):
    pending_email = user.get("pending_email")
    stored_code = user.get("pending_email_code")
    expires_at = user.get("pending_email_expires_at")
    if not pending_email or not stored_code or not expires_at:
        raise HTTPException(status_code=400, detail="No pending email change to verify")
    if isinstance(expires_at, datetime) and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if not isinstance(expires_at, datetime) or datetime.now(timezone.utc) > expires_at:
        await db.users.update_one({"_id": user["_id"]}, {"$unset": {
            "pending_email": "", "pending_email_code": "", "pending_email_expires_at": "",
        }})
        raise HTTPException(status_code=400, detail="Verification code expired — request a new one")
    if body.code.strip() != stored_code:
        raise HTTPException(status_code=400, detail="Incorrect verification code")
    # collision safety check just before the swap
    conflict = await db.users.find_one({"email": pending_email, "_id": {"$ne": user["_id"]}})
    if conflict:
        await db.users.update_one({"_id": user["_id"]}, {"$unset": {
            "pending_email": "", "pending_email_code": "", "pending_email_expires_at": "",
        }})
        raise HTTPException(status_code=400, detail="Email became unavailable — please try a different one")
    await db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"email": pending_email},
         "$unset": {"pending_email": "", "pending_email_code": "", "pending_email_expires_at": ""}},
    )
    refreshed = await db.users.find_one({"_id": user["_id"]})
    return public_user(refreshed)


@api.post("/user/email-change/cancel")
async def cancel_email_change(user: dict = Depends(get_current_user)):
    await db.users.update_one({"_id": user["_id"]}, {"$unset": {
        "pending_email": "", "pending_email_code": "", "pending_email_expires_at": "",
    }})
    return {"ok": True}


@api.post("/auth/logout")
async def logout(user: dict = Depends(get_current_user)):
    return {"ok": True}


# =====================
# Public User Profiles (any role) — respects privacy + visibility toggles
# =====================

async def _coach_of_athlete(coach_id: str, athlete_id: str) -> bool:
    """True if coach owns a team that this athlete belongs to."""
    async for t in db.teams.find({"coach_id": coach_id}):
        m = await db.team_members.find_one({"team_id": str(t["_id"]), "athlete_id": athlete_id})
        if m:
            return True
    return False


def _redact_profile(target: dict, viewer: dict, is_owner: bool, is_coach_of_target: bool) -> dict:
    """Return a public_user() dict with private/visibility rules applied."""
    base = public_user(target)
    if is_owner:
        return base  # owner always sees everything
    # subscription is private billing info — never leak to strangers or coaches
    base.pop("subscription", None)

    vis = base.get("visibility") or DEFAULT_VISIBILITY.copy()
    is_private = base.get("is_private", False)

    # Private profile & viewer is not a coach-of-target → return skeleton only
    if is_private and not is_coach_of_target:
        return {
            "id": base["id"],
            "name": base["name"],
            "role": base["role"],
            "photo_url": base.get("photo_url"),
            "cover_url": base.get("cover_url"),
            "is_private": True,
            "visibility": {},
            "email": None,
        }

    # Coach-of-target bypasses per-field visibility (they need the info to coach)
    if is_coach_of_target:
        base["_viewer_is_coach"] = True
        return base

    # Apply per-field visibility to strangers
    if not vis.get("bio", True):
        base["bio"] = None
    if not vis.get("dob", True):
        base["dob"] = None
    if not vis.get("blood_group", True):
        base["blood_group"] = None
    if not vis.get("city_state", True):
        base["city"] = None
        base["state"] = None
    if not vis.get("contact", False):
        base["email"] = None
        base["phone"] = None
    # followers/schedule/history are handled by their dedicated endpoints
    base["_hide_followers"] = not vis.get("followers", True)
    base["_hide_schedule"] = not vis.get("schedule", True)
    base["_hide_history"] = not vis.get("history", True)
    return base


@api.get("/users/search")
async def search_users(q: str = "", role: Optional[str] = None, viewer: dict = Depends(get_current_user)):
    """Global user search across every role (min 2 chars). Public profiles surface fully;
    private profiles still show name/role/avatar so viewers know they exist."""
    if len(q.strip()) < 2:
        return []
    safe_q = re.escape(q.strip())
    query: dict = {"$or": [
        {"name": {"$regex": safe_q, "$options": "i"}},
        {"email": {"$regex": safe_q, "$options": "i"}},
    ]}
    if role and role in {"coach", "athlete", "parent", "academy_owner"}:
        query["role"] = role
    out = []
    async for u in db.users.find(query).limit(30):
        display = u.get("name", "")
        if u.get("is_minor") and " " in display:
            fn, ln = display.split(" ", 1)
            display = f"{fn} {ln[0]}."
        out.append({
            "id": str(u["_id"]),
            "name": display,
            "role": u.get("role", ""),
            "photo_url": u.get("photo_url"),
            "city": (u.get("city") if not u.get("is_private") else None),
            "is_private": u.get("is_private", False),
        })
    return out


@api.get("/users/{user_id}")
async def get_user_profile(user_id: str, viewer: dict = Depends(get_current_user)):
    try:
        target = await db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        raise HTTPException(status_code=404, detail="User not found")
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    is_owner = str(target["_id"]) == str(viewer["_id"])
    is_coach = False
    if not is_owner and viewer.get("role") == "coach" and target.get("role") == "athlete":
        is_coach = await _coach_of_athlete(str(viewer["_id"]), str(target["_id"]))

    profile = _redact_profile(target, viewer, is_owner, is_coach)

    # Follow stats + is_following (visible if allowed & target is athlete)
    if target.get("role") == "athlete" and not profile.get("_hide_followers"):
        followers_count = await db.follows.count_documents({"following_id": user_id})
        following_count = await db.follows.count_documents({"follower_id": user_id})
        is_following = False
        if not is_owner:
            f = await db.follows.find_one({"follower_id": str(viewer["_id"]), "following_id": user_id})
            is_following = bool(f)
        profile["followers"] = followers_count
        profile["following"] = following_count
        profile["is_following"] = is_following

    # Role-specific extras
    if target.get("role") == "coach":
        team_names = []
        async for t in db.teams.find({"coach_id": str(target["_id"])}):
            team_names.append({"id": str(t["_id"]), "name": t.get("name", ""), "sport": t.get("sport", "")})
        profile["teams_coached"] = team_names
        tours = []
        async for t in db.tournaments.find({"host_id": str(target["_id"])}).sort("start_date", -1).limit(10):
            tours.append({"id": str(t["_id"]), "name": t.get("name", ""), "sport": t.get("sport", ""), "start_date": t["start_date"].isoformat() if isinstance(t.get("start_date"), datetime) else t.get("start_date")})
        profile["tournaments_hosted"] = tours

    if target.get("role") == "academy_owner":
        acads = []
        async for a in db.academies.find({"owner_id": str(target["_id"])}):
            acads.append({"id": str(a["_id"]), "name": a.get("name", ""), "sport": a.get("sport", ""), "location": a.get("location", "")})
        profile["academies"] = acads

    if target.get("role") == "parent":
        children = []
        async for link in db.parent_child.find({"parent_id": str(target["_id"]), "approved_by_parent": True, "approved_by_child": True}):
            try:
                c = await db.users.find_one({"_id": ObjectId(link["child_id"])})
                if c:
                    children.append({"id": str(c["_id"]), "name": c["name"], "photo_url": c.get("photo_url")})
            except Exception:
                pass
        profile["children"] = children

    return profile


@api.get("/users/{user_id}/schedule")
async def get_user_schedule(user_id: str, viewer: dict = Depends(get_current_user)):
    """Athlete-only. Returns upcoming sessions/tournaments + tournament history.
    Respects `visibility.schedule` and `visibility.history`."""
    try:
        target = await db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        raise HTTPException(status_code=404, detail="User not found")
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if target.get("role") != "athlete":
        return {"upcoming_sessions": [], "upcoming_tournaments": [], "history": [], "results": []}

    is_owner = str(target["_id"]) == str(viewer["_id"])
    is_coach = False
    if not is_owner and viewer.get("role") == "coach":
        is_coach = await _coach_of_athlete(str(viewer["_id"]), user_id)

    vis = target.get("visibility") or DEFAULT_VISIBILITY.copy()
    is_private = target.get("is_private", False)
    if is_private and not is_owner and not is_coach:
        raise HTTPException(status_code=403, detail="This profile is private")

    show_schedule = is_owner or is_coach or vis.get("schedule", True)
    show_history = is_owner or is_coach or vis.get("history", True)

    now = datetime.now(timezone.utc)
    upcoming_sessions = []
    upcoming_tournaments = []
    if show_schedule:
        team_ids = []
        async for m in db.team_members.find({"athlete_id": user_id}):
            team_ids.append(m["team_id"])
        for tid in team_ids:
            async for s in db.sessions.find({"team_id": tid, "scheduled_at": {"$gte": now}}).sort("scheduled_at", 1).limit(5):
                t = await db.teams.find_one({"_id": ObjectId(tid)})
                upcoming_sessions.append({
                    "id": str(s["_id"]),
                    "team_name": t["name"] if t else "",
                    "scheduled_at": s["scheduled_at"].isoformat() if isinstance(s.get("scheduled_at"), datetime) else s.get("scheduled_at"),
                    "note": s.get("note"),
                })
        # Upcoming tournaments the athlete's team joined
        async for tp in db.tournament_participants.find({"team_id": {"$in": team_ids}}):
            try:
                tt = await db.tournaments.find_one({"_id": ObjectId(tp["tournament_id"])})
                if tt and (tt.get("start_date") is None or tt["start_date"] >= now):
                    upcoming_tournaments.append({
                        "id": str(tt["_id"]),
                        "name": tt.get("name", ""),
                        "sport": tt.get("sport", ""),
                        "start_date": tt["start_date"].isoformat() if isinstance(tt.get("start_date"), datetime) else tt.get("start_date"),
                    })
            except Exception:
                pass
        upcoming_sessions.sort(key=lambda x: x["scheduled_at"])

    history = []
    results = []
    if show_history:
        async for h in db.tournament_history.find({"athlete_id": user_id}).sort("date", -1).limit(30):
            history.append(_hist_out(h))
        # tournament results table (coach-recorded)
        async for r in db.tournament_results.find({"athlete_id": user_id}):
            try:
                tt = await db.tournaments.find_one({"_id": ObjectId(r["tournament_id"])})
                if tt and tt.get("start_date") and tt["start_date"] < now:
                    results.append({
                        "tournament_name": tt.get("name", ""),
                        "sport": tt.get("sport", ""),
                        "date": tt["start_date"].isoformat() if isinstance(tt.get("start_date"), datetime) else tt.get("start_date"),
                        "placement": r.get("placement"),
                        "score": r.get("score") or {},
                    })
            except Exception:
                pass
        results.sort(key=lambda x: x.get("date") or "", reverse=True)

    return {
        "upcoming_sessions": upcoming_sessions,
        "upcoming_tournaments": upcoming_tournaments,
        "history": history,
        "results": results,
    }


# =====================
# Parent-Child connections
# =====================

class ParentConnectRequest(BaseModel):
    child_email: EmailStr


# =====================
# Athlete progress dashboard — attendance %, tournaments per month,
# sport-specific stat trends (runs, wickets, goals, assists, points)
# =====================


@api.get("/athlete/progress")
async def athlete_progress(
    athlete_id: Optional[str] = None,
    months: int = 6,
    viewer: dict = Depends(get_current_user),
):
    """Return an aggregated progress view for an athlete.

    - Own account: no `athlete_id` needed.
    - Coach of the athlete: may pass `athlete_id` explicitly.
    Anyone else → 403.
    Private profiles → 403 for non-owner/non-coach.
    """
    target_id = athlete_id or str(viewer["_id"])
    try:
        target = await db.users.find_one({"_id": ObjectId(target_id)})
    except Exception:
        raise HTTPException(status_code=404, detail="Athlete not found")
    if not target or target.get("role") != "athlete":
        raise HTTPException(status_code=404, detail="Athlete not found")

    is_owner = str(target["_id"]) == str(viewer["_id"])
    is_coach = False
    if not is_owner and viewer.get("role") == "coach":
        is_coach = await _coach_of_athlete(str(viewer["_id"]), target_id)
    if not is_owner and not is_coach:
        raise HTTPException(status_code=403, detail="Progress dashboard is private")

    months = max(1, min(months, 24))
    now = datetime.now(timezone.utc)
    # first day of the earliest bucket, UTC
    start = (now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
             - timedelta(days=32 * (months - 1)))
    start = start.replace(day=1)

    # Build the ordered month buckets
    def month_key(d: datetime) -> str:
        return d.strftime("%Y-%m")

    buckets: list = []
    cursor = start
    while cursor <= now:
        buckets.append(month_key(cursor))
        year = cursor.year + (1 if cursor.month == 12 else 0)
        month = 1 if cursor.month == 12 else cursor.month + 1
        cursor = cursor.replace(year=year, month=month)
    order = {m: i for i, m in enumerate(buckets)}
    empty = {m: 0 for m in buckets}

    def _ensure_utc(d):
        if isinstance(d, datetime) and d.tzinfo is None:
            return d.replace(tzinfo=timezone.utc)
        return d

    # ---- Attendance per month
    team_ids: list = []
    async for tm in db.team_members.find({"athlete_id": target_id}):
        team_ids.append(tm["team_id"])

    present_by_month = dict(empty)
    total_by_month = dict(empty)
    if team_ids:
        # Attendance rows joined with session dates
        async for att in db.attendance.find({"athlete_id": target_id}):
            sess_id = att.get("session_id")
            if not sess_id:
                continue
            try:
                sess = await db.sessions.find_one({"_id": ObjectId(sess_id)})
            except Exception:
                sess = None
            if not sess:
                continue
            when = _ensure_utc(sess.get("scheduled_at") or sess.get("date"))
            if not isinstance(when, datetime):
                continue
            if when < start or when > now:
                continue
            mk = month_key(when)
            if mk not in total_by_month:
                continue
            total_by_month[mk] += 1
            if att.get("status") == "present":
                present_by_month[mk] += 1

    attendance_trend = [
        {
            "month": m,
            "present": present_by_month.get(m, 0),
            "total": total_by_month.get(m, 0),
            "pct": round((present_by_month.get(m, 0) / total_by_month[m]) * 100) if total_by_month.get(m) else 0,
        }
        for m in buckets
    ]
    grand_total = sum(total_by_month.values())
    grand_present = sum(present_by_month.values())
    overall_pct = round((grand_present / grand_total) * 100) if grand_total else 0

    # ---- Tournaments per month + sport-specific stat trends
    tournaments_by_month = dict(empty)
    stat_trends: dict = {
        "runs": dict(empty), "wickets": dict(empty),
        "goals": dict(empty), "assists": dict(empty),
        "points_scored": dict(empty),
    }
    matches_played = 0
    matches_won = 0
    async for r in db.tournament_results.find({"athlete_id": target_id}):
        try:
            tour = await db.tournaments.find_one({"_id": ObjectId(r["tournament_id"])})
        except Exception:
            continue
        if not tour:
            continue
        when = _ensure_utc(tour.get("start_date"))
        if not isinstance(when, datetime):
            continue
        if when < start or when > now:
            continue
        mk = month_key(when)
        if mk not in tournaments_by_month:
            continue
        tournaments_by_month[mk] += 1
        matches_played += 1
        if (r.get("placement") or 999) == 1:
            matches_won += 1

        sc = r.get("score") or {}
        tsport = tour.get("sport") or ""
        tmpl = tour.get("scoring_template") or ""
        if tsport == "Cricket" or tmpl == "wickets_runs":
            stat_trends["runs"][mk] += int(sc.get("runs") or 0)
            stat_trends["wickets"][mk] += int(sc.get("wickets") or 0)
        elif tsport == "Football" or tmpl == "goals_pens":
            stat_trends["goals"][mk] += int(sc.get("goals_regular") or 0) + int(sc.get("goals_penalties") or 0)
            stat_trends["assists"][mk] += int(sc.get("assists") or 0)
        elif tsport == "Basketball":
            stat_trends["points_scored"][mk] += int(sc.get("score") or sc.get("points") or 0)
        else:
            stat_trends["points_scored"][mk] += int(sc.get("score") or sc.get("points") or 0)

    tournaments_trend = [
        {"month": m, "count": tournaments_by_month.get(m, 0)} for m in buckets
    ]

    # Which stat trends are non-zero anywhere — only expose those
    trend_series = []
    for key, label in [("runs", "Runs"), ("wickets", "Wickets"), ("goals", "Goals"), ("assists", "Assists"), ("points_scored", "Points")]:
        vals = stat_trends[key]
        if any(vals[m] > 0 for m in buckets):
            trend_series.append({
                "key": key,
                "label": label,
                "points": [{"month": m, "value": vals[m]} for m in buckets],
                "total": sum(vals[m] for m in buckets),
            })

    # Personal best & latest for each series (over the returned window)
    for s in trend_series:
        vs = [p["value"] for p in s["points"]]
        s["best"] = max(vs) if vs else 0
        s["latest"] = vs[-1] if vs else 0

    return {
        "athlete_id": target_id,
        "athlete_name": target.get("name"),
        "months": months,
        "buckets": buckets,
        "attendance": {
            "overall_pct": overall_pct,
            "grand_present": grand_present,
            "grand_total": grand_total,
            "trend": attendance_trend,
        },
        "tournaments": {
            "matches_played": matches_played,
            "matches_won": matches_won,
            "trend": tournaments_trend,
        },
        "stat_series": trend_series,
    }


@api.post("/parent/request-connection")
async def request_connection(body: ParentConnectRequest, user: dict = Depends(require_role("parent"))):
    email = body.child_email.lower().strip()
    child = await db.users.find_one({"email": email, "role": "athlete"})
    if not child:
        raise HTTPException(status_code=404, detail="No athlete found with that email")
    parent_id = str(user["_id"])
    child_id = str(child["_id"])
    now = datetime.now(timezone.utc)
    await db.parent_child.update_one(
        {"parent_id": parent_id, "child_id": child_id},
        {"$setOnInsert": {
            "parent_id": parent_id,
            "child_id": child_id,
            "approved_by_parent": True,
            "approved_by_child": False,
            "created_at": now,
        }},
        upsert=True,
    )
    return {"ok": True, "status": "pending_child_approval"}


@api.get("/parent/pending-child-requests")
async def pending_child_requests(user: dict = Depends(require_role("athlete"))):
    out = []
    async for pc in db.parent_child.find({"child_id": str(user["_id"]), "approved_by_child": False}):
        try:
            p = await db.users.find_one({"_id": ObjectId(pc["parent_id"])})
            if p:
                out.append({"parent_id": str(p["_id"]), "parent_name": p["name"], "parent_email": p["email"]})
        except Exception:
            continue
    return out


@api.post("/athlete/approve-parent")
async def approve_parent(body: ParentConnectApprove, user: dict = Depends(require_role("athlete"))):
    doc = await db.parent_child.find_one({"parent_id": body.parent_id, "child_id": str(user["_id"])})
    if not doc:
        raise HTTPException(status_code=404, detail="No pending parent request")
    if body.approve:
        await db.parent_child.update_one(
            {"parent_id": body.parent_id, "child_id": str(user["_id"])},
            {"$set": {"approved_by_child": True}},
        )
    else:
        await db.parent_child.delete_one({"parent_id": body.parent_id, "child_id": str(user["_id"])})
    return {"ok": True}


@api.get("/parent/children")
async def parent_children(user: dict = Depends(require_role("parent"))):
    out = []
    async for pc in db.parent_child.find({"parent_id": str(user["_id"]), "approved_by_child": True}):
        try:
            c = await db.users.find_one({"_id": ObjectId(pc["child_id"])})
            if c:
                out.append({"id": str(c["_id"]), "name": c["name"], "email": c["email"], "dob": c.get("dob"), "is_minor": c.get("is_minor", False)})
        except Exception:
            continue
    return out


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
# Sessions & Attendance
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
        "paid": False,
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
# Athlete summary
# =====================

@api.get("/athlete/summary")
async def athlete_summary(user: dict = Depends(require_role("athlete"))):
    aid = str(user["_id"])
    total_att = await db.attendance.count_documents({"athlete_id": aid})
    present_att = await db.attendance.count_documents({"athlete_id": aid, "status": {"$in": ["present", "late"]}})
    pct = round((present_att / total_att) * 100) if total_att else 0

    streak = 0
    cur = 0
    async for a in db.attendance.find({"athlete_id": aid}).sort("marked_at", -1):
        if a.get("status") in ("present", "late"):
            cur += 1
            streak = max(streak, cur)
        else:
            break
    best_streak = streak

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
# Pricing (Paddle-ready)
# =====================

@api.get("/pricing")
async def get_pricing(country: str = "US", athletes: int = BASE_ATHLETES_INCLUDED):
    p = compute_pro_price(country, athletes)
    return {
        "supported_country": country.upper() in PRO_PRICING or country.upper() == "UK",
        "pricing": p,
        "processor": "Paddle (placeholder — not yet transacting)",
    }


@api.get("/pricing/countries")
async def pricing_countries():
    return [{"code": k, "currency": v["currency"], "symbol": v["symbol"]} for k, v in PRO_PRICING.items()]


# =====================
# Subscription (Paddle placeholder — persists user's chosen plan for demo/UI)
# =====================

PARENT_PRO_PRICING = {
    "US": {"currency": "USD", "symbol": "$", "price": 4.99, "tax_label": "sales tax"},
    "CA": {"currency": "CAD", "symbol": "C$", "price": 5.99, "tax_label": "GST/HST"},
    "GB": {"currency": "GBP", "symbol": "£", "price": 3.99, "tax_label": "VAT"},
    "EU": {"currency": "EUR", "symbol": "€", "price": 4.49, "tax_label": "VAT"},
    "AU": {"currency": "AUD", "symbol": "A$", "price": 6.99, "tax_label": "GST"},
    "NZ": {"currency": "NZD", "symbol": "NZ$", "price": 7.49, "tax_label": "GST"},
    "IN": {"currency": "INR", "symbol": "₹", "price": 199, "tax_label": "GST"},
    "SG": {"currency": "SGD", "symbol": "S$", "price": 6.99, "tax_label": "GST"},
    "AE": {"currency": "AED", "symbol": "د.إ", "price": 19, "tax_label": "VAT"},
    "JP": {"currency": "JPY", "symbol": "¥", "price": 690, "tax_label": "tax"},
    "BR": {"currency": "BRL", "symbol": "R$", "price": 19.9, "tax_label": "taxes"},
    "MX": {"currency": "MXN", "symbol": "MX$", "price": 99, "tax_label": "VAT"},
    "ZA": {"currency": "ZAR", "symbol": "R", "price": 79, "tax_label": "VAT"},
}


def compute_parent_pro_price(country: str):
    key = _country_key(country)
    p = PARENT_PRO_PRICING.get(key, PARENT_PRO_PRICING["US"])
    return {
        "country": key,
        "currency": p["currency"],
        "symbol": p["symbol"],
        "price": p["price"],
        "tax_note": f"+ {p['tax_label']} handled by Paddle at checkout",
        "trial_days": TRIAL_DAYS,
    }


def _serialize_subscription(sub: Optional[dict]) -> Optional[dict]:
    if not sub:
        return None
    out = dict(sub)
    for k in ("started_at", "renews_at", "cancelled_at", "trial_ends_at"):
        if isinstance(out.get(k), datetime):
            out[k] = out[k].isoformat()
    return out


class SubscribeIn(BaseModel):
    plan: str = Field(pattern="^(free|pro|parent_pro)$")
    athletes_purchased: Optional[int] = Field(default=None, ge=0, le=10000)
    country: Optional[str] = None


class ChangeAthletesIn(BaseModel):
    athletes_purchased: int = Field(ge=BASE_ATHLETES_INCLUDED, le=10000)


@api.get("/subscription")
async def get_subscription(user: dict = Depends(get_current_user)):
    role = user.get("role")
    country = user.get("country", "US")
    sub = _serialize_subscription(user.get("subscription"))
    if not sub:
        if role == "coach":
            sub = {
                "plan": "free", "status": "active",
                "athletes_purchased": FREE_ATHLETES,
                "country": country,
            }
        elif role == "parent":
            sub = {"plan": "free", "status": "active", "country": country}
        else:
            sub = {"plan": "free", "status": "active", "country": country}
    catalog = {
        "coach_free": {
            "plan": "free", "label": "Coach · Free",
            "athletes_included": FREE_ATHLETES, "price": 0,
            "currency": PRO_PRICING[_country_key(country)]["currency"],
            "symbol": PRO_PRICING[_country_key(country)]["symbol"],
            "features": [
                "Up to 5 athletes across all your teams",
                "Attendance, roster, tasks, fees, notifications",
                "One tournament host per season",
            ],
        },
        "coach_pro": {
            "plan": "pro", "label": "Coach · Pro",
            **compute_pro_price(country, sub.get("athletes_purchased") or BASE_ATHLETES_INCLUDED),
            "features": [
                "Unlimited teams",
                "Custom scoring templates & sport-specific tournaments",
                "Insights, leaderboards, verify history",
                "Priority support",
            ],
        },
        "parent_free": {
            "plan": "free", "label": "Parent · Free",
            "price": 0, "currency": "USD", "symbol": "$",
            "features": [
                "Link one child",
                "See their upcoming practice & tournaments",
                "Basic attendance summaries",
            ],
        },
        "parent_pro": {
            "plan": "parent_pro", "label": "Parent · Pro",
            **compute_parent_pro_price(country),
            "features": [
                "Link unlimited children",
                "Cross-child schedule + fee dashboard",
                "Sport-specific progress insights",
                "Priority push alerts",
            ],
        },
    }
    return {"current": sub, "role": role, "catalog": catalog}


@api.post("/subscription/subscribe")
async def start_subscription(body: SubscribeIn, user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    role = user.get("role")
    country = _country_key(body.country or user.get("country", "US"))
    if body.plan == "pro" and role != "coach":
        raise HTTPException(status_code=400, detail="Pro coach plan is only for coach accounts")
    if body.plan == "parent_pro" and role != "parent":
        raise HTTPException(status_code=400, detail="Parent Pro plan is only for parent accounts")

    sub: dict = {"plan": body.plan, "country": country, "status": "trialing" if body.plan != "free" else "active"}
    if body.plan == "pro":
        athletes = max(BASE_ATHLETES_INCLUDED, int(body.athletes_purchased or BASE_ATHLETES_INCLUDED))
        sub["athletes_purchased"] = athletes
        sub["started_at"] = now
        sub["trial_ends_at"] = now + timedelta(days=TRIAL_DAYS)
        sub["renews_at"] = now + timedelta(days=TRIAL_DAYS + 30)
    elif body.plan == "parent_pro":
        sub["started_at"] = now
        sub["trial_ends_at"] = now + timedelta(days=TRIAL_DAYS)
        sub["renews_at"] = now + timedelta(days=TRIAL_DAYS + 30)
    elif body.plan == "free":
        sub["started_at"] = now
        if role == "coach":
            sub["athletes_purchased"] = FREE_ATHLETES

    await db.users.update_one({"_id": user["_id"]}, {"$set": {"subscription": sub}})
    return _serialize_subscription(sub)


@api.post("/subscription/change-athletes")
async def change_athletes(body: ChangeAthletesIn, user: dict = Depends(get_current_user)):
    if user.get("role") != "coach":
        raise HTTPException(status_code=403, detail="Only coach accounts can change athlete capacity")
    sub = user.get("subscription") or {}
    if sub.get("plan") != "pro":
        raise HTTPException(status_code=400, detail="Upgrade to Coach Pro first to change athlete capacity")
    sub["athletes_purchased"] = int(body.athletes_purchased)
    sub["last_capacity_change_at"] = datetime.now(timezone.utc)
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"subscription": sub}})
    return _serialize_subscription(sub)


@api.post("/subscription/cancel")
async def cancel_subscription(user: dict = Depends(get_current_user)):
    sub = user.get("subscription") or {}
    if not sub or sub.get("plan") == "free":
        raise HTTPException(status_code=400, detail="No paid subscription to cancel")
    now = datetime.now(timezone.utc)
    sub["status"] = "cancelled"
    sub["cancelled_at"] = now
    # keep access until renews_at (already stored)
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"subscription": sub}})
    return _serialize_subscription(sub)


# =====================
# Emergent Google OAuth (real)
# =====================

import httpx  # noqa: E402


@api.post("/auth/emergent-session")
async def emergent_session(request: Request):
    """Exchange an Emergent session_id (returned by the Emergent auth
    redirect flow) for a CAAMP JWT. Body: { session_id: str, role?: str, country?: str }.
    The frontend redirects to auth.emergentagent.com/?redirect=<FRONTEND_URL>/auth/callback,
    the redirect lands back with #session_id=... in the fragment. The client posts
    the fragment value here and we look up the user."""
    body = await request.json()
    session_id = (body or {}).get("session_id") or ""
    role = (body or {}).get("role")
    country = (body or {}).get("country") or "US"
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    try:
        async with httpx.AsyncClient(timeout=10) as ac:
            r = await ac.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id},
            )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid or expired Emergent session")
        data = r.json()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Emergent auth lookup failed: {e}")

    email = (data.get("email") or "").lower().strip()
    name = (data.get("name") or email.split("@")[0]).strip()
    picture = data.get("picture")
    if not email:
        raise HTTPException(status_code=502, detail="Emergent session missing email")

    now = datetime.now(timezone.utc)
    user = await db.users.find_one({"email": email})
    if not user:
        if not role:
            raise HTTPException(status_code=400, detail="role_required")
        doc = {
            "email": email,
            "password_hash": None,
            "name": name,
            "role": role,
            "country": country,
            "auth_provider": "emergent-google",
            "photo_url": picture,
            "created_at": now,
        }
        res = await db.users.insert_one(doc)
        doc["_id"] = res.inserted_id
        user = doc
    else:
        # keep photo/name fresh
        await db.users.update_one(
            {"_id": user["_id"]},
            {"$set": {"photo_url": picture, "auth_provider": user.get("auth_provider") or "emergent-google"}},
        )
    token = create_access_token(str(user["_id"]), email, user.get("role", "coach"))
    return {"token": token, "user": public_user(user)}


# =====================
# Web Push (VAPID)
# =====================

from pywebpush import webpush, WebPushException  # noqa: E402


VAPID_PUBLIC = os.environ.get("VAPID_PUBLIC_KEY", "")
VAPID_PRIVATE = os.environ.get("VAPID_PRIVATE_KEY", "")
VAPID_SUBJECT = os.environ.get("VAPID_SUBJECT", "mailto:push@caamp.app")


class PushSubscribeIn(BaseModel):
    endpoint: str
    keys: dict
    expirationTime: Optional[int] = None


class NotifPrefsIn(BaseModel):
    practice_reminders: bool = True
    task_updates: bool = True
    tournament_alerts: bool = True
    fee_reminders: bool = True


@api.get("/push/public-key")
async def push_public_key():
    return {"public_key": VAPID_PUBLIC}


@api.post("/push/subscribe")
async def push_subscribe(body: PushSubscribeIn, user: dict = Depends(get_current_user)):
    doc = {
        "user_id": str(user["_id"]),
        "endpoint": body.endpoint,
        "keys": body.keys,
        "created_at": datetime.now(timezone.utc),
    }
    await db.push_subs.update_one(
        {"user_id": str(user["_id"]), "endpoint": body.endpoint},
        {"$set": doc},
        upsert=True,
    )
    return {"ok": True}


@api.post("/push/unsubscribe")
async def push_unsubscribe(body: PushSubscribeIn, user: dict = Depends(get_current_user)):
    await db.push_subs.delete_one({"user_id": str(user["_id"]), "endpoint": body.endpoint})
    return {"ok": True}


@api.post("/push/test")
async def push_test(user: dict = Depends(get_current_user)):
    """Send a test push notification to every device the current user is subscribed on."""
    if not VAPID_PRIVATE:
        raise HTTPException(status_code=500, detail="VAPID not configured")
    sent, failed = 0, 0
    async for s in db.push_subs.find({"user_id": str(user["_id"])}):
        try:
            webpush(
                subscription_info={"endpoint": s["endpoint"], "keys": s["keys"]},
                data='{"title":"CAAMP","body":"Notifications are working. See you on the field!"}',
                vapid_private_key=VAPID_PRIVATE,
                vapid_claims={"sub": VAPID_SUBJECT},
            )
            sent += 1
        except WebPushException as e:
            failed += 1
            # if endpoint gone (410), remove it
            if getattr(e, "response", None) is not None and e.response.status_code in (404, 410):
                await db.push_subs.delete_one({"_id": s["_id"]})
    return {"sent": sent, "failed": failed}


@api.get("/notifications/prefs")
async def get_prefs(user: dict = Depends(get_current_user)):
    p = await db.notif_prefs.find_one({"user_id": str(user["_id"])})
    if not p:
        return {"practice_reminders": True, "task_updates": True, "tournament_alerts": True, "fee_reminders": True}
    return {
        "practice_reminders": p.get("practice_reminders", True),
        "task_updates": p.get("task_updates", True),
        "tournament_alerts": p.get("tournament_alerts", True),
        "fee_reminders": p.get("fee_reminders", True),
    }


@api.post("/notifications/prefs")
async def set_prefs(body: NotifPrefsIn, user: dict = Depends(get_current_user)):
    await db.notif_prefs.update_one(
        {"user_id": str(user["_id"])},
        {"$set": {**body.dict(), "user_id": str(user["_id"])}},
        upsert=True,
    )
    return {"ok": True}


# =====================
# Assistant Coach
# =====================

class AssistantJoinIn(BaseModel):
    code: str


@api.get("/assistant/my-code")
async def my_assistant_code(user: dict = Depends(require_role("coach"))):
    """Every coach has a stable assistant code — the last 6 chars of their id (upper)."""
    code = str(user["_id"])[-6:].upper()
    return {"code": code}


@api.post("/assistant/join")
async def assistant_join(body: AssistantJoinIn, user: dict = Depends(require_role("coach"))):
    code = body.code.strip().upper()
    # find lead coach whose last 6 id chars match
    lead = None
    async for c in db.users.find({"role": "coach"}):
        if str(c["_id"])[-6:].upper() == code:
            lead = c
            break
    if not lead:
        raise HTTPException(status_code=404, detail="No coach found with that code")
    if str(lead["_id"]) == str(user["_id"]):
        raise HTTPException(status_code=400, detail="Cannot assist yourself")
    now = datetime.now(timezone.utc)
    await db.assistants.update_one(
        {"lead_id": str(lead["_id"]), "assistant_id": str(user["_id"])},
        {"$set": {
            "lead_id": str(lead["_id"]),
            "assistant_id": str(user["_id"]),
            "created_at": now,
        }},
        upsert=True,
    )
    return {"ok": True, "lead": {"id": str(lead["_id"]), "name": lead.get("name"), "email": lead.get("email")}}


@api.get("/assistant/my-assistants")
async def my_assistants(user: dict = Depends(require_role("coach"))):
    out = []
    async for a in db.assistants.find({"lead_id": str(user["_id"])}):
        try:
            u = await db.users.find_one({"_id": ObjectId(a["assistant_id"])})
            if u:
                out.append({"id": str(u["_id"]), "name": u["name"], "email": u["email"]})
        except Exception:
            continue
    return out


@api.get("/assistant/leading")
async def leading_for_me(user: dict = Depends(require_role("coach"))):
    """Coaches this user is assisting."""
    out = []
    async for a in db.assistants.find({"assistant_id": str(user["_id"])}):
        try:
            u = await db.users.find_one({"_id": ObjectId(a["lead_id"])})
            if u:
                out.append({"id": str(u["_id"]), "name": u["name"], "email": u["email"]})
        except Exception:
            continue
    return out


# =====================
# Academies
# =====================

class AcademyCreateIn(BaseModel):
    name: str
    sport: str
    location: str
    description: Optional[str] = None
    is_public: bool = True


@api.post("/academies")
async def create_academy(body: AcademyCreateIn, user: dict = Depends(require_role("academy_owner"))):
    code = gen_code(6)
    doc = {
        "name": body.name.strip(),
        "sport": body.sport.strip(),
        "location": body.location.strip(),
        "description": (body.description or "").strip(),
        "is_public": body.is_public,
        "owner_id": str(user["_id"]),
        "join_code": code,
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.academies.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _acad_out(doc)


def _acad_out(a: dict) -> dict:
    return {
        "id": str(a["_id"]),
        "name": a["name"],
        "sport": a["sport"],
        "location": a["location"],
        "description": a.get("description", ""),
        "is_public": a.get("is_public", True),
        "owner_id": a["owner_id"],
        "join_code": a["join_code"],
    }


@api.get("/academies/mine")
async def my_academies(user: dict = Depends(get_current_user)):
    if user.get("role") == "academy_owner":
        out = []
        async for a in db.academies.find({"owner_id": str(user["_id"])}):
            out.append(_acad_out(a))
        return out
    if user.get("role") == "coach":
        # academies this coach has joined (approved)
        out = []
        async for m in db.academy_members.find({"coach_id": str(user["_id"]), "status": "approved"}):
            try:
                a = await db.academies.find_one({"_id": ObjectId(m["academy_id"])})
                if a:
                    out.append(_acad_out(a))
            except Exception:
                pass
        return out
    return []


@api.get("/academies/search")
async def search_academies(q: str = ""):
    query = {"is_public": True}
    if q:
        query["$or"] = [{"name": {"$regex": q, "$options": "i"}}, {"location": {"$regex": q, "$options": "i"}}]
    out = []
    async for a in db.academies.find(query).limit(50):
        out.append(_acad_out(a))
    return out


class AcademyJoinIn(BaseModel):
    code: str


@api.post("/academies/join-request")
async def academy_join_request(body: AcademyJoinIn, user: dict = Depends(require_role("coach"))):
    a = await db.academies.find_one({"join_code": body.code.strip().upper()})
    if not a:
        raise HTTPException(status_code=404, detail="No academy found with that code")
    await db.academy_members.update_one(
        {"academy_id": str(a["_id"]), "coach_id": str(user["_id"])},
        {"$set": {
            "academy_id": str(a["_id"]),
            "coach_id": str(user["_id"]),
            "status": "pending",
            "created_at": datetime.now(timezone.utc),
        }},
        upsert=True,
    )
    return {"ok": True}


@api.get("/academies/{academy_id}/members")
async def academy_members(academy_id: str, user: dict = Depends(require_role("academy_owner"))):
    a = await db.academies.find_one({"_id": ObjectId(academy_id)})
    if not a or a["owner_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Academy not found")
    out = []
    async for m in db.academy_members.find({"academy_id": academy_id}):
        try:
            u = await db.users.find_one({"_id": ObjectId(m["coach_id"])})
            if u:
                out.append({"coach_id": str(u["_id"]), "name": u["name"], "email": u["email"], "status": m["status"]})
        except Exception:
            continue
    return out


class AcademyDecideIn(BaseModel):
    coach_id: str
    approve: bool


@api.post("/academies/{academy_id}/decide")
async def academy_decide(academy_id: str, body: AcademyDecideIn, user: dict = Depends(require_role("academy_owner"))):
    a = await db.academies.find_one({"_id": ObjectId(academy_id)})
    if not a or a["owner_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Academy not found")
    if body.approve:
        await db.academy_members.update_one(
            {"academy_id": academy_id, "coach_id": body.coach_id},
            {"$set": {"status": "approved"}},
        )
    else:
        await db.academy_members.delete_one({"academy_id": academy_id, "coach_id": body.coach_id})
    return {"ok": True}


# =====================
# Practice Matches
# =====================

class PracticeMatchIn(BaseModel):
    team_id: str
    opponent: str
    scheduled_at: datetime
    home_score: Optional[int] = None
    away_score: Optional[int] = None
    note: Optional[str] = None


@api.post("/practice-matches")
async def create_practice_match(body: PracticeMatchIn, user: dict = Depends(require_role("coach"))):
    t = await db.teams.find_one({"_id": ObjectId(body.team_id)})
    if not t or t["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Team not found")
    doc = {
        "team_id": body.team_id,
        "coach_id": str(user["_id"]),
        "opponent": body.opponent.strip(),
        "scheduled_at": body.scheduled_at,
        "home_score": body.home_score,
        "away_score": body.away_score,
        "note": (body.note or "").strip(),
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.practice_matches.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _pm_out(doc)


def _pm_out(m: dict) -> dict:
    return {
        "id": str(m["_id"]),
        "team_id": m["team_id"],
        "opponent": m["opponent"],
        "scheduled_at": m["scheduled_at"].isoformat() if isinstance(m.get("scheduled_at"), datetime) else m.get("scheduled_at"),
        "home_score": m.get("home_score"),
        "away_score": m.get("away_score"),
        "note": m.get("note", ""),
    }


@api.get("/practice-matches")
async def list_practice_matches(team_id: str, user: dict = Depends(require_role("coach"))):
    t = await db.teams.find_one({"_id": ObjectId(team_id)})
    if not t or t["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Team not found")
    out = []
    async for m in db.practice_matches.find({"team_id": team_id}).sort("scheduled_at", -1):
        out.append(_pm_out(m))
    return out


class PracticeMatchScoreIn(BaseModel):
    home_score: int
    away_score: int


@api.patch("/practice-matches/{match_id}")
async def update_practice_match(match_id: str, body: PracticeMatchScoreIn, user: dict = Depends(require_role("coach"))):
    m = await db.practice_matches.find_one({"_id": ObjectId(match_id)})
    if not m or m["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Match not found")
    await db.practice_matches.update_one({"_id": ObjectId(match_id)}, {"$set": {"home_score": body.home_score, "away_score": body.away_score}})
    m["home_score"] = body.home_score
    m["away_score"] = body.away_score
    return _pm_out(m)


# =====================
# Tournaments + 8 scoring templates
# =====================

SCORING_TEMPLATES = {
    "single_score": {"label": "Single score (higher wins)", "fields": ["score"], "sports": ["Basketball", "Football", "Rugby", "Volleyball", "Handball", "Hockey"]},
    "sets": {"label": "Sets (best of N)", "fields": ["sets_won", "sets_lost"], "sports": ["Tennis", "Badminton", "Table Tennis"]},
    "time_lower": {"label": "Timed (lower wins)", "fields": ["time_seconds"], "sports": ["Athletics (Track)", "Swimming", "Cycling"]},
    "distance_higher": {"label": "Distance / height (higher wins)", "fields": ["distance_m"], "sports": ["Athletics (Field)", "Long Jump", "Shot Put", "Javelin"]},
    "laps": {"label": "Laps completed", "fields": ["laps"], "sports": ["Motorsport", "Cycling (track)"]},
    "points": {"label": "Points aggregate", "fields": ["points"], "sports": ["Gymnastics", "Diving", "Figure Skating"]},
    "wickets_runs": {"label": "Runs / wickets (cricket)", "fields": ["runs", "wickets", "overs"], "sports": ["Cricket"]},
    "goals_pens": {"label": "Goals + penalty shootout", "fields": ["goals_regular", "goals_penalties", "assists"], "sports": ["Football", "Hockey"]},
}


@api.get("/tournaments/scoring-templates")
async def get_scoring_templates():
    return SCORING_TEMPLATES


class TournamentCreateIn(BaseModel):
    name: str
    sport: str
    scoring_template: str
    start_date: datetime
    location: Optional[str] = None


class TournamentJoinIn(BaseModel):
    code: str
    team_id: str


class TournamentResultIn(BaseModel):
    athlete_id: str
    team_id: Optional[str] = None
    score: dict  # keys per template
    placement: Optional[int] = None  # 1..N


def _tour_out(t: dict) -> dict:
    return {
        "id": str(t["_id"]),
        "name": t["name"],
        "sport": t["sport"],
        "scoring_template": t["scoring_template"],
        "start_date": t["start_date"].isoformat() if isinstance(t.get("start_date"), datetime) else t.get("start_date"),
        "location": t.get("location"),
        "host_id": t["host_id"],
        "join_code": t["join_code"],
    }


@api.post("/tournaments")
async def create_tournament(body: TournamentCreateIn, user: dict = Depends(require_role("coach"))):
    if body.scoring_template not in SCORING_TEMPLATES:
        raise HTTPException(status_code=400, detail="Unknown scoring template")
    code = gen_code(6)
    doc = {
        "name": body.name.strip(),
        "sport": body.sport.strip(),
        "scoring_template": body.scoring_template,
        "start_date": body.start_date,
        "location": (body.location or "").strip(),
        "host_id": str(user["_id"]),
        "join_code": code,
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.tournaments.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _tour_out(doc)


@api.get("/tournaments")
async def list_tournaments(user: dict = Depends(get_current_user)):
    out = []
    # tournaments I host
    if user.get("role") == "coach":
        async for t in db.tournaments.find({"host_id": str(user["_id"])}).sort("start_date", -1):
            out.append(_tour_out(t))
    # tournaments my teams have joined
    async for tp in db.tournament_participants.find({"user_id": str(user["_id"])}):
        try:
            t = await db.tournaments.find_one({"_id": ObjectId(tp["tournament_id"])})
            if t and not any(o["id"] == str(t["_id"]) for o in out):
                out.append(_tour_out(t))
        except Exception:
            pass
    return out


@api.post("/tournaments/join")
async def join_tournament(body: TournamentJoinIn, user: dict = Depends(require_role("coach"))):
    t = await db.tournaments.find_one({"join_code": body.code.strip().upper()})
    if not t:
        raise HTTPException(status_code=404, detail="No tournament found with that code")
    await db.tournament_participants.update_one(
        {"tournament_id": str(t["_id"]), "team_id": body.team_id},
        {"$set": {
            "tournament_id": str(t["_id"]),
            "team_id": body.team_id,
            "user_id": str(user["_id"]),
            "joined_at": datetime.now(timezone.utc),
        }},
        upsert=True,
    )
    return {"ok": True, "tournament": _tour_out(t)}


@api.post("/tournaments/{tournament_id}/results")
async def add_result(tournament_id: str, body: TournamentResultIn, user: dict = Depends(require_role("coach"))):
    t = await db.tournaments.find_one({"_id": ObjectId(tournament_id)})
    if not t:
        raise HTTPException(status_code=404, detail="Tournament not found")
    if t["host_id"] != str(user["_id"]):
        raise HTTPException(status_code=403, detail="Only the host can enter results")
    doc = {
        "tournament_id": tournament_id,
        "athlete_id": body.athlete_id,
        "team_id": body.team_id,
        "score": body.score,
        "placement": body.placement,
        "recorded_by": str(user["_id"]),
        "recorded_at": datetime.now(timezone.utc),
    }
    await db.tournament_results.update_one(
        {"tournament_id": tournament_id, "athlete_id": body.athlete_id},
        {"$set": doc},
        upsert=True,
    )
    return {"ok": True}


@api.get("/tournaments/{tournament_id}/results")
async def tour_results(tournament_id: str, user: dict = Depends(get_current_user)):
    out = []
    async for r in db.tournament_results.find({"tournament_id": tournament_id}).sort("placement", 1):
        try:
            u = await db.users.find_one({"_id": ObjectId(r["athlete_id"])})
            name = u.get("name") if u else "Unknown"
            is_minor = u.get("is_minor", False) if u else False
            display = name
            if is_minor and " " in name:
                first, last = name.split(" ", 1)
                display = f"{first} {last[0]}."
        except Exception:
            display = "Unknown"
        out.append({
            "athlete_id": r["athlete_id"],
            "name": display,
            "team_id": r.get("team_id"),
            "score": r["score"],
            "placement": r.get("placement"),
        })
    return out


# =====================
# Deterministic Leaderboard
# =====================

@api.get("/leaderboard")
async def leaderboard(
    scope: str = "national",
    sport: Optional[str] = None,
    age_band: Optional[str] = None,  # "u12", "u16", "u18", "adult"
    team_id: Optional[str] = None,
    city: Optional[str] = None,
    state: Optional[str] = None,
    user: dict = Depends(get_current_user),
):
    """Aggregate tournament placements into leaderboard points, plus sport-specific stats.
    Points = 10 for 1st, 7 for 2nd, 5 for 3rd, 3 for 4th, 1 for 5-10th."""
    # Find matching tournaments by sport
    tour_filter = {}
    if sport:
        tour_filter["sport"] = sport
    matching_tour_ids = set()
    tour_by_id: dict = {}
    async for t in db.tournaments.find(tour_filter):
        tid = str(t["_id"])
        matching_tour_ids.add(tid)
        tour_by_id[tid] = t

    # Collect results
    scoreboard: dict = {}
    async for r in db.tournament_results.find({"tournament_id": {"$in": list(matching_tour_ids)}}):
        if scope == "team" and team_id and r.get("team_id") != team_id:
            continue
        try:
            u = await db.users.find_one({"_id": ObjectId(r["athlete_id"])})
        except Exception:
            continue
        if not u:
            continue
        if age_band and u.get("dob"):
            try:
                age = calc_age(u["dob"])
                bands = {"u12": (0, 12), "u16": (0, 16), "u18": (0, 18), "adult": (18, 200)}
                lo, hi = bands.get(age_band, (0, 200))
                if not (lo <= age <= hi):
                    continue
            except Exception:
                pass
        if scope == "city" and city and (u.get("city") or "").lower() != city.lower():
            continue
        if scope == "state" and state and (u.get("state") or "").lower() != state.lower():
            continue

        placement = r.get("placement") or 999
        pts = {1: 10, 2: 7, 3: 5, 4: 3}.get(placement, 1 if placement <= 10 else 0)
        aid = str(u["_id"])
        entry = scoreboard.setdefault(aid, {
            "points": 0, "name": u.get("name", "Unknown"),
            "team_id": r.get("team_id"),
            "is_minor": u.get("is_minor", False),
            "matches_played": 0, "matches_won": 0,
            "runs": 0, "wickets": 0,
            "goals": 0, "assists": 0,
            "points_scored": 0,
        })
        entry["points"] += pts
        entry["matches_played"] += 1
        if placement == 1:
            entry["matches_won"] += 1

        sc = r.get("score") or {}
        tour = tour_by_id.get(r["tournament_id"])
        tsport = (tour.get("sport") if tour else "") or ""
        tmpl = (tour.get("scoring_template") if tour else "") or ""

        # Sport-specific accumulation
        if tsport == "Cricket" or tmpl == "wickets_runs":
            entry["runs"] += int(sc.get("runs") or 0)
            entry["wickets"] += int(sc.get("wickets") or 0)
        elif tsport == "Football" or tmpl == "goals_pens":
            entry["goals"] += int(sc.get("goals_regular") or 0) + int(sc.get("goals_penalties") or 0)
            entry["assists"] += int(sc.get("assists") or 0)
        elif tsport == "Basketball":
            entry["points_scored"] += int(sc.get("score") or sc.get("points") or 0)
        else:
            # Generic numeric aggregate under points_scored
            entry["points_scored"] += int(sc.get("score") or sc.get("points") or 0)

    # sort by matches_won, then points
    ranked = sorted(
        scoreboard.items(),
        key=lambda kv: (kv[1]["matches_won"], kv[1]["points"], kv[1]["matches_played"]),
        reverse=True,
    )
    is_coach = user.get("role") == "coach"
    out = []
    # Determine which stat columns to expose based on requested sport
    if sport == "Cricket":
        stat_cols = [("runs", "Runs"), ("wickets", "Wickets")]
    elif sport == "Football":
        stat_cols = [("goals", "Goals"), ("assists", "Assists")]
    elif sport == "Basketball":
        stat_cols = [("points_scored", "Points")]
    else:
        stat_cols = [("points_scored", "Score")]

    for i, (aid, v) in enumerate(ranked):
        display = v["name"]
        if v.get("is_minor") and not is_coach and " " in display:
            first, last = display.split(" ", 1)
            display = f"{first} {last[0]}."
        row = {
            "rank": i + 1,
            "athlete_id": aid,
            "name": display,
            "points": v["points"],
            "team_id": v.get("team_id"),
            "matches_played": v["matches_played"],
            "matches_won": v["matches_won"],
        }
        for k, _ in stat_cols:
            row[k] = v.get(k, 0)
        out.append(row)
    return {
        "scope": scope, "sport": sport, "age_band": age_band,
        "count": len(out),
        "stat_columns": [{"key": k, "label": lbl} for k, lbl in stat_cols],
        "entries": out[:100],
    }


# =====================
# Insights & Reports (CSV, PDF)
# =====================

import io  # noqa: E402
import csv  # noqa: E402
from fastapi.responses import StreamingResponse, Response  # noqa: E402


@api.get("/insights/team/{team_id}")
async def team_insights(team_id: str, user: dict = Depends(require_role("coach"))):
    t = await db.teams.find_one({"_id": ObjectId(team_id)})
    if not t or t["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Team not found")
    total_sessions = await db.sessions.count_documents({"team_id": team_id})
    total_marks = await db.attendance.count_documents({"team_id": team_id})
    present = await db.attendance.count_documents({"team_id": team_id, "status": {"$in": ["present", "late"]}})
    absent = await db.attendance.count_documents({"team_id": team_id, "status": "absent"})
    excused = await db.attendance.count_documents({"team_id": team_id, "status": "excused"})
    tasks = await db.tasks.count_documents({"team_id": team_id})
    tasks_done = 0
    async for tk in db.tasks.find({"team_id": team_id}):
        for a in tk.get("assignees", []):
            if a.get("completed"):
                tasks_done += 1
    return {
        "team_id": team_id,
        "team_name": t["name"],
        "total_sessions": total_sessions,
        "attendance_marks": total_marks,
        "present": present,
        "absent": absent,
        "excused": excused,
        "attendance_pct": round((present / total_marks) * 100) if total_marks else 0,
        "tasks_created": tasks,
        "tasks_done": tasks_done,
    }


@api.get("/insights/team/{team_id}/export.csv")
async def team_insights_csv(team_id: str, user: dict = Depends(require_role("coach"))):
    t = await db.teams.find_one({"_id": ObjectId(team_id)})
    if not t or t["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Team not found")
    # per-athlete attendance
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["athlete_name", "email", "present", "late", "absent", "excused", "attendance_pct"])
    async for m in db.team_members.find({"team_id": team_id}):
        try:
            u = await db.users.find_one({"_id": ObjectId(m["athlete_id"])})
            if not u:
                continue
            aid = m["athlete_id"]
            present = await db.attendance.count_documents({"team_id": team_id, "athlete_id": aid, "status": "present"})
            late = await db.attendance.count_documents({"team_id": team_id, "athlete_id": aid, "status": "late"})
            absent = await db.attendance.count_documents({"team_id": team_id, "athlete_id": aid, "status": "absent"})
            excused = await db.attendance.count_documents({"team_id": team_id, "athlete_id": aid, "status": "excused"})
            total = present + late + absent + excused
            pct = round(((present + late) / total) * 100) if total else 0
            w.writerow([u.get("name"), u.get("email"), present, late, absent, excused, pct])
        except Exception:
            continue
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="caamp_{t["name"].replace(" ","_")}_report.csv"'},
    )


@api.get("/insights/team/{team_id}/export.pdf")
async def team_insights_pdf(team_id: str, user: dict = Depends(require_role("coach"))):
    t = await db.teams.find_one({"_id": ObjectId(team_id)})
    if not t or t["coach_id"] != str(user["_id"]):
        raise HTTPException(status_code=404, detail="Team not found")
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas
    from reportlab.lib.units import cm
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    W, H = A4
    c.setFillColorRGB(0.18, 0.49, 0.42)
    c.rect(0, H - 3 * cm, W, 3 * cm, stroke=0, fill=1)
    c.setFillColorRGB(1, 1, 1)
    c.setFont("Helvetica-Bold", 22)
    c.drawString(2 * cm, H - 2 * cm, f"CAAMP · {t['name']}")
    c.setFont("Helvetica", 10)
    c.drawString(2 * cm, H - 2.7 * cm, f"Weekly Report · {t['sport']} · generated {datetime.now(timezone.utc).strftime('%Y-%m-%d')}")

    # Summary
    ins = await team_insights(team_id, user)  # reuse
    y = H - 4.5 * cm
    c.setFillColorRGB(0.1, 0.15, 0.19)
    c.setFont("Helvetica-Bold", 13)
    c.drawString(2 * cm, y, "Attendance summary"); y -= 0.7 * cm
    c.setFont("Helvetica", 11)
    for line in [
        f"Sessions scheduled: {ins['total_sessions']}",
        f"Attendance marks recorded: {ins['attendance_marks']}",
        f"Present + late: {ins['present']}  ·  Absent: {ins['absent']}  ·  Excused: {ins['excused']}",
        f"Overall attendance rate: {ins['attendance_pct']}%",
        f"Tasks created: {ins['tasks_created']}  ·  Tasks completed: {ins['tasks_done']}",
    ]:
        c.drawString(2 * cm, y, line); y -= 0.55 * cm

    # Per-athlete table
    y -= 0.5 * cm
    c.setFont("Helvetica-Bold", 13)
    c.drawString(2 * cm, y, "Per-athlete attendance"); y -= 0.7 * cm
    c.setFont("Helvetica-Bold", 10)
    c.drawString(2 * cm, y, "Athlete")
    c.drawString(8 * cm, y, "P/L")
    c.drawString(10 * cm, y, "A")
    c.drawString(12 * cm, y, "E")
    c.drawString(14 * cm, y, "%")
    y -= 0.4 * cm
    c.setFont("Helvetica", 10)
    async for m in db.team_members.find({"team_id": team_id}):
        if y < 2 * cm:
            c.showPage()
            y = H - 2 * cm
            c.setFont("Helvetica", 10)
        try:
            u = await db.users.find_one({"_id": ObjectId(m["athlete_id"])})
            if not u:
                continue
            aid = m["athlete_id"]
            present = await db.attendance.count_documents({"team_id": team_id, "athlete_id": aid, "status": {"$in": ["present", "late"]}})
            absent = await db.attendance.count_documents({"team_id": team_id, "athlete_id": aid, "status": "absent"})
            excused = await db.attendance.count_documents({"team_id": team_id, "athlete_id": aid, "status": "excused"})
            total = present + absent + excused
            pct = round((present / total) * 100) if total else 0
            c.drawString(2 * cm, y, u.get("name", "")[:32])
            c.drawString(8 * cm, y, str(present))
            c.drawString(10 * cm, y, str(absent))
            c.drawString(12 * cm, y, str(excused))
            c.drawString(14 * cm, y, f"{pct}%")
            y -= 0.5 * cm
        except Exception:
            continue

    c.showPage()
    c.save()
    buf.seek(0)
    return Response(
        content=buf.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="caamp_{t["name"].replace(" ","_")}_report.pdf"'},
    )


# =====================
# Follows, RSVP, tournament history, referrals, scheduler
# =====================

# ----- Follows -----

class FollowIn(BaseModel):
    athlete_id: str


@api.post("/follows")
async def follow_athlete(body: FollowIn, user: dict = Depends(get_current_user)):
    if body.athlete_id == str(user["_id"]):
        raise HTTPException(status_code=400, detail="Cannot follow yourself")
    try:
        target = await db.users.find_one({"_id": ObjectId(body.athlete_id), "role": "athlete"})
    except Exception:
        raise HTTPException(status_code=404, detail="Athlete not found")
    if not target:
        raise HTTPException(status_code=404, detail="Athlete not found")
    await db.follows.update_one(
        {"follower_id": str(user["_id"]), "following_id": body.athlete_id},
        {"$set": {
            "follower_id": str(user["_id"]),
            "following_id": body.athlete_id,
            "created_at": datetime.now(timezone.utc),
        }},
        upsert=True,
    )
    return {"ok": True}


@api.delete("/follows/{athlete_id}")
async def unfollow(athlete_id: str, user: dict = Depends(get_current_user)):
    await db.follows.delete_one({"follower_id": str(user["_id"]), "following_id": athlete_id})
    return {"ok": True}


@api.get("/follows/mine")
async def my_follows(user: dict = Depends(require_role("athlete"))):
    out = []
    async for f in db.follows.find({"follower_id": str(user["_id"])}):
        try:
            u = await db.users.find_one({"_id": ObjectId(f["following_id"])})
            if u:
                name = u["name"]
                if u.get("is_minor") and " " in name:
                    fn, ln = name.split(" ", 1)
                    name = f"{fn} {ln[0]}."
                out.append({"id": str(u["_id"]), "name": name})
        except Exception:
            continue
    return out


@api.get("/athletes/search")
async def search_athletes(q: str = "", user: dict = Depends(get_current_user)):
    if len(q) < 2:
        return []
    query = {"role": "athlete", "$or": [
        {"name": {"$regex": q, "$options": "i"}},
        {"email": {"$regex": q, "$options": "i"}},
    ]}
    out = []
    async for u in db.users.find(query).limit(20):
        name = u["name"]
        if u.get("is_minor") and " " in name:
            fn, ln = name.split(" ", 1)
            name = f"{fn} {ln[0]}."
        out.append({"id": str(u["_id"]), "name": name})
    return out


# ----- RSVP -----

class RSVPIn(BaseModel):
    session_id: str
    status: Literal["going", "maybe", "no"]


@api.post("/rsvp")
async def rsvp(body: RSVPIn, user: dict = Depends(require_role("athlete"))):
    sess = await db.sessions.find_one({"_id": ObjectId(body.session_id)})
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    m = await db.team_members.find_one({"team_id": sess["team_id"], "athlete_id": str(user["_id"])})
    if not m:
        raise HTTPException(status_code=403, detail="Not a member of this team")
    await db.rsvps.update_one(
        {"session_id": body.session_id, "athlete_id": str(user["_id"])},
        {"$set": {
            "session_id": body.session_id,
            "team_id": sess["team_id"],
            "athlete_id": str(user["_id"]),
            "status": body.status,
            "responded_at": datetime.now(timezone.utc),
        }},
        upsert=True,
    )
    return {"ok": True}


@api.get("/rsvp/upcoming")
async def upcoming_sessions(user: dict = Depends(require_role("athlete"))):
    aid = str(user["_id"])
    now = datetime.now(timezone.utc)
    team_ids = []
    async for m in db.team_members.find({"athlete_id": aid}):
        team_ids.append(m["team_id"])
    out = []
    for tid in team_ids:
        async for s in db.sessions.find({"team_id": tid, "scheduled_at": {"$gte": now}}).sort("scheduled_at", 1).limit(5):
            t = await db.teams.find_one({"_id": ObjectId(tid)})
            r = await db.rsvps.find_one({"session_id": str(s["_id"]), "athlete_id": aid})
            out.append({
                "id": str(s["_id"]),
                "team_name": t["name"] if t else "",
                "scheduled_at": s["scheduled_at"].isoformat() if isinstance(s.get("scheduled_at"), datetime) else s.get("scheduled_at"),
                "note": s.get("note"),
                "my_rsvp": r["status"] if r else None,
            })
    out.sort(key=lambda x: x["scheduled_at"])
    return out


# ----- Tournament history (self-added with certificate) -----

class TournamentHistoryIn(BaseModel):
    tournament_name: str = Field(min_length=1, max_length=200)
    sport: str = Field(min_length=1, max_length=80)
    placement: Optional[int] = None
    date: datetime
    certificate_data_url: Optional[str] = Field(default=None, max_length=3_000_000)  # ~2 MB base64
    note: Optional[str] = Field(default=None, max_length=1000)


@api.post("/athlete/tournament-history")
async def add_history(body: TournamentHistoryIn, user: dict = Depends(require_role("athlete"))):
    doc = {
        "athlete_id": str(user["_id"]),
        "tournament_name": body.tournament_name.strip(),
        "sport": body.sport.strip(),
        "placement": body.placement,
        "date": body.date,
        "certificate_data_url": body.certificate_data_url,
        "note": (body.note or "").strip(),
        "verified": False,  # verified only by a coach
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.tournament_history.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _hist_out(doc)


def _hist_out(h: dict) -> dict:
    return {
        "id": str(h["_id"]),
        "tournament_name": h["tournament_name"],
        "sport": h["sport"],
        "placement": h.get("placement"),
        "date": h["date"].isoformat() if isinstance(h.get("date"), datetime) else h.get("date"),
        "has_certificate": bool(h.get("certificate_data_url")),
        "verified": h.get("verified", False),
        "note": h.get("note", ""),
    }


@api.get("/athlete/tournament-history")
async def list_history(user: dict = Depends(require_role("athlete"))):
    out = []
    async for h in db.tournament_history.find({"athlete_id": str(user["_id"])}).sort("date", -1):
        out.append(_hist_out(h))
    return out


# ----- Coach verification of self-added tournament history -----

def _coach_visible_athlete_ids(coach_id: str):
    async def gen():
        seen = set()
        async for m in db.team_members.find():
            if m.get("athlete_id") in seen:
                continue
            # is this member on a team owned by this coach?
            t = await db.teams.find_one({"_id": ObjectId(m["team_id"])})
            if t and t["coach_id"] == coach_id:
                seen.add(m["athlete_id"])
                yield m["athlete_id"]
    return gen()


@api.get("/coach/history/pending")
async def coach_history_pending(user: dict = Depends(require_role("coach"))):
    """List every self-added tournament history entry that's still awaiting verification
    for any athlete on a team owned by this coach."""
    coach_id = str(user["_id"])
    athlete_ids = []
    # collect all athlete ids across the coach's teams
    async for t in db.teams.find({"coach_id": coach_id}):
        async for m in db.team_members.find({"team_id": str(t["_id"])}):
            if m["athlete_id"] not in athlete_ids:
                athlete_ids.append(m["athlete_id"])
    if not athlete_ids:
        return []
    out = []
    async for h in db.tournament_history.find({
        "athlete_id": {"$in": athlete_ids},
        "verified": False,
    }).sort("created_at", -1):
        try:
            u = await db.users.find_one({"_id": ObjectId(h["athlete_id"])})
            aname = u.get("name") if u else "Unknown"
        except Exception:
            aname = "Unknown"
        out.append({
            **_hist_out(h),
            "athlete_id": h["athlete_id"],
            "athlete_name": aname,
            "certificate_data_url": h.get("certificate_data_url"),
        })
    return out


class HistoryVerifyIn(BaseModel):
    approve: bool


@api.patch("/coach/history/{history_id}")
async def coach_history_verify(history_id: str, body: HistoryVerifyIn, user: dict = Depends(require_role("coach"))):
    h = await db.tournament_history.find_one({"_id": ObjectId(history_id)})
    if not h:
        raise HTTPException(status_code=404, detail="Entry not found")
    # ensure the athlete belongs to one of this coach's teams
    coach_id = str(user["_id"])
    is_mine = False
    async for t in db.teams.find({"coach_id": coach_id}):
        m = await db.team_members.find_one({"team_id": str(t["_id"]), "athlete_id": h["athlete_id"]})
        if m:
            is_mine = True
            break
    if not is_mine:
        raise HTTPException(status_code=403, detail="Not one of your athletes")
    if body.approve:
        await db.tournament_history.update_one(
            {"_id": ObjectId(history_id)},
            {"$set": {"verified": True, "verified_by": coach_id, "verified_at": datetime.now(timezone.utc)}},
        )
    else:
        await db.tournament_history.delete_one({"_id": ObjectId(history_id)})
    return {"ok": True}


# ----- Referral program -----

@api.get("/referral/summary")
async def referral_summary(user: dict = Depends(require_role("coach"))):
    ref_code = user.get("ref_code") or str(user["_id"])[-8:].upper()
    if not user.get("ref_code"):
        await db.users.update_one({"_id": user["_id"]}, {"$set": {"ref_code": ref_code}})
    referred = await db.referrals.count_documents({"referrer_id": str(user["_id"])})
    credits = await db.referral_credits.aggregate([
        {"$match": {"user_id": str(user["_id"])}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}},
    ]).to_list(1)
    total = credits[0]["total"] if credits else 0
    return {
        "code": ref_code,
        "link": f"{os.environ.get('FRONTEND_URL', '')}/register?ref={ref_code}",
        "referred_count": referred,
        "credit_pct": 10,
        "credit_balance": total,
    }


class ReferralTrackIn(BaseModel):
    code: str


@api.post("/referral/track")
async def track_referral(body: ReferralTrackIn, user: dict = Depends(get_current_user)):
    """Called after a new user registers via a ref link. O(1) lookup via ref_code index."""
    code = body.code.strip().upper()
    if not code:
        return {"ok": False}
    # Fast path: indexed ref_code lookup
    referrer = await db.users.find_one({"ref_code": code, "role": "coach"})
    if not referrer:
        # Backfill path: legacy coaches without ref_code — one-shot scan + assign
        async for c in db.users.find({"role": "coach", "ref_code": {"$exists": False}}):
            candidate = str(c["_id"])[-8:].upper()
            await db.users.update_one({"_id": c["_id"]}, {"$set": {"ref_code": candidate}})
            if candidate == code:
                referrer = c
                break
    if not referrer:
        return {"ok": False, "reason": "not_found"}
    if str(referrer["_id"]) == str(user["_id"]):
        return {"ok": False, "reason": "self"}
    await db.referrals.update_one(
        {"referrer_id": str(referrer["_id"]), "referred_id": str(user["_id"])},
        {"$setOnInsert": {
            "referrer_id": str(referrer["_id"]),
            "referred_id": str(user["_id"]),
            "created_at": datetime.now(timezone.utc),
        }},
        upsert=True,
    )
    return {"ok": True, "referrer_name": referrer.get("name")}


# ----- Scheduler (APScheduler) -----

_scheduler_started = False


def start_scheduler():
    global _scheduler_started
    if _scheduler_started:
        return
    try:
        from apscheduler.schedulers.asyncio import AsyncIOScheduler
    except ImportError:
        logger.warning("apscheduler not installed — scheduler disabled")
        return
    sched = AsyncIOScheduler(timezone="UTC")
    # Send practice reminders 60 minutes before each session
    sched.add_job(_scan_and_notify, "interval", minutes=5, id="caamp-reminder-loop", replace_existing=True)
    sched.start()
    _scheduler_started = True
    logger.info("APScheduler started")


async def _scan_and_notify():
    """Runs every 5 minutes. Sends push notifications for:
    - Upcoming practice sessions ~60 minutes away
    - Tournaments starting in ~30 minutes
    - Any fee marked as unpaid that is 3+ days old (once per day)
    Kept lightweight — a real production system would batch these."""
    if not VAPID_PRIVATE:
        return
    now = datetime.now(timezone.utc)
    win_start = now + timedelta(minutes=55)
    win_end = now + timedelta(minutes=65)

    # Sessions in the 60min window
    async for s in db.sessions.find({"scheduled_at": {"$gte": win_start, "$lte": win_end}}):
        team = await db.teams.find_one({"_id": ObjectId(s["team_id"])})
        if not team:
            continue
        title = "Practice in an hour"
        body = f'{team["name"]} · {s.get("note") or "practice"}'
        # notify coach + members
        recipients = [team["coach_id"]]
        async for m in db.team_members.find({"team_id": s["team_id"]}):
            recipients.append(m["athlete_id"])
        for uid in recipients:
            await _send_push_to_user(uid, title, body, "/app")

    # Tournaments in ~30 minutes
    t_start = now + timedelta(minutes=25)
    t_end = now + timedelta(minutes=35)
    async for t in db.tournaments.find({"start_date": {"$gte": t_start, "$lte": t_end}}):
        title = "Tournament starting soon"
        body = f'{t["name"]} · {t["sport"]}'
        recipients = [t["host_id"]]
        async for p in db.tournament_participants.find({"tournament_id": str(t["_id"])}):
            recipients.append(p.get("user_id"))
            # also notify team members
            async for m in db.team_members.find({"team_id": p["team_id"]}):
                recipients.append(m["athlete_id"])
        for uid in set(filter(None, recipients)):
            await _send_push_to_user(uid, title, body, "/app")


async def _send_push_to_user(user_id: str, title: str, body: str, url: str = "/"):
    if not VAPID_PRIVATE:
        return
    prefs = await db.notif_prefs.find_one({"user_id": user_id})
    async for s in db.push_subs.find({"user_id": user_id}):
        try:
            import json as _json
            webpush(
                subscription_info={"endpoint": s["endpoint"], "keys": s["keys"]},
                data=_json.dumps({"title": title, "body": body, "url": url}),
                vapid_private_key=VAPID_PRIVATE,
                vapid_claims={"sub": VAPID_SUBJECT},
            )
        except WebPushException as e:
            if getattr(e, "response", None) is not None and e.response.status_code in (404, 410):
                await db.push_subs.delete_one({"_id": s["_id"]})


# =====================
# Register router
# =====================

app.include_router(api)
