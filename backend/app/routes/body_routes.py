from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.schemas.body_schema import BodyInfoCreate
from app.database import get_db
from app.models.body_info import BodyInfo
from app.utils.jwt_handler import get_current_user

router = APIRouter()


# ================================
# SAVE OR UPDATE BODY INFO
# ================================

@router.post("/body-info")
def save_body_info(
        data: BodyInfoCreate,
        db: Session = Depends(get_db),
        user=Depends(get_current_user)
):

    weight = data.weight
    height = data.height
    age = data.age

    # ----------------------------
    # CALCULATE BMR
    # ----------------------------

    if data.gender == "male":
        bmr = 10 * weight + 6.25 * height - 5 * age + 5
    else:
        bmr = 10 * weight + 6.25 * height - 5 * age - 161

    # ----------------------------
    # ACTIVITY MULTIPLIER
    # ----------------------------

    activity_map = {
        "sedentary": 1.2,
        "light": 1.375,
        "moderate": 1.55,
        "active": 1.725
    }

    tdee = bmr * activity_map.get(data.activity_level, 1.2)

    # ----------------------------
    # GOAL CALORIES
    # ----------------------------

    if data.goal == "lose":
        calories = tdee * 0.8   # 20% deficit
    elif data.goal == "gain":
        calories = tdee * 1.15  # 15% surplus
    else:
        calories = tdee

    # ----------------------------
    # MACROS
    # ----------------------------

# ----------------------------
# MACROS (balanced & safe)
# ----------------------------

    if data.goal == "lose":
        protein_ratio = 0.35
        fat_ratio = 0.25
        carbs_ratio = 0.40

    elif data.goal == "gain":
        protein_ratio = 0.25
        fat_ratio = 0.25
        carbs_ratio = 0.50

    else:  # maintain
        protein_ratio = 0.30
        fat_ratio = 0.25
        carbs_ratio = 0.45


    protein = (calories * protein_ratio) / 4
    fat = (calories * fat_ratio) / 9
    carbs = (calories * carbs_ratio) / 4

    # ----------------------------
    # CHECK IF USER ALREADY HAS DATA
    # ----------------------------

    existing = db.query(BodyInfo).filter(
        BodyInfo.user_id == user.id
    ).first()

    if existing:

        existing.age = data.age
        existing.height = data.height
        existing.weight = data.weight
        existing.gender = data.gender
        existing.activity_level = data.activity_level
        existing.goal = data.goal

        existing.calories = int(calories)
        existing.protein = int(protein)
        existing.carbs = int(carbs)
        existing.fat = int(fat)

        db.commit()

        return {
            "message": "Body info updated",
            "calories": int(calories),
            "protein": int(protein),
            "carbs": int(carbs),
            "fat": int(fat)
        }

    body = BodyInfo(
        user_id=user.id,
        age=data.age,
        height=data.height,
        weight=data.weight,
        goal_weight=data.goal_weight,
        gender=data.gender,
        activity=data.activity_level,
        goal=data.goal,
        calories=int(calories),
        protein=int(protein),
        carbs=int(carbs),
        fat=int(fat)
    )

    db.add(body)
    db.commit()

    return {
        "message": "Body info saved",
        "calories": int(calories),
        "protein": int(protein),
        "carbs": int(carbs),
        "fat": int(fat)
    }


# ================================
# GET BODY INFO
# ================================

@router.get("/body-info")
def get_body_info(
        db: Session = Depends(get_db),
        user=Depends(get_current_user)
):

    body = db.query(BodyInfo).filter(
        BodyInfo.user_id == user.id
    ).first()

    return body