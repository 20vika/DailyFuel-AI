from sqlalchemy import Column, Integer, Float, String, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import uuid

from app.database import Base


class BodyInfo(Base):

    __tablename__ = "body_info"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))

    age = Column(Integer)
    weight = Column(Float)
    goal_weight = Column(Float)
    height = Column(Float)

    gender = Column(String)
    activity = Column(String)
    goal = Column(String)

    calories = Column(Integer)
    protein = Column(Integer)
    fat = Column(Integer)
    carbs = Column(Integer)

    user = relationship("User")