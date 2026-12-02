from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date, datetime, timedelta
from pydantic import BaseModel

from app.database import get_db
from app.models.progress import Progress
from app.models.user import User
from app.models.body_info import BodyInfo
from app.utils.jwt_handler import get_current_user

router = APIRouter()


# ===============================
# REQUEST BODY
# ===============================

class ProgressCreate(BaseModel):
    weight: float
    calories: float
    water: float
    workout: str


# ===============================
# SAVE PROGRESS
# ===============================

@router.post("/")
def save_progress(
    data: ProgressCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    today = date.today()

    # VALIDATIONS

    if data.weight < 30 or data.weight > 300:
        raise HTTPException(status_code=400, detail="Weight must be between 30-300 kg")

    if data.calories < 500 or data.calories > 6000:
        raise HTTPException(status_code=400, detail="Calories must be between 500-6000")

    if data.water < 0 or data.water > 10:
        raise HTTPException(status_code=400, detail="Water must be between 0-10 L")

    if data.workout.isdigit():
        raise HTTPException(status_code=400, detail="Workout must be text")

    # CHECK IF USER ALREADY SAVED TODAY

    existing = db.query(Progress).filter(
        Progress.user_id == current_user.id,
        Progress.date == today
    ).first()

    # UPDATE TODAY ENTRY

    if existing:

        existing.weight = data.weight
        existing.calories = data.calories
        existing.water = data.water
        existing.workout = data.workout

    # CREATE NEW DAY ENTRY

    else:

        progress = Progress(
            user_id=current_user.id,
            date=today,
            weight=data.weight,
            calories=data.calories,
            water=data.water,
            workout=data.workout
        )

        db.add(progress)

    db.commit()

    return {"message": "Progress saved"}


# ===============================
# GET TODAY
# ===============================

@router.get("/today")
def get_today_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    today = date.today()

    progress = db.query(Progress).filter(
        Progress.user_id == current_user.id,
        Progress.date == today
    ).first()

    if not progress:
        return None

    return {
        "weight": progress.weight,
        "calories": progress.calories,
        "water": progress.water,
        "workout": progress.workout
    }


# ===============================
# WEEK HISTORY
# ===============================

@router.get("/week")
def get_week_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    logs = db.query(Progress).filter(
        Progress.user_id == current_user.id
    ).order_by(Progress.date.desc()).limit(7).all()

    return [
        {
            "date": log.date,
            "weight": log.weight,
            "calories": log.calories,
            "water": log.water,
            "workout": log.workout
        }
        for log in logs
    ]


# ===============================
# WEIGHT CHART
# ===============================

@router.get("/chart")
def get_weight_chart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    body = db.query(BodyInfo).filter(
        BodyInfo.user_id == current_user.id
    ).first()

    start_weight = body.weight if body else None
    goal_weight = body.goal_weight if body else None

    progress = db.query(Progress).filter(
        Progress.user_id == current_user.id
    ).order_by(Progress.date.asc()).all()

    progress_data = [
        {
            "date": p.date,
            "weight": p.weight
        }
        for p in progress
    ]

    return {
        "start_weight": start_weight,
        "goal_weight": goal_weight,
        "progress": progress_data
    }