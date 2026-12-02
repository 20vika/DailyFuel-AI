const API = "http://127.0.0.1:8000";

/* =========================
REDIRECT IF ALREADY LOGGED IN
========================= */

const existingToken = localStorage.getItem("token");

if (existingToken) {

    const path = window.location.pathname;

    if (path.includes("auth.html")) {
        window.location.href = "./dashboard.html";
    }

}

/* =========================
THEME TOGGLE
========================= */

const themeToggle = document.getElementById("themeToggle");
const body = document.body;

const savedTheme = localStorage.getItem("dailyfuel-theme");

if (savedTheme === "dark") {
    body.classList.add("dark-mode");
}

if (themeToggle) {
    themeToggle.addEventListener("click", () => {

        body.classList.toggle("dark-mode");

        if (body.classList.contains("dark-mode")) {
            localStorage.setItem("dailyfuel-theme", "dark");
        } else {
            localStorage.setItem("dailyfuel-theme", "light");
        }

    });
}

/* =========================
ERROR HANDLING
========================= */

function showError(inputId, message) {

    const input = document.getElementById(inputId);
    const formGroup = input.closest(".form-group");

    let error = formGroup.querySelector(".form-error");

    if (!error) {
        error = document.createElement("div");
        error.className = "form-error";
        formGroup.appendChild(error);
    }

    error.textContent = message;
    input.classList.add("input-error");
}

function clearErrors() {

    document.querySelectorAll(".form-error").forEach(e => e.remove());
    document.querySelectorAll(".input-error").forEach(e => e.classList.remove("input-error"));

}

/* =========================
AUTH ELEMENTS
========================= */

const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");

const showRegister = document.getElementById("showRegister");
const showLogin = document.getElementById("showLogin");

const authMessage = document.getElementById("authMessage");

/* =========================
TAB SWITCHING
========================= */

if (showRegister && showLogin) {

    showRegister.addEventListener("click", () => {

        registerForm.classList.remove("hidden");
        loginForm.classList.add("hidden");

        showRegister.classList.add("active");
        showLogin.classList.remove("active");

        authMessage.classList.add("hidden");

    });

    showLogin.addEventListener("click", () => {

        loginForm.classList.remove("hidden");
        registerForm.classList.add("hidden");

        showLogin.classList.add("active");
        showRegister.classList.remove("active");

        authMessage.classList.add("hidden");

    });

}

/* =========================
EMAIL VALIDATION
========================= */

function isValidEmail(email) {

    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);

}

/* =========================
REGISTER
========================= */

if (registerForm) {

    registerForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        clearErrors();

        const name = document.getElementById("registerName").value.trim();
        const email = document.getElementById("registerEmail").value.trim();
        const password = document.getElementById("registerPassword").value.trim();

        if (!name) {
            showError("registerName", "Name is required");
            return;
        }

        if (!email) {
            showError("registerEmail", "Email is required");
            return;
        }

        if (!isValidEmail(email)) {
            showError("registerEmail", "Invalid email format");
            return;
        }

        if (!password) {
            showError("registerPassword", "Password is required");
            return;
        }

        if (password.length < 8) {
            showError("registerPassword", "Password must be at least 8 characters");
            return;
        }

        try {

            const response = await fetch(
                `${API}/register?name=${encodeURIComponent(name)}&email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`,
                {
                    method: "POST"
                }
            );

            const data = await response.json();

            if (!response.ok) {

                showError("registerEmail", data.detail || "Registration failed");
                return;

            }

            localStorage.setItem("token", data.access_token);
            window.location.href = "register.html";

        } catch (err) {

            console.error(err);
            showError("registerEmail", "Server error");

        }

    });

}

/* =========================
LOGIN
========================= */

if (loginForm) {

    loginForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        clearErrors();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value.trim();

        if (!email) {
            showError("loginEmail", "Email is required");
            return;
        }

        if (!password) {
            showError("loginPassword", "Password is required");
            return;
        }

        try {

            const response = await fetch(
                `${API}/login?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`,
                {
                    method: "POST"
                }
            );

            const data = await response.json();

            if (!response.ok) {

                let message = "Login failed";

                if (data && data.detail) {

                    if (typeof data.detail === "string") {
                        message = data.detail;
                    }

                    else if (Array.isArray(data.detail)) {
                        message = data.detail[0].msg;
                    }

                }

                showError("loginPassword", message);
                return;
            }

            /* SAVE TOKEN */

            localStorage.setItem("token", data.access_token);

            try {

                const check = await fetch(`${API}/body-info`, {
                    headers: {
                        Authorization: "Bearer " + data.access_token
                    }
                });

                const bodyInfo = await check.json();

                /* IF USER ALREADY FILLED BODY INFO */

                if (bodyInfo && bodyInfo.id) {
                    window.location.href = "dashboard.html";
                }

                /* FIRST LOGIN → NEED BODY INFO */

                else {
                    window.location.href = "register.html";
                }

            } catch (err) {

                console.error(err);

                /* fallback */

                window.location.href = "register.html";

            }

        } catch (err) {

            console.error(err);
            showError("loginPassword", "Server error");

        }

    });

}

/* =========================
LOGOUT
========================= */

function logout() {

    localStorage.removeItem("token");
    window.location.href = "auth.html";

}

/* =========================
AUTH CHECK
========================= */

function requireAuth() {

    const token = localStorage.getItem("token");

    if (!token) {
        window.location.href = "auth.html";
    }

}

/* =========================
REGISTER PAGE (BODY INFO)
========================= */

const userForm = document.getElementById("userForm");

if (userForm) {

    /* ---------- CUSTOM SELECT DROPDOWNS ---------- */

    document.querySelectorAll(".custom-select").forEach(select => {

        const trigger = select.querySelector(".select-trigger");
        const options = select.querySelectorAll(".select-option");
        const text = select.querySelector(".select-text");
        const hiddenInput = document.getElementById(select.dataset.select);

        trigger.addEventListener("click", () => {

            document.querySelectorAll(".custom-select").forEach(s => {
                if (s !== select) s.classList.remove("open");
            });

            select.classList.toggle("open");

        });

        options.forEach(option => {

            option.addEventListener("click", () => {

                const value = option.dataset.value;

                text.textContent = option.textContent;
                hiddenInput.value = value;

                select.classList.remove("open");

            });

        });

    });

    document.addEventListener("click", e => {

        if (!e.target.closest(".custom-select")) {
            document.querySelectorAll(".custom-select").forEach(s => s.classList.remove("open"));
        }

    });


    /* ---------- FORM SUBMIT ---------- */

    userForm.addEventListener("submit", async function (e) {

        e.preventDefault();

        clearErrors();

        const submitBtn = userForm.querySelector("button[type='submit']");

        const name = document.getElementById("fullName").value.trim();
        const age = Number(document.getElementById("age").value);
        const weight = Number(document.getElementById("weight").value);
        const height = Number(document.getElementById("height").value);

        const gender = document.getElementById("gender").value;
        const activity = document.getElementById("activity").value;
        const goal = document.getElementById("goal").value;
        const goalWeight = parseFloat(
            document.getElementById("goal_weight").value
        )


        /* ---------- VALIDATION ---------- */

        if (!name) {
            showError("fullName", "Full name is required");
            return;
        }

        if (!age) {
            showError("age", "Age is required");
            return;
        }

        if (age < 10) {
            showError("age", "Age cannot be below 10");
            return;
        }

        if (age > 120) {
            showError("age", "Age cannot be above 120");
            return;
        }

        if (!weight) {
            showError("weight", "Weight is required");
            return;
        }

        if (weight < 20) {
            showError("weight", "Weight cannot be below 20 kg");
            return;
        }

        if (weight > 600) {
            showError("weight", "Weight cannot exceed 600 kg");
            return;
        }
        if (!goalWeight) {
            showError("goal_weight", "Goal weight is required")
            return

        }
        if (goalWeight < 40 || goalWeight > 300) {
            showError("goal_weight",
                "Goal weight must be between 40kg and 300kg")
            return
        }

        if (goal === "lose" && goalWeight >= weight) {
            showError("goal_weight",
                "Goal weight must be lower than current weight")
            return
        }
        if (goal === "gain" && goalWeight <= weight) {
            showError("goal_weight",
                "Goal weight must be higher than current weight")
            return
        }

        if (!height) {
            showError("height", "Height is required");
            return;
        }

        if (height < 50) {
            showError("height", "Height cannot be below 50 cm");
            return;
        }

        if (height > 250) {
            showError("height", "Height cannot exceed 250 cm");
            return;
        }

        if (!gender) {
            showError("gender", "Gender is required");
            return;
        }

        if (!activity) {
            showError("activity", "Activity level is required");
            return;
        }

        if (!goal) {
            showError("goal", "Goal is required");
            return;
        }

        /* ---------- CALCULATE CALORIES ---------- */

        let bmr;

        if (gender === "male") {
            bmr = 10 * weight + 6.25 * height - 5 * age + 5;
        } else {
            bmr = 10 * weight + 6.25 * height - 5 * age - 161;
        }

        const activityMultiplier = {
            sedentary: 1.2,
            light: 1.375,
            moderate: 1.55,
            active: 1.725
        };

        let calories = bmr * (activityMultiplier[activity] || 1.2);

        if (goal === "lose") calories -= 500;
        if (goal === "gain") calories += 300;

        calories = Math.round(calories);


        /* ---------- MACROS ---------- */

        const protein = Math.round(weight * 2);
        const fat = Math.round(weight * 0.8);
        const carbs = Math.round((calories - (protein * 4 + fat * 9)) / 4);


        /* ---------- SAVE DATA ---------- */

        submitBtn.disabled = true;
        submitBtn.textContent = "Saving...";

        try {

            const token = localStorage.getItem("token");

            if (!token) {

                const authMessage = document.getElementById("authMessage");

                if (authMessage) {
                    authMessage.textContent = "You must login first.";
                    authMessage.style.display = "block";
                    authMessage.style.color = "#ef4444";
                    authMessage.style.fontWeight = "600";
                    authMessage.style.marginBottom = "16px";
                }

                return;
            }

            const response = await fetch(`${API}/body-info`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify({
                    age: age,
                    weight: weight,
                    goal_weight: goalWeight,
                    height: height,
                    gender: gender,
                    activity_level: activity,
                    goal: goal
                })

            });

            if (!response.ok) {

                const authMessage = document.getElementById("authMessage");

                if (authMessage) {
                    authMessage.textContent = "Unable to save your information. Please try again.";
                    authMessage.style.display = "block";
                    authMessage.style.color = "#ef4444";
                    authMessage.style.fontWeight = "600";
                    authMessage.style.marginBottom = "16px";
                }

                submitBtn.disabled = false;
                submitBtn.textContent = "Continue";
                return;
            }

            window.location.href = "dashboard.html";

        } catch (err) {

            console.error(err);

            submitBtn.disabled = false;
            submitBtn.textContent = "Continue";

            const authMessage = document.getElementById("authMessage");

            if (authMessage) {
                authMessage.textContent = "Server error. Please try again.";
                authMessage.style.display = "block";
                authMessage.style.color = "#ef4444";
                authMessage.style.fontWeight = "600";
                authMessage.style.marginBottom = "16px";
            }

        }

    });

}


const params = new URLSearchParams(window.location.search);

if (params.get("login") === "true") {

    if (loginForm && registerForm) {

        loginForm.classList.remove("hidden");
        registerForm.classList.add("hidden");

        showLogin.classList.add("active");
        showRegister.classList.remove("active");

    }

}