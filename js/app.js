const state = {
  problems: [],
  topic: null,
  filter: "all",
  view: "dashboard",
  activeProblem: null,
  completed: new Set(JSON.parse(localStorage.getItem("prepwise-completed") || "[]")),
  bookmarks: new Set(JSON.parse(localStorage.getItem("prepwise-bookmarks") || "[]")),
  notes: JSON.parse(localStorage.getItem("prepwise-notes") || "{}")
};

const $ = (selector) => document.querySelector(selector);
const elements = {
  topicNav: $("#topicNav"), problemGrid: $("#problemGrid"), sectionTitle: $("#sectionTitle"),
  completedCount: $("#completedCount"), completedSidebar: $("#completedSidebar"),
  totalCount: $("#totalCount"), progressPercent: $("#progressPercent"), progressBar: $("#progressBar"),
  revisionCount: $("#revisionCount"), streakCount: $("#streakCount"), emptyState: $("#emptyState"),
  searchInput: $("#searchInput"), searchResults: $("#searchResults"), dialog: $("#problemDialog")
};

const icons = ["▦", "↔", "#", "⌕", "⌁", "▤", "⇥", "♧", "⌘", "ƒ", "J", "⊞", "ϟ", "S", "▥", "⌬"];

async function init() {
  applyStoredTheme();
  setDate();
  bindEvents();
  try {
    const response = await fetch("data/dsa.json");
    if (!response.ok) throw new Error("Problem catalog could not be loaded.");
    state.problems = await response.json();
    renderTopics();
    renderProblems();
    updateStats();
  } catch (error) {
    elements.problemGrid.innerHTML = `<div class="empty-state"><strong>Unable to load the problem catalog</strong><span>${error.message}</span></div>`;
  }
}

function renderTopics() {
  const topics = [...new Set(state.problems.map((problem) => problem.topic))];
  $("#topicCount").textContent = topics.length;
  elements.topicNav.innerHTML = topics.map((topic, index) => `
    <button class="nav-item" data-topic="${topic}">
      <span class="nav-icon">${icons[index]}</span><span>${topic}</span><span class="topic-dot"></span>
    </button>`).join("");
}

function visibleProblems() {
  return state.problems.filter((problem) => {
    if (state.view === "bookmarks" && !state.bookmarks.has(problem.id)) return false;
    if (state.topic && problem.topic !== state.topic) return false;
    if (state.filter === "complete" && !state.completed.has(problem.id)) return false;
    if (state.filter === "incomplete" && state.completed.has(problem.id)) return false;
    return true;
  });
}

function renderProblems() {
  const problems = visibleProblems();
  elements.problemGrid.innerHTML = problems.map((problem) => `
    <article class="problem-card" data-id="${problem.id}">
      <div class="card-top">
        <span class="topic-label">${problem.topic}</span>
        <button class="bookmark-card ${state.bookmarks.has(problem.id) ? "saved" : ""}" data-bookmark="${problem.id}" aria-label="Bookmark ${problem.title}">${state.bookmarks.has(problem.id) ? "★" : "☆"}</button>
      </div>
      <h3>${problem.title}</h3>
      <p class="pattern">${problem.pattern}</p>
      <div class="card-footer">
        <div class="badges"><span class="badge ${problem.difficulty.toLowerCase()}">${problem.difficulty}</span><span class="badge">${problem.time}</span></div>
        <button class="open-problem" data-open="${problem.id}" aria-label="Open ${problem.title}">→</button>
      </div>
      ${state.completed.has(problem.id) ? '<span class="complete-check"></span>' : ""}
    </article>`).join("");
  elements.emptyState.classList.toggle("hidden", problems.length > 0);
  elements.sectionTitle.textContent = state.topic || (state.view === "bookmarks" ? "Bookmarks" : state.view === "problems" ? "All problems" : "All topics");
}

function updateStats() {
  const completed = state.completed.size;
  const total = state.problems.length;
  const percent = total ? Math.round(completed / total * 100) : 0;
  elements.completedCount.textContent = completed;
  elements.completedSidebar.textContent = completed;
  elements.totalCount.textContent = total;
  elements.progressPercent.textContent = `${percent}%`;
  elements.progressBar.style.width = `${percent}%`;
  elements.revisionCount.textContent = Object.values(state.notes).filter((note) => note.trim()).length;
  elements.streakCount.textContent = localStorage.getItem("prepwise-last-study") ? "1" : "0";
}

function openProblem(id) {
  const problem = state.problems.find((item) => item.id === id);
  if (!problem) return;
  state.activeProblem = problem;
  $("#dialogTopic").textContent = problem.topic;
  $("#dialogTitle").textContent = problem.title;
  $("#detailMeta").innerHTML = `<span class="badge ${problem.difficulty.toLowerCase()}">${problem.difficulty}</span><span class="badge">${problem.time}</span><span class="badge">${problem.topic}</span>`;
  $("#problemStatement").textContent = problem.statement;
  $("#problemPattern").textContent = problem.pattern;
  $("#complexityRow").innerHTML = `<div class="complexity"><span>Time complexity</span><strong>${problem.complexity.time}</strong></div><div class="complexity"><span>Space complexity</span><strong>${problem.complexity.space}</strong></div>`;
  $("#solutionCode").textContent = problem.solution;
  $("#trapList").innerHTML = problem.traps.map((trap) => `<li>${trap}</li>`).join("");
  $("#revisionPrompt").textContent = problem.revision;
  $("#notesInput").value = state.notes[id] || "";
  updateDialogButtons();
  elements.dialog.showModal();
  document.body.style.overflow = "hidden";
}

function updateDialogButtons() {
  const id = state.activeProblem.id;
  const complete = state.completed.has(id);
  const bookmarked = state.bookmarks.has(id);
  $("#completeBtn").textContent = complete ? "Completed ✓" : "Mark complete";
  $("#completeBtn").classList.toggle("done", complete);
  $("#bookmarkBtn").innerHTML = `${bookmarked ? "★" : "☆"} <span>${bookmarked ? "Saved" : "Save"}</span>`;
}

function toggleBookmark(id) {
  state.bookmarks.has(id) ? state.bookmarks.delete(id) : state.bookmarks.add(id);
  persistSet("prepwise-bookmarks", state.bookmarks);
  renderProblems();
  if (state.activeProblem?.id === id) updateDialogButtons();
}

function toggleComplete() {
  const id = state.activeProblem.id;
  state.completed.has(id) ? state.completed.delete(id) : state.completed.add(id);
  persistSet("prepwise-completed", state.completed);
  localStorage.setItem("prepwise-last-study", new Date().toISOString());
  updateDialogButtons();
  updateStats();
  renderProblems();
}

function selectView(view) {
  state.view = view;
  state.topic = null;
  document.querySelectorAll(".sidebar-nav .nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  document.querySelectorAll(".topic-nav .nav-item").forEach((item) => item.classList.remove("active"));
  closeSidebar();
  renderProblems();
}

function search(query) {
  const term = query.trim().toLowerCase();
  if (!term) return elements.searchResults.classList.remove("visible");
  const matches = state.problems.filter((problem) => [problem.title, problem.topic, problem.pattern, problem.statement].some((value) => value.toLowerCase().includes(term))).slice(0, 6);
  elements.searchResults.innerHTML = matches.length ? matches.map((problem) => `<button class="search-result" data-open="${problem.id}"><strong>${problem.title}</strong><span>${problem.topic} · ${problem.pattern}</span></button>`).join("") : `<div class="search-result"><strong>No matches</strong><span>Try another keyword</span></div>`;
  elements.searchResults.classList.add("visible");
}

function bindEvents() {
  document.addEventListener("click", (event) => {
    const open = event.target.closest("[data-open]");
    const bookmark = event.target.closest("[data-bookmark]");
    const topic = event.target.closest("[data-topic]");
    const view = event.target.closest("[data-view]");
    if (open) { openProblem(open.dataset.open); elements.searchResults.classList.remove("visible"); }
    if (bookmark) { event.stopPropagation(); toggleBookmark(bookmark.dataset.bookmark); }
    if (topic) {
      state.topic = topic.dataset.topic; state.view = "problems";
      document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
      topic.classList.add("active"); closeSidebar(); renderProblems();
    }
    if (view) selectView(view.dataset.view);
    if (!event.target.closest(".search-wrap")) elements.searchResults.classList.remove("visible");
  });
  $("#filterGroup").addEventListener("click", (event) => {
    const filter = event.target.closest("[data-filter]");
    if (!filter) return;
    state.filter = filter.dataset.filter;
    document.querySelectorAll(".filter").forEach((item) => item.classList.toggle("active", item === filter));
    renderProblems();
  });
  elements.searchInput.addEventListener("input", (event) => search(event.target.value));
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && document.activeElement !== elements.searchInput) { event.preventDefault(); elements.searchInput.focus(); }
    if (event.key === "Escape") elements.searchResults.classList.remove("visible");
  });
  $("#themeBtn").addEventListener("click", toggleTheme);
  $("#menuBtn").addEventListener("click", () => { $("#sidebar").classList.add("open"); $("#sidebarScrim").classList.add("open"); });
  $("#sidebarClose").addEventListener("click", closeSidebar);
  $("#sidebarScrim").addEventListener("click", closeSidebar);
  $("#dialogClose").addEventListener("click", closeDialog);
  elements.dialog.addEventListener("close", () => {
    document.body.style.overflow = "";
    state.activeProblem = null;
  });
  $("#completeBtn").addEventListener("click", toggleComplete);
  $("#bookmarkBtn").addEventListener("click", () => toggleBookmark(state.activeProblem.id));
  $("#copyBtn").addEventListener("click", async () => {
    await navigator.clipboard.writeText(state.activeProblem.solution);
    $("#copyBtn").textContent = "Copied";
    setTimeout(() => $("#copyBtn").textContent = "Copy code", 1200);
  });
  $("#notesInput").addEventListener("input", (event) => {
    state.notes[state.activeProblem.id] = event.target.value;
    localStorage.setItem("prepwise-notes", JSON.stringify(state.notes));
    $("#saveStatus").textContent = "Saved just now";
    updateStats();
  });
}

function closeDialog() { elements.dialog.close(); document.body.style.overflow = ""; state.activeProblem = null; }
function closeSidebar() { $("#sidebar").classList.remove("open"); $("#sidebarScrim").classList.remove("open"); }
function persistSet(key, set) { localStorage.setItem(key, JSON.stringify([...set])); }
function applyStoredTheme() {
  const theme = localStorage.getItem("prepwise-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
  $("#themeBtn").textContent = theme === "dark" ? "☀" : "☾";
}
function toggleTheme() {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("prepwise-theme", theme);
  $("#themeBtn").textContent = theme === "dark" ? "☀" : "☾";
}
function setDate() {
  $("#dateChip").textContent = new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric" }).format(new Date());
}

init();
