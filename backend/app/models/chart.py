from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base


class SavedChart(Base):
    __tablename__ = "saved_charts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    title = Column(String(255), nullable=False)
    chart_type = Column(String(50), nullable=False)
    chart_config = Column(JSON, nullable=False)
    dataset_id = Column(Integer, ForeignKey("datasets.id"))
    owner_id = Column(Integer, ForeignKey("users.id"))
    is_favorite = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    dataset = relationship("Dataset")
    owner = relationship("User")
