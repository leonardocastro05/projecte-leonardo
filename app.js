const firebaseConfig = {
    apiKey: "AIzaSyDUprcb_h6gIBhIXLLLanSLM82yfxPuKss",
    authDomain: "todo-netlify-73347.firebaseapp.com",
    projectId: "todo-netlify-73347",
    storageBucket: "todo-netlify-73347.firebasestorage.app",
    messagingSenderId: "803031580621",
    appId: "1:803031580621:web:50ea28743a40e873ce8e84"
};

// Initialize Firebase (usant l'objecte global firebase carregat a l'HTML)
firebase.initializeApp(firebaseConfig);

// Obtenir referència a Firestore
const db = firebase.firestore();

// Referència a la col·lecció de tasques
const tasquesRef = db.collection("tasques");

// Elements del DOM
const formTasca = document.getElementById("form-tasca");
const inputTasca = document.getElementById("input-tasca");
const prioritySelect = document.getElementById("priority-select");
const llistaTasques = document.getElementById("llista-tasques");
const emptyState = document.getElementById("empty-state");

// Stats elements
const totalTasksEl = document.getElementById("total-tasks");
const completedTasksEl = document.getElementById("completed-tasks");
const pendingTasksEl = document.getElementById("pending-tasks");

// Filter buttons
const filterButtons = document.querySelectorAll(".filter-btn");
let currentFilter = "all";

// Filter button click handlers
filterButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        filterButtons.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.dataset.filter;
        renderTasks(lastSnapshot);
    });
});

// Store last snapshot for filtering
let lastSnapshot = null;

// Afegir una tasca nova
formTasca.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = inputTasca.value.trim();
    if (!text) return;

    const priority = prioritySelect.value;

    try {
        await tasquesRef.add({
            text: text,
            completada: false,
            priority: priority,
            creatEl: firebase.firestore.FieldValue.serverTimestamp()
        });
        inputTasca.value = "";
        prioritySelect.value = "normal";
    } catch (error) {
        console.error("Error afegint tasca:", error);
    }
});

// Funció per actualitzar estadístiques
function updateStats(tasks) {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completada).length;
    const pending = total - completed;

    totalTasksEl.textContent = total;
    completedTasksEl.textContent = completed;
    pendingTasksEl.textContent = pending;
}

// Funció per renderitzar tasques
function renderTasks(snapshot) {
    if (!snapshot) return;

    llistaTasques.innerHTML = "";
    const tasks = [];

    snapshot.forEach((doc) => {
        tasks.push({ id: doc.id, ...doc.data() });
    });

    // Update stats
    updateStats(tasks);

    // Filter tasks
    let filteredTasks = tasks;
    if (currentFilter === "pending") {
        filteredTasks = tasks.filter(t => !t.completada);
    } else if (currentFilter === "completed") {
        filteredTasks = tasks.filter(t => t.completada);
    }

    // Show/hide empty state
    if (filteredTasks.length === 0) {
        emptyState.classList.add("visible");
    } else {
        emptyState.classList.remove("visible");
    }

    filteredTasks.forEach((tasca) => {
        const li = document.createElement("li");
        li.classList.add("tasca");
        
        // Add priority class
        const priority = tasca.priority || "normal";
        li.classList.add(`priority-${priority}`);
        
        if (tasca.completada) {
            li.classList.add("tasca-completada");
        }

        // Checkbox per marcar completada
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = !!tasca.completada;
        checkbox.addEventListener("change", () => {
            tasquesRef.doc(tasca.id).update({
                completada: checkbox.checked
            });
        });

        // Task content container
        const taskContent = document.createElement("div");
        taskContent.classList.add("task-content");

        // Text de la tasca
        const taskText = document.createElement("span");
        taskText.classList.add("task-text");
        taskText.textContent = tasca.text;

        // Task meta info
        const taskMeta = document.createElement("div");
        taskMeta.classList.add("task-meta");

        // Priority badge
        const priorityBadge = document.createElement("span");
        priorityBadge.classList.add("priority-badge", priority);
        const priorityLabels = {
            urgent: "🔴 Urgent",
            important: "🟡 Important",
            normal: "🟢 Normal"
        };
        priorityBadge.textContent = priorityLabels[priority] || "Normal";

        taskMeta.appendChild(priorityBadge);
        taskContent.appendChild(taskText);
        taskContent.appendChild(taskMeta);

        // Botó eliminar
        const botoEliminar = document.createElement("button");
        botoEliminar.textContent = "🗑️ Esborrar";
        botoEliminar.classList.add("boto-eliminar");
        botoEliminar.addEventListener("click", () => {
            tasquesRef.doc(tasca.id).delete().catch((error) => {
                console.error("Error esborrant tasca:", error);
            });
        });

        li.appendChild(checkbox);
        li.appendChild(taskContent);
        li.appendChild(botoEliminar);
        llistaTasques.appendChild(li);
    });
}

// Escoltar els canvis en temps real
tasquesRef
    .orderBy("creatEl", "asc")
    .onSnapshot((snapshot) => {
        lastSnapshot = snapshot;
        renderTasks(snapshot);
    });