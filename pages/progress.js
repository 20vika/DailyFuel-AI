requireAuth();

// ==========================
// LOAD TODAY DATA
// ==========================

async function loadToday() {

    const token = localStorage.getItem("token");

    const res = await fetch(`${API}/progress/today`, {
        headers: {
            "Authorization": `Bearer ${token}`
        }
    });

    const data = await res.json();

    if (!data) return;

    // ✅ SHOW TODAY VALUES (NOT TARGET)

    document.getElementById("todayWeight").textContent =
        data.weight ? data.weight + " kg" : "-";

    document.getElementById("todayCalories").textContent =
        data.calories ? data.calories + " kcal" : "-";

    document.getElementById("todayWater").textContent =
        data.water ? data.water + " L" : "-";

    document.getElementById("todayWorkout").textContent =
        data.workout || "-";

    // ✅ AUTOFILL INPUTS

    if (data.weight)
        document.getElementById("weightInput").value = data.weight;

    if (data.calories)
        document.getElementById("caloriesInput").value = data.calories;

    if (data.water)
        document.getElementById("waterInput").value = data.water;

    if (data.workout)
        document.getElementById("workoutInput").value = data.workout;
}


// ==========================
// LOAD WEEK HISTORY
// ==========================

async function loadWeek() {

    const token = localStorage.getItem("token");

    const res = await fetch(`${API}/progress/week`, {
        headers: {
            "Authorization": `Bearer ${token}`
        }
    });

    const logs = await res.json();

    const table = document.getElementById("historyTable");

    table.innerHTML = "";

    logs.forEach(log => {

        const row = document.createElement("tr");

        row.innerHTML = `
        <td>${log.date}</td>
        <td>${log.weight}</td>
        <td>${log.calories}</td>
        <td>${log.water}</td>
        <td>${log.workout}</td>
        `;

        table.appendChild(row);

    });

}


// ==========================
// SAVE PROGRESS (FIXED)
// ==========================

async function saveProgress() {

    const token = localStorage.getItem("token");

    const weight = parseFloat(document.getElementById("weightInput").value);
    const calories = parseFloat(document.getElementById("caloriesInput").value);
    const water = parseFloat(document.getElementById("waterInput").value);
    const workout = document.getElementById("workoutInput").value.trim();

    // VALIDATIONS

    if (!weight || weight < 30 || weight > 300) {
        return showError("Weight must be between 30-300 kg");
    }

    if (!calories || calories < 500 || calories > 6000) {
        return showError("Calories must be between 500-6000");
    }

    if (water < 0 || water > 10) {
        return showError("Water must be between 0-10 liters");
    }

    if (!workout || /^[0-9]+$/.test(workout)) {
        return showError("Workout must be text");
    }

    try {

        // ✅ FIXED ENDPOINT (IMPORTANT)

        const res = await fetch(`${API}/progress/`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },

            body: JSON.stringify({
                weight,
                calories,
                water,
                workout
            })

        });

        if (!res.ok) {

            const err = await res.json();
            console.error("Backend error:", err);

            return showError(err.detail || "Failed to save progress.");
        }

        showSuccess("Today's progress saved.");

        // ✅ REFRESH EVERYTHING

        await loadToday();
        await loadWeek();

        // if you have these functions
        if (typeof loadWeightChart === "function")
            await loadWeightChart();

        if (typeof updateGoalProgress === "function")
            await updateGoalProgress();

    }

    catch (err) {

        console.error("Network error:", err);
        showError("Server connection failed.");

    }

}


// ==========================
// SUCCESS MESSAGE
// ==========================

function showSuccess(message) {

    const box = document.getElementById("progressMessage");

    box.innerText = message;
    box.style.display = "block";

    box.style.background = "rgba(0,200,120,0.12)";
    box.style.color = "#0f9d58";
    box.style.border = "1px solid rgba(0,200,120,0.3)";
    box.style.padding = "12px 16px";
    box.style.borderRadius = "10px";
    box.style.marginBottom = "14px";
}


// ==========================
// ERROR MESSAGE
// ==========================

function showError(message) {

    const box = document.getElementById("progressMessage");

    box.innerText = message;
    box.style.display = "block";

    box.style.background = "rgba(255,80,80,0.12)";
    box.style.color = "#d93025";
    box.style.border = "1px solid rgba(255,80,80,0.3)";
    box.style.padding = "12px 16px";
    box.style.borderRadius = "10px";
    box.style.marginBottom = "14px";
}


// ==========================
// INITIAL LOAD
// ==========================

loadToday();
loadWeek();