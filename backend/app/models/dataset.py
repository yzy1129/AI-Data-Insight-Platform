from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    file_path = Column(String(500), nullable=False)
    file_type = Column(String(20), nullable=False)
    file_size = Column(Integer, default=0)
    row_count = Column(Integer, default=0)
    column_count = Column(Integer, default=0)
    version = Column(Integer, default=1)
    status = Column(String(20), default="processing")
    stats = Column(JSON, nullable=True)
    column_info = Column(JSON, nullable=True)
    share_token = Column(String(64), nullable=True, unique=True, index=True)
    parent_id = Column(Integer, ForeignKey("datasets.id"), nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    owner = relationship("User", back_populates="datasets")
    columns = relationship("DatasetColumn", back_populates="dataset", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="dataset", cascade="all, delete-orphan")


class DatasetColumn(Base):
    __tablename__ = "dataset_columns"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id"))
    name = Column(String(255), nullable=False)
    dtype = Column(String(50), nullable=False)
    null_count = Column(Integer, default=0)
    unique_count = Column(Integer, default=0)
    mean = Column(Float, nullable=True)
    std = Column(Float, nullable=True)
    min_val = Column(String(500), nullable=True)
    max_val = Column(String(500), nullable=True)
    median = Column(Float, nullable=True)

    dataset = relationship("Dataset", back_populates="columns")
