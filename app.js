// ===== Default Phase Task Data =====
const DEFAULT_PHASE_DATA = {
  "初回面談後": {
    "顧客向け": [
      "提案資料（カリキュラム）作成",
      "お礼メール送付"
    ],
    "社内": [
      "SF更新"
    ]
  },
  "事前面談希望者": {
    "顧客向け": [
      "事前面談候補日をメールする",
      "講師経歴送付",
      "当日の接続先リンク送付"
    ],
    "社内": [
      "SF更新",
      "インストラクターアサイン",
      "事前面談日程調整",
      "カリキュラム作成依頼",
      "カリキュラム内容確認"
    ]
  },
  "事前面談後": {
    "顧客向け": [
      "提案資料作成",
      "お礼メール送付",
      "カリキュラム送付"
    ],
    "社内": [
      "SF更新",
      "インストラクターへお礼の連絡",
      "カリキュラム格納"
    ]
  },
  "契約希望者（助成金使用あり）": {
    "顧客向け": [
      "助成金申請担当者様とのMTGセットアップ",
      "助成金申請に必要な弊社情報をメールで送る",
      "スケジュール作成依頼",
      "受講スケジュール確定報告",
      "講師接続先（ハングアウトURL）共有",
      "申込フォーム送付",
      "申込書に関する補足事項送付",
      "クラウドサイン到着連絡"
    ],
    "社内": [
      "助成金センター提出用カリキュラム、営業資料作成",
      "インストラクターにスケジュール共有",
      "講師接続先（ハングアウトURL）入手",
      "受講スケジュール確定報告",
      "申込書（NDA）ドラフト作成",
      "稟議押印申請",
      "クラウドサイン進捗確認"
    ]
  },
  "契約希望者（助成金使用なし）": {
    "顧客向け": [
      "申込フォーム送付",
      "申込書に関する補足事項送付",
      "クラウドサイン到着連絡"
    ],
    "社内": [
      "申込書（NDA）ドラフト作成",
      "稟議押印申請",
      "クラウドサイン進捗確認"
    ]
  },
  "契約後": {
    "顧客向け": [
      "捺印後お礼メール",
      "ガイダンス希望者：日程調整"
    ],
    "社内": [
      "SF更新",
      "締結報告",
      "請求書格納",
      "法人confirm"
    ]
  }
};

// ===== Load Phase Data (custom templates or defaults) =====
function getPhaseData() {
  try {
    const saved = localStorage.getItem("salesTaskTemplates");
    if (saved) return JSON.parse(saved);
  } catch (e) { /* fall through */ }
  return DEFAULT_PHASE_DATA;
}

// ===== State =====
let projects = [];
let activeProjectId = null;

// ===== DOM Elements =====
const $ = (sel) => document.querySelector(sel);
const welcomeView = $("#welcome-view");
const formView = $("#form-view");
const taskView = $("#task-view");
const projectList = $("#project-list");
const phaseSelect = $("#phase-select");
const subsidyGroup = $("#subsidy-group");
const celebrationOverlay = $("#celebration-overlay");

// ===== Initialize =====
function init() {
  loadFromStorage();
  populatePhaseSelect();
  renderProjectList();
  bindEvents();

  if (projects.length === 0) {
    showView("welcome");
  } else if (activeProjectId) {
    showView("task");
    renderTaskView();
  } else {
    showView("welcome");
  }
}

// ===== Populate phase select from templates =====
function populatePhaseSelect() {
  const data = getPhaseData();
  const phaseNames = Object.keys(data);

  // Group: detect 契約希望者（助成金使用あり/なし） as single "契約希望者" option
  const hasSubsidyYes = phaseNames.includes("契約希望者（助成金使用あり）");
  const hasSubsidyNo = phaseNames.includes("契約希望者（助成金使用なし）");
  const hasSubsidyOption = hasSubsidyYes || hasSubsidyNo;

  phaseSelect.innerHTML = '<option value="">-- フェーズを選択 --</option>';

  const added = new Set();
  phaseNames.forEach((name) => {
    if (name.startsWith("契約希望者（助成金使用")) {
      if (!added.has("契約希望者")) {
        const opt = document.createElement("option");
        opt.value = "契約希望者";
        opt.textContent = "契約希望者";
        phaseSelect.appendChild(opt);
        added.add("契約希望者");
      }
    } else {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      phaseSelect.appendChild(opt);
      added.add(name);
    }
  });

  // Show/hide subsidy group based on whether both subsidy options exist
  subsidyGroup.dataset.enabled = hasSubsidyOption ? "true" : "false";
}

// ===== Storage =====
function loadFromStorage() {
  try {
    const data = localStorage.getItem("salesTaskApp");
    if (data) {
      const parsed = JSON.parse(data);
      projects = parsed.projects || [];
      activeProjectId = parsed.activeProjectId || null;
    }
  } catch (e) {
    projects = [];
    activeProjectId = null;
  }
}

function saveToStorage() {
  localStorage.setItem("salesTaskApp", JSON.stringify({
    projects,
    activeProjectId
  }));
}

// ===== View Management =====
function showView(name) {
  welcomeView.classList.remove("active");
  formView.classList.remove("active");
  taskView.classList.remove("active");

  if (name === "welcome") welcomeView.classList.add("active");
  if (name === "form") formView.classList.add("active");
  if (name === "task") taskView.classList.add("active");
}

// ===== Event Binding =====
function bindEvents() {
  $("#new-project-btn").addEventListener("click", () => {
    resetForm();
    showView("form");
    updateProjectListActive(null);
  });

  $("#cancel-btn").addEventListener("click", () => {
    if (activeProjectId) {
      showView("task");
      renderTaskView();
    } else {
      showView("welcome");
    }
  });

  phaseSelect.addEventListener("change", () => {
    const showSubsidy = phaseSelect.value === "契約希望者" && subsidyGroup.dataset.enabled === "true";
    subsidyGroup.style.display = showSubsidy ? "block" : "none";
  });

  $("#create-btn").addEventListener("click", createProject);
  $("#delete-project-btn").addEventListener("click", confirmDeleteProject);
  $("#celebration-close-btn").addEventListener("click", closeCelebration);
}

// ===== Form =====
function resetForm() {
  $("#customer-name").value = "";
  phaseSelect.value = "";
  subsidyGroup.style.display = "none";
  document.querySelector('input[name="subsidy"][value="なし"]').checked = true;
}

function createProject() {
  const customerName = $("#customer-name").value.trim();
  const phase = phaseSelect.value;

  if (!customerName) {
    shakeElement($("#customer-name"));
    return;
  }
  if (!phase) {
    shakeElement(phaseSelect);
    return;
  }

  let phaseKey = phase;
  if (phase === "契約希望者") {
    const subsidy = document.querySelector('input[name="subsidy"]:checked').value;
    phaseKey = `契約希望者（助成金使用${subsidy}）`;
  }

  const phaseData = getPhaseData();
  const templateTasks = phaseData[phaseKey];
  if (!templateTasks) return;

  const tasks = {};
  for (const [category, items] of Object.entries(templateTasks)) {
    tasks[category] = items.map((text) => ({
      id: generateId(),
      text,
      completed: false
    }));
  }

  const project = {
    id: generateId(),
    customerName,
    phase: phaseKey,
    createdAt: new Date().toISOString(),
    tasks
  };

  projects.unshift(project);
  activeProjectId = project.id;
  saveToStorage();
  renderProjectList();
  showView("task");
  renderTaskView();
}

// ===== Project List (Sidebar) =====
function renderProjectList() {
  projectList.innerHTML = "";

  if (projects.length === 0) {
    projectList.innerHTML = '<div style="text-align:center; padding:24px 12px; opacity:0.5; font-size:13px;">案件がありません</div>';
    return;
  }

  projects.forEach((project) => {
    const div = document.createElement("div");
    div.className = "project-item" + (project.id === activeProjectId ? " active" : "");
    div.dataset.id = project.id;

    const { done, total } = getProjectProgress(project);
    const isComplete = total > 0 && done === total;

    div.innerHTML = `
      <div class="project-item-info">
        <div class="project-item-name">${escapeHtml(project.customerName)}</div>
        <div class="project-item-phase">${escapeHtml(project.phase)}</div>
      </div>
      <div class="project-item-progress ${isComplete ? "complete" : ""}">${done}/${total}</div>
    `;

    div.addEventListener("click", () => {
      activeProjectId = project.id;
      saveToStorage();
      updateProjectListActive(project.id);
      showView("task");
      renderTaskView();
    });

    projectList.appendChild(div);
  });
}

function updateProjectListActive(id) {
  document.querySelectorAll(".project-item").forEach((el) => {
    el.classList.toggle("active", el.dataset.id === id);
  });
}

// ===== Task View =====
function renderTaskView() {
  const project = projects.find((p) => p.id === activeProjectId);
  if (!project) return;

  $("#task-customer-name").textContent = project.customerName;
  $("#task-phase-badge").textContent = project.phase;

  updateProgress(project);
  renderTaskSections(project);
}

function renderTaskSections(project) {
  const container = $("#task-sections");
  container.innerHTML = "";

  for (const [category, tasks] of Object.entries(project.tasks)) {
    const completedCount = tasks.filter((t) => t.completed).length;
    const section = document.createElement("div");
    section.className = "task-section open";

    section.innerHTML = `
      <div class="task-section-header">
        <span class="task-section-arrow">&#9654;</span>
        <span class="task-section-title">${escapeHtml(category)}</span>
        <span class="task-section-count">${completedCount} / ${tasks.length}</span>
      </div>
      <div class="task-section-body">
        <div class="task-list"></div>
      </div>
    `;

    const header = section.querySelector(".task-section-header");
    header.addEventListener("click", () => {
      section.classList.toggle("open");
    });

    const taskList = section.querySelector(".task-list");

    tasks.forEach((task) => {
      taskList.appendChild(createTaskElement(task, project, category));
    });

    // Add task input
    const addRow = document.createElement("div");
    addRow.className = "add-task-row";
    addRow.innerHTML = `
      <input type="text" class="add-task-input" placeholder="タスクを追加...">
      <button class="add-task-btn">追加</button>
    `;

    const input = addRow.querySelector(".add-task-input");
    const btn = addRow.querySelector(".add-task-btn");

    const addTask = () => {
      const text = input.value.trim();
      if (!text) return;
      const newTask = { id: generateId(), text, completed: false };
      project.tasks[category].push(newTask);
      saveToStorage();
      taskList.insertBefore(createTaskElement(newTask, project, category), addRow);
      input.value = "";
      updateProgress(project);
      updateSectionCount(section, project.tasks[category]);
      renderProjectList();
    };

    btn.addEventListener("click", addTask);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") addTask();
    });

    taskList.appendChild(addRow);
    container.appendChild(section);
  }
}

function createTaskElement(task, project, category) {
  const div = document.createElement("div");
  div.className = "task-item" + (task.completed ? " completed" : "");
  div.dataset.id = task.id;

  div.innerHTML = `
    <div class="task-checkbox ${task.completed ? "checked" : ""}"></div>
    <span class="task-text">${escapeHtml(task.text)}</span>
    <button class="task-delete-btn" title="削除">&times;</button>
  `;

  const checkbox = div.querySelector(".task-checkbox");
  checkbox.addEventListener("click", () => {
    task.completed = !task.completed;
    div.classList.toggle("completed", task.completed);
    checkbox.classList.toggle("checked", task.completed);
    saveToStorage();
    updateProgress(project);
    updateSectionCount(
      div.closest(".task-section"),
      project.tasks[category]
    );
    renderProjectList();
    checkAllComplete(project);
  });

  const deleteBtn = div.querySelector(".task-delete-btn");
  deleteBtn.addEventListener("click", () => {
    const idx = project.tasks[category].findIndex((t) => t.id === task.id);
    if (idx !== -1) {
      project.tasks[category].splice(idx, 1);
      div.remove();
      saveToStorage();
      updateProgress(project);
      updateSectionCount(
        document.querySelector(`.task-section:has([data-id="${task.id}"])`) ||
          div.closest(".task-section") ||
          document.querySelector(".task-section"),
        project.tasks[category]
      );
      renderProjectList();
    }
  });

  return div;
}

function updateSectionCount(sectionEl, tasks) {
  if (!sectionEl) return;
  const countEl = sectionEl.querySelector(".task-section-count");
  if (countEl) {
    const completedCount = tasks.filter((t) => t.completed).length;
    countEl.textContent = `${completedCount} / ${tasks.length}`;
  }
}

// ===== Progress =====
function updateProgress(project) {
  const { done, total } = getProjectProgress(project);
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  $("#progress-text").textContent = `${done} / ${total}`;
  $("#progress-fill").style.width = pct + "%";
}

function getProjectProgress(project) {
  let done = 0;
  let total = 0;
  for (const tasks of Object.values(project.tasks)) {
    total += tasks.length;
    done += tasks.filter((t) => t.completed).length;
  }
  return { done, total };
}

// ===== Celebration =====
function checkAllComplete(project) {
  const { done, total } = getProjectProgress(project);
  if (total > 0 && done === total) {
    showCelebration();
  }
}

function showCelebration() {
  celebrationOverlay.classList.add("show");

  // Fire confetti
  const duration = 3000;
  const end = Date.now() + duration;

  const frame = () => {
    confetti({
      particleCount: 3,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.7 }
    });
    confetti({
      particleCount: 3,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.7 }
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  };
  frame();

  // Big burst
  setTimeout(() => {
    confetti({
      particleCount: 150,
      spread: 100,
      origin: { x: 0.5, y: 0.5 }
    });
  }, 300);
}

function closeCelebration() {
  celebrationOverlay.classList.remove("show");
}

// ===== Delete Project =====
function confirmDeleteProject() {
  const project = projects.find((p) => p.id === activeProjectId);
  if (!project) return;

  const dialog = document.createElement("div");
  dialog.className = "confirm-dialog";
  dialog.innerHTML = `
    <div class="confirm-card">
      <p>「${escapeHtml(project.customerName)}」のタスクセットを<br>削除してよろしいですか？</p>
      <div class="confirm-actions">
        <button class="btn btn-secondary cancel-confirm">キャンセル</button>
        <button class="btn btn-danger confirm-delete" style="background:var(--danger);color:#fff;border:none;padding:10px 20px;font-size:14px;">削除する</button>
      </div>
    </div>
  `;

  dialog.querySelector(".cancel-confirm").addEventListener("click", () => dialog.remove());
  dialog.querySelector(".confirm-delete").addEventListener("click", () => {
    projects = projects.filter((p) => p.id !== activeProjectId);
    activeProjectId = projects.length > 0 ? projects[0].id : null;
    saveToStorage();
    renderProjectList();
    if (activeProjectId) {
      showView("task");
      renderTaskView();
    } else {
      showView("welcome");
    }
    dialog.remove();
  });

  document.body.appendChild(dialog);
}

// ===== Utilities =====
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function shakeElement(el) {
  el.style.animation = "none";
  el.offsetHeight; // trigger reflow
  el.style.animation = "shake 0.4s ease";
  el.style.borderColor = "#ef4444";
  setTimeout(() => {
    el.style.borderColor = "";
    el.style.animation = "";
  }, 1000);
}

// Add shake animation dynamically
const style = document.createElement("style");
style.textContent = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-6px); }
    40% { transform: translateX(6px); }
    60% { transform: translateX(-4px); }
    80% { transform: translateX(4px); }
  }
`;
document.head.appendChild(style);

// ===== Start =====
document.addEventListener("DOMContentLoaded", init);
