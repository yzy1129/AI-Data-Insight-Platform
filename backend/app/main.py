from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import os
import traceback

from .database import engine, Base
from .models import User, Dataset, DatasetColumn, Report, SavedChart, AuditLog, ScheduledTask, Notification
from .api import auth, data, analysis, ai, cleaning, ml, export, charts, sharing, pivot, admin, schedule
from .api import notification, chunk_upload, profile
from .config import get_settings

settings = get_settings()

Base.metadata.create_all(bind=engine)


def create_default_admin():
    from .database import SessionLocal
    from .utils.security import get_password_hash
    db = SessionLocal()
    try:
        admin = db.query(User).filter(User.username == "admin-super").first()
        if not admin:
            admin = User(
                username="admin-super",
                email="admin-super@platform.local",
                hashed_password=get_password_hash("admin123456789"),
                is_admin=True,
                is_active=True,
            )
            db.add(admin)
            db.commit()
    finally:
        db.close()


create_default_admin()


limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="AI 数据洞察平台",
    description="上传数据 → 生成图表 → AI 分析报告",
    version="3.0.0",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)  # type: ignore[arg-type]


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    traceback.print_exc()
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc), "type": type(exc).__name__},
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(os.path.join("uploads", "avatars"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "chunks"), exist_ok=True)

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

app.include_router(auth.router, prefix="/api")
app.include_router(data.router, prefix="/api")
app.include_router(analysis.router, prefix="/api")
app.include_router(ai.router, prefix="/api")
app.include_router(cleaning.router, prefix="/api")
app.include_router(ml.router, prefix="/api")
app.include_router(export.router, prefix="/api")
app.include_router(charts.router, prefix="/api")
app.include_router(sharing.router, prefix="/api")
app.include_router(pivot.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(schedule.router, prefix="/api")
app.include_router(notification.router, prefix="/api")
app.include_router(chunk_upload.router, prefix="/api")
app.include_router(profile.router, prefix="/api")


@app.get("/api/health")
@limiter.limit("30/minute")
def health_check(request: Request):
    return {"status": "ok", "version": "3.0.0"}
