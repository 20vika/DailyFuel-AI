from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date, timedelta

from app.database import get_db
from app.models.progress import Progress
from app.models.user import User
from app.utils.jwt_handler import get_current_user

router = APIRouter()


@router.get("/analysis/plateau")
def detect_plateau(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    today = date.today()
    ten_days_ago = today - timedelta(days=10)

    logs = db.query(Progress).filter(
        Progress.user_id == current_user.id,
        Progress.date >= ten_days_ago
    ).all()

    weights = [log.weight for log in logs if log.weight]

    if len(weights) < 5:
        return {"message": "Not enough data to analyze plateau."}

    change = max(weights) - min(weights)

    if change < 0.3:

        avg_calories = sum(
            log.calories for log in logs if log.calories
        ) / len(logs)

        suggestion = round(avg_calories - 150)

        return {
            "plateau": True,
            "message": "Your weight has not changed significantly for several days.",
            "suggested_calories": suggestion
        }

    return {
        "plateau": False,
        "message": "No plateau detected. Your weight is still changing."
    }