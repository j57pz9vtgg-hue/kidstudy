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
  if (location.hash === "#lam-bai") location.hash = "";
  filter = selected = 0;
  current = student;
  localStorage.setItem(scope + activeKey, student.id);
  grade.value = student.grade;
  modal.close();
  load();
}
const subjects = ["Toán", "Tiếng Việt", "Tiếng Anh", "Tự nhiên & Xã hội"];
const icon = (name) =>
  '<i aria-hidden="true" style="--icon:url(assets/' + name + '.svg)"></i>';
const tile = (name, color) =>
  '<b class="icon ' + color + '">' + icon(name) + "</b>";
let state, key, tasks;
function load() {
  const today = dateKey(new Date());
  // Preserve existing progress under the original per-grade keys.
  const original = current.id === "original";
  key = original
    ? "kidstudy-" + grade.value
    : "kidstudy:" + current.id + ":" + grade.value;
  state = JSON.parse(readRecord(key) || "null") || {
    date: today,
    done: [],
    counts: [0, 0, 0, 0],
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
  state.runs ??= {};
  state.reviews ??= {};
  saveRecord(key, state);
  const limit = [0, 10, 100, 1000, 10000, 100000][grade.value];
  tasks = [
    "Đọc số từ 0 đến " + limit,
    "Phép cộng trong phạm vi " + limit,
    "Luyện nghe Starters",
  ];
  render();
}
function openPanel(html) {
  modal.className = "";
  article.innerHTML = html;
  if (!modal.open) modal.showModal();
}
function profiles() {
  return Object.keys(records())
    .filter((k) => k.startsWith(profilePrefix))
    .map((k) => JSON.parse(readRecord(k)))
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
}
function studentLabel(s) {
  return `<b class="avatar ${s.id === "original" ? "original" : ""}">${escapeText(s.name.slice(0, 2).toUpperCase())}</b>${box(escapeText(s.name), "Lớp " + Number(s.grade))}`;
}
function showProfiles(picker = false) {
  const all = profiles();
  openPanel(
    `<h2>Chọn học sinh</h2><small>${all.length} hồ sơ trong gia đình</small><div id="students"></div><button class="outline" id="add">＋ Thêm học sinh</button>${picker === true ? "" : '<button id="edit">Sửa hồ sơ hiện tại</button><a class="outline" id="switchView"></a><div id="syncControls"></div>'}`,
  );
  if (picker === true) modal.className = "picker";
  else {
    const a = $("#switchView");
    a.textContent = page === 6 ? "Về giao diện học sinh" : "Dành cho phụ huynh";
    a.href = page === 6 ? "#" : "#phu-huynh";
    a.onclick = () => {
      parentTab = 0;
      modal.close();
    };
    $("#edit").onclick = () => studentForm(false);
    syncControls();
  }
  for (const student of all) {
    const item = document.createElement("button"),
      chosen = student.id === current.id;
    item.className = "card " + (chosen ? "active" : "");
    item.innerHTML =
      studentLabel(student) + icon(chosen ? "circle-check" : "chevron-right");
    if (chosen) item.querySelector("small").textContent += " · Đang chọn";
    item.onclick = () => activate(student);
    $("#students").append(item);
  }
  $("#add").onclick = () => studentForm(true);
}
function studentForm(adding) {
  openPanel(`<h1>${adding ? "Thêm học sinh" : "Sửa hồ sơ"}</h1><p>Tạo hồ sơ riêng cho bé trong tài khoản phụ huynh.</p><hr>
 <form class="profile-form"><div class="flex"><b class="avatar"></b>${box("Ảnh đại diện", "Tự tạo từ tên của bé")}</div>
 <label for="studentName">Tên gọi của bé *</label><input id="studentName" required maxlength="40" autocomplete="off" placeholder="Ví dụ: Minh">
 <label>Khối lớp *</label><div class="segments">${[1, 2, 3, 4, 5].map((n) => `<button type="button" value="${n}">Lớp ${n}</button>`).join("")}</div><small>Tiến độ và kết quả của mỗi bé được lưu riêng.</small>
 <div class="buttons"><button class="outline" type="button" id="back">Hủy</button><button class="cta">${adding ? "＋ Tạo hồ sơ học sinh" : "Lưu"}</button></div></form>
 ${adding ? '<button id="linkStudent">Liên kết tài khoản học sinh đã có</button>' : ""}`);
  const input = $("#studentName"),
    level = { value: current.grade };
  input.value = adding ? "" : current.name;
  input.oninput = () => {
    input.setCustomValidity("");
    $(".profile-form .avatar").textContent =
      input.value.trim().slice(0, 2).toUpperCase() || "?";
  };
  input.oninput();
  const buttons = article.querySelectorAll(".segments button");
  for (const button of buttons) {
    button.onclick = () => {
      level.value = button.value;
      input.setCustomValidity("");
      for (const other of buttons) {
        other.classList.toggle("selected", other === button);
        other.setAttribute("aria-pressed", other === button);
      }
    };
    if (button.value === level.value) button.click();
  }
  input.focus();
  $("#back").onclick = () => modal.close();
  if (adding)
    $("#linkStudent").onclick = () => {
      showProfiles();
      $("#syncControls").insertAdjacentHTML(
        "afterbegin",
        "<p>Chọn hồ sơ có sẵn trong gia đình hoặc kết nối cùng tài khoản Google đã lưu hồ sơ.</p>",
      );
      $("#syncControls").scrollIntoView();
    };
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
const labels = [
  "Hôm nay",
  "Theo sách",
  "English Lab",
  "Sân luyện thi",
  "Sổ ôn tập",
  "Tiến độ",
  "Dành cho phụ huynh",
];
const paths = [
  "",
  "hoc-tap",
  "english-lab",
  "luyen-thi",
  "so-on",
  "tien-do",
  "phu-huynh",
];
const glyphs = [
  "house",
  "book-open",
  "languages",
  "trophy",
  "notebook-pen",
  "chart-no-axes-column",
  "users",
];
const short = ["Hôm nay", "Học tập", "", "Luyện thi", "Sổ ôn", "Tiến độ", ""];
const escapeText = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const link = (idx, title, cls = "") =>
  `<a class="${cls}" href="#${paths[idx]}">${title}</a>`;
let actions = [],
  page = 0,
  subject = 0,
  term = 0,
  level = 0,
  contest = 0,
  mode = 0,
  filter = 0,
  selected = 0,
  range = 7,
  parentTab = 0,
  player,
  started = 0;
function btn(content, action, cls = "", attrs = "") {
  return `<button type="button" class="${cls}" data-action="${actions.push(action) - 1}" ${attrs}>${content}</button>`;
}
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (button) actions[button.dataset.action]?.();
});
const bar = (value, cls = "") =>
  `<div class="bar ${cls}"><div style="width:${Math.min(100, value)}%"></div></div>`;
const box = (title, sub = "") =>
  `<div class="text"><strong>${title}</strong>${sub ? `<small>${sub}</small>` : ""}</div>`;
const head = (title, sub) => `<h1>${title}</h1><p>${sub}</p>`;
const two = (a, b) =>
  `<span class="wide">${a}</span><span class="phone">${b}</span>`;
function segments(list, active, set, cls = "") {
  return `<div class="segments ${cls}">${list
    .map((label, i) =>
      btn(
        label,
        () => {
          set(i);
          render();
        },
        active === i ? "selected" : "",
        `aria-pressed="${active === i}"`,
      ),
    )
    .join("")}</div>`;
}
const dateKey = (d) => d.toLocaleDateString("sv-SE");
function dates(n, week = false) {
  const start = new Date();
  start.setDate(start.getDate() - (week ? (start.getDay() + 6) % 7 : n - 1));
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return dateKey(d);
  });
}
const runs = () =>
  Object.values(state.runs).sort((a, b) => b.updated - a.updated);
const pending = () =>
  Object.values(state.reviews)
    .filter((r) => !r.solved)
    .sort((a, b) => b.updated - a.updated);
const score = (r) =>
  r.answers.filter((a, i) => a === r.questions[i].correct).length;
const answered = (r) => r.answers.filter((x) => x != null).length;
const recent = (id) => runs().find((r) => r.id === id);
const nameOf = () => escapeText(current.name);
function render() {
  actions = [];
  page = Math.max(0, paths.indexOf(location.hash.slice(1)));
  const parent = page === 6,
    room =
      location.hash === "#lam-bai" &&
      state.runs[sessionStorage.getItem(scope + key + ":run")];
  document.body.className = room ? "room" : parent ? "parent" : "";
  $("#pageName").textContent = room
    ? labels[room.area] + "  /  " + room.title
    : parent
      ? "Phụ huynh  /  " +
        ["Tổng quan", "Lịch sử học", "Sổ ôn tập", "Kế hoạch"][parentTab]
      : labels[page];
  $(".wrap .student")?.remove();
  if (parent)
    $("#profile").insertAdjacentHTML(
      "beforebegin",
      btn(
        studentLabel(current) + icon("chevron-down"),
        () => showProfiles(true),
        "student",
      ),
    );
  $("#profile").textContent = parent
    ? "PH"
    : current.name.slice(0, 2).toUpperCase();
  const navItem = (title, g, i, active, fn, mini) =>
    btn(
      `<b>${icon(g)}</b>${two(title, mini || title)}`,
      fn,
      `navitem n${i} ${active ? "active" : ""}`,
    );
  $("nav").innerHTML =
    `<small>${parent ? "PHỤ HUYNH" : "KHÔNG GIAN HỌC"}</small>` +
    (parent
      ? [
          "Tổng quan",
          "Lịch sử học",
          "Sổ ôn tập",
          "Kế hoạch",
          "Hồ sơ con",
          "Về giao diện học sinh",
        ]
          .map((t, i) =>
            navItem(
              t,
              [
                "chart-no-axes-column",
                "history",
                "notebook-pen",
                "clipboard-check",
                "users",
                "arrow-left",
              ][i],
              i,
              parentTab === i,
              () => {
                if (i === 5) location.hash = "";
                else if (i === 4) showProfiles();
                else {
                  parentTab = i;
                  filter = selected = 0;
                  render();
                }
              },
              ["Tổng quan", "Lịch sử", "Sổ ôn", "", "Hồ sơ"][i],
            ),
          )
          .join("")
      : labels
          .map((t, i) =>
            navItem(
              t,
              glyphs[i],
              i,
              page === i,
              () => {
                parentTab = filter = selected = 0;
                location.hash = paths[i];
                render();
              },
              short[i],
            ),
          )
          .join(""));
  const audioKey = room ? room.uid + ":" + room.index : "";
  if (player && (player.dataset.question !== audioKey || room.finished)) {
    player.ontimeupdate = null;
    player.pause();
    player = null;
  }
  $("main").innerHTML = room
    ? exercise(room)
    : [home, books, lab, arena, review, progress, parentView][page]();
  const tab = room
    ? room.title
    : [
        "",
        subjects[subject] + " lớp " + grade.value,
        "English Lab",
        "Sân luyện thi",
        "Sổ ôn tập",
        "Tiến độ",
        ["Phụ huynh", "Lịch sử học", "Sổ ôn tập", "Kế hoạch"][parentTab],
      ][page];
  document.title = tab ? tab + " | KidStudy" : "KidStudy — Học & luyện thi";
}
function weekly() {
  const today = dateKey(new Date());
  const studied = (d) =>
    state.history[d]?.length ||
    runs().some(
      (r) =>
        Object.values(r.days || {}).includes(d) ||
        (r.date === d && answered(r)),
    );
  const days = dates(7, true),
    num = days.filter(studied).length;
  return `<div class="card weekly"><h2>Nhịp học tuần này</h2><small>${num}/5 ngày đã học</small><div class="days">${days.map((d, i) => `<div><b class="${studied(d) ? "mint" : d === today ? "gold" : ""}">${studied(d) ? icon("check") : d === today ? icon("clock") : ""}</b>${i === 6 ? "CN" : "T" + (i + 2)}</div>`).join("")}</div><hr><em>Mỗi ngày một chút, tiến bộ dần.</em></div>`;
}
function home() {
  const todo = pending(),
    last = runs()[0],
    resume = runs().find((r) => !r.finished),
    daily = resume || makeSet(1, tasks[1], 0, 1);
  const start = () => launch(daily);
  const spaces = [
    [
      "Bám sát chương trình",
      "Theo sách Kết nối tri thức",
      "Toán · Tiếng Việt · Tiếng Anh · TNXH",
    ],
    [
      "English Lab",
      "Starters · Movers · Flyers",
      "Luyện kỹ năng & mô phỏng chứng chỉ",
    ],
    [
      "Sân luyện thi",
      "Violympic · VioEdu · Kangaroo",
      "Bộ đề riêng, luyện theo cấp và vòng",
    ],
  ];
  const count = todo.length;
  return (
    head(
      two(`Chào ${nameOf()}!`, `${nameOf()}, học gì hôm nay?`),
      "Hôm nay mình tiến thêm một bước.",
    ) +
    `
 <div class="home-top"><div class="hero dark"><small>BUỔI HỌC HÔM NAY</small><h2>${escapeText(daily.title)}</h2><p>${daily.area === 1 ? subjects[daily.subject] : labels[daily.area]} lớp ${grade.value} <span class="wide">· ${daily.area === 1 ? "Kết nối tri thức" : "Thực hành"} </span>· 10 phút</p>
 <div class="buttons">${btn(icon("check") + two("Học bài", "Học"), () => (location.hash = paths[daily.area]))}${btn(icon("zap") + two("Luyện tập", "Luyện"), start, "yellow")}${btn(icon("notebook-pen") + two("Ôn lại", "Ôn"), () => goReview(0))}${btn(icon("arrow-right") + two("Học tiếp", "Tiếp tục buổi học"), start, "yellow continue")}</div></div>${weekly()}</div>
 <h2>${two("Khám phá không gian học", "Không gian học")}</h2><div class="spaces">${spaces.map(([title, sub, info], i) => link(i + 1, tile(glyphs[i + 1], ["mint", "purple", "gold"][i]) + box(title, `<em>${sub}</em><span class="wide">${info}</span>`) + two(icon("arrow-up-right"), icon("chevron-right")), "card space")).join("")}</div>
 <h2 class="phone flex">Sổ ôn của ${nameOf()}${link(4, "Xem tất cả")}</h2><div class="pair">
 ${link(4, tile("notebook-pen", "mint") + box(two("Sổ ôn tập cá nhân", count + " câu cần xem lại"), two(count + " câu cần xem lại", "Ôn đúng phần mình còn yếu")) + '<b class="mint pill">Ôn ngay</b>', "card summary")}
 ${btn(tile("history", "purple") + box("Luyện gần đây", last ? escapeText(last.title) : "Chưa có bài luyện") + `<em>${last ? score(last) + "/" + last.questions.length + " câu đúng" : "Bắt đầu luyện"}</em>` + icon("chevron-right"), () => (last ? launch(last) : (location.hash = "english-lab")), "card summary wide")}</div>`
  );
}
function row(title, sub, symbol, action, active = false) {
  return btn(
    symbol + box(title, sub) + icon("chevron-right"),
    action,
    "card row " + (active ? "active" : ""),
  );
}
function books() {
  const names = [
    [
      "Số và phép tính",
      "Nhận biết các số đến " + 10 ** (+grade.value + term),
      "Phép cộng trong phạm vi " + 10 ** (+grade.value + term),
      "Phép trừ trong phạm vi " + 10 ** (+grade.value + term),
      "Ôn tập số và phép tính",
      "Hình học và đo lường",
    ],
    [
      "Tiếng Việt",
      "Từ chỉ sự vật",
      "Từ chỉ hoạt động",
      "Vần và thanh",
      "Ôn tập tiếng Việt",
      "Từ và câu",
    ],
    [
      "Tiếng Anh",
      "Từ vựng",
      "Ngữ pháp",
      "Phonics",
      "Listening",
      "Reading & Writing",
    ],
    [
      "Tự nhiên và xã hội",
      "Thực vật",
      "Động vật",
      "Cơ thể em",
      "Ôn tập tự nhiên",
      "An toàn",
    ],
  ][subject];
  const sets = names.slice(1).map((t, i) => makeSet(1, t, subject, i, term));
  const completed = sets
    .slice(0, 4)
    .filter(
      (s, i) =>
        recent(s.id)?.finished ||
        (!recent(s.id) &&
          subject === 0 &&
          !term &&
          i < 2 &&
          state.passed.includes(i)),
    ).length;
  const items = sets.map((s, i) => {
    const r = recent(s.id),
      done =
        r?.finished ||
        (!r && subject === 0 && !term && i < 2 && state.passed.includes(i));
    return row(
      s.title,
      done
        ? "Đã hoàn thành"
        : r
          ? `Đang học · ${answered(r)}/5 hoạt động`
          : i === 3
            ? "Bộ đề luyện tập"
            : i === 4
              ? ""
              : "Chưa học",
      tile(
        done
          ? "circle-check"
          : i === 4
            ? "shapes"
            : r
              ? "circle-play"
              : i === 3
                ? "clipboard-check"
                : "book-open",
        done || r ? "mint" : "gray",
      ),
      () => launch(s),
      r && !done,
    );
  });
  const test = () => chooseTest(1, subject);
  return (
    head(
      two("Học theo sách giáo khoa", "Học theo sách"),
      "Kết nối tri thức với cuộc sống" + two(" · Lớp " + grade.value, ""),
    ) +
    `
 <div class="tools">${segments(
   subjects.map(
     (t, i) =>
       icon(["calculator", "book-open-text", "languages", "leaf"][i]) +
       two(t, i === 3 ? "TNXH" : t),
   ),
   subject,
   (v) => (subject = v),
   "subjects",
 )}${segments(["Học kỳ I", "Học kỳ II"], term, (v) => (term = v))}</div>
 <div class="split"><div class="card booklist"><div class="topic"><h2 class="flex">${names[0]}<em>${completed}/4 bài hoàn thành</em></h2>${bar(completed * 25)}</div><h3>${two("Bài học theo chủ đề", "Bài học")}</h3>${items.slice(0, 4).join("")}<div class="wide"><h3>Chủ đề tiếp theo</h3>${items[4]}</div></div>
 <div class="stack"><div class="card side">${tile("clipboard-check", "mint")}<h2>${two("Luyện đề kiểm tra", "Luyện đề theo chương trình")}</h2><p class="wide">Tự luyện theo chủ đề, giữa kỳ hoặc cuối kỳ.</p>${btn(icon("clipboard-check") + two("Chọn bộ đề", "Chọn đề kiểm tra"), test, "cta")}</div>
 <div class="card side wide">${tile("notebook-pen", "gold")}<h2>Ôn lại kiến thức</h2><p>${pending().filter((r) => r.area === 1).length} câu cần củng cố</p>${btn("Ôn câu sai", () => goReview(1), "outline")}</div></div></div>`
  );
}
function lab() {
  const sets = skills.map((t, i) => makeSet(2, t, level, i, 0, 8));
  const band = bands[level] + " " + levels[level];
  return (
    head(
      "English Lab",
      two(
        "Luyện kỹ năng tiếng Anh và chuẩn bị chứng chỉ Cambridge.",
        "Chọn cấp độ phù hợp với năng lực.",
      ),
    ) +
    `
 ${segments(
   levels.map(
     (t, i) =>
       box(two(t, t), bands[i]) +
       (i === level ? "<em>Đang luyện</em>" : icon("chevron-right")),
   ),
   level,
   (v) => (level = v),
   "levels",
 )}
 <div class="phone purple band">${tile("graduation-cap", "purple") + box(band, "Cấp độ đang luyện")}</div>
 <div class="split lab"><div><h2 class="flex">Rèn kỹ năng<em class="wide">${band}</em></h2><div class="skills">${sets
   .map((s, i) => {
     const last = recent(s.id),
       pc = last ? Math.round((answered(last) * 100) / 8) : 0;
     return btn(
       tile(skillIcons[i], "purple") +
         s.title +
         `<div class="flex">${bar(pc, "purple")}<em>${pc}%</em></div>`,
       () => launch(s),
       "card skill",
     );
   })
   .join("")}</div>
 ${btn(tile("notebook-pen", "white") + box("Sổ ôn tiếng Anh", pending().filter((r) => r.area === 2).length + " câu nghe cần xem lại") + '<b class="pill white">Ôn lại ngay</b>', () => goReview(2), "summary purple wide")}</div>
 <div><div class="card parts"><h2>Luyện theo phần thi</h2><small class="wide">Chọn từng phần để làm quen dạng bài.</small><div class="partlist">${sets
   .slice(3)
   .map((s, i) =>
     row(
       s.title,
       two(
         [
           "Luyện nghe theo Part",
           "Luyện đọc và viết theo Part",
           "Luyện nói theo chủ đề",
         ][i],
         "",
       ),
       tile(skillIcons[i + 3], "purple"),
       () => launch(s),
     ),
   )
   .join(
     "",
   )}</div>${btn(icon("clipboard-check") + "Thi mô phỏng toàn bộ", () => launch(makeSet(2, band + " · Thi mô phỏng", level, 6, 0, 12)), "cta")}</div><small class="wide">Nội dung luyện tự biên soạn theo định dạng tham khảo.</small></div></div>`
  );
}
function chooseTest(area, index) {
  openPanel(
    "<h2>Chọn đề kiểm tra</h2><p>Bộ đề luyện tập tự biên soạn</p>" +
      [0, 1, 2]
        .map((i) => {
          const title =
            area === 1
              ? ["Theo chủ đề", "Giữa kỳ", "Cuối kỳ"][i] +
                " · " +
                subjects[index]
              : contests[index] + " · Đề " + (i + 1);
          return row(title, "10 câu", tile("clipboard-check", "mint"), () =>
            launch(makeSet(area, title, index, 3, 10 + i + term * 3, 10)),
          );
        })
        .join(""),
  );
}
function arena() {
  const items = Array.from({ length: 5 }, (_, i) =>
    makeSet(3, "Vòng luyện 0" + (i + 1), contest, i, 0, 10),
  );
  const last = runs().find((r) => r.area === 3 && r.subject === contest);
  const next = items.find((s) => !recent(s.id)?.finished) || items[0];
  const test = () => chooseTest(3, contest);
  return (
    head(
      "Sân luyện thi",
      two(
        "Tập dượt trước kỳ thi bằng các bộ đề riêng theo lớp và cấp độ.",
        "Chọn cuộc thi và luyện theo từng cấp.",
      ),
    ) +
    segments(
      contests.map(
        (t, i) =>
          tile(["calculator", "zap", "puzzle", "book-open-text"][i], "gold") +
          t +
          (contest === i ? icon("circle-check") : ""),
      ),
      contest,
      (v) => {
        contest = v;
        mode = 0;
      },
      "contests",
    ) +
    `
 <div class="split"><div class="card rounds"><div class="roundtitle"><h2>${contests[contest]} ${contest === 3 ? "Tiếng Việt" : "Toán"} · Lớp ${grade.value}</h2><small>Bộ luyện tự biên soạn</small>${icon("trophy")}</div>
 ${segments([two("Tự luyện theo vòng", "Tự luyện"), "Thi mô phỏng"], mode, (v) => (mode = v))}
 <h3>${mode ? "Thi mô phỏng" : "Vòng luyện"}</h3>
 ${
   mode
     ? btn("Chọn đề thi thử", test, "cta")
     : items
         .map((s, i) => {
           const r = recent(s.id);
           return row(
             s.title,
             r?.finished
               ? "Đã luyện"
               : r
                 ? "Đang luyện · " + answered(r) + "/10 câu"
                 : "Chưa luyện",
             `<b class="round ${r ? "mint" : ""}">${r?.finished ? icon("check") : i + 1}</b>`,
             () => launch(s),
             !!r && !r.finished,
           );
         })
         .join("") +
       btn(
         icon("arrow-right") + "Tiếp tục vòng luyện",
         () => launch(next),
         "cta phone",
       )
 }</div>
 <div class="stack wide"><div class="side dark">${tile("trophy", "yellow")}<h2>Thi mô phỏng</h2><p>Làm trọn bộ đề, làm quen thời gian và cách nộp bài.</p>${btn(icon("clipboard-check") + "Chọn đề thi thử", test, "yellow cta")}</div>
 <div class="side card"><h2>Kết quả luyện gần đây</h2>${last ? `<div class="flex">${escapeText(last.title)}<em>${score(last)}/${last.questions.length} câu đúng</em></div>${bar((score(last) * 100) / last.questions.length)}` : "Chưa có bài luyện"}<hr>${pending().filter((r) => r.area === 3).length} câu nên ôn lại${btn("Ôn câu sai", () => goReview(3), "outline")}</div></div></div>`
  );
}
function goReview(i) {
  filter = i;
  selected = 0;
  location.hash = "so-on";
  render();
}
function retry(items, similar = false) {
  const questions = items.map((r) => {
    if (!similar) return { ...r.q, reviewId: r.id };
    return (
      makeSet(r.area, r.title, r.subject, r.unit, 2, 8).questions.find(
        (q) => q.prompt !== r.q.prompt || q.correct !== r.q.correct,
      ) || r.q
    );
  });
  launch({
    area: 4,
    id: "review-" + Date.now(),
    title: similar ? "Bài tương tự" : "Ôn tập cá nhân",
    questions,
  });
}
function review() {
  const items = pending().filter((r) => !filter || filter === r.area);
  if (selected >= items.length) selected = 0;
  const item = items[selected] || items[0];
  const until = items.length;
  const listing = items
    .map((r, i) =>
      row(
        r.q.audio
          ? "Listening · Câu " + String(r.index + 1).padStart(2, "0")
          : escapeText(r.q.prompt),
        escapeText(r.title),
        tile(
          r.area === 2 ? "headphones" : "calculator",
          r.area === 2 ? "purple" : "mint",
        ),
        () => {
          selected = i;
          render();
        },
        item === r,
      ),
    )
    .join("");
  return (
    head(
      two("Sổ ôn tập cá nhân", "Sổ ôn của " + nameOf()),
      two(
        "Ôn lại những câu đã sai và làm bài tương tự để củng cố.",
        "Câu sai được gom theo kỹ năng.",
      ),
    ) +
    `
 <div class="dark banner">${
   tile("notebook-pen", "yellow") +
   box(
     until + " câu đến lượt ôn",
     [1, 2, 3]
       .map((i) => [labels[i], items.filter((x) => x.area === i).length])
       .filter((x) => x[1])
       .map((x) => x[1] + " câu " + x[0])
       .join(" · "),
   )
 }${item ? btn(icon("rotate-ccw") + "Ôn tất cả", () => retry(items), "yellow") : ""}</div>
 ${segments(
   [
     "Tất cả",
     "Theo sách",
     two("English Lab", "Tiếng Anh"),
     two("Sân luyện thi", "Cuộc thi"),
   ],
   filter,
   (v) => {
     filter = v;
     selected = 0;
   },
 )}
 ${
   item
     ? `<div class="review"><div class="card"><h3>${two("Danh sách câu cần ôn", "Câu tiếp theo")}</h3>${listing}</div>
 <div class="card detail"><em class="mint pill">${labels[item.area]} · Lớp ${grade.value}</em><h1>${escapeText(item.q.prompt)}</h1><hr>
 <div class="pair"><div class="pink">${box("Bé đã chọn", escapeText(item.answer))}</div><div class="mint">${box("Đáp án đúng", escapeText(item.q.correct))}</div></div>
 <h3>Giải thích</h3><p>${escapeText(item.q.why)}</p><div class="pair">${btn(icon("rotate-ccw") + "Luyện lại câu này", () => retry([item]), "cta")}${btn("Làm bài tương tự", () => retry([item], true), "outline")}</div></div></div>`
     : '<div class="card">Chưa có câu sai cần ôn.</div>'
 }`
  );
}
function persist(r) {
  r.updated = Date.now();
  sessionStorage.setItem(scope + key + ":run", r.uid);
  saveRecord(key, state);
}
function launch(set) {
  modal.close();
  let r = set.uid ? state.runs[set.uid] : recent(set.id);
  if (!r || r.finished) {
    const uid = crypto.randomUUID();
    r = {
      id: set.id,
      uid,
      area: set.area,
      title: set.title,
      unit: set.unit,
      subject: set.subject,
      questions: set.questions,
      answers: [],
      index: 0,
      seconds: 0,
      date: dateKey(new Date()),
      draft: {},
    };
    state.runs[uid] = r;
  }
  persist(r);
  started = Date.now();
  location.hash = "lam-bai";
  render();
}
function leave() {
  const r = state.runs[sessionStorage.getItem(scope + key + ":run")];
  if (r && !r.finished) countTime();
  location.hash = paths[r?.area || 0];
}
$("#pause").onclick = leave;
function listen(q, r) {
  if (player && !player.paused) {
    player.pause();
    return;
  }
  player ??= new Audio("assets/audio/" + q.audio + ".mp3");
  player.dataset.question = r.uid + ":" + r.index;
  player.ontimeupdate = () => {
    const fill = $(".audio .bar div");
    if (fill && player) fill.style.width = (100 * player.currentTime) / 6 + "%";
  };
  player.play().catch(() => {
    if ($(".hint"))
      $(".hint").textContent = "Không thể phát âm thanh. Hãy thử lại.";
  });
}
function check(r) {
  const i = r.index,
    q = r.questions[i],
    a = r.draft[i];
  if (a == null) return;
  r.answers[i] = a;
  (r.days ??= {})[i] = dateKey(new Date());
  r.date = dateKey(new Date());
  const id = q.reviewId || r.id + ":" + i;
  if (a !== q.correct || state.reviews[id]) {
    const prev = state.reviews[id];
    state.reviews[id] = {
      id,
      q,
      answer: a,
      updated: Date.now(),
      solved: a === q.correct,
      area: prev?.area || r.area,
      title: prev?.title || r.title,
      subject: prev?.subject ?? r.subject,
      unit: prev?.unit ?? r.unit,
      index: prev?.index ?? i,
    };
  }
  persist(r);
  render();
}
function finish(r) {
  if (answered(r) !== r.questions.length) {
    r.index = r.questions.findIndex((_, i) => r.answers[i] == null);
    persist(r);
    render();
    return;
  }
  countTime();
  r.finished = true;
  persist(r);
  render();
}
function exercise(r) {
  const i = r.index,
    n = r.questions.length,
    q = r.questions[i],
    count = answered(r),
    checked = r.answers[i] != null,
    pick = r.draft[i];
  const heading =
    r.area === 2 ? bands[r.subject] + " " + levels[r.subject] : labels[r.area];
  const questionNo = `Câu ${i + 1}/${n}`;
  if (r.finished)
    return `<div class="card result">${tile("trophy", "gold")}<h1>Đã hoàn thành!</h1><p>${escapeText(r.title)} · ${score(r)}/${n} câu đúng</p>${btn("Về " + labels[r.area], leave, "cta") + link(4, "Xem sổ ôn tập", "outline")}</div>`;
  const jump = (j) => {
    r.index = j;
    persist(r);
    render();
  };
  const checkBtn = checked
    ? btn(count === n ? "Nộp bài" : "Câu tiếp theo", () => finish(r), "cta")
    : btn(
        "Kiểm tra đáp án",
        () => check(r),
        "cta",
        pick == null ? "disabled" : "",
      );
  return `<div class="room-title">${btn(icon("arrow-left"), leave, "phone", 'aria-label="Quay lại"')}<h2>${two("Luyện kỹ năng ", "")}${escapeText(r.title)}</h2>${btn(
    icon("ellipsis"),
    () =>
      openPanel(
        "<h2>Buổi học</h2><p>Bài làm được lưu tự động.</p>" +
          btn(
            "Tạm dừng",
            () => {
              modal.close();
              leave();
            },
            "cta",
          ),
      ),
    "phone",
    'aria-label="Tùy chọn"',
  )}</div>
 <div class="paper"><div class="question"><small>${heading} · ${two(questionNo, "Luyện kỹ năng")}</small>
 <div class="phone flex">${questionNo}<small>${count}/${n} câu đã làm</small></div>${bar((100 * count) / n, "purple")}
 <div class="card sheet"><h1>${escapeText(q.prompt)}</h1><p>${q.pictures ? "Nghe và chọn hình đúng." : q.audio ? "Nghe và chọn từ đúng." : "Chọn một đáp án đúng."}</p>
 ${q.audio ? btn(icon("play") + bar(0, "purple") + "0:06", () => listen(q, r), "audio purple", 'aria-label="Phát lại âm thanh"') : ""}
 <h3>Chọn một đáp án</h3><div class="answers">${q.choices
   .map((a, j) =>
     btn(
       `<b>${"ABC"[j]}</b>${q.pictures ? (a === "ball" ? '<span class="ball"></span>' : icon(a === "book" ? "book-open" : a === "tree" ? "tree-pine" : a)) : escapeText(a)}${pick === a ? icon("circle-check") : ""}`,
       () => {
         r.draft[i] = a;
         persist(r);
         render();
       },
       (pick === a ? "chosen " : "") +
         (checked
           ? a === q.correct
             ? "right"
             : pick === a
               ? "wrong"
               : ""
           : ""),
       `aria-label="${escapeText(a)}" aria-pressed="${pick === a}" ${checked ? "disabled" : ""}`,
     ),
   )
   .join("")}</div>
 <div class="below flex"><div class="hint">${icon("lightbulb")}${checked ? (pick === q.correct ? "Chính xác! " : "Chưa đúng. ") + escapeText(q.why) : q.audio ? "Nghe lại nếu cần" : "Chọn đáp án rồi kiểm tra"}</div><div class="submit">${checkBtn}</div></div></div></div>
 <div class="steps"><div class="card"><h2>${two("Tiến độ bài luyện", "Câu hỏi")}</h2><small class="wide">${count}/${n} câu đã làm</small><div class="numbers">${r.questions.map((_, j) => btn(j + 1, () => jump(j), i === j ? "current" : r.answers[j] != null ? "mint" : "")).join("")}</div><small class="wide">● Đã làm</small></div>
 <div class="card side wide">${tile("notebook-pen", "mint")}<h2>Sổ ôn tập</h2><p>Khi kiểm tra đáp án, câu sai sẽ được lưu để bé luyện lại theo kỹ năng.</p>${link(4, "Xem sổ ôn sau bài", "outline")}</div></div>
 <div class="paging flex">${btn("Câu trước", () => jump(i - 1), "", i === 0 ? "disabled" : "")}${btn(i === n - 1 ? "Nộp bài" : "Câu sau", () => (i === n - 1 ? finish(r) : jump(i + 1)))}</div></div>`;
}
function progress() {
  const list = runs(),
    old = [
      ...tasks,
      ...subjects.slice(1),
      "Cambridge English",
      "Đấu trường kiến thức",
    ];
  const days = Array.from(
    new Set([...Object.keys(state.history), ...list.map((r) => r.date)]),
  )
    .sort()
    .reverse();
  return (
    head("Tiến độ của " + nameOf(), "Lịch sử học tập · Lớp " + grade.value) +
    `<div class="split"><div class="card"><h2>Lịch sử học tập</h2>${
      days
        .map(
          (d) =>
            `<h3>${d.split("-").reverse().join("/")}</h3>` +
            list
              .filter((r) => r.date === d)
              .map((r) =>
                row(
                  escapeText(r.title),
                  r.finished
                    ? score(r) + "/" + r.questions.length + " câu đúng"
                    : answered(r) + "/" + r.questions.length + " câu đã làm",
                  tile(glyphs[r.area], "mint"),
                  () => {
                    persist(r);
                    location.hash = "lam-bai";
                  },
                ),
              )
              .join("") +
            (state.history[d] || [])
              .map((id) => `<p>${old[id]} · Đã hoàn thành</p>`)
              .join(""),
        )
        .join("") || "<p>Chưa có buổi học nào.</p>"
    }</div><div>${weekly()}${
      page === 6
        ? btn(
            "Tổng quan",
            () => {
              parentTab = 0;
              render();
            },
            "cta",
          )
        : link(6, "Dành cho phụ huynh", "cta")
    }</div></div>`
  );
}
function assign() {
  const items = pending();
  const set = items.length
    ? {
        title: "Bài ôn được giao",
        id: "assigned-" + Date.now(),
        area: 4,
        questions: items.slice(0, 10).map((r) => ({ ...r.q, reviewId: r.id })),
      }
    : makeSet(1, tasks[1], 0, 1);
  const uid = crypto.randomUUID();
  const assigned = {
    ...set,
    uid,
    answers: [],
    index: 0,
    seconds: 0,
    date: dateKey(new Date()),
    draft: {},
  };
  state.runs[uid] = assigned;
  persist(assigned);
  location.hash = "";
  openPanel(
    "<h2>Đã giao bài cho " +
      nameOf() +
      "</h2><p>Bé có thể chọn Học tiếp trên trang Hôm nay.</p>",
  );
}
function parentView() {
  if (parentTab === 1) return progress();
  if (parentTab === 2) return review();
  if (parentTab === 3)
    return (
      head("Kế hoạch của " + nameOf(), "Bài học đang thực hiện") +
      runs()
        .filter((r) => !r.finished)
        .map((r) =>
          row(
            escapeText(r.title),
            answered(r) + " câu đã làm",
            tile("book-open", "mint"),
            () => launch(r),
          ),
        )
        .join("") +
      btn("Giao bài ôn", assign, "cta")
    );
  const days = dates(range),
    list = runs()
      .filter(
        (r) =>
          days.includes(r.date) ||
          Object.values(r.days || {}).some((day) => days.includes(day)),
      )
      .map((r) => ({
        ...r,
        finished: r.finished && days.includes(r.date),
        answers: r.answers.map((a, i) =>
          days.includes(r.days?.[i] || r.date) ? a : null,
        ),
      }));
  const sum = (arr, fn) => arr.reduce((a, b) => a + fn(b), 0);
  const timeOn = (d) =>
    sum(
      runs(),
      (r) => r.time?.[d] ?? (!r.time && r.date === d ? r.seconds : 0),
    );
  const total = sum(list, answered),
    right = sum(list, score);
  const minutes = days.map((d) => Math.round(timeOn(d) / 60));
  const groups = [...new Set(pending().map((r) => r.title))];
  return `<div class="flex report-head"><div>${head(two("Báo cáo học tập của " + nameOf(), "Báo cáo học tập"), two("Theo dõi tiến bộ và biết con cần ôn phần nào.", "Phụ huynh · " + range + " ngày gần đây"))}</div>${btn(studentLabel(current) + icon("chevron-down"), () => showProfiles(true), "student phone")}${btn("＋ Thêm học sinh", () => studentForm(true), "cta")}${btn(
    icon("clipboard-check") + range + " ngày gần đây",
    () => {
      range = range === 7 ? 30 : 7;
      render();
    },
    "outline",
  )}</div>
 <div class="stats">${[Math.round(sum(days, timeOn) / 60) + " phút", total ? Math.round((100 * right) / total) + "%" : "—", list.filter((r) => r.finished).length + " bài"].map((v, i) => `<div class="card">${tile(["clock", "target", "book-open"][i], "mint") + box(v, ["Thời gian học", "Đúng lần đầu", "Bài hoàn thành"][i])}</div>`).join("")}</div>
 ${
   !runs().length && !Object.keys(state.history).length
     ? `<div class="empty card">${tile("book-open", "mint")}<h2>${nameOf()} chưa có bài học</h2><p>Hồ sơ mới đã sẵn sàng. Hãy giao bài đầu tiên cho ${nameOf()}.</p>${btn(icon("arrow-right") + "Giao bài đầu tiên", assign, "cta")}</div>`
     : `<div class="reports"><div class="card"><h2>Tiến độ từng không gian</h2>${[
         1, 2, 3,
       ]
         .map((i) => {
           const arr = list.filter((r) => r.area === i),
             pc = Math.round(
               (sum(arr, answered) * 100) /
                 (sum(arr, (r) => r.questions.length) || 1),
             );
           return `<div class="flex">${labels[i]}<em>${pc}%</em></div>${bar(pc, ["", "mint", "purple", "gold"][i])}`;
         })
         .join("")}</div>
 <div class="card chart"><h2>Thời gian học (phút)</h2><div>${minutes.map((v, i) => `<div title="${days[i]} · ${v} phút">${range === 7 ? v : ""}<b style="height:${Math.max(2, (v * 95) / Math.max(1, ...minutes))}px"></b>${range === 7 ? ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][new Date(days[i] + "T12:00").getDay()] : ""}</div>`).join("")}</div></div>
 <div class="card suggest"><h2>Bé nên ôn tiếp</h2>${
   groups
     .slice(0, 2)
     .map((t) => {
       const arr = pending().filter((r) => r.title === t);
       return row(
         escapeText(t),
         arr.length + " câu cần ôn",
         tile(glyphs[arr[0].area], "mint"),
         () => retry(arr),
       );
     })
     .join("") || "<p>Chưa có câu sai cần ôn.</p>"
 }${link(4, "Xem tất cả câu sai")}</div>
 <div class="side card">${tile("notebook-pen", "gold")}<h2>Giao bài ôn được đề xuất</h2><p>${groups.length ? "Chọn bài ôn ngắn dựa trên các câu làm sai của bé." : tasks[1]}</p>${btn(icon("clipboard-check") + "Giao bài ôn cho " + nameOf(), assign, "cta")}</div></div>`
 }`;
}
function countTime() {
  const r = state.runs[sessionStorage.getItem(scope + key + ":run")];
  if (
    started &&
    location.hash === "#lam-bai" &&
    r &&
    !r.finished &&
    !document.hidden
  ) {
    const elapsed = Math.min(15, Math.floor((Date.now() - started) / 1000));
    if (elapsed > 0) {
      const date = dateKey(new Date());
      r.time ??= {};
      r.time[date] = (r.time[date] || 0) + elapsed;
      r.seconds += elapsed;
      persist(r);
    }
  }
  started = Date.now();
}
setInterval(countTime, 15000);
document.addEventListener("visibilitychange", () => {
  started = Date.now();
});
window.onhashchange = () => {
  started = Date.now();
  render();
  window.scrollTo(0, 0);
};
load();
startCloud();
