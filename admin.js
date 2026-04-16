// ===== Default Phase Data (same as app.js) =====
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

// ===== State =====
let phaseData = {};

// ===== DOM =====
const $ = (sel) => document.querySelector(sel);

// ===== Init =====
function init() {
  loadTemplates();
  renderAllPhases();
  bindEvents();
}

// ===== Storage =====
function loadTemplates() {
  try {
    const saved = localStorage.getItem("salesTaskTemplates");
    if (saved) {
      phaseData = JSON.parse(saved);
    } else {
      phaseData = JSON.parse(JSON.stringify(DEFAULT_PHASE_DATA));
    }
  } catch (e) {
    phaseData = JSON.parse(JSON.stringify(DEFAULT_PHASE_DATA));
  }
}

function saveTemplates() {
  localStorage.setItem("salesTaskTemplates", JSON.stringify(phaseData));
  showToast();
}

function showToast() {
  const toast = $("#save-toast");
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2000);
}

// ===== Events =====
function bindEvents() {
  $("#save-btn").addEventListener("click", () => {
    collectAllData();
    saveTemplates();
  });

  $("#reset-btn").addEventListener("click", confirmReset);

  $("#add-phase-btn").addEventListener("click", addPhase);
  $("#new-phase-name").addEventListener("keydown", (e) => {
    if (e.key === "Enter") addPhase();
  });
}

// ===== Collect data from DOM =====
function collectAllData() {
  const newData = {};
  document.querySelectorAll(".phase-card").forEach((card) => {
    const phaseName = card.dataset.phase;
    newData[phaseName] = {};

    card.querySelectorAll(".category-section").forEach((section) => {
      const catName = section.dataset.category;
      const tasks = [];
      section.querySelectorAll(".template-task-input").forEach((input) => {
        const val = input.value.trim();
        if (val) tasks.push(val);
      });
      newData[phaseName][catName] = tasks;
    });
  });
  phaseData = newData;
}

// ===== Render =====
function renderAllPhases() {
  const container = $("#phase-list");
  container.innerHTML = "";

  for (const [phaseName, categories] of Object.entries(phaseData)) {
    container.appendChild(createPhaseCard(phaseName, categories));
  }
}

function createPhaseCard(phaseName, categories) {
  const card = document.createElement("div");
  card.className = "phase-card open";
  card.dataset.phase = phaseName;

  const totalTasks = Object.values(categories).reduce((sum, arr) => sum + arr.length, 0);

  // Header
  const header = document.createElement("div");
  header.className = "phase-card-header";
  header.innerHTML = `
    <span class="phase-card-arrow">&#9654;</span>
    <span class="phase-card-title">${escapeHtml(phaseName)}</span>
    <span class="phase-card-count">${totalTasks} タスク</span>
    <button class="phase-delete-btn">フェーズ削除</button>
  `;

  header.querySelector(".phase-card-arrow").addEventListener("click", (e) => {
    e.stopPropagation();
    card.classList.toggle("open");
  });

  header.querySelector(".phase-card-title").addEventListener("click", () => {
    card.classList.toggle("open");
  });

  header.querySelector(".phase-delete-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    confirmDeletePhase(phaseName, card);
  });

  card.appendChild(header);

  // Body
  const body = document.createElement("div");
  body.className = "phase-card-body";

  for (const [catName, tasks] of Object.entries(categories)) {
    body.appendChild(createCategorySection(phaseName, catName, tasks));
  }

  // Add category section
  const addCatSection = document.createElement("div");
  addCatSection.className = "add-category-section";
  addCatSection.innerHTML = `
    <div class="add-category-row">
      <input type="text" class="add-category-input" placeholder="カテゴリを追加（例：外部パートナー）">
      <button class="add-template-btn">カテゴリ追加</button>
    </div>
  `;

  const catInput = addCatSection.querySelector(".add-category-input");
  const catBtn = addCatSection.querySelector(".add-template-btn");

  const addCategory = () => {
    const name = catInput.value.trim();
    if (!name) return;
    if (phaseData[phaseName][name]) {
      catInput.style.borderColor = "#ef4444";
      setTimeout(() => catInput.style.borderColor = "", 1000);
      return;
    }
    phaseData[phaseName][name] = [];
    const newSection = createCategorySection(phaseName, name, []);
    body.insertBefore(newSection, addCatSection);
    catInput.value = "";
    updatePhaseCount(card, phaseName);
  };

  catBtn.addEventListener("click", addCategory);
  catInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addCategory();
  });

  body.appendChild(addCatSection);
  card.appendChild(body);

  return card;
}

function createCategorySection(phaseName, catName, tasks) {
  const section = document.createElement("div");
  section.className = "category-section";
  section.dataset.category = catName;

  // Category header
  const header = document.createElement("div");
  header.className = "category-header";
  header.innerHTML = `
    <span class="category-title">${escapeHtml(catName)}</span>
    <button class="category-delete-btn">カテゴリ削除</button>
  `;

  header.querySelector(".category-delete-btn").addEventListener("click", () => {
    delete phaseData[phaseName][catName];
    section.remove();
    updatePhaseCount(section.closest(".phase-card") || document.querySelector(`.phase-card[data-phase="${CSS.escape(phaseName)}"]`), phaseName);
  });

  section.appendChild(header);

  // Task list
  const taskList = document.createElement("div");
  taskList.className = "template-task-list";

  tasks.forEach((taskText) => {
    taskList.appendChild(createTemplateTask(taskText, taskList, phaseName));
  });

  section.appendChild(taskList);

  // Add task row
  const addRow = document.createElement("div");
  addRow.className = "add-template-row";
  addRow.innerHTML = `
    <input type="text" class="add-template-input" placeholder="タスクを追加...">
    <button class="add-template-btn">追加</button>
  `;

  const input = addRow.querySelector(".add-template-input");
  const btn = addRow.querySelector(".add-template-btn");

  const addTask = () => {
    const text = input.value.trim();
    if (!text) return;
    taskList.appendChild(createTemplateTask(text, taskList, phaseName));
    input.value = "";
    updatePhaseCount(section.closest(".phase-card"), phaseName);
  };

  btn.addEventListener("click", addTask);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addTask();
  });

  section.appendChild(addRow);

  return section;
}

function createTemplateTask(text, taskList, phaseName) {
  const div = document.createElement("div");
  div.className = "template-task";
  div.draggable = true;
  div.innerHTML = `
    <span class="template-task-grip">&#8942;&#8942;</span>
    <input type="text" class="template-task-input" value="${escapeAttr(text)}">
    <button class="template-task-remove">&times;</button>
  `;

  div.querySelector(".template-task-remove").addEventListener("click", () => {
    div.remove();
    updatePhaseCount(taskList.closest(".phase-card"), phaseName);
  });

  // Drag & Drop
  const grip = div.querySelector(".template-task-grip");

  // Only allow drag when starting from grip
  div.addEventListener("dragstart", (e) => {
    if (!div.classList.contains("grip-active")) {
      e.preventDefault();
      return;
    }
    div.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
  });

  div.addEventListener("dragend", () => {
    div.classList.remove("dragging", "grip-active");
    document.querySelectorAll(".template-task.drag-over").forEach((el) =>
      el.classList.remove("drag-over")
    );
  });

  grip.addEventListener("mousedown", () => {
    div.classList.add("grip-active");
  });

  document.addEventListener("mouseup", () => {
    div.classList.remove("grip-active");
  });

  div.addEventListener("dragover", (e) => {
    e.preventDefault();
    const dragging = div.closest(".template-task-list").querySelector(".dragging");
    if (!dragging || dragging === div) return;
    e.dataTransfer.dropEffect = "move";
    div.classList.add("drag-over");
  });

  div.addEventListener("dragleave", () => {
    div.classList.remove("drag-over");
  });

  div.addEventListener("drop", (e) => {
    e.preventDefault();
    div.classList.remove("drag-over");
    const list = div.closest(".template-task-list");
    const dragging = list.querySelector(".dragging");
    if (!dragging || dragging === div) return;

    const items = [...list.querySelectorAll(".template-task")];
    const fromIdx = items.indexOf(dragging);
    const toIdx = items.indexOf(div);

    if (fromIdx < toIdx) {
      div.after(dragging);
    } else {
      div.before(dragging);
    }
  });

  return div;
}

// ===== Phase Management =====
function addPhase() {
  const input = $("#new-phase-name");
  const name = input.value.trim();
  if (!name) return;
  if (phaseData[name]) {
    input.style.borderColor = "#ef4444";
    setTimeout(() => input.style.borderColor = "", 1000);
    return;
  }

  phaseData[name] = {
    "顧客向け": [],
    "社内": []
  };

  const container = $("#phase-list");
  container.appendChild(createPhaseCard(name, phaseData[name]));
  input.value = "";
}

function confirmDeletePhase(phaseName, card) {
  const dialog = document.createElement("div");
  dialog.className = "confirm-dialog";
  dialog.innerHTML = `
    <div class="confirm-card">
      <p>「${escapeHtml(phaseName)}」フェーズを<br>削除してよろしいですか？</p>
      <div class="confirm-actions">
        <button class="btn btn-secondary cancel-btn">キャンセル</button>
        <button class="btn btn-primary" style="background:var(--danger);">削除する</button>
      </div>
    </div>
  `;

  dialog.querySelector(".cancel-btn").addEventListener("click", () => dialog.remove());
  dialog.querySelectorAll(".btn")[1].addEventListener("click", () => {
    delete phaseData[phaseName];
    card.remove();
    dialog.remove();
  });

  document.body.appendChild(dialog);
}

function confirmReset() {
  const dialog = document.createElement("div");
  dialog.className = "confirm-dialog";
  dialog.innerHTML = `
    <div class="confirm-card">
      <p>テンプレートを初期状態に戻しますか？<br>カスタマイズ内容は全て失われます。</p>
      <div class="confirm-actions">
        <button class="btn btn-secondary cancel-btn">キャンセル</button>
        <button class="btn btn-primary" style="background:var(--danger);">初期状態に戻す</button>
      </div>
    </div>
  `;

  dialog.querySelector(".cancel-btn").addEventListener("click", () => dialog.remove());
  dialog.querySelectorAll(".btn")[1].addEventListener("click", () => {
    phaseData = JSON.parse(JSON.stringify(DEFAULT_PHASE_DATA));
    renderAllPhases();
    saveTemplates();
    dialog.remove();
  });

  document.body.appendChild(dialog);
}

// ===== Helpers =====
function updatePhaseCount(card, phaseName) {
  if (!card) return;
  const count = card.querySelectorAll(".template-task-input").length;
  const countEl = card.querySelector(".phase-card-count");
  if (countEl) countEl.textContent = `${count} タスク`;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function escapeAttr(str) {
  return str.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// ===== Start =====
document.addEventListener("DOMContentLoaded", init);
