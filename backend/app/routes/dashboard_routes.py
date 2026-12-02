from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date, timedelta

from app.database import get_db
from app.models.progress import Progress
from app.models.user import User
from app.utils.jwt_handler import get_current_user

router = APIRouter()

@router.get("/chart")
def get_weight_chart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # get body info
    body = db.query(BodyInfo).filter(
        BodyInfo.user_id == current_user.id
    ).first()

    start_weight = body.weight if body else None
    goal_weight = body.goal_weight if body else None

    # get all progress logs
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

@router.get("/streak")
def get_streak(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    logs = db.query(Progress).filter(
        Progress.user_id == current_user.id
    ).order_by(Progress.date.desc()).all()

    if not logs:
        return {"streak": 0, "message": "No activity yet. Start logging today!"}

    streak = 0
    today = date.today()
    expected_day = today

    for log in logs:

        if log.date == expected_day:
            streak += 1
            expected_day = expected_day - timedelta(days=1)

        elif log.date == today - timedelta(days=1) and streak == 0:
            # user skipped today
            break

        else:
            break

    if streak == 0:
        return {
            "streak": 0,
            "message": "You missed a day. Your streak has reset."
        }

    return {
        "streak": streak,
        "message": f"🔥 {streak} day streak! Keep going!"
    }
    
@router.get("/coach")
def ai_coach(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    today = date.today()
    week_ago = today - timedelta(days=7)

    logs = db.query(Progress).filter(
        Progress.user_id == current_user.id,
        Progress.date >= week_ago
    ).order_by(Progress.date).all()

    if not logs:
        return {
            "type": "info",
            "message": "Start logging progress to receive insights."
        }

    weights = [l.weight for l in logs if l.weight]
    calories = [l.calories for l in logs if l.calories]
    water = [l.water for l in logs if l.water]
    workouts = [l.workout for l in logs if l.workout]

    messages = []
    status = "good"

    # weight change
    if len(weights) >= 2:

        change = weights[-1] - weights[0]

        if change < -0.3:
            messages.append("Weight is trending down.")
        elif change > 0.3:
            messages.append("Weight increased slightly.")
            status = "warning"
        else:
            messages.append("Weight remained stable.")

    # calories
    if calories:
        avg = sum(calories) / len(calories)

        if avg > 2600:
            messages.append("Calories seem high.")
            status = "warning"
        elif avg < 1400:
            messages.append("Calories may be too low.")
            status = "warning"
        else:
            messages.append("Calories look balanced.")

    # water
    if water:
        avg_water = sum(water) / len(water)

        if avg_water < 1.5:
            messages.append("Increase water intake.")
            status = "warning"
        else:
            messages.append("Hydration looks good.")

    # workouts
    active = len([w for w in workouts if w.lower() != "rest"])

    if active >= 4:
        messages.append("Workout consistency is strong.")
    elif active >= 2:
        messages.append("Try adding more workouts.")
    else:
        messages.append("Increase physical activity.")
        status = "warning"

    return {
        "type": status,
        "message": " ".join(messages)
    }
    
@router.get("/plateau")
def plateau_detection(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    from datetime import date, timedelta

    today = date.today()
    two_weeks = today - timedelta(days=14)

    logs = db.query(Progress).filter(
        Progress.user_id == current_user.id,
        Progress.date >= two_weeks
    ).order_by(Progress.date.asc()).all()

    # ❌ Not enough data
    if len(logs) < 5:
        return {
            "plateau": False,
            "status": "neutral",
            "message": "Collecting more data...",
            "color": "neutral"
        }

    # 👉 use ONLY last 5 days (more accurate)
    recent = logs[-5:]
    weights = [p.weight for p in recent]

    start = weights[0]
    end = weights[-1]

    change = start - end   # positive = weight loss

    # =========================
    # 🟢 GOOD PROGRESS
    # =========================
    if change > 0.5:
        return {
            "plateau": False,
            "status": "good",
            "message": "You are losing weight consistently. Great job!",
            "color": "good"
        }

    # =========================
    # 🔴 PLATEAU
    # =========================
    if abs(change) < 0.2:

        body = db.query(BodyInfo).filter(
            BodyInfo.user_id == current_user.id
        ).first()

        suggested = int(body.calories * 0.9) if body else None

        return {
            "plateau": True,
            "status": "warning",
            "message": "Your weight has not changed in the last few days",
            "suggested_calories": suggested,
            "color": "warning"
        }

    # =========================
    # 🟡 SLOW PROGRESS
    # =========================
    return {
        "plateau": False,
        "status": "neutral",
        "message": "Progress is slow. Stay consistent!",
        "color": "neutral"
    }