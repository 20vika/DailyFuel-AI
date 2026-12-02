import uuid
from datetime import datetime, date

from sqlalchemy import Column, Float, String, Date
from sqlalchemy.dialects.postgresql import UUID

from app.database import Base


class Progress(Base):

    __tablename__ = "daily_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    user_id = Column(UUID(as_uuid=True), nullable=False)

    date = Column(Date, default=date.today)

    weight = Column(Float)

    calories = Column(Float)

    water = Column(Float)

    workout = Column(String)

    created_at = Column(String, default=datetime.utcnow)