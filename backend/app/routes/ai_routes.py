from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from openai import OpenAI
from pydantic import BaseModel
import os
import json
import re
from dotenv import load_dotenv
from typing import Optional, Dict

from app.database import get_db
from app.models.user import User
from app.models.body_info import BodyInfo
from app.models.progress import Progress
from app.utils.jwt_handler import get_current_user

router = APIRouter()

load_dotenv()

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


# ==========================
# REQUEST MODELS
# ==========================

class MealRequest(BaseModel):
    calories: int
    protein: int
    goal: str
    preferences: Optional[Dict] = None


class ReplaceMealRequest(BaseModel):
    meal_type: str
    current_meals: dict
    preferences: Optional[Dict] = None


# ==========================
# GENERATE FULL MEAL PLAN
# ==========================

@router.post("/ai/meal-plan")
def generate_meal_plan(
    data: MealRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    body = db.query(BodyInfo).filter(
        BodyInfo.user_id == current_user.id
    ).first()

    if not body:
        raise HTTPException(status_code=400, detail="Body info not found")

    current_weight = body.weight
    goal_weight = body.goal_weight

    progress = (
        db.query(Progress)
        .filter(Progress.user_id == current_user.id)
        .order_by(Progress.date.desc())
        .limit(10)
        .all()
    )

    weight_history = [p.weight for p in progress]
    # -------------------------
    # USER PREFERENCES (NEW)
    # -------------------------

    prefs = data.preferences or {}

    dislikes = prefs.get("dislikes", "")
    likes = prefs.get("likes", "")
    diet = prefs.get("diet", "")
    extra = prefs.get("extra", "")

    diet_rules = ""

    if diet == "low_carb":
        diet_rules += "\nAvoid high carbohydrate foods like bread, rice, pasta."

    if diet == "high_protein":
        diet_rules += "\nInclude high protein foods in every meal."

    # combine safely
    extra = (extra or "") + diet_rules
    
    # -------------------------
    # AI PROMPT
    # -------------------------

    prompt = f"""
You are an advanced AI nutrition planner used in a health tracking application.

Your job is to generate a healthy daily meal plan tailored to the user's body data and goals.

The meal plan MUST be different every time it is generated.

--------------------------------
USER BODY DATA
--------------------------------
Current weight: {current_weight} kg
Goal weight: {goal_weight} kg
Recent weight history: {weight_history}

--------------------------------
NUTRITION TARGET
--------------------------------
Daily calories target: {data.calories}
Daily protein target: {data.protein} grams
Goal: {data.goal}

--------------------------------
USER PREFERENCES (IMPORTANT)
--------------------------------

DISLIKES (STRICTLY FORBIDDEN - NEVER INCLUDE UNDER ANY CONDITION):
{dislikes if dislikes else "None"}

If ANY of these foods appear in the response, the meal plan is invalid.

PREFERRED FOODS (TRY TO INCLUDE):
{likes if likes else "None"}

DIET STYLE:
{diet if diet else "balanced"}

If diet is "armenian", follow Armenian Diet Mode strictly.

EXTRA INSTRUCTIONS:
{extra if extra else "None"}


--------------------------------
MEALS REQUIRED
--------------------------------
Breakfast
Lunch
Dinner
Snack

Each meal must contain **2–4 foods**.

--------------------------------
CALORIE DISTRIBUTION
--------------------------------
Breakfast → ~25%
Lunch → ~35%
Dinner → ~25%
Snack → ~15%

Total calories must be within ±5% of the daily target.

Protein should be balanced across meals.

--------------------------------
PREFERENCE RULES (STRICT)
--------------------------------
- NEVER include disliked foods
- Try to include preferred foods
- Follow diet style strictly
- Follow extra instructions strictly
--------------------------------
VARIETY RULES (VERY IMPORTANT)
--------------------------------

- Meals should not repeat the same foods across days or replacements
- Use different combinations and dishes

Every time the system generates meals, it must use DIFFERENT foods.

Avoid repeating the same foods frequently.

When generating a replacement meal, NEVER repeat foods already used in other meals of the same day.

Example:
If breakfast contains eggs and avocado, lunch or dinner should not repeat those foods.

Meals should look like realistic dishes.

Examples of meals:

Breakfast examples
- Greek yogurt with berries and granola
- Avocado toast with eggs
- Oatmeal with banana and almonds

Lunch examples
- Chicken quinoa bowl with roasted vegetables
- Tuna salad with whole grain bread
- Turkey wrap with avocado and greens

Dinner examples
- Baked salmon with sweet potato and asparagus
- Lean beef stir fry with vegetables and rice
- Chicken breast with quinoa and broccoli

Snack examples
- Greek yogurt with honey
- Almonds with apple slices
- Cottage cheese with berries

ARMENIAN CUISINE CONTEXT:(if the user chose "armenian" diet)

IF The user selected Armenian diet only if.

Generate meals that reflect REAL Armenian eating habits, including:
- homemade meals
- traditional dishes
- simple everyday food

You are NOT limited to a fixed list.

Use your knowledge of Armenian cuisine to create VARIED and REALISTIC meals.

Examples of Armenian foods (NOT LIMITED TO):
khorovats, dolma, lavash, matnakash, harissa, spas, khashlama, ghapama, tan, basturma, sujukh, eggs, cheese, vegetables

IMPORTANT:
- Meals should feel natural and diverse
- Avoid repeating the same dishes
- Avoid Western-style meals unless necessary
--------------------------------
FOOD CATEGORIES
--------------------------------
Use foods from these categories for variety.

Proteins:
chicken breast, salmon, tuna, turkey, lean beef, eggs, tofu, cottage cheese, greek yogurt

Carbohydrates:
oats, quinoa, brown rice, sweet potato, whole grain bread, couscous, pasta

Vegetables:
broccoli, spinach, asparagus, carrots, zucchini, peppers, tomatoes

Fruits:
banana, apple, berries, mango, pineapple, grapes

Healthy fats:
avocado, olive oil, almonds, walnuts, peanut butter

--------------------------------
FOOD STRUCTURE RULES
--------------------------------
Each food item must include:

food
quantity
calories
protein

Food names must NOT contain nutrition numbers.

BAD:
Greek yogurt 120 kcal

GOOD:
food: Greek yogurt
quantity: 1 cup
calories: 120
protein: 17

Calories must NEVER be 0.
Protein should rarely be 0 except oils, honey or fruit.

--------------------------------
OUTPUT FORMAT
--------------------------------
Return ONLY valid JSON.

Use EXACTLY this structure:

{{
 "breakfast":[{{"food":"","quantity":"","calories":0,"protein":0}}],
 "lunch":[{{"food":"","quantity":"","calories":0,"protein":0}}],
 "dinner":[{{"food":"","quantity":"","calories":0,"protein":0}}],
 "snack":[{{"food":"","quantity":"","calories":0,"protein":0}}]
}}

Rules:
- No explanations
- No markdown
- No extra text
- Only return JSON
"""

    try:

        response = client.responses.create(
            model="gpt-4o-mini",
            input=prompt
        )

        ai_text = response.output_text

        print("RAW AI:", ai_text)

        json_match = re.search(r"\{.*\}", ai_text, re.DOTALL)

        if not json_match:
            raise Exception("AI returned invalid format")

        meal_json = json.loads(json_match.group())

        return meal_json

    except Exception as e:

        print("AI ERROR:", e)

        return {
            "breakfast":[
                {"food":"Greek yogurt","quantity":"200 g","calories":120,"protein":20},
                {"food":"banana","quantity":"1 medium","calories":105,"protein":1}
            ],
            "lunch":[
                {"food":"grilled chicken breast","quantity":"200 g","calories":330,"protein":60},
                {"food":"quinoa","quantity":"1 cup","calories":222,"protein":8},
                {"food":"broccoli","quantity":"1 cup","calories":55,"protein":4}
            ],
            "dinner":[
                {"food":"salmon","quantity":"150 g","calories":300,"protein":34},
                {"food":"sweet potato","quantity":"200 g","calories":180,"protein":4}
            ],
            "snack":[
                {"food":"apple","quantity":"1 medium","calories":95,"protein":0}
            ]
        }


# ==========================
# REPLACE ONE MEAL
# ==========================

@router.post("/ai/replace-meal")
def replace_meal(
    data: ReplaceMealRequest,
    current_user: User = Depends(get_current_user)
):

    meal_type = data.meal_type
    current_meals = data.current_meals

    # -------------------------
    # USER PREFERENCES
    # -------------------------

    prefs = data.preferences or {}

    dislikes = prefs.get("dislikes", "")
    likes = prefs.get("likes", "")
    diet = prefs.get("diet", "")
    extra = prefs.get("extra", "")

    # 🔥 DIET RULES
    diet_rules = ""

    if diet == "low_carb":
        diet_rules += "\nAvoid high carbohydrate foods like bread, rice, pasta."

    if diet == "high_protein":
        diet_rules += "\nInclude high protein foods in every meal."

    if diet == "armenian":
        diet_rules += "\nMeals MUST be Armenian-style. Use traditional Armenian foods only."

    extra = (extra or "") + diet_rules

    # -------------------------
    # AI PROMPT
    # -------------------------

    prompt = f"""
User wants to replace their {meal_type} meal.

--------------------------------
CURRENT MEAL
--------------------------------
{current_meals}

--------------------------------
USER PREFERENCES (IMPORTANT)
--------------------------------

DISLIKES (STRICTLY FORBIDDEN - NEVER INCLUDE UNDER ANY CONDITION):
{dislikes if dislikes else "None"}

If ANY of these foods appear → response is invalid.

PREFERRED FOODS (TRY TO INCLUDE):
{likes if likes else "None"}

DIET STYLE:
{diet if diet else "balanced"}

EXTRA INSTRUCTIONS:
{extra if extra else "None"}

--------------------------------
ARMENIAN DIET MODE if in Diet style is only Armenian
--------------------------------
If diet style STILL is "armenian":

- Meals MUST be Armenian-style dishes
- Use traditional Armenian foods ONLY
- DO NOT generate Western meals

Examples:
- Khorovats (grilled meat with lavash)
- Dolma (stuffed grape leaves)
- Harissa
- Spas (yogurt soup)
- Khashlama

--------------------------------
RULES
--------------------------------
- DO NOT repeat foods from the current meal
- MUST follow diet style strictly
- MUST respect dislikes
- 2–4 foods
- realistic calories
- realistic protein

--------------------------------
OUTPUT FORMAT
--------------------------------

Return ONLY JSON:

{{
 "{meal_type}":[{{"food":"","quantity":"","calories":0,"protein":0}}]
}}
"""

    try:

        response = client.responses.create(
            model="gpt-4o-mini",
            input=prompt
        )

        ai_text = response.output_text

        print("RAW REPLACE AI:", ai_text)

        json_match = re.search(r"\{.*\}", ai_text, re.DOTALL)

        if not json_match:
            raise Exception("Invalid AI response")

        meal_json = json.loads(json_match.group())

        return meal_json

    except Exception as e:

        print("REPLACE ERROR:", e)

        raise HTTPException(status_code=500, detail="Failed to replace meal")