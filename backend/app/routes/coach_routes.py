from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date, timedelta

from app.database import get_db
from app.models.progress import Progress
from app.models.user import User
from app.utils.jwt_handler import get_current_user

import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

router = APIRouter()


@router.get("/ai/coach")
def ai_progress_coach(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    today = date.today()
    week_ago = today - timedelta(days=7)

    logs = db.query(Progress).filter(
        Progress.user_id == current_user.id,
        Progress.date >= week_ago
    ).all()

    if not logs:
        return {"insight": "Not enough progress data yet."}

    weights = [log.weight for log in logs if log.weight]
    calories = [log.calories for log in logs if log.calories]
    water = [log.water for log in logs if log.water]
    workouts = [log for log in logs if log.workout]

    weight_change = 0
    if len(weights) >= 2:
        weight_change = weights[-1] - weights[0]

    avg_calories = sum(calories) / len(calories) if calories else 0
    avg_water = sum(water) / len(water) if water else 0

    workout_days = len(workouts)

    summary = f"""
    Weekly fitness report:

    Weight change: {weight_change} kg
    Average calories: {avg_calories}
    Average water intake: {avg_water} L
    Workout days: {workout_days}

    Give short motivational fitness feedback in 3 sentences.
    """

    try:

        response = client.responses.create(
            model="gpt-4o-mini",
            input=summary
        )

        insight = response.output_text

    except Exception:

        insight = f"""
You changed {round(weight_change,2)} kg this week.
Average calories were {round(avg_calories)} kcal.
Water intake averaged {round(avg_water,2)} L.
Try to maintain consistent workouts and balanced nutrition.
"""

    return {"insight": insight}