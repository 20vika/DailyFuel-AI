from pydantic import BaseModel


class BodyInfoCreate(BaseModel):

    age: int
    height: float
    weight: float
    goal_weight: float

    gender: str
    activity_level: str
    goal: str
    