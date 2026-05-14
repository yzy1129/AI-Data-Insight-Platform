from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=True)
    report_type = Column(String(50), default="auto")
    chart_configs = Column(JSON, nullable=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id"))
    owner_id = Column(Integer, ForeignKey("users.id"))
    status = Column(String(20), default="generating")
    share_token = Column(String(64), unique=True, nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    dataset = relationship("Dataset", back_populates="reports")
    owner = relationship("User", back_populates="reports")
