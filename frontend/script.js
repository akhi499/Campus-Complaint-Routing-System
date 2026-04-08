const complaintForm = document.getElementById("complaintForm");
const complaintText = document.getElementById("complaintText");
const submitMessage = document.getElementById("submitMessage");
const refreshBtn = document.getElementById("refreshBtn");
const listState = document.getElementById("listState");
const submitBtn = document.getElementById("submitBtn");
const submitPanel = document.getElementById("submitPanel");
const roleSubtitle = document.getElementById("roleSubtitle");
const authStatus = document.getElementById("authStatus");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const loginDialog = document.getElementById("loginDialog");
const loginForm = document.getElementById("loginForm");
const roleInput = document.getElementById("roleInput");
const usernameInput = document.getElementById("usernameInput");
const passwordInput = document.getElementById("passwordInput");
const loginMessage = document.getElementById("loginMessage");
const cancelLoginBtn = document.getElementById("cancelLoginBtn");

const kpiTotal = document.getElementById("kpiTotal");
const kpiPending = document.getElementById("kpiPending");
const kpiInProgress = document.getElementById("kpiInProgress");
const kpiResolved = document.getElementById("kpiResolved");
const kpiRejected = document.getElementById("kpiRejected");

const departmentChart = document.getElementById("departmentChart");
const statusDonut = document.getElementById("statusDonut");
const statusLegend = document.getElementById("statusLegend");
const trendChart = document.getElementById("trendChart");
const boardMessage = document.getElementById("boardMessage");

const lanePending = document.getElementById("lanePending");
const laneInProgress = document.getElementById("laneInProgress");
const laneResolved = document.getElementById("laneResolved");
const laneRejected = document.getElementById("laneRejected");

const STATUS_OPTIONS = ["Pending", "In Progress", "Resolved", "Rejected"];
const API_BASE_URL = "https://pkvjxau0ke.execute-api.ap-south-1.amazonaws.com/Prod";
const SESSION_KEY = "campusComplaintDashboardRole";
const THEME_KEY = "campusComplaintTheme";
const USERS = {
  student: { username: "student", password: "student123" },
  staff: { username: "staff", password: "staff123" },
};

const STATUS_COLORS = {
  "Pending": "#c57f24",
  "In Progress": "#1353d8",
  "Resolved": "#0d865d",
  "Rejected": "#b0263f",
};

async function submitComplaint(event) {
  event.preventDefault();
  if (getRole() !== "student") {
    setSubmitMessage("Only students can submit complaints in this view.", "error");
    return;
  }

  const text = complaintText.value.trim();
  if (!text) return;

  submitBtn.disabled = true;
  setSubmitMessage("Submitting complaint...", "info");

  try {
    const response = await fetch(`${API_BASE_URL}/complaint`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to submit complaint.");

    setSubmitMessage(`Submitted successfully. ID: ${data.complaint.complaint_id}`, "success");
    complaintForm.reset();
    await fetchComplaints();
  } catch (error) {
    setSubmitMessage(`Error: ${error.message}`, "error");
  } finally {
    submitBtn.disabled = false;
  }
}

async function fetchComplaints() {
  setListState("Loading complaints...", "loading");
  refreshBtn.disabled = true;
  boardMessage.textContent = "Loading board...";

  try {
    const response = await fetch(`${API_BASE_URL}/complaints`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to fetch complaints.");

    const complaints = data.complaints || [];
    setListState(`Showing ${complaints.length} complaint(s)`, complaints.length ? "loaded" : "empty");
    renderDashboard(complaints);
  } catch (error) {
    setListState("Unable to fetch complaints", "error");
    boardMessage.textContent = `Error: ${error.message}`;
    renderDashboard([]);
  } finally {
    refreshBtn.disabled = false;
  }
}

function renderDashboard(complaints) {
  const stats = computeStats(complaints);
  renderKpis(stats);
  renderDepartmentChart(stats.departmentCounts);
  renderStatusDonut(stats.statusCounts, stats.total);
  renderTrend(stats.last7Days);
  renderBoard(complaints);
}

function renderKpis(stats) {
  kpiTotal.textContent = String(stats.total);
  kpiPending.textContent = String(stats.statusCounts["Pending"]);
  kpiInProgress.textContent = String(stats.statusCounts["In Progress"]);
  kpiResolved.textContent = String(stats.statusCounts["Resolved"]);
  kpiRejected.textContent = String(stats.statusCounts["Rejected"]);
}

function renderDepartmentChart(departmentCounts) {
  const entries = Object.entries(departmentCounts).sort((a, b) => b[1] - a[1]);
  const max = entries.length ? entries[0][1] : 1;

  if (!entries.length) {
    departmentChart.innerHTML = '<div class="empty-lane">No department data yet.</div>';
    return;
  }

  departmentChart.innerHTML = entries
    .map(([name, value]) => {
      const width = Math.max(8, Math.round((value / max) * 100));
      return `
        <div class="dept-row">
          <span class="label">${escapeHtml(name)}</span>
          <span class="bar"><span class="fill" style="width:${width}%"></span></span>
          <span class="value">${value}</span>
        </div>
      `;
    })
    .join("");
}

function renderStatusDonut(statusCounts, total) {
  if (!total) {
    statusDonut.style.background = "#e2e9ec";
    statusLegend.innerHTML = '<div class="empty-lane">No status data yet.</div>';
    return;
  }

  const slices = [];
  let cursor = 0;

  STATUS_OPTIONS.forEach((status) => {
    const count = statusCounts[status] || 0;
    const angle = (count / total) * 360;
    if (angle > 0) {
      slices.push(`${STATUS_COLORS[status]} ${cursor}deg ${cursor + angle}deg`);
      cursor += angle;
    }
  });

  statusDonut.style.background = `conic-gradient(${slices.join(",")})`;
  statusLegend.innerHTML = STATUS_OPTIONS.map((status) => {
    const count = statusCounts[status] || 0;
    return `
      <div class="legend-item">
        <span class="legend-dot" style="background:${STATUS_COLORS[status]}"></span>
        <span>${status}: ${count}</span>
      </div>
    `;
  }).join("");
}

function renderTrend(last7Days) {
  const max = Math.max(1, ...last7Days.map((d) => d.count));
  trendChart.innerHTML = last7Days
    .map((day) => {
      const height = Math.max(8, Math.round((day.count / max) * 125));
      return `
        <div class="trend-col">
          <div class="trend-bar" style="height:${height}px" title="${day.date}: ${day.count}"></div>
          <span class="trend-label">${day.label}</span>
        </div>
      `;
    })
    .join("");
}

function renderBoard(complaints) {
  const groups = {
    "Pending": [],
    "In Progress": [],
    "Resolved": [],
    "Rejected": [],
  };

  complaints.forEach((item) => {
    const key = STATUS_OPTIONS.includes(item.status) ? item.status : "Pending";
    groups[key].push(item);
  });

  lanePending.innerHTML = buildLaneCards(groups["Pending"]);
  laneInProgress.innerHTML = buildLaneCards(groups["In Progress"]);
  laneResolved.innerHTML = buildLaneCards(groups["Resolved"]);
  laneRejected.innerHTML = buildLaneCards(groups["Rejected"]);

  boardMessage.textContent = complaints.length ? "Grouped by current status" : "No complaints submitted yet";
}

function buildLaneCards(items) {
  if (!items.length) return '<div class="empty-lane">No complaints</div>';

  return items
    .map((item) => {
      const sentiment = normalizeSentiment(item.sentiment);
      const updateControls = canUpdateStatus()
        ? `
          <div class="status-update">
            <select data-id="${item.complaint_id}">
              ${STATUS_OPTIONS.map(
                (status) =>
                  `<option value="${status}" ${item.status === status ? "selected" : ""}>${status}</option>`
              ).join("")}
            </select>
            <button data-action="update" data-id="${item.complaint_id}" type="button">Update</button>
          </div>
        `
        : "";

      return `
        <article class="card">
          <div class="card-top">
            <span class="card-id">${escapeHtml(shortId(item.complaint_id))}</span>
            <span class="card-time">${escapeHtml(formatTimestamp(item.timestamp))}</span>
          </div>
          <p class="card-text">${escapeHtml(trimText(item.text || "", 180))}</p>
          <div class="card-meta">
            <span class="pill primary">${escapeHtml(item.department || "N/A")}</span>
            <span class="pill neutral">${escapeHtml(item.category || "N/A")}</span>
          </div>
          <span class="sentiment ${sentiment.toLowerCase()}">${sentiment}</span>
          ${updateControls}
        </article>
      `;
    })
    .join("");
}

async function updateStatus(complaintId) {
  if (!canUpdateStatus()) return;

  const selectEl = document.querySelector(`select[data-id="${complaintId}"]`);
  const actionBtn = document.querySelector(`button[data-action="update"][data-id="${complaintId}"]`);
  const status = selectEl?.value;
  if (!status) return;

  if (actionBtn instanceof HTMLButtonElement) actionBtn.disabled = true;

  try {
    const response = await fetch(`${API_BASE_URL}/complaint/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ complaint_id: complaintId, status }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to update status.");

    setSubmitMessage(`Status updated for ${complaintId}.`, "success");
    await fetchComplaints();
  } catch (error) {
    setSubmitMessage(`Status update failed: ${error.message}`, "error");
  } finally {
    if (actionBtn instanceof HTMLButtonElement) actionBtn.disabled = false;
  }
}

function computeStats(complaints) {
  const statusCounts = {
    "Pending": 0,
    "In Progress": 0,
    "Resolved": 0,
    "Rejected": 0,
  };
  const departmentCounts = {};

  complaints.forEach((item) => {
    if (statusCounts[item.status] !== undefined) statusCounts[item.status] += 1;
    const dept = item.department || "General";
    departmentCounts[dept] = (departmentCounts[dept] || 0) + 1;
  });

  return {
    total: complaints.length,
    statusCounts,
    departmentCounts,
    last7Days: buildLast7DaysTrend(complaints),
  };
}

function buildLast7DaysTrend(complaints) {
  const today = new Date();
  const slots = [];

  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date(today);
    day.setHours(0, 0, 0, 0);
    day.setDate(today.getDate() - i);
    const key = day.toISOString().slice(0, 10);
    slots.push({
      date: key,
      label: day.toLocaleDateString(undefined, { weekday: "short" }),
      count: 0,
    });
  }

  const indexByDate = Object.fromEntries(slots.map((slot, idx) => [slot.date, idx]));
  complaints.forEach((item) => {
    if (!item.timestamp) return;
    const key = item.timestamp.slice(0, 10);
    const idx = indexByDate[key];
    if (idx !== undefined) slots[idx].count += 1;
  });

  return slots;
}

function normalizeSentiment(value) {
  const sentiment = String(value || "NEUTRAL").toUpperCase();
  if (sentiment === "NEGATIVE") return "Negative";
  if (sentiment === "POSITIVE") return "Positive";
  return "Neutral";
}

function shortId(id) {
  return String(id || "").slice(0, 8);
}

function trimText(text, maxLen) {
  const safe = String(text || "").trim();
  if (safe.length <= maxLen) return safe;
  return `${safe.slice(0, maxLen - 3)}...`;
}

function formatTimestamp(isoValue) {
  if (!isoValue) return "Unknown";
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return isoValue;
  return date.toLocaleString();
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function setSubmitMessage(message, type) {
  submitMessage.textContent = message;
  submitMessage.classList.remove("success", "error");
  if (type === "success") submitMessage.classList.add("success");
  if (type === "error") submitMessage.classList.add("error");
}

function setListState(message, mode) {
  listState.textContent = message;
  listState.style.color = mode === "error" ? "#b0263f" : "";
}

function getRole() {
  const role = localStorage.getItem(SESSION_KEY);
  if (role === "student" || role === "staff") return role;
  return "guest";
}

function getTheme() {
  const theme = localStorage.getItem(THEME_KEY);
  return theme === "dark" ? "dark" : "light";
}

function setTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
  applyTheme();
}

function applyTheme() {
  const theme = getTheme();
  document.body.classList.toggle("theme-dark", theme === "dark");
  const darkEnabled = theme === "dark";
  themeToggleBtn.setAttribute("aria-label", darkEnabled ? "Enable light mode" : "Enable dark mode");
  themeToggleBtn.setAttribute("title", darkEnabled ? "Enable light mode" : "Enable dark mode");
}

function canUpdateStatus() {
  const role = getRole();
  return role === "staff";
}

function setRole(role) {
  if (role === "guest") {
    localStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.setItem(SESSION_KEY, role);
  }
  applyRoleUi();
  fetchComplaints();
}

function applyRoleUi() {
  const role = getRole();
  document.body.classList.remove("mode-guest", "mode-student", "mode-staff");
  document.body.classList.add(`mode-${role}`);

  if (role === "student") {
    authStatus.textContent = "Mode: Student Dashboard";
    roleSubtitle.textContent = "Student view: submit complaints and view request progress.";
    submitPanel.hidden = false;
    loginBtn.hidden = true;
    logoutBtn.hidden = false;
  } else if (role === "staff") {
    authStatus.textContent = "Mode: Staff Dashboard";
    roleSubtitle.textContent = "Staff view: monitor all requests and update complaint statuses.";
    submitPanel.hidden = true;
    loginBtn.hidden = true;
    logoutBtn.hidden = false;
  } else {
    authStatus.textContent = "Mode: Guest Dashboard";
    roleSubtitle.textContent = "Guest view: read-only visibility into complaint trends and statuses.";
    submitPanel.hidden = true;
    loginBtn.hidden = false;
    logoutBtn.hidden = true;
  }
}

function openLogin() {
  loginMessage.textContent = "";
  roleInput.value = "student";
  usernameInput.value = "";
  passwordInput.value = "";
  loginDialog.showModal();
}

function closeLogin() {
  loginDialog.close();
}

function handleLogin(event) {
  event.preventDefault();
  const role = roleInput.value;
  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();
  const expected = USERS[role];

  if (!expected || username !== expected.username || password !== expected.password) {
    loginMessage.textContent = "Invalid credentials for selected role.";
    return;
  }

  setRole(role);
  closeLogin();
}

complaintForm.addEventListener("submit", submitComplaint);
refreshBtn.addEventListener("click", fetchComplaints);
loginBtn.addEventListener("click", openLogin);
logoutBtn.addEventListener("click", () => setRole("guest"));
themeToggleBtn.addEventListener("click", () => setTheme(getTheme() === "dark" ? "light" : "dark"));
loginForm.addEventListener("submit", handleLogin);
cancelLoginBtn.addEventListener("click", closeLogin);

document.querySelector(".board-columns").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.dataset.action === "update") updateStatus(target.dataset.id);
});

applyTheme();
applyRoleUi();
fetchComplaints();
