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
const expandedTopics = new Set(["Arrays", "Strings", "Binary Search"]);
const sampleCases = {
  "two-sum": [["nums = [2, 7, 11, 15], target = 9", "[0, 1]"]],
  "longest-substring": [['s = "abcabcbb"', "3"]],
  "group-anagrams": [['strs = ["eat", "tea", "tan", "ate", "nat", "bat"]', '[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]']],
  "search-rotated-array": [["nums = [4, 5, 6, 7, 0, 1, 2], target = 0", "4"]],
  "reverse-linked-list": [["head = [1, 2, 3, 4, 5]", "[5, 4, 3, 2, 1]"]],
  "valid-parentheses": [['s = "{[]}"', "true"]],
  "queue-using-stacks": [["push(1), push(2), peek(), pop(), empty()", "1, 1, false"]],
  "level-order": [["root = [3, 9, 20, null, null, 15, 7]", "[[3], [9, 20], [15, 7]]"]],
  "number-of-islands": [['grid = [["1","1","0"],["1","0","0"],["0","0","1"]]', "2"]],
  "coin-change": [["coins = [1, 2, 5], amount = 11", "3"]],
  "second-highest-salary": [["salary = [100, 200, 300]", "200"]],
  "best-time-stock": [["prices = [7, 1, 5, 3, 6, 4]", "5"]],
  "maximum-subarray": [["nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]", "6"]],
  "contains-duplicate": [["nums = [1, 2, 3, 1]", "true"]],
  "product-except-self": [["nums = [1, 2, 3, 4]", "[24, 12, 8, 6]"]],
  "three-sum": [["nums = [-1, 0, 1, 2, -1, -4]", "[[-1, -1, 2], [-1, 0, 1]]"]],
  "longest-consecutive": [["nums = [100, 4, 200, 1, 3, 2]", "4"]],
  "container-most-water": [["height = [1, 8, 6, 2, 5, 4, 8, 3, 7]", "49"]],
  "trapping-rain-water": [["height = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]", "6"]],
  "merge-intervals": [["intervals = [[1,3], [2,6], [8,10], [15,18]]", "[[1,6], [8,10], [15,18]]"]],
  "insert-interval": [["intervals = [[1,3], [6,9]], newInterval = [2,5]", "[[1,5], [6,9]]"]],
  "valid-anagram": [['s = "anagram", t = "nagaram"', "true"]],
  "character-replacement": [['s = "AABABBA", k = 1', "4"]],
  "minimum-window-substring": [['s = "ADOBECODEBANC", t = "ABC"', '"BANC"']],
  "permutation-in-string": [['s1 = "ab", s2 = "eidbaooo"', "true"]],
  "binary-search": [["nums = [-1, 0, 3, 5, 9, 12], target = 9", "4"]],
  "search-insert-position": [["nums = [1, 3, 5, 6], target = 2", "1"]],
  "first-occurrence": [["nums = [1, 2, 2, 2, 3], target = 2", "1"]],
  "last-occurrence": [["nums = [1, 2, 2, 2, 3], target = 2", "3"]],
  "find-min-rotated": [["nums = [3, 4, 5, 1, 2]", "1"]]
};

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
  elements.topicNav.innerHTML = topics.map((topic, index) => {
    const problems = state.problems
      .filter((problem) => problem.topic === topic)
      .sort((a, b) => Number(b.patternType === "core") - Number(a.patternType === "core"));
    const expanded = expandedTopics.has(topic);
    return `
      <section class="topic-group ${expanded ? "expanded" : ""}" data-topic-group="${topic}">
        <div class="nav-item topic-row ${state.topic === topic ? "active" : ""}">
          <button class="topic-select" data-topic="${topic}">
          <span class="nav-icon">${icons[index % icons.length]}</span>
          <span class="topic-name">${topic}</span>
          <span class="topic-total">${problems.length}</span>
          </button>
          <button class="topic-toggle" data-topic-toggle="${topic}" aria-label="${expanded ? "Collapse" : "Expand"} ${topic}" aria-expanded="${expanded}">
          <span class="topic-arrow">›</span>
          </button>
        </div>
        <div class="topic-problems">
          ${problems.map((problem) => `
            <button class="topic-problem ${problem.patternType === "core" ? "core-pattern" : ""}" data-open="${problem.id}">
              <span class="problem-tree-line"></span>
              <span class="topic-problem-copy"><strong>${problem.title}</strong><small>${problem.patternType === "core" ? "Core pattern" : problem.parentPattern ? `${problem.parentPattern} variant` : problem.pattern}</small></span>
              ${state.completed.has(problem.id) ? '<span class="sidebar-complete">✓</span>' : ""}
            </button>`).join("")}
        </div>
      </section>`;
  }).join("");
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
      ${problem.patternType === "core" ? '<span class="pattern-role core">Core pattern</span>' : problem.parentPattern ? `<span class="pattern-role">↳ ${problem.parentPattern} variant</span>` : ""}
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
  renderTopics();
}

function openProblem(id) {
  const problem = state.problems.find((item) => item.id === id);
  if (!problem) return;
  state.activeProblem = problem;
  $("#dialogTopic").textContent = problem.topic;
  $("#dialogTitle").textContent = problem.title;
  $("#detailMeta").innerHTML = `<span class="badge ${problem.difficulty.toLowerCase()}">${problem.difficulty}</span><span class="badge">${problem.time}</span><span class="badge">${problem.topic}</span>`;
  $("#problemStatement").textContent = problem.statement;
  renderSampleCases(problem.id);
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

function renderSampleCases(id) {
  const cases = sampleCases[id] || [];
  $("#sampleSection").classList.toggle("hidden", cases.length === 0);
  $("#sampleSection details").open = false;
  $("#sampleCases").innerHTML = cases.map(([input, output], index) => `
    <article class="sample-case">
      <span class="sample-number">Case ${index + 1}</span>
      <div><small>Input</small><pre><code>${input}</code></pre></div>
      <div><small>Expected output</small><pre><code>${output}</code></pre></div>
    </article>`).join("");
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
    const topicToggle = event.target.closest("[data-topic-toggle]");
    const view = event.target.closest("[data-view]");
    if (open) { openProblem(open.dataset.open); elements.searchResults.classList.remove("visible"); }
    if (bookmark) { event.stopPropagation(); toggleBookmark(bookmark.dataset.bookmark); }
    if (topic) {
      state.topic = topic.dataset.topic; state.view = "problems";
      document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
      topic.closest(".topic-row").classList.add("active"); closeSidebar(); renderProblems();
    }
    if (topicToggle) {
      const topicName = topicToggle.dataset.topicToggle;
      expandedTopics.has(topicName) ? expandedTopics.delete(topicName) : expandedTopics.add(topicName);
      renderTopics();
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
