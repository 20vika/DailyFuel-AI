requireAuth();

const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "auth.html";
}

/* =========================
LOAD BODY INFO
========================= */

async function loadBodyInfo() {

    try {

        const res = await fetch(`${API}/body-info`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await res.json();

        if (!data) {
            window.location.href = "register.html";
            return;
        }

        /* STATS */

        document.getElementById("caloriesValue").textContent = data.calories;

        document.getElementById("proteinValue").textContent = data.protein + "g";
        document.getElementById("carbsValue").textContent = data.carbs + "g";
        document.getElementById("fatValue").textContent = data.fat + "g";

        /* MACRO CHART */

        renderMacroChart(
            data.protein,
            data.carbs,
            data.fat
        );

    } catch (err) {

        console.error("Failed to load body info:", err);

    }

}
/* =========================
LOAD WEEK PROGRESS
========================= */

async function loadWeek() {

    try {

        const token = localStorage.getItem("token");

        const [bodyRes, progressRes] = await Promise.all([
            fetch(`${API}/body-info`, {
                headers: { Authorization: `Bearer ${token}` }
            }),
            fetch(`${API}/progress/week`, {
                headers: { Authorization: `Bearer ${token}` }
            })
        ]);

        const body = await bodyRes.json();
        const logs = await progressRes.json();

        renderWeightChart(logs, body.weight, body.goal_weight);

        updateGoalProgress(body, logs);

    } catch (err) {
        console.error("loadWeek error:", err);
    }
}

/* =========================
WEIGHT CHART
========================= */

let weightChart = null;

function renderWeightChart(progressData, startWeight, goalWeight) {

    const canvas = document.getElementById("weightChart");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    const labels = [];
    const weights = [];

    /* START WEIGHT */

    if (startWeight !== null && startWeight !== undefined) {
        labels.push("Start");
        weights.push(Number(startWeight));
    }

    /* PROGRESS HISTORY */

    if (Array.isArray(progressData)) {

        progressData.forEach(entry => {

            if (!entry || entry.weight === undefined) return;

            const dateLabel = new Date(entry.date).toLocaleDateString(
                "en-US",
                { month: "short", day: "numeric" }
            );

            labels.push(dateLabel);
            weights.push(Number(entry.weight));

        });

    }

    /* PREVENT EMPTY CHART CRASH */

    if (labels.length === 0 || weights.length === 0) {

        labels.push("Start");
        weights.push(startWeight || 0);

    }

    /* DESTROY OLD CHART */

    if (weightChart) {
        weightChart.destroy();
    }

    weightChart = new Chart(ctx, {

        type: "line",

        data: {

            labels: labels,

            datasets: [

                {
                    label: "Weight",

                    data: weights,

                    borderColor: "#7c5cff",
                    backgroundColor: "rgba(124,92,255,.15)",

                    fill: true,
                    tension: 0.4,

                    pointRadius: 6,
                    pointHoverRadius: 8,
                    pointBackgroundColor: "#7c5cff",
                    pointBorderColor: "#ffffff",
                    pointBorderWidth: 2
                },

                {
                    label: "Goal",

                    data: labels.map(() => goalWeight || 0),

                    borderColor: "#22c55e",
                    borderDash: [6, 6],

                    pointRadius: 0,
                    fill: false
                }

            ]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: true
                }

            },

            scales: {

                y: {
                    beginAtZero: false,
                    ticks: {
                        callback: value => value + " kg"
                    }
                }

            }

        }

    });

}
/* =========================
MACRO CHART
========================= */

let macroChart;

function renderMacroChart(protein, carbs, fat) {

    const ctx = document.getElementById("macroChart");

    if (!ctx) return;

    if (macroChart) {
        macroChart.destroy();
    }

    macroChart = new Chart(ctx, {

        type: "doughnut",

        data: {
            labels: ["Protein", "Carbs", "Fat"],
            datasets: [{
                data: [protein, carbs, fat],
                backgroundColor: [
                    "#22c55e",
                    "#3b82f6",
                    "#f97316"
                ]
            }]
        },

        options: {
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }

    });
}
/* =========================
AI COACH
========================= */

async function loadCoachInsight() {

    try {

        const res = await fetch(`${API}/ai/coach`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await res.json();

        document.getElementById("aiInsight").textContent =
            data.insight;

    }

    catch {

        document.getElementById("aiInsight").textContent =
            "Keep logging meals and weight to receive insights.";

    }

}

//Plateu Check

async function checkPlateau() {

    const el = document.getElementById("plateauMessage");

    // 🟡 Loading state
    el.textContent = "Analyzing your progress...";
    el.style.padding = "12px";
    el.style.borderRadius = "10px";

    try {

        const res = await fetch(`${API}/analysis/plateau`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!res.ok) {
            throw new Error("Bad response");
        }

        const data = await res.json();

        // 🔴 PLATEAU
        if (data.plateau) {

            el.textContent =
                `⚠️ ${data.message}. Suggested calories: ${data.suggested_calories}`;

            el.style.background = "rgba(255, 80, 80, 0.12)";
            el.style.color = "#d93025";
            el.style.border = "1px solid rgba(255, 80, 80, 0.3)";
        }

        // 🟢 GOOD PROGRESS
        else if (data.status === "good") {

            el.textContent =
                "✅ You're making great progress. Keep going!";

            el.style.background = "rgba(0, 200, 120, 0.12)";
            el.style.color = "#0f9d58";
            el.style.border = "1px solid rgba(0, 200, 120, 0.3)";
        }


        else {

            el.textContent = data.message;

            el.style.background = "rgba(255, 200, 0, 0.12)";
            el.style.color = "#b7791f";
            el.style.border = "1px solid rgba(255, 200, 0, 0.3)";
        }

    }

    catch (err) {

        console.error("Plateau error:", err);

        el.textContent = "⚠️ Unable to analyze progress.";

        el.style.background = "rgba(200, 200, 200, 0.12)";
        el.style.color = "#555";
        el.style.border = "1px solid rgba(200, 200, 200, 0.3)";
    }

}


//LOGOUT


function logout() {

    localStorage.removeItem("token");

    window.location.href = "auth.html";

}


/* =========================
LOAD WEIGHT CHART DATA
========================= */

async function loadWeightChart() {

    const token = localStorage.getItem("token");

    const res = await fetch(`${API}/progress/chart`, {
        headers: { Authorization: `Bearer ${token}` }
    });

    const data = await res.json();

    renderWeightChart(
        data.progress,
        data.start_weight,
        data.goal_weight
    );

}




// GOAL PROGRESS

function updateGoalProgress(body, logs) {

    if (!body) return;

    const startWeight = Number(body.weight);
    const goalWeight = Number(body.goal_weight);

    let currentWeight = startWeight;

    if (logs && logs.length > 0) {

        logs.sort((a, b) => new Date(a.date) - new Date(b.date));

        currentWeight = Number(logs[logs.length - 1].weight);
    }


    // UI
    document.getElementById("startWeight").textContent = startWeight;
    document.getElementById("goalWeight").textContent = goalWeight;
    document.getElementById("currentWeight").textContent = currentWeight;

    let progress =
        ((startWeight - currentWeight) /
            (startWeight - goalWeight)) * 100;

    progress = Math.max(0, Math.min(100, progress));

    document.getElementById("goalPercent").textContent =
        progress.toFixed(0) + "%";

    const circle = document.querySelector(".ring-progress");

    if (!circle) return;

    const circumference = 326;
    const offset = circumference - (progress / 100) * circumference;

    circle.style.strokeDashoffset = offset;


    if (progress < 20) {
        circle.style.stroke = "#3b82f6";
    } else if (progress < 50) {
        circle.style.stroke = "#f59e0b";
    } else if (progress < 80) {
        circle.style.stroke = "#22c55e";
    } else {
        circle.style.stroke = "#10b981";
    }

}
// STREAK

async function loadStreak() {

    const token = localStorage.getItem("token")

    try {

        const res = await fetch(`${API}/dashboard/streak`, {
            headers: { Authorization: `Bearer ${token}` }
        })

        const data = await res.json()

        const streak = data.streak

        const streakEl = document.getElementById("streakNumber")

        streakEl.textContent = `🔥 ${streak} Days`

        streakEl.classList.remove(
            "streak-gray",
            "streak-orange",
            "streak-red",
            "streak-purple"
        )

        if (streak === 0) {

            streakEl.classList.add("streak-gray")

        } else if (streak <= 3) {

            streakEl.classList.add("streak-orange")

        } else if (streak <= 7) {

            streakEl.classList.add("streak-red")

        } else {

            streakEl.classList.add("streak-purple")

        }

        document.getElementById("streakMessage").textContent =
            data.message

    }
    catch (err) {

        console.error("Streak load failed", err)

    }
}

async function loadCoachInsight() {

    const token = localStorage.getItem("token")

    const res = await fetch(`${API}/dashboard/coach`, {
        headers: { Authorization: `Bearer ${token}` }
    })

    const data = await res.json()

    const card = document.querySelector(".ai-card")
    const text = document.getElementById("aiInsight")

    card.classList.remove(
        "ai-card-good",
        "ai-card-warning",
        "ai-card-info"
    )

    card.classList.add(`ai-card-${data.type}`)

    text.textContent = data.message

}
async function checkPlateau() {

    const token = localStorage.getItem("token")

    const res = await fetch(`${API}/dashboard/plateau`, {
        headers: { Authorization: `Bearer ${token}` }
    })

    const data = await res.json()

    const card = document.querySelector(".plateau-card")
    const text = document.getElementById("plateauMessage")

    card.classList.remove(
        "plateau-warning",
        "plateau-good"
    )

    card.classList.add(`plateau-${data.color}`)

    text.textContent = data.message

}

/* =========================
INITIAL LOAD
========================= */

document.addEventListener("DOMContentLoaded", () => {

    loadBodyInfo();
    loadWeek();
    loadWeightChart();
    loadCoachInsight();
    loadStreak();
    loadCoachInsight()
    checkPlateau()

});