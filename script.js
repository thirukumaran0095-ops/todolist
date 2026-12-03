// StudySpace - Student Task Planner
const $ = id => document.getElementById(id);
const taskForm = $("taskForm");
const taskTitle = $("taskTitle");
const subject = $("subject");
const category = $("category");
const priority = $("priority");
const dueDate = $("dueDate");
const description = $("description");
const taskList = $("taskList");
const searchInput = $("searchInput");
const statusFilter = $("statusFilter");
const priorityFilter = $("priorityFilter");
const sortFilter = $("sortFilter");
let tasks = [];
let editingId = null;
let toastTimer;
// 1. Load and save tasks
try {
    const saved = JSON.parse(localStorage.getItem("studyspace_tasks"));
    if (Array.isArray(saved)) tasks = saved;
} catch (error) {
    console.error("Unable to load tasks:", error);
}
function saveTasks() {
    try {
        localStorage.setItem("studyspace_tasks", JSON.stringify(tasks));
        return true;
    } catch (error) {
        showToast("Unable to save tasks permanently!", true);
        return false;
    }
}
// 2. Date helpers
function displayDate() {
    $("currentDate").textContent = new Date().toLocaleDateString("en-IN", {
        weekday: "long", day: "numeric", month: "short", year: "numeric"
    });

}
function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}
function isOverdue(task) {
    return !task.completed && task.dueDate && task.dueDate < getToday();
}
function formatDate(date) {
    if (!date) return "No due date";
    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
        day: "numeric", month: "short", year: "numeric"
    });
}
// 3. Add or update a task
taskForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const titleValue = taskTitle.value.trim();
    const subjectValue = subject.value.trim();
    if (!titleValue || !subjectValue || !dueDate.value) {
        showToast("Please fill all required fields!", true);
        return;
    }
    const details = {
        title: titleValue,
        subject: subjectValue,
        category: category.value,
        priority: priority.value,
        dueDate: dueDate.value,
        description: description.value.trim()
    };
    let message;
    if (editingId !== null) {
        tasks = tasks.map(task => task.id === editingId ? { ...task, ...details } : task);
        message = "Task updated successfully!";
    } else {
        tasks.unshift({
            id: Date.now().toString() + Math.random().toString(36).slice(2, 8),

            ...details,
            completed: false,
            createdAt: Date.now()
        });
        message = "New task added successfully!";
    }
    const saved = saveTasks();
    resetForm();
    renderTasks();
    if (saved) showToast(message);
});
// 4. Search, filter, sort and display tasks
function renderTasks() {
    taskList.replaceChildren();
    const search = searchInput.value.toLowerCase().trim();
    const filteredTasks = tasks.filter(task => {
        const matchesSearch = [task.title, task.subject, task.category]
            .some(value => value.toLowerCase().includes(search));
        let matchesStatus = true;
        if (statusFilter.value === "Completed") matchesStatus = task.completed;
        if (statusFilter.value === "Pending") matchesStatus = !task.completed;
        if (statusFilter.value === "Overdue") matchesStatus = isOverdue(task);
        const matchesPriority = priorityFilter.value === "All" || task.priority === priorityFilter.value;
        return matchesSearch && matchesStatus && matchesPriority;
    });
    const priorityOrder = { High: 1, Medium: 2, Low: 3 };
    if (sortFilter.value === "Newest") filteredTasks.sort((a, b) => b.createdAt - a.createdAt);
    if (sortFilter.value === "Oldest") filteredTasks.sort((a, b) => a.createdAt - b.createdAt);
    if (sortFilter.value === "DueDate") filteredTasks.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    if (sortFilter.value === "Priority") filteredTasks.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    $("taskCount").textContent = `${filteredTasks.length} Tasks`;
    $("emptyState").classList.toggle("hidden", filteredTasks.length !== 0);
    filteredTasks.forEach(task => {
        const item = document.createElement("div");
        item.className = `task-item ${task.priority.toLowerCase()}`;
        if (task.completed) item.classList.add("completed-task");
        item.innerHTML = `
<div class="task-top">
<input type="checkbox" class="task-checkbox" aria-label="Mark task as completed">
<div class="task-content">

<h3 class="task-title"></h3>
<p class="task-subject"></p>
<p class="task-description"></p>
<div class="task-meta">
<span class="badge category-badge"></span>
<span class="badge priority-badge"></span>
<span class="due-date"></span>
</div>
<div class="task-actions">
<button class="edit-btn">Edit</button>
<button class="delete-btn">Delete</button>
</div>
</div>
</div>`;
        // Use textContent for user-entered text.
        item.querySelector(".task-title").textContent = task.title;
        item.querySelector(".task-subject").textContent = "Subject: " + task.subject;
        const notes = item.querySelector(".task-description");
        notes.textContent = task.description;
        notes.classList.toggle("hidden", !task.description);
        item.querySelector(".category-badge").textContent = task.category;
        const badge = item.querySelector(".priority-badge");
        badge.textContent = task.priority;
        badge.classList.add("priority-" + task.priority.toLowerCase());
        item.querySelector(".due-date").textContent = "\u{1f4c5} " + formatDate(task.dueDate);
        if (isOverdue(task) || task.completed) {
            const status = document.createElement("span");
            status.className = "badge " + (task.completed ? "completed-label" : "overdue-label");
            status.textContent = task.completed ? "Completed" : "Overdue";
            item.querySelector(".task-meta").appendChild(status);
        }
        const checkbox = item.querySelector(".task-checkbox");
        checkbox.checked = task.completed;
        checkbox.addEventListener("change", () => toggleTask(task.id));
        item.querySelector(".edit-btn").addEventListener("click", () => editTask(task.id));
        item.querySelector(".delete-btn").addEventListener("click", () => deleteTask(task.id));
        taskList.appendChild(item);
    });
    updateDashboard();
}
// 5. Complete, edit and delete tasks

function toggleTask(id) {
    const task = tasks.find(task => task.id === id);
    if (!task) return;
    task.completed = !task.completed;
    const saved = saveTasks();
    renderTasks();
    if (saved) showToast(task.completed ? "Great work! Task completed." : "Task marked as pending.");
}
function editTask(id) {
    const task = tasks.find(task => task.id === id);
    if (!task) return;
    editingId = task.id;
    taskTitle.value = task.title;
    subject.value = task.subject;
    category.value = task.category;
    priority.value = task.priority;
    dueDate.value = task.dueDate;
    description.value = task.description;
    $("formTitle").textContent = "Edit Task";
    $("submitBtn").textContent = "Update Task";
    $("cancelBtn").classList.remove("hidden");
    window.scrollTo({
        top: Math.max(0, taskForm.getBoundingClientRect().top + window.scrollY - 150),
        behavior: "smooth"
    });
    taskTitle.focus({ preventScroll: true });
}
function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;
    tasks = tasks.filter(task => task.id !== id);
    if (editingId === id) resetForm();
    const saved = saveTasks();
    renderTasks();
    if (saved) showToast("Task deleted successfully!");
}
function resetForm() {
    taskForm.reset();
    editingId = null;
    dueDate.value = getToday();
    $("formTitle").textContent = "Create New Task";
    $("submitBtn").textContent = "+ Add Task";
    $("cancelBtn").classList.add("hidden");

}
$("cancelBtn").addEventListener("click", resetForm);
// 6. Dashboard and progress
function updateDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;
    const overdue = tasks.filter(isOverdue).length;
    $("totalTasks").textContent = total;
    $("completedTasks").textContent = completed;
    $("pendingTasks").textContent = pending;
    $("overdueTasks").textContent = overdue;
    const percentage = total ? Math.round(completed / total * 100) : 0;
    $("progressText").textContent = percentage + "%";
    $("progressFill").style.width = percentage + "%";
    let message;
    if (!total) message = "Start adding tasks to begin your journey!";
    else if (percentage === 100) message = "Excellent! You have completed all your tasks.";
    else if (percentage >= 50) message = "Great progress! Keep going.";
    else message = `${completed} of ${total} tasks completed. Keep studying!`;
    $("progressMessage").textContent = message;
    $("clearCompleted").disabled = completed === 0;
}
searchInput.addEventListener("input", renderTasks);
[statusFilter, priorityFilter, sortFilter].forEach(element => {
    element.addEventListener("change", renderTasks);
});
$("clearCompleted").addEventListener("click", () => {
    if (!confirm("Do you want to remove all completed tasks?")) return;
    tasks = tasks.filter(task => !task.completed);
    if (editingId !== null && !tasks.some(task => task.id === editingId)) resetForm();
    const saved = saveTasks();
    renderTasks();
    if (saved) showToast("Completed tasks cleared!");
});
// 7. Dark mode
try {
    if (localStorage.getItem("studyspace_theme") === "dark") {
        document.body.classList.add("dark");
        $("themeBtn").textContent = "\u2600 Light Mode";

    }
} catch (error) {
    console.error("Unable to load theme:", error);
}
$("themeBtn").addEventListener("click", () => {
    const dark = document.body.classList.toggle("dark");
    $("themeBtn").textContent = dark ? "\u2600 Light Mode" : "\u263e Dark Mode";
    try {
        localStorage.setItem("studyspace_theme", dark ? "dark" : "light");
    } catch (error) {
        console.error("Unable to save theme:", error);
    }
});
// 8. Notifications and initial load
function showToast(message, isError = false) {
    const toast = $("toast");
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.style.background = isError ? "#dc2626" : "#16a34a";
    toast.classList.add("show");
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
}
displayDate();
dueDate.value = getToday();
renderTasks();
setInterval(() => {
    displayDate();
    renderTasks();
}, 60000);