from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger
import os
import logging
import logging.config

from .database import engine, Base
from .models import User, Dataset, DatasetColumn, Report, SavedChart, AuditLog, ScheduledTask, Notification
from .api import auth, data, analysis, ai, cleaning, ml, export, charts, sharing, pivot, admin, schedule
from .api import notification, chunk_upload, profile
from .config import get_settings
from .utils.common import limiter

settings = get_settings()

logging.config.dictConfig({
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "default": {
            "format": "%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "default",
        },
    },
    "root": {
        "level": "INFO",
        "handlers": ["console"],
    },
})

Base.metadata.create_all(bind=engine)


def create_default_admin():
    from .database import SessionLocal
    from .utils.security import get_password_hash
    admin_password = os.environ.get("ADMIN_DEFAULT_PASSWORD", "")
    if not admin_password:
        import secrets
        admin_password = secrets.token_urlsafe(16)
        print(f"[INIT] Generated default admin password: {admin_password}")
    db = SessionLocal()
    try:
        admin = db.query(User).filter(User.username == "admin-super").first()
        if not admin:
            admin = User(
                username="admin-super",
                email="admin-super@platform.local",
                hashed_password=get_password_hash(admin_password),
                is_admin=True,
                is_active=True,
            )
            db.add(admin)
            db.commit()
    finally:
        db.close()


create_default_admin()


app = FastAPI(
    title="AI 数据洞察平台",
    description="上传数据 → 生成图表 → AI 分析报告",
    version="3.0.0",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)  # type: ignore[arg-type]

scheduler = BackgroundScheduler()


logger = logging.getLogger(__name__)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled exception: %s", exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "服务器内部错误，请稍后重试"},
    )

cors_origins = [origin.strip() for origin in settings.CORS_ORIGINS.split(",")] if settings.CORS_ORIGINS else ["http://localhost:3000"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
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


def run_scheduled_tasks():
    from .database import SessionLocal
    from .models.schedule import ScheduledTask
    from .models.dataset import Dataset
    from .models.report import Report
    from .services.analysis_service import AnalysisService
    from .services.ai_service import AIService
    from datetime import datetime, timedelta

    db = SessionLocal()
    try:
        tasks = db.query(ScheduledTask).filter(
            ScheduledTask.is_active == True,
            ScheduledTask.next_run <= datetime.utcnow(),
        ).all()

        for task in tasks:
            try:
                dataset = db.query(Dataset).filter(Dataset.id == task.dataset_id).first()
                if not dataset:
                    continue

                analysis_svc = AnalysisService()
                df = analysis_svc.load_dataset(dataset.file_path, dataset.file_type)
                stats = analysis_svc.descriptive_stats(df)

                summary_lines = [f"数据集: {dataset.name}", f"行数: {dataset.row_count}", f"列数: {dataset.column_count}"]
                for col_name, col_stats in stats.get("columns", {}).items():
                    line = f"  - {col_name}: "
                    if "mean" in col_stats:
                        line += f"均值={col_stats['mean']:.2f}"
                    else:
                        line += f"唯一值={col_stats['unique_count']}"
                    summary_lines.append(line)

                import asyncio
                data_summary = "\n".join(summary_lines)
                content = asyncio.run(AIService.generate_report(data_summary))
                charts = analysis_svc.auto_charts(df)

                report = Report(
                    title=f"{dataset.name} - 定时分析报告",
                    content=content,
                    report_type="scheduled",
                    chart_configs=charts,
                    dataset_id=dataset.id,
                    owner_id=task.owner_id,
                    status="completed",
                )
                db.add(report)

                task.last_run = datetime.utcnow()
                interval = task.config.get("interval_hours", 24) if task.config else 24
                task.next_run = datetime.utcnow() + timedelta(hours=interval)

                logger.info(f"Scheduled task {task.id} completed for dataset {dataset.name}")
            except Exception as e:
                logger.error(f"Scheduled task {task.id} failed: {e}")

        db.commit()
    except Exception as e:
        logger.error(f"Scheduler tick failed: {e}")
        db.rollback()
    finally:
        db.close()


@app.on_event("startup")
def start_scheduler():
    scheduler.add_job(run_scheduled_tasks, IntervalTrigger(minutes=5), id="scheduled_tasks", replace_existing=True)
    scheduler.start()


@app.on_event("shutdown")
def shutdown_scheduler():
    scheduler.shutdown(wait=False)
