import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

/* =========================================================
   0. FIREBASE CONFIGURATION
========================================================= */
const firebaseConfig = {
  apiKey: "AIzaSyBIM6S1T_R_BYhzWUtuWUwyWFSV3PLMMQA",
  authDomain: "awel-task-manager.firebaseapp.com",
  projectId: "awel-task-manager",
  storageBucket: "awel-task-manager.firebasestorage.app",
  messagingSenderId: "1088548659476",
  appId: "1:1088548659476:web:97b8961daede0784aba201"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/* =========================================================
   1. PWA MANIFEST & INSTALL (ANDROID & WINDOWS)
========================================================= */
let deferredInstallPrompt = null;

(function initPWA() {
  const manifestData = {
    name: "Awel — Personal Task & Deadline Manager",
    short_name: "Awel",
    start_url: "./index.html",
    display: "standalone",
    background_color: "#060812",
    theme_color: "#6366f1",
    icons: [
      {
        src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 192 192'%3E%3Crect width='192' height='192' rx='40' fill='%230f1631'/%3E%3Ctext x='50%25' y='56%25' dominant-baseline='middle' text-anchor='middle' font-size='96' font-weight='bold' fill='white'%3EA%3C/text%3E%3C/svg%3E",
        sizes: "192x192",
        type: "image/svg+xml"
      }
    ]
  };

  const manifestBlob = new Blob([JSON.stringify(manifestData)], { type: "application/json" });
  const link = document.createElement("link");
  link.rel = "manifest";
  link.href = URL.createObjectURL(manifestBlob);
  document.head.appendChild(link);

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });
})();

function triggerAppInstall(platform) {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.then(() => {
      deferredInstallPrompt = null;
    });
    return;
  }

  const modal = document.getElementById("installModal");
  const title = document.getElementById("installModalTitle");
  const body = document.getElementById("installModalBody");

  if (platform === "android") {
    title.textContent = "Install Awel on Android";
    body.innerHTML =
      "Tap your browser's <strong>⋮ Menu</strong> in the top-right corner and select <strong>'Install app'</strong> or <strong>'Add to Home screen'</strong>.";
  } else {
    title.textContent = "Install Awel on Windows";
    body.innerHTML =
      "Click the <strong>Install icon (⊕)</strong> on the right side of your browser address bar, or open <strong>Menu (⋯) → Apps → Install this site as an app</strong>.";
  }
  modal.classList.remove("hidden");
}

document.getElementById("installAndroidBtn")?.addEventListener("click", () => triggerAppInstall("android"));
document.getElementById("installWindowsBtn")?.addEventListener("click", () => triggerAppInstall("windows"));
document.getElementById("closeModalBtn")?.addEventListener("click", () => {
  document.getElementById("installModal")?.classList.add("hidden");
});

/* =========================================================
   2. AUTHENTICATION & DEMO SESSION ENGINE
========================================================= */
let authMode = "login";

function switchAuthTab(mode) {
  authMode = mode;
  document.getElementById("tabLogin").classList.toggle("active", mode === "login");
  document.getElementById("tabRegister").classList.toggle("active", mode === "register");
  document.getElementById("nameFieldGroup").classList.toggle("hidden", mode === "login");
  document.getElementById("authSubmitBtn").textContent =
    mode === "login" ? "Sign In to Workspace" : "Create Account & Enter";
  document.getElementById("authError").textContent = "";
}

document.getElementById("tabLogin")?.addEventListener("click", () => switchAuthTab("login"));
document.getElementById("tabRegister")?.addEventListener("click", () => switchAuthTab("register"));

function isDemoActive() {
  return sessionStorage.getItem("awel_demo_active") === "true";
}

function seedDemoTasks() {
  const now = Date.now();
  const hour = 3600 * 1000;
  return [
    {
      id: "demo-1",
      title: "Submit Systems Analysis Proposal",
      due: new Date(now - 3 * hour).toISOString().slice(0, 16),
      priority: "High",
      category: "School",
      notes: "Upload final PDF to class portal.",
      completed: false
    },
    {
      id: "demo-2",
      title: "Prepare UI Presentation Slides",
      due: new Date(now + 5 * hour).toISOString().slice(0, 16),
      priority: "High",
      category: "Work",
      notes: "Highlight task status filters and deadline alerts.",
      completed: false
    },
    {
      id: "demo-3",
      title: "Evening Workout & Hydration Check",
      due: new Date(now + 24 * hour).toISOString().slice(0, 16),
      priority: "Medium",
      category: "Personal",
      notes: "45 mins cardio session.",
      completed: false
    },
    {
      id: "demo-4",
      title: "Review Database Schema",
      due: new Date(now - 20 * hour).toISOString().slice(0, 16),
      priority: "Low",
      category: "School",
      notes: "Verified primary keys.",
      completed: true
    }
  ];
}

// INDEX.HTML LOGIC
if (document.getElementById("authForm")) {
  if (isDemoActive()) {
    window.location.href = "cy.html";
  }

  onAuthStateChanged(auth, (user) => {
    if (user) window.location.href = "cy.html";
  });

  document.getElementById("authForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("authName").value.trim();
    const email = document.getElementById("authEmail").value.trim();
    const password = document.getElementById("authPassword").value;
    const errorEl = document.getElementById("authError");
    const submitBtn = document.getElementById("authSubmitBtn");

    errorEl.textContent = "";
    submitBtn.disabled = true;

    try {
      if (authMode === "register") {
        if (!name) throw new Error("Please enter your full name.");
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      window.location.href = "cy.html";
    } catch (err) {
      errorEl.textContent = err.message.replace("Firebase: ", "");
      submitBtn.disabled = false;
    }
  });

  // Launch Demo Account (Session-only)
  document.getElementById("demoLoginBtn").addEventListener("click", () => {
    sessionStorage.setItem("awel_demo_active", "true");
    if (!sessionStorage.getItem("awel_demo_tasks")) {
      sessionStorage.setItem("awel_demo_tasks", JSON.stringify(seedDemoTasks()));
    }
    window.location.href = "cy.html";
  });
}

/* =========================================================
   3. DASHBOARD ENGINE (cy.html)
========================================================= */
if (document.getElementById("taskForm")) {
  let currentUser = null;
  let currentFilter = "all";
  let searchQuery = "";
  let cachedTasks = [];

  const userBadge = document.getElementById("userBadge");

  if (isDemoActive()) {
    userBadge.textContent = "Demo Account";
    cachedTasks = JSON.parse(sessionStorage.getItem("awel_demo_tasks") || "[]");
    renderDashboard();
  } else {
    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        window.location.href = "index.html";
        return;
      }
      currentUser = user;
      userBadge.textContent = user.displayName || user.email;
      await fetchFirestoreTasks();
    });
  }

  async function fetchFirestoreTasks() {
    if (!currentUser) return;
    const snap = await getDocs(collection(db, "users", currentUser.uid, "tasks"));
    cachedTasks = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderDashboard();
  }

  function syncDemoStorage() {
    sessionStorage.setItem("awel_demo_tasks", JSON.stringify(cachedTasks));
  }

  document.getElementById("brandResetBtn")?.addEventListener("click", () => {
    currentFilter = "all";
    searchQuery = "";
    const searchInput = document.getElementById("searchInput");
    if (searchInput) searchInput.value = "";
    document.querySelectorAll(".filter-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.filter === "all");
    });
    renderDashboard();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  function getTaskStatus(task) {
    if (task.completed) return "completed";
    return new Date(task.due).getTime() < Date.now() ? "overdue" : "pending";
  }

  function formatDueDate(isoString) {
    return new Date(isoString).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function renderDashboard() {
    let pendingCount = 0;
    let overdueCount = 0;
    let completedCount = 0;

    const enriched = cachedTasks.map((t) => {
      const status = getTaskStatus(t);
      if (status === "completed") completedCount++;
      else if (status === "overdue") overdueCount++;
      else pendingCount++;
      return { ...t, status };
    });

    const total = cachedTasks.length;
    document.getElementById("statTotal").textContent = total;
    document.getElementById("statPending").textContent = pendingCount;
    document.getElementById("statOverdue").textContent = overdueCount;
    document.getElementById("statCompleted").textContent = completedCount;

    document.getElementById("barPending").style.width = total ? `${(pendingCount / total) * 100}%` : "0%";
    document.getElementById("barOverdue").style.width = total ? `${(overdueCount / total) * 100}%` : "0%";
    document.getElementById("barCompleted").style.width = total ? `${(completedCount / total) * 100}%` : "0%";

    const statusRank = { overdue: 1, pending: 2, completed: 3 };
    const filtered = enriched
      .filter((t) => (currentFilter === "all" ? true : t.status === currentFilter))
      .filter((t) => t.title.toLowerCase().includes(searchQuery) || t.category.toLowerCase().includes(searchQuery))
      .sort((a, b) => statusRank[a.status] - statusRank[b.status] || new Date(a.due) - new Date(b.due));

    const listEl = document.getElementById("taskList");
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="glass-card empty-state">No tasks match this view.</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (task) => `
      <article class="glass-card task-item status-${task.status}">
        <div class="task-info">
          <h4 class="task-title-text">${escapeHTML(task.title)}</h4>
          <div class="task-meta">
            <span class="badge badge-${task.status}">${task.status}</span>
            <span class="badge badge-tag">${escapeHTML(task.category)}</span>
            <span class="badge badge-tag">${escapeHTML(task.priority)} Priority</span>
            <span class="task-due-text">Due: ${formatDueDate(task.due)}</span>
          </div>
          ${task.notes ? `<p class="task-notes-text">${escapeHTML(task.notes)}</p>` : ""}
        </div>
        <div class="task-actions">
          <button type="button" class="icon-btn check" data-id="${task.id}" title="Toggle Complete">
            ${task.completed ? "↩" : "✓"}
          </button>
          <button type="button" class="icon-btn delete" data-id="${task.id}" title="Delete Task">
            ✕
          </button>
        </div>
      </article>
    `
      )
      .join("");
  }

  function escapeHTML(str) {
    return str.replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  // Event delegation for task check & delete buttons
  document.getElementById("taskList").addEventListener("click", async (e) => {
    const checkBtn = e.target.closest(".icon-btn.check");
    const deleteBtn = e.target.closest(".icon-btn.delete");

    if (checkBtn) {
      const id = checkBtn.dataset.id;
      const target = cachedTasks.find((t) => t.id === id);
      if (!target) return;
      target.completed = !target.completed;

      if (isDemoActive()) {
        syncDemoStorage();
      } else if (currentUser) {
        await updateDoc(doc(db, "users", currentUser.uid, "tasks", id), {
          completed: target.completed
        });
      }
      renderDashboard();
    }

    if (deleteBtn) {
      const id = deleteBtn.dataset.id;
      cachedTasks = cachedTasks.filter((t) => t.id !== id);
      if (isDemoActive()) {
        syncDemoStorage();
      } else if (currentUser) {
        await deleteDoc(doc(db, "users", currentUser.uid, "tasks", id));
      }
      renderDashboard();
    }
  });

  // Add Task
  document.getElementById("taskForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const newTask = {
      title: document.getElementById("taskTitle").value.trim(),
      due: document.getElementById("taskDue").value,
      priority: document.getElementById("taskPriority").value,
      category: document.getElementById("taskCategory").value,
      notes: document.getElementById("taskNotes").value.trim(),
      completed: false
    };

    if (isDemoActive()) {
      cachedTasks.push({ id: "demo-" + Date.now(), ...newTask });
      syncDemoStorage();
      renderDashboard();
    } else if (currentUser) {
      const docRef = await addDoc(collection(db, "users", currentUser.uid, "tasks"), newTask);
      cachedTasks.push({ id: docRef.id, ...newTask });
      renderDashboard();
    }
    e.target.reset();
  });

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderDashboard();
    });
  });

  document.getElementById("searchInput").addEventListener("input", (e) => {
    searchQuery = e.target.value.toLowerCase();
    renderDashboard();
  });

  // Logout
  document.getElementById("logoutBtn").addEventListener("click", async () => {
    if (isDemoActive()) {
      sessionStorage.removeItem("awel_demo_tasks");
      sessionStorage.removeItem("awel_demo_active");
      window.location.href = "index.html";
    } else {
      await signOut(auth);
      window.location.href = "index.html";
    }
  });

  setInterval(renderDashboard, 30000);
}