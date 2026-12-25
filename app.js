const $ = (s) => document.querySelector(s);
const grade = $("select"),
  modal = $("dialog"),
  article = $("article");
grade.innerHTML = [1, 2, 3, 4, 5]
  .map((n) => '<option value="' + n + '">Lớp ' + n + "</option>")
  .join("");
const profilePrefix = "kidstudy:profile:";
const activeKey = "kidstudy:active";
function saveProfile(student) {
  student.updated = Date.now();
  saveRecord(profilePrefix + student.id, student);
}
if (!readRecord(profilePrefix + "original")) {
  saveProfile({
    id: "original",
    name: localStorage.student || "An",
    grade: localStorage.grade || "1",
  });
}
let current = JSON.parse(
  readRecord(profilePrefix + (readRecord(activeKey) || "original")),
);
grade.value = current.grade;
function activate(student) {
  current = student;
  localStorage.setItem(scope + activeKey, student.id);
  grade.value = student.grade;
  modal.close();
  load();
}
const subjects = ["Toán", "Tiếng Việt", "Tiếng Anh", "Tự nhiên & Xã hội"];
const icons = ["calculator", "book-open-text", "languages", "leaf"];
const colors = ["blue", "pink", "green", "gold"];
const tabs = ["Trang chủ", "Học theo sách", "Luyện thi", "Tiến độ"];
const routes = ["", "hoc-tap", "luyen-thi", "tien-do"];
const exams = ["Cambridge English", "Đấu trường kiến thức"];
const icon = (name) =>
  '<i aria-hidden="true" style="--icon:url(assets/' + name + '.svg)"></i>';
const tile = (name, color) =>
  '<b class="icon ' + color + '">' + icon(name) + "</b>";
const mobile = (t) => '<span class="mobile">' + t + "</span>";
const desktop = (t) => '<span class="desktop">' + t + "</span>";
let today, stamp;
function updateDate() {
  const date = new Date();
  today = date.toLocaleDateString("sv-SE");
  stamp =
    [
      "Chủ Nhật",
      "Thứ Hai",
      "Thứ Ba",
      "Thứ Tư",
      "Thứ Năm",
      "Thứ Sáu",
      "Thứ Bảy",
    ][date.getDay()] +
    " · " +
    date.getDate() +
    "/" +
    (date.getMonth() + 1);
}
let state, key, tasks, counts;
function load() {
  updateDate();
  // Preserve existing progress under the original per-grade keys.
  const original = current.id === "original";
  key = original
    ? "kidstudy-" + grade.value
    : "kidstudy:" + current.id + ":" + grade.value;
  state = JSON.parse(readRecord(key) || "null") || {
    date: today,
    done: original && +grade.value === 1 ? [0] : [],
    counts: original && +grade.value === 1 ? [5, 4, 3, 2] : [0, 0, 0, 0],
    passed: [],
  };
  state.history ??= {};
  if (state.done.length)
    state.history[state.date] = [
      ...new Set([...(state.history[state.date] || []), ...state.done]),
    ];
  if (state.date !== today) {
    state.done = [];
    state.date = today;
  }
  counts = state.counts;
  saveRecord(key, state);
  const limit = [0, 10, 100, 1000, 10000, 100000][grade.value];
  tasks = [
    "Đọc số từ 0 đến " + limit,
    "Phép cộng trong phạm vi " + limit,
    "Luyện nghe Starters",
  ];
  render();
}
function render() {
  const page = Math.max(0, routes.indexOf(location.hash.slice(1)));
  const name = current.name;
  $("#profile").textContent = name.slice(0, 2).toUpperCase();
  $("nav").innerHTML = tabs
    .map(
      (t, i) =>
        '<a href="#' +
        routes[i] +
        '" ' +
        (i === page ? 'class="active" aria-current="page"' : "") +
        "><b>" +
        icon(["house", "book-open", "trophy", "chart-no-axes-column"][i]) +
        "</b>" +
        (i === 1 ? desktop(t) + mobile("Học tập") : t) +
        "</a>",
    )
    .join("");
  const n = state.done.length,
    summary = n + "/3 hoạt động đã hoàn thành";
  const goal =
    '<div class="goal card"><div class="intro">' +
    tile("target", "orange") +
    "<div>Mục tiêu hôm nay<small>" +
    desktop("15 phút tập trung") +
    mobile(summary) +
    '</small></div></div><div class="meter">' +
    desktop(summary) +
    '<div class="track"><div style="width:' +
    (n * 100) / 3 +
    '%"></div></div></div><em class="desktop">' +
    (n === 3 ? "Đã hoàn thành" : 3 - n + " hoạt động còn lại") +
    "</em></div>";
  const daily =
    '<section><h2>Bài tập hôm nay</h2><div class="card list">' +
    tasks
      .map((t, i) => {
        const done = state.done.includes(i),
          next = tasks.findIndex((_, j) => !state.done.includes(j)) === i;
        return (
          '<button class="row" data-id="' +
          i +
          '">' +
          tile(
            done ? "check" : next ? "play" : "circle",
            done ? "green" : next ? "orange" : "gray",
          ) +
          "<div>" +
          t +
          "<small>" +
          subjects[i === 2 ? 2 : 0] +
          " · " +
          (done ? "Đã xong" : [2, 8, 5][i] + " phút") +
          "</small></div>" +
          (next
            ? '<span class="cta">Học ngay</span>'
            : mobile(icon("chevron-right")) +
              '<span class="status ' +
              (done ? "done" : "") +
              '">' +
              (done ? "Đã xong" : "Chưa bắt đầu") +
              "</span>") +
          "</button>"
        );
      })
      .join("") +
    "</div></section>";
  const books =
    '<section><div class="flex"><h2>' +
    desktop("Học theo sách giáo khoa") +
    mobile("Học theo sách") +
    '</h2><a href="#hoc-tap">Xem tất cả</a></div><div class="card list ' +
    (!page ? "books" : "") +
    '">' +
    subjects
      .map(
        (s, i) =>
          '<button class="row" data-id="' +
          [1, 3, 4, 5][i] +
          '">' +
          tile(icons[i], colors[i]) +
          "<div>" +
          s +
          "<small>" +
          counts[i] +
          "/" +
          [12, 10, 8, 8][i] +
          " bài</small></div>" +
          icon("chevron-right") +
          "</button>",
      )
      .join("") +
    "</div></section>";
  const practice =
    '<section><h2>Luyện thi nâng cao</h2><div class="pair">' +
    exams
      .map(
        (e, i) =>
          '<button class="exam" data-id="' +
          (6 + i) +
          '">' +
          tile(i ? "trophy" : "languages", i ? "gold" : "green") +
          "<div>" +
          e +
          "<small>" +
          (i ? "Luyện đề theo lớp và cuộc thi" : "Luyện nghe, đọc, viết, nói") +
          "</small><em>" +
          (state.passed.includes(6 + i) ? "Luyện lại" : "Bắt đầu luyện") +
          "</em></div>" +
          icon("arrow-up-right") +
          "</button>",
      )
      .join("") +
    "</div></section>";
  $("main").innerHTML =
    "<h1></h1><p>" +
    stamp +
    desktopInline(" · Mục tiêu học mỗi ngày: 15 phút") +
    "</p>" +
    [
      goal + '<div class="columns">' + daily + books + "</div>" + practice,
      books,
      practice,
      goal + daily + books,
    ][page];
  if (page === 3) {
    const section = document.createElement("section");
    section.innerHTML = '<h2>Lịch sử học tập</h2><div class="list card"></div>';
    const list = section.lastChild;
    const titles = [...tasks, ...subjects.slice(1), ...exams];
    const dates = Object.keys(state.history).sort().reverse();
    for (const day of dates) {
      const row = document.createElement("div");
      row.className = "history-row";
      const dayLabel = document.createElement("strong");
      dayLabel.textContent = day.split("-").reverse().join("/");
      const lessons = document.createElement("small");
      lessons.textContent = state.history[day]
        .map((i) => titles[i])
        .join(" · ");
      row.append(dayLabel, lessons);
      list.append(row);
    }
    if (!dates.length)
      list.innerHTML =
        '<p class="history-row">Chưa có bài học nào hoàn thành ở lớp này.</p>';
    $("main").append(section);
  }
  $("h1").textContent = page ? tabs[page] : "Kế hoạch học của " + name;
}
function desktopInline(t) {
  return '<span class="desktop">' + t + "</span>";
}
function openPanel(html) {
  article.innerHTML = html;
  if (!modal.open) modal.showModal();
}
function quiz(id) {
  const unit = 10 ** (grade.value - 1);
  const [q, answer, ...others] = [
    [
      "Số nào đứng ngay sau " + 7 * unit + "?",
      7 * unit + 1,
      7 * unit - 1,
      7 * unit + 2,
    ],
    [3 * unit + " + " + 4 * unit + " = ?", 7 * unit, 6 * unit, 8 * unit],
    ["Nghe và chọn từ đúng", "Apple", "Banana", "Orange"],
    ["Từ nào chỉ một con vật?", "Con mèo", "Bút chì", "Cái bàn"],
    ["“Book” có nghĩa là gì?", "Quyển sách", "Chiếc ghế", "Quả bóng"],
    ["Bộ phận nào giúp cây hút nước từ đất?", "Rễ", "Hoa", "Quả"],
    ["Choose the correct word: I ___ a student.", "am", "is", "are"],
    ["Một tuần có bao nhiêu ngày?", 7, 6, 8],
  ][id];
  const choices = [...others];
  choices.splice(Math.floor(Math.random() * 3), 0, answer);
  openPanel(
    "<h2>" +
      (tasks[id] || subjects[id - 2] || exams[id - 6]) +
      "</h2><p>" +
      q +
      "</p>" +
      (id === 2
        ? '<button class="cta" id="listen">' +
          icon("volume-2") +
          "Nghe từ</button>"
        : "") +
      choices
        .map((v) => '<button class="card option">' + v + "</button>")
        .join("") +
      '<p role="status"></p>',
  );
  if (id === 2)
    $("#listen").onclick = () => {
      const fallback = () => {
        $("[role=status]").textContent =
          "Không phát được âm thanh. Gợi ý: Quả táo trong tiếng Anh là gì?";
      };
      if (!window.speechSynthesis) return fallback();
      const speech = new SpeechSynthesisUtterance(answer);
      speech.lang = "en-US";
      speech.rate = 0.8;
      speech.onerror = fallback;
      speechSynthesis.speak(speech);
    };
  article.querySelectorAll(".option").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        if (choices[i] !== answer) {
          btn.disabled = true;
          btn.classList.add("pink");
          $("[role=status]").textContent = "Chưa đúng, thử lại nhé!";
          return;
        }
        if (today !== new Date().toLocaleDateString("sv-SE")) load();
        const completed = (state.history[today] ??= []);
        if (!completed.includes(id)) completed.push(id);
        if (id < 3 && !state.done.includes(id)) state.done.push(id);
        if (!state.passed.includes(id)) {
          state.passed.push(id);
          if (id < 6) counts[[0, 0, 2, 1, 2, 3][id]]++;
        }
        saveRecord(key, state);
        render();
        openPanel(
          "<h2>Chính xác!</h2><p>Đáp án đúng là " +
            answer +
            '.</p><button class="cta">Hoàn tất</button>',
        );
        $("article button").onclick = () => modal.close();
      }),
  );
}
$("main").onclick = (e) => {
  const button = e.target.closest("[data-id]");
  if (button) quiz(+button.dataset.id);
};
function profiles() {
  return Object.keys(records())
    .filter((k) => k.startsWith(profilePrefix))
    .map((k) => JSON.parse(readRecord(k)))
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
}
function showProfiles() {
  openPanel(
    '<h2>Hồ sơ học sinh</h2><div id="students"></div><button class="cta" id="add">+ Thêm học sinh</button><button id="edit">Sửa hồ sơ hiện tại</button><div id="syncControls"></div>',
  );
  syncControls();
  for (const student of profiles()) {
    const row = document.createElement("button");
    const selected = student.id === current.id;
    row.className = selected ? "card active" : "card";
    row.innerHTML =
      "<span></span><small>Lớp " +
      Number(student.grade) +
      "</small>" +
      (selected ? icon("check") : icon("chevron-right"));
    row.firstChild.textContent = student.name;
    row.onclick = () => activate(student);
    $("#students").append(row);
  }
  $("#add").onclick = () => studentForm(true);
  $("#edit").onclick = () => studentForm(false);
}
function studentForm(adding) {
  openPanel(
    "<h2>" +
      (adding ? "Thêm học sinh" : "Sửa hồ sơ") +
      '</h2><form><label for="studentName">Tên học sinh</label><input id="studentName" required maxlength="40" autocomplete="off" placeholder="Ví dụ: Minh Anh"><label for="studentGrade">Lớp</label><select id="studentGrade">' +
      grade.innerHTML +
      '</select><button class="cta">Lưu</button><button type="button" id="back">Quay lại</button></form>',
  );
  const input = $("#studentName"),
    level = $("#studentGrade");
  level.value = current.grade;
  input.value = adding ? "" : current.name;
  input.focus();
  input.oninput = level.onchange = () => input.setCustomValidity("");
  $("#back").onclick = showProfiles;
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const name = input.value.trim().replace(/\s+/g, " ").normalize();
    const duplicate = profiles().some(
      (s) =>
        (adding || s.id !== current.id) &&
        s.grade === level.value &&
        s.name.toLowerCase() === name.toLowerCase(),
    );
    if (!name || duplicate) {
      input.setCustomValidity(
        !name
          ? "Vui lòng nhập tên học sinh."
          : "Đã có học sinh cùng tên và lớp. Hãy thêm biệt danh.",
      );
      input.reportValidity();
      return;
    }
    const student = {
      id: adding ? crypto.randomUUID() : current.id,
      name,
      grade: level.value,
    };
    saveProfile(student);
    activate(student);
  };
}
$("#profile").onclick = showProfiles;
$("#close").onclick = () => modal.close();
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
grade.onchange = () => {
  current.grade = grade.value;
  saveProfile(current);
  load();
};
window.onhashchange = () => {
  render();
  window.scrollTo(0, 0);
};
load();
startCloud();
