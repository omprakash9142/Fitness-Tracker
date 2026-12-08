const STORAGE_KEY = "fitTrackActivities";

const activityForm = document.getElementById("activityForm");
const activityType = document.getElementById("activityType");
const durationInput = document.getElementById("duration");
const stepsInput = document.getElementById("steps");
const caloriesInput = document.getElementById("calories");
const activityList = document.getElementById("activityList");
const emptyMessage = document.getElementById("emptyMessage");
const formMessage = document.getElementById("formMessage");
const submitBtn = document.getElementById("submitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const clearAllBtn = document.getElementById("clearAllBtn");

let activities = loadActivities();
let editingId = null;

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

function loadActivities() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

        if (!Array.isArray(saved)) {
            return [];
        }

        return saved.filter(item =>
            item &&
            typeof item.id === "string" &&
            typeof item.type === "string" &&
            Number.isFinite(item.duration) &&
            Number.isFinite(item.steps) &&
            Number.isFinite(item.calories) &&
            typeof item.date === "string"
        );
    } catch (error) {
        return [];
    }
}

function saveActivities() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(activities));
        return true;
    } catch (error) {
        formMessage.textContent =
            "Unable to save data in this browser. Check browser storage settings.";
        return false;
    }
}

function getTotals() {
    const today = new Date().toDateString();

    const todayActivities = activities.filter(item =>
        new Date(item.date).toDateString() === today
    );

    return todayActivities.reduce((totals, item) => {
        totals.steps += item.steps;
        totals.calories += item.calories;
        totals.minutes += item.duration;
        return totals;
    }, { steps: 0, calories: 0, minutes: 0 });
}

function updateProgressBar(id, value, goal) {
    const percentage = Math.min((value / goal) * 100, 100);
    document.getElementById(id).style.width = `${percentage}%`;
}

function updateDashboard() {
    const totals = getTotals();

    document.getElementById("totalSteps").textContent =
        totals.steps.toLocaleString("en-IN");

    document.getElementById("totalCalories").textContent =
        totals.calories.toLocaleString("en-IN");

    document.getElementById("totalMinutes").textContent =
        totals.minutes.toLocaleString("en-IN");

    document.getElementById("stepsGoalText").textContent =
        `${totals.steps.toLocaleString("en-IN")} / 10,000`;

    document.getElementById("caloriesGoalText").textContent =
        `${totals.calories.toLocaleString("en-IN")} / 500 kcal`;

    document.getElementById("minutesGoalText").textContent =
        `${totals.minutes.toLocaleString("en-IN")} / 60 min`;

    updateProgressBar("stepsProgress", totals.steps, 10000);
    updateProgressBar("caloriesProgress", totals.calories, 500);
    updateProgressBar("minutesProgress", totals.minutes, 60);
}

function renderActivities() {
    activityList.replaceChildren();

    const sortedActivities = [...activities].sort(
        (a, b) => new Date(b.date) - new Date(a.date)
    );

    sortedActivities.forEach(item => {
        const row = document.createElement("tr");

        const values = [
            item.type,
            `${item.duration} min`,
            item.steps.toLocaleString("en-IN"),
            `${item.calories} kcal`,
            new Date(item.date).toLocaleDateString("en-IN")
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionsCell = document.createElement("td");
        const actionButtons = document.createElement("div");
        actionButtons.className = "action-buttons";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editActivity(item.id));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteActivity(item.id));

        actionButtons.append(editButton, deleteButton);
        actionsCell.appendChild(actionButtons);
        row.appendChild(actionsCell);

        activityList.appendChild(row);
    });

    emptyMessage.hidden = activities.length > 0;
    clearAllBtn.disabled = activities.length === 0;

    updateDashboard();
}

function resetForm() {
    activityForm.reset();
    editingId = null;
    submitBtn.textContent = "Add Activity";
    cancelEditBtn.hidden = true;
    formMessage.textContent = "";
}

activityForm.addEventListener("submit", event => {
    event.preventDefault();

    const type = activityType.value;
    const duration = Number(durationInput.value);
    const steps = Number(stepsInput.value);
    const calories = Number(caloriesInput.value);

    if (!type || !Number.isInteger(duration) || duration < 1 ||
        duration > 1440 || !Number.isInteger(steps) || steps < 0 ||
        steps > 100000 || !Number.isInteger(calories) ||
        calories < 0 || calories > 10000) {
        formMessage.textContent = "Please enter valid activity details.";
        return;
    }

    const now = new Date();

    if (editingId) {
        const index = activities.findIndex(item => item.id === editingId);

        if (index === -1) {
            resetForm();
            renderActivities();
            return;
        }

        activities[index] = {
            ...activities[index],
            type,
            duration,
            steps,
            calories
        };

        formMessage.textContent = "Activity updated successfully!";
    } else {
        activities.push({
            id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
            type,
            duration,
            steps,
            calories,
            date: now.toISOString()
        });

        formMessage.textContent = "Activity added successfully!";
    }

    if (!saveActivities()) {
        return;
    }

    renderActivities();
    activityForm.reset();
    editingId = null;
    submitBtn.textContent = "Add Activity";
    cancelEditBtn.hidden = true;
});

function editActivity(id) {
    const item = activities.find(activity => activity.id === id);

    if (!item) return;

    editingId = id;
    activityType.value = item.type;
    durationInput.value = item.duration;
    stepsInput.value = item.steps;
    caloriesInput.value = item.calories;

    submitBtn.textContent = "Update Activity";
    cancelEditBtn.hidden = false;
    formMessage.textContent = "Edit the fields and click Update Activity.";

    activityForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

function deleteActivity(id) {
    const confirmed = confirm("Are you sure you want to delete this activity?");

    if (!confirmed) return;

    const previousActivities = activities;
    activities = activities.filter(item => item.id !== id);

    if (!saveActivities()) {
        activities = previousActivities;
        return;
    }

    if (editingId === id) {
        resetForm();
    }

    renderActivities();
}

cancelEditBtn.addEventListener("click", resetForm);

clearAllBtn.addEventListener("click", () => {
    if (activities.length === 0) return;

    const confirmed = confirm("Delete all recorded activities? This cannot be undone.");

    if (!confirmed) return;

    const previousActivities = activities;
    activities = [];

    if (!saveActivities()) {
        activities = previousActivities;
        return;
    }

    resetForm();
    renderActivities();
});

renderActivities();