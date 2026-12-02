requireAuth();

const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "auth.html";
}

/* ================================
GLOBAL USER DATA
================================ */

let userCalories = 2000;
let userProtein = 120;
let userGoal = "fat_loss";

let userProfile = {
    weight: null,
    goal_weight: null,
    height: null,
    age: null,
    gender: null,
    activity_level: null
};

/* ================================
LOCAL STORAGE KEY
================================ */

const MEALS_KEY = "dailyfuel-meals";

/* ================================
LOAD USER DATA FROM BACKEND
================================ */

async function loadUserData() {

    try {

        const res = await fetch(`${API}/body-info`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        if (!res.ok) {
            throw new Error("Failed to load body info");
        }

        const data = await res.json();

        console.log("BODY DATA:", data);

        userCalories = data.calories || 2000;
        userProtein = data.protein || 120;

        userProfile = {
            weight: data.weight,
            goal_weight: data.goal_weight,
            height: data.height,
            age: data.age,
            gender: data.gender,
            activity_level: data.activity_level
        };

        document.getElementById("dailyCalories").textContent = userCalories;

    } catch (err) {

        console.error("Body info error:", err);

    }

}

loadUserData();


/* ================================
MEAL PREFERENCES + VALIDATION
================================ */

function getMealPreferences() {

    return {
        dislikes: document.getElementById("dislikes")?.value.trim() || "",
        likes: document.getElementById("likes")?.value.trim() || "",
        extra: document.getElementById("extra")?.value.trim() || "",
        diet: getSelectedDiet()
    };

}

function getSelectedDiet() {

    const active = document.querySelector(".diet-options button.active");

    return active ? active.textContent : "";
}

function showError(message) {

    const box = document.getElementById("formError");

    if (!box) return;

    box.textContent = message;
    box.style.display = "block";
}

function clearError() {

    const box = document.getElementById("formError");

    if (!box) return;

    box.textContent = "";
    box.style.display = "none";
}

function validatePreferences(pref) {

    clearError();

    if (!userCalories || !userProtein) {
        showError("User data not loaded. Please refresh.");
        return false;
    }

    if (pref.dislikes.length > 200) {
        showError("Dislikes must be under 200 characters.");
        return false;
    }

    if (pref.likes.length > 200) {
        showError("Preferred foods must be under 200 characters.");
        return false;
    }

    if (pref.extra.length > 300) {
        showError("Extra instructions must be under 300 characters.");
        return false;
    }

    return true;
}


function resetMealForm() {

    // clear inputs
    const dislikes = document.getElementById("dislikes");
    const likes = document.getElementById("likes");
    const extra = document.getElementById("extra");

    if (dislikes) dislikes.value = "";
    if (likes) likes.value = "";
    if (extra) extra.value = "";

    // clear diet selection
    document.querySelectorAll(".diet-options button")
        .forEach(btn => btn.classList.remove("active"));

    // clear error
    clearError();
}

//generate meals

async function generateMeals() {

    const button = document.querySelector(".generate-btn");

    if (!button) {
        console.warn("Generate button not found");
        return;
    }

    // 🔴 clear previous error
    clearError();

    // 🔴 token check
    if (!token) {
        showError("Session expired. Please login again.");
        window.location.href = "auth.html";
        return;
    }

    // 🔴 validate user data
    if (!userCalories || !userProtein || !userGoal || !userProfile) {
        showError("User nutrition data is missing.");
        return;
    }

    // 🔴 GET USER INPUT
    const preferences = getMealPreferences();

    // 🔴 VALIDATE INPUT
    if (!validatePreferences(preferences)) return;

    // 🔄 loading
    button.innerHTML = `<span class="spinner"></span> Generating...`;
    button.disabled = true;

    try {

        console.log("Sending data to AI:", {
            calories: userCalories,
            protein: userProtein,
            goal: userGoal,
            profile: userProfile,
            preferences
        });

        const res = await fetch(`${API}/ai/meal-plan`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                calories: userCalories,
                protein: userProtein,
                goal: userGoal,
                user_profile: userProfile,

                // 🔥 NEW PART
                preferences: preferences
            })
        });

        // 🔴 expired token
        if (res.status === 401) {
            showError("Session expired. Please login again.");
            localStorage.removeItem("token");
            window.location.href = "auth.html";
            return;
        }

        // 🔴 server error
        if (!res.ok) {
            const errorText = await res.text();
            console.error("Server error:", errorText);
            throw new Error("Server error");
        }

        const data = await res.json();

        console.log("MEAL PLAN:", data);

        if (!data) {
            throw new Error("Invalid AI response");
        }

        renderMeals(data);
        clearError();
        resetMealForm();

    } catch (err) {

        console.error("Generate meals error:", err);
        showError("Failed to generate meal plan. Please try again.");

    } finally {

        button.innerHTML = "✨ Generate Meal Plan";
        button.disabled = false;

    }
}

/* ================================
RENDER MEALS
================================ */

function renderList(id, foods) {

    const list = document.getElementById(id);
    if (!list) return;

    list.innerHTML = "";

    if (!Array.isArray(foods)) {
        console.warn("Foods not array:", foods);
        return;
    }

    let totalCalories = 0;

    foods.forEach(item => {

        if (!item) return;

        let foodName = item.food || "Food";

        // 🔥 REMOVE ALL EMOJIS FROM AI RESPONSE
        foodName = foodName.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "").trim();

        const quantity = item.quantity || "";
        const calories = Number(item.calories) || 0;
        const protein = Number(item.protein) || 0;

        totalCalories += calories;

        const emoji = getFoodEmoji(foodName);

        const li = document.createElement("li");

        li.innerHTML = `
            <span class="food-name">
                ${emoji} ${foodName}
            </span>

            <span class="food-info">
                ${quantity} • ${calories} kcal • ${protein}g protein
            </span>
        `;

        list.appendChild(li);

    });

    const caloriesLabel = document.getElementById(id.replace("List", "Calories"));

    if (caloriesLabel) {
        caloriesLabel.textContent = `${totalCalories} kcal`;
    }

}


function renderMeals(data) {

    if (!data) {
        console.error("No meal data received");
        return;
    }

    console.log("Rendering meals:", data);

    // render each meal
    renderList("breakfastList", data.breakfast || []);
    renderList("lunchList", data.lunch || []);
    renderList("dinnerList", data.dinner || []);
    renderList("snackList", data.snack || []);

}

function getFoodEmoji(food) {

    if (!food) return "🍽";

    const f = food.toLowerCase();

    // proteins
    if (f.includes("egg")) return "🥚";
    if (f.includes("chicken")) return "🍗";
    if (f.includes("beef") || f.includes("steak")) return "🥩";
    if (f.includes("pork")) return "🍖";
    if (f.includes("turkey")) return "🦃";
    if (f.includes("fish") || f.includes("salmon") || f.includes("tuna")) return "🐟";
    if (f.includes("shrimp") || f.includes("prawn")) return "🍤";
    if (f.includes("tofu")) return "🧊";

    // dairy
    if (f.includes("yogurt")) return "🥛";
    if (f.includes("milk")) return "🥛";
    if (f.includes("cheese")) return "🧀";
    if (f.includes("cottage")) return "🥛";

    // grains / carbs
    if (f.includes("rice")) return "🍚";
    if (f.includes("quinoa")) return "🌾";
    if (f.includes("oat") || f.includes("oatmeal")) return "🥣";
    if (f.includes("bread") || f.includes("toast")) return "🍞";
    if (f.includes("pasta") || f.includes("noodle")) return "🍝";
    if (f.includes("bagel")) return "🥯";
    if (f.includes("tortilla")) return "🌯";

    // vegetables
    if (f.includes("broccoli")) return "🥦";
    if (f.includes("spinach") || f.includes("kale") || f.includes("lettuce")) return "🥬";
    if (f.includes("carrot")) return "🥕";
    if (f.includes("tomato")) return "🍅";
    if (f.includes("pepper")) return "🫑";
    if (f.includes("corn")) return "🌽";
    if (f.includes("potato") || f.includes("sweet potato")) return "🥔";
    if (f.includes("cucumber")) return "🥒";
    if (f.includes("onion")) return "🧅";
    if (f.includes("mushroom")) return "🍄";

    // fruits
    if (f.includes("banana")) return "🍌";
    if (f.includes("apple")) return "🍎";
    if (f.includes("berry") || f.includes("strawberry")) return "🍓";
    if (f.includes("blueberry")) return "🫐";
    if (f.includes("grape")) return "🍇";
    if (f.includes("orange")) return "🍊";
    if (f.includes("lemon")) return "🍋";
    if (f.includes("peach")) return "🍑";
    if (f.includes("pineapple")) return "🍍";
    if (f.includes("mango")) return "🥭";
    if (f.includes("watermelon")) return "🍉";

    // fats
    if (f.includes("avocado")) return "🥑";
    if (f.includes("olive oil")) return "🫒";
    if (f.includes("butter")) return "🧈";
    if (f.includes("almond") || f.includes("nut")) return "🥜";
    if (f.includes("peanut")) return "🥜";

    // snacks
    if (f.includes("cookie")) return "🍪";
    if (f.includes("cake")) return "🍰";
    if (f.includes("chocolate")) return "🍫";
    if (f.includes("ice cream")) return "🍨";

    return "🍽";
}

function getCurrentMealFoods(type) {

    const items = document.querySelectorAll(`#${type}List li`);

    const foods = [];

    items.forEach(li => {

        const text = li.innerText;

        foods.push({
            food: text
        });

    });

    return foods;

}

/* ================================
REPLACE MEAL
================================ */

async function replaceMeal(type, event) {

    const button = event.target;

    button.innerHTML = "⏳ Loading...";
    button.disabled = true;

    try {

        const res = await fetch(`${API}/ai/replace-meal`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },

            body: JSON.stringify({

                meal_type: type,

                current_meals: {
                    [type]: getCurrentMealFoods(type)
                },
                

                calories: userCalories,
                protein: userProtein,
                goal: userGoal,
                user_profile: userProfile,
                preferences: getMealPreferences()

            })

        });

        if (!res.ok) {
            const err = await res.text();
            console.error("Replace meal error:", err);
            throw new Error("Server error");
        }

        const data = await res.json();

        console.log("REPLACE RESPONSE:", data);

        const foods = data[type] || data.meal;

        renderList(`${type}List`, foods);

    }
    catch (err) {

        console.error(err);
        showError("Failed to replace meal");

    }
    finally {

        button.innerHTML = "Replace Meal";
        button.disabled = false;

    }

}


/* ================================
DIET BUTTON ACTIVE STATE
================================ */

document.querySelectorAll(".diet-options button").forEach(btn => {

    btn.addEventListener("click", () => {

        document.querySelectorAll(".diet-options button")
            .forEach(b => b.classList.remove("active"));

        btn.classList.add("active");

    });

});
