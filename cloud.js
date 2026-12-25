// Keep guest storage and each Google account separate on shared devices.
let scope = "",
  auth,
  db,
  stopListening,
  timer,
  session = 0,
  busy = false,
  statusText = "",
  account,
  ready = false;
const readRecord = (k) => localStorage.getItem(scope + k);
function records(prefix = scope) {
  const data = {};
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith(prefix)) continue;
    const id = k.slice(prefix.length);
    if (/^kidstudy(?:-[1-5]|:profile:[\w-]+|:[\w-]+:[1-5])$/.test(id))
      data[id] = JSON.parse(localStorage.getItem(k));
  }
  return data;
}
function saveRecord(k, value) {
  const raw = JSON.stringify(value);
  if (readRecord(k) === raw) return;
  localStorage.setItem(scope + k, raw);
  if (scope && ready) queue();
}
function statusMessage(message) {
  statusText = message;
  const target = document.querySelector("#cloudStatus");
  if (target) target.textContent = message;
}
function queue(delay = 350) {
  clearTimeout(timer);
  statusMessage(
    navigator.onLine
      ? "Đang đồng bộ…"
      : "Đã lưu trên máy. Đang chờ kết nối mạng.",
  );
  timer = setTimeout(pushChanges, delay);
}
function combine(remote, local) {
  const merged = { ...remote };
  const union = (a = [], b = []) => [...new Set([...a, ...b])].sort();
  for (const [k, r] of Object.entries(local)) {
    const l = remote[k];
    if (!l) {
      merged[k] = r;
      continue;
    }
    if (k.startsWith("kidstudy:profile:")) {
      if ((r.updated || 0) > (l.updated || 0)) merged[k] = r;
      continue;
    }
    const history = {};
    for (const day of union(
      Object.keys(l.history || {}),
      Object.keys(r.history || {}),
    ))
      history[day] = union(l.history?.[day], r.history?.[day]);
    const passed = union(l.passed, r.passed);
    const date = l.date > r.date ? l.date : r.date;
    const subjects = [0, 0, 2, 1, 2, 3];
    const counts = l.counts.map((v, i) => {
      const total = (a) => a.filter((id) => subjects[id] === i).length;
      return (
        Math.max(v - total(l.passed), r.counts[i] - total(r.passed), 0) +
        total(passed)
      );
    });
    function latest(field) {
      const map = { ...l[field] };
      for (const [id, item] of Object.entries(r[field] || {})) {
        if (!map[id] || item.updated > map[id].updated) map[id] = item;
      }
      return map;
    }
    merged[k] = {
      date,
      runs: latest("runs"),
      reviews: latest("reviews"),
      done: union(l.date === date ? l.done : [], r.date === date ? r.done : []),
      counts,
      passed,
      history,
    };
  }
  return merged;
}
function refreshStudent() {
  const selected = readRecord(activeKey) || "original";
  current = JSON.parse(
    readRecord(profilePrefix + selected) ||
      readRecord(profilePrefix + "original"),
  );
  if (!current) {
    current = { id: "original", name: "An", grade: "1" };
    saveProfile(current);
  }
  grade.value = current.grade;
  load();
}
function applyRecords(data) {
  for (const [k, v] of Object.entries(data)) {
    if (/^kidstudy(?:-[1-5]|:profile:[\w-]+|:[\w-]+:[1-5])$/.test(k))
      localStorage.setItem(scope + k, JSON.stringify(v));
  }
  if (!modal.open) refreshStudent();
  else
    modal.addEventListener(
      "close",
      () => {
        if (scope) refreshStudent();
      },
      { once: true },
    );
}
function syncError(error) {
  statusMessage(
    error.code === "permission-denied"
      ? "Firebase chưa cấp quyền cho KidStudy. Dữ liệu vẫn ở trên máy."
      : "Chưa đồng bộ được. Dữ liệu vẫn ở trên máy.",
  );
}
function familyRef() {
  return db.doc("users/" + account.uid + "/kidstudy/family");
}
async function pushChanges() {
  if (!ready || busy || !navigator.onLine) return;
  const token = session,
    ref = familyRef(),
    local = records();
  busy = true;
  try {
    const saved = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (token !== session) throw Error("Account changed");
      const data = combine(
        snap.exists ? JSON.parse(snap.data().body) : {},
        local,
      );
      const body = JSON.stringify(data);
      if (body !== snap.data()?.body)
        tx.set(ref, {
          body,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
      return body;
    });
    if (token !== session) return;
    const latest = combine(JSON.parse(saved), records());
    applyRecords(latest);
    if (JSON.stringify(latest) !== saved) queue();
    else statusMessage("Đã đồng bộ với Firebase.");
  } catch (e) {
    if (token === session) {
      syncError(e);
      if (e.code !== "permission-denied")
        timer = setTimeout(pushChanges, 30000);
    }
  } finally {
    if (token === session) busy = false;
  }
}
function connect(user) {
  const token = ++session;
  stopListening?.();
  clearTimeout(timer);
  busy = false;
  ready = false;
  if (scope && (!user || user.uid !== account?.uid) && modal.open)
    modal.close();
  account = user;
  scope = "";
  refreshStudent();
  if (!user) {
    statusMessage("Chỉ lưu trên trình duyệt này.");
    return;
  }
  const prefix = "family/" + user.uid + "/";
  if (localStorage.getItem(prefix + profilePrefix + "original")) {
    scope = prefix;
    if (modal.open) modal.close();
    refreshStudent();
  }
  statusMessage(
    navigator.onLine
      ? "Đang tải hồ sơ…"
      : "Đã lưu trên máy. Đang chờ kết nối mạng.",
  );
  stopListening = familyRef().onSnapshot(
    { includeMetadataChanges: true },
    (snap) => {
      if (
        token !== session ||
        snap.metadata.fromCache ||
        snap.metadata.hasPendingWrites
      )
        return;
      const cached = records(prefix);
      const server = snap.exists ? JSON.parse(snap.data().body) : {};
      const first = !ready;
      const local = Object.keys(cached).length
        ? cached
        : snap.exists
          ? {}
          : records("");
      const combined = combine(server, local);
      scope = prefix;
      ready = true;
      if (first && modal.open) modal.close();
      applyRecords(combined);
      if (
        first &&
        !readRecord(activeKey) &&
        !snap.exists &&
        localStorage.getItem(activeKey)
      ) {
        localStorage.setItem(
          scope + activeKey,
          localStorage.getItem(activeKey),
        );
        refreshStudent();
      }
      if (JSON.stringify(server) !== JSON.stringify(combined)) queue();
      else if (!busy) statusMessage("Đã đồng bộ với Firebase.");
    },
    (e) => {
      if (token === session) syncError(e);
    },
  );
}
function syncControls() {
  const box = $("#syncControls");
  box.innerHTML =
    '<small id="cloudStatus" role="status"></small><button class="card" id="connect"></button><small id="notice"></small>';
  const button = $("#connect");
  statusMessage(statusText || "Chỉ lưu trên trình duyệt này.");
  button.textContent = account ? "Ngắt kết nối Google" : "Kết nối Google";
  $("#notice").textContent = account
    ? account.email +
      " · " +
      (ready
        ? "Dùng cùng tài khoản này trên máy khác."
        : "Chưa kết nối được kho dữ liệu.")
    : "Lần đầu tạo kho trên Firebase, hồ sơ và tiến độ trên máy này sẽ được lưu vào tài khoản Google của bạn. Hãy kết nối trên máy có lịch sử trước.";
  button.disabled = !auth;
  button.onclick = async () => {
    button.disabled = true;
    try {
      if (account) {
        await auth.signOut();
        modal.close();
        return;
      }
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await auth.signInWithPopup(provider);
      modal.close();
    } catch (e) {
      statusMessage(
        e.code === "auth/popup-closed-by-user"
          ? "Đã hủy đăng nhập."
          : "Không thể kết nối Google. Kiểm tra mạng và quyền mở cửa sổ bật lên.",
      );
    } finally {
      button.disabled = false;
    }
  };
  if (account && !ready) {
    const retry = document.createElement("button");
    retry.textContent = "Thử lại";
    retry.onclick = () => connect(account);
    box.append(retry);
  }
}
async function startCloud() {
  try {
    for (const part of ["app", "auth", "firestore"]) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "assets/firebase-" + part + "-compat.js";
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
    }
    const app = firebase.initializeApp(cloudConfig, "kidstudy");
    auth = app.auth();
    db = app.firestore();
    auth.onAuthStateChanged((user) => {
      connect(user);
      if ($("#syncControls")) syncControls();
    });
    window.addEventListener("online", () => {
      if (account) {
        if (ready) queue();
        else connect(account);
      }
    });
    window.addEventListener("offline", () => {
      if (account) statusMessage("Đã lưu trên máy. Đang chờ kết nối mạng.");
    });
  } catch {
    statusMessage("Chưa tải được Firebase. Hãy tải lại trang.");
  }
}
