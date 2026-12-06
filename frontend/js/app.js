"use strict";

const API_BASE = (window.BOTTLENECK_API_URL || "").replace(/\/$/, "");
const taskList = document.querySelector("#task-list");
const taskCount = document.querySelector("#task-count");
const analysisForm = document.querySelector("#analysis-form");
const formMessage = document.querySelector("#form-message");
const analyzeButton = document.querySelector("#analyze-button");
const resultsContainer = document.querySelector("#results");
const historyContainer = document.querySelector("#history-list");
const addTaskButton = document.querySelector("#add-task");
const fillExampleButton = document.querySelector("#fill-example");
const refreshHistoryButton = document.querySelector("#refresh-history");
const MAX_TASKS = 8;
const MIN_TASKS = 2;

const ratingOptions = [
  { value: "1", label: "1 — Rendah" },
  { value: "2", label: "2 — Sedang" },
  { value: "3", label: "3 — Tinggi" }
];

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function createRatingField(labelText, fieldName, selectedValue) {
  const wrapper = createElement("div");
  const label = createElement("label", "field-label", labelText);
  const select = document.createElement("select");
  select.name = fieldName;
  select.required = true;

  ratingOptions.forEach((option) => {
    const optionElement = document.createElement("option");
    optionElement.value = option.value;
    optionElement.textContent = option.label;
    optionElement.selected = Number(option.value) === selectedValue;
    select.append(optionElement);
  });

  label.append(select);
  wrapper.append(label);
  return wrapper;
}

function addTaskCard(task = {}) {
  const card = createElement("article", "task-card");
  const top = createElement("div", "task-card-top");
  const number = createElement("span", "task-number");
  const removeButton = createElement("button", "remove-task", "Hapus");
  removeButton.type = "button";
  removeButton.addEventListener("click", () => {
    if (taskList.children.length > MIN_TASKS) {
      card.remove();
      updateTaskControls();
    }
  });
  top.append(number, removeButton);

  const nameLabel = createElement("label", "field-label", "Nama tugas");
  const nameInput = document.createElement("input");
  nameInput.className = "task-name";
  nameInput.name = "name";
  nameInput.type = "text";
  nameInput.maxLength = 120;
  nameInput.placeholder = "Contoh: Menyiapkan desain halaman";
  nameInput.value = task.name || "";
  nameInput.required = true;
  nameLabel.append(nameInput);

  const ratings = createElement("div", "task-rating-grid");
  ratings.append(
    createRatingField("Dampak hambatan", "blockingImpact", task.blockingImpact || 1),
    createRatingField("Tingkat friksi", "frictionLevel", task.frictionLevel || 1)
  );

  card.append(top, nameLabel, ratings);
  taskList.append(card);
  updateTaskControls();
}

function updateTaskControls() {
  const count = taskList.children.length;
  taskCount.textContent = `${count} / ${MAX_TASKS} tugas`;
  addTaskButton.disabled = count >= MAX_TASKS;
  Array.from(taskList.querySelectorAll(".remove-task")).forEach((button) => {
    button.disabled = count <= MIN_TASKS;
    button.setAttribute("aria-label", `Hapus tugas ${Array.from(taskList.querySelectorAll(".remove-task")).indexOf(button) + 1}`);
  });
  Array.from(taskList.querySelectorAll(".task-number")).forEach((label, index) => {
    label.textContent = `Tugas ${index + 1}`;
  });
}

function getTasksFromForm() {
  return Array.from(taskList.querySelectorAll(".task-card")).map((card) => ({
    name: card.querySelector('[name="name"]').value.trim(),
    blockingImpact: Number(card.querySelector('[name="blockingImpact"]').value),
    frictionLevel: Number(card.querySelector('[name="frictionLevel"]').value)
  }));
}

function renderTaskList(title, tasks) {
  const section = createElement("section", "result-group");
  const heading = createElement("h3");
  const count = createElement("span", "group-count", `${tasks.length} item`);
  heading.append(document.createTextNode(title), count);
  section.append(heading);

  if (tasks.length === 0) {
    section.append(createElement("p", "no-items", "Tidak ada tugas dalam kelompok ini."));
    return section;
  }

  const list = createElement("ul", "result-list");
  tasks.forEach((task) => {
    const item = document.createElement("li");
    item.append(
      createElement("span", "", task.name),
      createElement("span", "score-badge", `Skor ${task.score}`)
    );
    list.append(item);
  });
  section.append(list);
  return section;
}

function renderResults(analysis) {
  resultsContainer.replaceChildren();

  const primary = createElement("section", "result-highlight");
  primary.append(
    createElement("p", "eyebrow", "TITIK MACET UTAMA"),
    createElement("h3", "", analysis.primaryBottleneck.name)
  );
  const score = createElement("span", "score-badge", `Skor ${analysis.primaryBottleneck.score}`);
  const reason = createElement("p", "", analysis.primaryBottleneck.reason);
  primary.append(score, reason);

  const order = createElement("section", "result-group");
  order.append(createElement("h3", "", "Urutan eksekusi"));
  const orderList = createElement("ol", "result-list");
  analysis.executionOrder.forEach((task) => {
    const item = document.createElement("li");
    item.append(
      createElement("span", "", `${task.name} · ${task.group}`),
      createElement("span", "score-badge", `${task.score}`)
    );
    orderList.append(item);
  });
  order.append(orderList);

  resultsContainer.append(
    primary,
    order,
    renderTaskList("Quick Wins", analysis.quickWins),
    renderTaskList("Terjadwal", analysis.scheduled)
  );
}

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  let payload;
  try {
    payload = await response.json();
  } catch (_error) {
    throw new Error("Server mengirim respons yang tidak dapat dibaca.");
  }

  if (!response.ok) {
    throw new Error(payload.error || `Permintaan gagal (${response.status}).`);
  }
  return payload;
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Waktu tidak diketahui";
  }
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function renderHistory(history) {
  historyContainer.replaceChildren();

  if (history.length === 0) {
    historyContainer.append(createElement("p", "muted", "Belum ada analisis tersimpan."));
    return;
  }

  history.forEach((entry) => {
    const card = createElement("article", "history-entry");
    const main = createElement("div", "history-entry-main");
    main.append(
      createElement("p", "history-entry-title", entry.primaryBottleneck.name),
      createElement("p", "history-entry-meta", `${formatDate(entry.createdAt)} · ${entry.tasks.length} tugas`)
    );

    const actions = createElement("div", "history-entry-actions");
    actions.append(createElement("span", "history-score", `Skor ${entry.primaryBottleneck.score}`));
    const deleteButton = createElement("button", "delete-history", "Hapus");
    deleteButton.type = "button";
    deleteButton.setAttribute("aria-label", `Hapus riwayat ${entry.primaryBottleneck.name}`);
    deleteButton.addEventListener("click", () => deleteHistory(entry.id, deleteButton));
    actions.append(deleteButton);
    card.append(main, actions);
    historyContainer.append(card);
  });
}

async function loadHistory() {
  historyContainer.replaceChildren(createElement("p", "muted", "Memuat riwayat…"));
  try {
    const payload = await requestJson("/api/history");
    renderHistory(payload.history);
  } catch (error) {
    historyContainer.replaceChildren(createElement("p", "history-status error", error.message));
  }
}

async function deleteHistory(id, button) {
  button.disabled = true;
  try {
    await requestJson(`/api/history/${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadHistory();
  } catch (error) {
    button.disabled = false;
    const status = createElement("p", "history-status error", error.message);
    historyContainer.prepend(status);
  }
}

analysisForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  formMessage.textContent = "";

  if (!analysisForm.reportValidity()) {
    return;
  }

  analyzeButton.disabled = true;
  analyzeButton.textContent = "Menganalisis…";
  try {
    const payload = await requestJson("/api/analyze", {
      method: "POST",
      body: JSON.stringify({ tasks: getTasksFromForm() })
    });
    renderResults(payload.analysis);
    await loadHistory();
  } catch (error) {
    formMessage.textContent = error.message;
  } finally {
    analyzeButton.disabled = false;
    analyzeButton.replaceChildren(
      document.createTextNode("Analisis hambatan "),
      createElement("span", "", "→")
    );
  }
});

addTaskButton.addEventListener("click", () => {
  if (taskList.children.length < MAX_TASKS) {
    addTaskCard();
  }
});

fillExampleButton.addEventListener("click", () => {
  const examples = [
    { name: "Menunggu persetujuan desain", blockingImpact: 3, frictionLevel: 3 },
    { name: "Merapikan dokumentasi proyek", blockingImpact: 1, frictionLevel: 1 },
    { name: "Menghubungkan formulir ke API", blockingImpact: 2, frictionLevel: 2 },
    { name: "Memeriksa tampilan di ponsel", blockingImpact: 1, frictionLevel: 2 }
  ];
  taskList.replaceChildren();
  examples.forEach(addTaskCard);
  formMessage.textContent = "";
});

refreshHistoryButton.addEventListener("click", loadHistory);

addTaskCard();
addTaskCard();
loadHistory();
