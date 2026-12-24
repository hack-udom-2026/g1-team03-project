const prayerTimes = [
  { name: "ซุบฮี", icon: "🌙", time: "05:00" },
  { name: "ซุฮ์รี", icon: "☀️", time: "12:15" },
  { name: "อัศรี", icon: "🌤️", time: "15:30" },
  { name: "มัฆริบ", icon: "🕌", time: "18:15" },
  { name: "อิชาอ์", icon: "🌌", time: "19:30" }
];

function renderPrayerTimes() {
  document.getElementById("prayer-grid").innerHTML = prayerTimes
    .map((prayer) => `
      <div class="prayer-card">
        <span class="prayer-icon">${prayer.icon}</span>
        <span class="prayer-name">${prayer.name}</span>
        <span class="prayer-time">${prayer.time}</span>
      </div>`)
    .join("");
}

function renderTodayDate() {
  document.getElementById("today-date").textContent =
    new Date().toLocaleDateString("th-TH", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
}

const hijriMonths = [
  "มุฮัรรอม", "เศาะฟัร", "รอบีอุลเอาวัล", "รอบีอุษษานี",
  "ญุมาดัลอูลา", "ญุมาดัษษานี", "เราะญับ", "เชาอ์บาน",
  "เราะมะฎอน", "เชาวาล", "ซุลกิอดะฮ์", "ซุลฮิจญะฮ์"
];

const islamicEvents = [
  { day: 1, month: 0, name: "วันขึ้นปีใหม่อิสลาม" },
  { day: 10, month: 0, name: "วันอาชูรอ" },
  { day: 12, month: 2, name: "วันเมาลิดนะบี" },
  { day: 27, month: 8, name: "ลัยละตุลกัดริ" },
  { day: 1, month: 9, name: "วันอีดิ้ลฟิฏริ" },
  { day: 9, month: 11, name: "วันอารอฟะฮ์" },
  { day: 10, month: 11, name: "วันอีดิ้ลอะฎฮา" }
];

function getHijriToday() {
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "numeric",
      year: "numeric"
    }).formatToParts(new Date());
    const map = {};
    parts.forEach((part) => {
      map[part.type] = part.value;
    });
    return {
      day: Number(map.day),
      month: Number(map.month) - 1,
      year: Number(map.year)
    };
  } catch (error) {
    return null;
  }
}

function renderCalendar() {
  const today = new Date();
  const hijri = getHijriToday();

  document.getElementById("hijri-day").textContent = hijri ? hijri.day : "-";
  document.getElementById("hijri-month-year").textContent = hijri
    ? hijriMonths[hijri.month] + " ฮิจเราะห์ศักราช " + hijri.year
    : "";

  document.getElementById("gregorian-weekday").textContent =
    today.toLocaleDateString("th-TH", { weekday: "long" });
  document.getElementById("gregorian-day").textContent = today.getDate();
  document.getElementById("gregorian-month-year").textContent =
    today.toLocaleDateString("th-TH-u-ca-gregory", { month: "long", year: "numeric" });

  const monthChips = document.getElementById("month-chips");
  hijriMonths.forEach((name, index) => {
    const chip = document.createElement("span");
    chip.textContent = name;
    if (hijri && index === hijri.month) {
      chip.classList.add("current");
    }
    monthChips.appendChild(chip);
  });

  let upcoming = null;
  if (hijri) {
    let bestDistance = Infinity;
    islamicEvents.forEach((event) => {
      let distance = (event.month * 30 + event.day) - (hijri.month * 30 + hijri.day);
      if (distance < 0) {
        distance += 360;
      }
      if (distance < bestDistance) {
        bestDistance = distance;
        upcoming = event;
      }
    });
  }

  const eventList = document.getElementById("event-list");
  islamicEvents.forEach((event) => {
    const item = document.createElement("li");
    const badge = event === upcoming
      ? '<span class="event-badge">กำลังจะมาถึง</span>'
      : "";
    item.innerHTML =
      `<span class="event-date">${event.day} ${hijriMonths[event.month]}</span>` +
      `<span class="event-name">${event.name}${badge}</span>`;
    eventList.appendChild(item);
  });
}

function copyToClipboard(text) {
  if (navigator.clipboard) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((resolve) => {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
    resolve();
  });
}

function initCopyButtons() {
  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", () => {
      copyToClipboard(button.dataset.copy).then(() => {
        const label = button.textContent;
        button.textContent = "คัดลอกแล้ว ✓";
        button.classList.add("copied");
        setTimeout(() => {
          button.textContent = label;
          button.classList.remove("copied");
        }, 2000);
      });
    });
  });
}

function openHalalMap(coords) {
  const query = encodeURIComponent("ร้านอาหารฮาลาล ใกล้ฉัน");
  let url = "https://www.google.com/maps/search/?api=1&query=" + query;
  if (coords) {
    url += "&center=" + coords.latitude + "," + coords.longitude;
  }
  window.open(url, "_blank", "noopener");
}

function initHalalSearch() {
  const button = document.getElementById("halal-btn");
  const status = document.getElementById("halal-status");
  button.addEventListener("click", () => {
    if (!navigator.geolocation) {
      openHalalMap(null);
      return;
    }
    status.textContent = "กำลังระบุตำแหน่งของคุณ...";
    navigator.geolocation.getCurrentPosition(
      (position) => {
        status.textContent = "";
        openHalalMap(position.coords);
      },
      () => {
        status.textContent = "เปิดแผนที่ค้นหาแบบทั่วไปแทน";
        openHalalMap(null);
      },
      { timeout: 8000 }
    );
  });
}

function initNavToggle() {
  const toggle = document.getElementById("nav-toggle");
  const links = document.getElementById("nav-links");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  links.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => links.classList.remove("open"));
  });
}

function initScrollEffects() {
  const navbar = document.getElementById("navbar");
  window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 8);
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
}

function initAzkarTabs() {
  const tabs = document.querySelectorAll(".azkar-tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle("active", active);
        item.setAttribute("aria-selected", active);
        document.getElementById("azkar-" + item.dataset.azkar).hidden = !active;
      });
    });
  });
}

function initReadingModals() {
  ["dua", "azkar"].forEach((name) => {
    const modal = document.getElementById(name + "-modal");
    document.getElementById("open-" + name).addEventListener("click", () => {
      modal.hidden = false;
    });
    document.getElementById(name + "-modal-close").addEventListener("click", () => {
      modal.hidden = true;
    });
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        modal.hidden = true;
      }
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      ["dua-modal", "azkar-modal"].forEach((id) => {
        document.getElementById(id).hidden = true;
      });
    }
  });
}

renderTodayDate();
renderPrayerTimes();
renderCalendar();
initCopyButtons();
initHalalSearch();
initNavToggle();
initScrollEffects();
initAzkarTabs();
initReadingModals();

const routineCategories = [
  { id: "prayer", icon: "🕌", name: "การละหมาด" },
  { id: "quran", icon: "📖", name: "การอ่านอัลกุรอาน" },
  { id: "dua", icon: "🤲", name: "การอ่านดุอาร์" },
  { id: "fasting", icon: "🌙", name: "การถือศีลอด" },
  { id: "good", icon: "💚", name: "การทำความดี" },
  { id: "learn", icon: "📚", name: "การเรียนรู้" },
  { id: "health", icon: "🏃", name: "สุขภาพและการออกกำลังกาย" },
  { id: "other", icon: "✨", name: "อื่น ๆ" }
];

const apiErrorBox = document.getElementById("api-error");

function showApiError(message) {
  apiErrorBox.textContent = "⚠ " + message;
  apiErrorBox.hidden = false;
}

function hideApiError() {
  apiErrorBox.hidden = true;
}

async function apiRequest(path, options) {
  let res;
  try {
    res = await fetch("/api" + path, Object.assign({ headers: { "Content-Type": "application/json" } }, options || {}));
  } catch (error) {
    throw new Error("เชื่อมต่อ API ไม่สำเร็จ กรุณาตรวจสอบว่ารันเซิร์ฟเวอร์ด้วย npm run dev แล้ว");
  }
  if (res.status === 204) {
    return null;
  }
  let data = null;
  try {
    data = await res.json();
  } catch (error) {
    data = null;
  }
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("/auth/")) {
      currentUser = null;
      updateLoginUi();
    }
    throw new Error((data && data.error) || "API ตอบกลับด้วยสถานะ " + res.status);
  }
  return data;
}

let currentUser = null;

function updateLoginUi() {
  const nameEl = document.getElementById("nav-username");
  const logoutBtn = document.getElementById("nav-logout");
  if (currentUser) {
    document.body.classList.remove("logged-out");
    nameEl.textContent = "👤 " + currentUser.username;
    nameEl.hidden = false;
    logoutBtn.hidden = false;
  } else {
    document.body.classList.add("logged-out");
    nameEl.hidden = true;
    logoutBtn.hidden = true;
  }
}

let registerMode = false;

function setRegisterMode(on) {
  registerMode = on;
  document.getElementById("field-phone").hidden = !on;
  document.getElementById("field-age").hidden = !on;
  document.getElementById("login-submit").textContent = on ? "สมัครใช้งาน" : "เข้าสู่ระบบ";
  document.getElementById("login-register").textContent = on ? "กลับไปหน้าเข้าสู่ระบบ" : "สมัครใช้งานใหม่";
  document.getElementById("login-error").hidden = true;
}

async function doAuth() {
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value;
  const errorEl = document.getElementById("login-error");
  if (!username || !password) {
    errorEl.textContent = "กรุณากรอกชื่อและรหัสผ่านให้ครบ";
    errorEl.hidden = false;
    return;
  }
  const payload = { username, password };
  const ageRaw = document.getElementById("login-age").value;
  if (registerMode) {
    const phone = document.getElementById("login-phone").value.trim();
    if (!phone || !ageRaw) {
      errorEl.textContent = "กรุณากรอกเบอร์โทรและอายุให้ครบ";
      errorEl.hidden = false;
      return;
    }
    payload.phone = phone;
    payload.age = Number(ageRaw);
  }
  const submitBtn = document.getElementById("login-submit");
  const registerBtn = document.getElementById("login-register");
  submitBtn.disabled = true;
  registerBtn.disabled = true;
  try {
    currentUser = await apiRequest(registerMode ? "/auth/register" : "/auth/login", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    errorEl.hidden = true;
    document.getElementById("login-password").value = "";
    setRegisterMode(false);
    updateLoginUi();
    hideApiError();
    await loadRoutineBoardFromApi();
  } catch (error) {
    errorEl.textContent = (registerMode ? "สมัครไม่สำเร็จ: " : "เข้าสู่ระบบไม่สำเร็จ: ") + error.message;
    errorEl.hidden = false;
  } finally {
    submitBtn.disabled = false;
    registerBtn.disabled = false;
  }
}

function submitAuth(event) {
  event.preventDefault();
  return doAuth();
}

async function logout() {
  try {
    await apiRequest("/auth/logout", { method: "POST" });
  } catch (error) {
  }
  currentUser = null;
  routineItems = [];
  routineCompletions = {};
  document.getElementById("login-password").value = "";
  document.getElementById("login-phone").value = "";
  document.getElementById("login-age").value = "";
  setRegisterMode(false);
  updateLoginUi();
}

async function initAuthFlow() {
  document.getElementById("login-form").addEventListener("submit", submitAuth);
  document.getElementById("login-register").addEventListener("click", () => {
    setRegisterMode(!registerMode);
  });
  document.getElementById("nav-logout").addEventListener("click", logout);

  try {
    currentUser = await apiRequest("/auth/me");
  } catch (error) {
    currentUser = null;
  }
  updateLoginUi();
  if (currentUser) {
    loadRoutineBoardFromApi();
  } else {
    document.getElementById("login-username").focus();
  }
}

let routineItems = [];
let routineCompletions = {};

let editingRoutineId = null;
let deletingRoutineId = null;

function streakHistory() {
  const history = {};
  Object.keys(routineCompletions).forEach((key) => {
    const stamps = Object.values(routineCompletions[key]);
    if (stamps.length) {
      history[key] = stamps.reduce((earliest, item) => (item < earliest ? item : earliest));
    }
  });
  return history;
}

function computeBestStreak(history) {
  const keys = Object.keys(history).sort();
  let best = 0;
  let run = 0;
  let prev = null;
  keys.forEach((key) => {
    if (prev && (new Date(key + "T00:00:00") - new Date(prev + "T00:00:00")) / 86400000 === 1) {
      run += 1;
    } else {
      run = 1;
    }
    prev = key;
    if (run > best) {
      best = run;
    }
  });
  return best;
}

async function loadRoutineBoardFromApi() {
  try {
    const results = await Promise.all([
      apiRequest("/items"),
      apiRequest("/completions")
    ]);
    routineItems = results[0];
    routineCompletions = {};
    results[1].forEach((row) => {
      if (!routineCompletions[row.date]) {
        routineCompletions[row.date] = {};
      }
      routineCompletions[row.date][row.itemId] = row.doneAt;
    });
    hideApiError();
  } catch (error) {
    showApiError("โหลดข้อมูลจากฐานข้อมูลไม่สำเร็จ: " + error.message);
    renderRoutineBoard();
    return;
  }
  const migrated = await migrateOldRoutineData();
  if (migrated) {
    await loadRoutineBoardFromApi();
    return;
  }
  renderRoutineBoard();
}

function findMatchingRoutine(routine) {
  return routineItems.find((row) =>
    row.title === (routine.title || "").trim() &&
    (row.category || "other") === (routine.category || "other") &&
    (row.time || "") === (routine.time || "") &&
    (row.repeat || "daily") === (routine.repeat || "daily")
  );
}

async function migrateOldRoutineData() {
  let old = null;
  try {
    const raw = localStorage.getItem("muslimlife-routines-v1");
    if (raw) {
      old = JSON.parse(raw);
    }
  } catch (error) {
    old = null;
  }
  if (!old || !Array.isArray(old.routines) || old.routines.length === 0) {
    return false;
  }

  const idMap = {};
  try {
    for (const routine of old.routines) {
      const title = typeof routine.title === "string" ? routine.title.trim() : "";
      if (!title) {
        continue;
      }
      const existing = findMatchingRoutine(routine);
      if (existing) {
        idMap[routine.id] = existing.id;
        continue;
      }
      const created = await apiRequest("/items", {
        method: "POST",
        body: JSON.stringify({
          title,
          detail: typeof routine.detail === "string" ? routine.detail : "",
          category: routine.category || "other",
          time: routine.time || "",
          repeat: routine.repeat === "once" ? "once" : "daily",
          date: routine.date || null
        })
      });
      routineItems.push(created);
      idMap[routine.id] = created.id;
    }

    const completions = old.completions || {};
    for (const dateKey of Object.keys(completions)) {
      const day = completions[dateKey] || {};
      for (const oldId of Object.keys(day)) {
        const newId = idMap[oldId];
        if (!newId) {
          continue;
        }
        await apiRequest("/completions", {
          method: "POST",
          body: JSON.stringify({
            date: dateKey,
            itemId: newId,
            doneAt: typeof day[oldId] === "string" ? day[oldId] : null
          })
        });
      }
    }

    localStorage.removeItem("muslimlife-routines-v1");
    return true;
  } catch (error) {
    showApiError("ย้ายข้อมูลกิจวัตรเก่าไม่สำเร็จ: " + error.message);
    return false;
  }
}

function routineDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function routineCategory(id) {
  return routineCategories.find((cat) => cat.id === id) || routineCategories[7];
}

function routinesForDate(key) {
  return routineItems
    .filter((item) => item.repeat === "daily" || item.date === key)
    .sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
}

function routineStats(key) {
  const list = routinesForDate(key);
  const done = routineCompletions[key] || {};
  const doneCount = list.filter((item) => done[item.id]).length;
  return { total: list.length, done: doneCount };
}

function weekDates() {
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date();
    day.setDate(day.getDate() - i);
    days.push(day);
  }
  return days;
}

function isDayComplete(key) {
  const stats = routineStats(key);
  return stats.total > 0 && stats.done === stats.total;
}

function renderRoutineBoard() {
  const days = weekDates();
  const todayKey = routineDateKey(new Date());
  const dayNames = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

  let head = `<tr><th class="name-head">กิจวัตร</th>`;
  days.forEach((day) => {
    const key = routineDateKey(day);
    head += `<th class="day-head${key === todayKey ? " today" : ""}">` +
      `<span class="day-flame" data-key="${key}">${isDayComplete(key) ? "🔥" : ""}</span>` +
      `<span class="day-name">${dayNames[day.getDay()]}</span>` +
      `<span class="day-num">${day.getDate()}</span>` +
      `</th>`;
  });
  head += `</tr>`;

  const rows = routineItems
    .filter((item) => item.repeat === "daily" ||
      (item.repeat === "once" && days.some((day) => routineDateKey(day) === item.date)))
    .sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));

  let body = "";
  rows.forEach((item) => {
    const cat = routineCategory(item.category);
    const onceChip = item.repeat === "once"
      ? `<span class="chip">📅 ${new Date(item.date + "T00:00:00").toLocaleDateString("th-TH", { day: "numeric", month: "short" })}</span>`
      : "";
    body += `<tr class="routine-row">`;
    body += `<td class="name-cell"><div class="name-wrap"><div class="name-info">` +
      `<span class="routine-title">${escapeHtml(item.title)}</span>` +
      (item.detail ? `<span class="routine-detail">${escapeHtml(item.detail)}</span>` : "") +
      `<span class="routine-meta">` +
      `<span class="chip chip-time">🕒 ${item.time || "ไม่ระบุเวลา"}</span>` +
      `<span class="chip">${cat.icon} ${cat.name}</span>` +
      onceChip +
      `</span></div>` +
      `<div class="routine-actions">` +
      `<button class="icon-btn icon-edit" type="button" data-edit="${item.id}" aria-label="แก้ไขกิจวัตร">✏️</button>` +
      `<button class="icon-btn icon-delete" type="button" data-delete="${item.id}" aria-label="ลบกิจวัตร">🗑️</button>` +
      `</div></div></td>`;
    days.forEach((day) => {
      const key = routineDateKey(day);
      if (item.repeat === "once" && item.date !== key) {
        body += `<td class="tick-cell off">–</td>`;
        return;
      }
      const done = Boolean((routineCompletions[key] || {})[item.id]);
      body += `<td class="tick-cell${key === todayKey ? " today" : ""}">` +
        `<button class="routine-check${done ? " on" : ""}" type="button" data-toggle="${item.id}" data-date="${key}" aria-pressed="${done}" aria-label="ทำสำเร็จ">${done ? "✓" : ""}</button>` +
        `</td>`;
    });
    body += `</tr>`;
  });

  document.getElementById("routine-table").innerHTML = `<thead>${head}</thead><tbody>${body}</tbody>`;
  document.getElementById("routine-empty").hidden = rows.length > 0;

  const stats = routineStats(todayKey);
  const percent = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;

  document.getElementById("progress-count").textContent =
    `วันนี้คุณทำกิจวัตรสำเร็จแล้ว ${stats.done} จาก ${stats.total} รายการ`;
  document.getElementById("progress-percent").textContent = percent + "%";
  document.getElementById("progress-fill").style.width = percent + "%";
  document.getElementById("celebrate").hidden = !(stats.total > 0 && stats.done === stats.total);

  document.getElementById("stat-date-label").textContent =
    new Date().toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" });
  document.getElementById("stat-total").textContent = stats.total;
  document.getElementById("stat-done").textContent = stats.done;
  document.getElementById("stat-todo").textContent = stats.total - stats.done;
  document.getElementById("stat-percent").textContent = percent + "%";

  renderWeekChart();
  renderPerfectDays();
  renderStreak();
}

function renderWeekChart() {
  const chart = document.getElementById("week-chart");
  chart.innerHTML = "";
  const dayNames = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date();
    day.setDate(day.getDate() - i);
    const stats = routineStats(routineDateKey(day));
    const percent = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;
    const col = document.createElement("div");
    col.className = "week-col" + (i === 0 ? " today" : "");
    col.title = day.toLocaleDateString("th-TH", { day: "numeric", month: "short" }) + " — สำเร็จ " + percent + "%";
    col.innerHTML =
      `<span class="week-pct">${percent}%</span>` +
      `<div class="week-track"><div class="week-bar" style="height:${percent}%"></div></div>` +
      `<span class="week-day">${dayNames[day.getDay()]}</span>`;
    chart.appendChild(col);
  }
}

function renderPerfectDays() {
  let count = 0;
  Object.keys(routineCompletions).forEach((key) => {
    const stats = routineStats(key);
    if (stats.total > 0 && stats.done === stats.total) {
      count += 1;
    }
  });
  document.getElementById("perfect-days").textContent = count + " วัน";
}

async function toggleRoutineDone(id, dateKey) {
  const wasComplete = isDayComplete(dateKey);
  const wasFilled = Boolean(streakHistory()[dateKey]);
  const streakBefore = currentStreak().count;
  try {
    if (!routineCompletions[dateKey]) {
      routineCompletions[dateKey] = {};
    }
    const day = routineCompletions[dateKey];
    if (day[id]) {
      await apiRequest("/completions/" + dateKey + "/" + id, { method: "DELETE" });
      delete day[id];
    } else {
      const row = await apiRequest("/completions", {
        method: "POST",
        body: JSON.stringify({ date: dateKey, itemId: Number(id) })
      });
      day[id] = row.doneAt;
    }
    hideApiError();
  } catch (error) {
    showApiError("บันทึกสถานะไม่สำเร็จ: " + error.message);
    return;
  }
  renderRoutineBoard();
  const check = document.querySelector(`.routine-check[data-toggle="${id}"][data-date="${dateKey}"]`);
  if (check) {
    check.classList.add("pop");
  }
  if (!wasComplete && isDayComplete(dateKey)) {
    const flame = document.querySelector(`.day-flame[data-key="${dateKey}"]`);
    if (flame) {
      flame.classList.add("pop");
    }
  }
  if (!wasFilled && streakHistory()[dateKey]) {
    celebrateStreak(streakBefore, currentStreak().count);
  }
}

function syncRepeatDateInput() {
  const dateInput = document.getElementById("routine-date");
  dateInput.hidden = !document.getElementById("repeat-once").checked;
}

function closeRoutineModal() {
  document.getElementById("routine-modal").hidden = true;
  document.getElementById("routine-error").hidden = true;
  editingRoutineId = null;
}

function openAddRoutine() {
  if (!currentUser) {
    return;
  }
  editingRoutineId = null;
  document.getElementById("routine-modal-title").textContent = "เพิ่มกิจวัตรใหม่";
  document.getElementById("routine-form").reset();
  document.getElementById("routine-date").value = routineDateKey(new Date());
  document.getElementById("routine-error").hidden = true;
  syncRepeatDateInput();
  document.getElementById("routine-modal").hidden = false;
  document.getElementById("routine-title").focus();
}

function openEditRoutine(id) {
  const item = routineItems.find((row) => row.id === Number(id));
  if (!item) {
    return;
  }
  editingRoutineId = id;
  document.getElementById("routine-modal-title").textContent = "แก้ไขกิจวัตร";
  document.getElementById("routine-title").value = item.title;
  document.getElementById("routine-detail").value = item.detail || "";
  document.getElementById("routine-category").value = item.category;
  document.getElementById("routine-time").value = item.time || "";
  document.getElementById("repeat-daily").checked = item.repeat === "daily";
  document.getElementById("repeat-once").checked = item.repeat === "once";
  document.getElementById("routine-date").value = item.date || routineDateKey(new Date());
  document.getElementById("routine-error").hidden = true;
  syncRepeatDateInput();
  document.getElementById("routine-modal").hidden = false;
  document.getElementById("routine-title").focus();
}

async function submitRoutineForm(event) {
  event.preventDefault();
  const title = document.getElementById("routine-title").value.trim();
  if (!title) {
    document.getElementById("routine-error").hidden = false;
    document.getElementById("routine-title").focus();
    return;
  }

  const repeat = document.getElementById("repeat-once").checked ? "once" : "daily";
  const date = repeat === "once"
    ? (document.getElementById("routine-date").value || routineDateKey(new Date()))
    : null;

  const values = {
    title,
    detail: document.getElementById("routine-detail").value.trim(),
    category: document.getElementById("routine-category").value,
    time: document.getElementById("routine-time").value,
    repeat,
    date
  };

  const saveBtn = document.getElementById("routine-save");
  saveBtn.disabled = true;
  try {
    if (editingRoutineId) {
      const updated = await apiRequest("/items/" + editingRoutineId, {
        method: "PUT",
        body: JSON.stringify(values)
      });
      const index = routineItems.findIndex((row) => row.id === Number(editingRoutineId));
      if (index !== -1) {
        routineItems[index] = updated;
      }
    } else {
      const created = await apiRequest("/items", {
        method: "POST",
        body: JSON.stringify(values)
      });
      routineItems.push(created);
    }
    hideApiError();
    closeRoutineModal();
    renderRoutineBoard();
  } catch (error) {
    const errorEl = document.getElementById("routine-error");
    errorEl.textContent = "บันทึกไม่สำเร็จ: " + error.message;
    errorEl.hidden = false;
    showApiError("บันทึกกิจวัตรไม่สำเร็จ: " + error.message);
  } finally {
    saveBtn.disabled = false;
  }
}

function openConfirmDelete(id) {
  const item = routineItems.find((row) => row.id === Number(id));
  if (!item) {
    return;
  }
  deletingRoutineId = id;
  document.getElementById("confirm-text").textContent =
    `ต้องการลบกิจวัตร "${item.title}" ใช่หรือไม่ การลบแล้วไม่สามารถย้อนกลับได้`;
  document.getElementById("confirm-modal").hidden = false;
}

function closeConfirmModal() {
  document.getElementById("confirm-modal").hidden = true;
  deletingRoutineId = null;
}

async function confirmDeleteRoutine() {
  if (!deletingRoutineId) {
    return;
  }
  const id = Number(deletingRoutineId);
  try {
    await apiRequest("/items/" + id, { method: "DELETE" });
    routineItems = routineItems.filter((row) => row.id !== id);
    Object.keys(routineCompletions).forEach((key) => {
      delete routineCompletions[key][id];
    });
    hideApiError();
    closeConfirmModal();
    renderRoutineBoard();
  } catch (error) {
    showApiError("ลบกิจวัตรไม่สำเร็จ: " + error.message);
    closeConfirmModal();
  }
}

const streakLevels = [
  { days: 1, name: "เริ่มต้นจุดไฟ" },
  { days: 3, name: "ไฟเริ่มลุก" },
  { days: 7, name: "เปลวไฟแห่งความมุ่งมั่น" },
  { days: 14, name: "ไฟแห่งความสม่ำเสมอ" },
  { days: 30, name: "เปลวไฟแห่งความสำเร็จ" },
  { days: 60, name: "ผู้รักษาความดี" },
  { days: 100, name: "ต้นแบบแห่งความสม่ำเสมอ" }
];

function streakLevelFor(count) {
  let level = null;
  streakLevels.forEach((item) => {
    if (count >= item.days) {
      level = item;
    }
  });
  return level;
}

function currentStreak() {
  const history = streakHistory();
  const today = new Date();
  const todayFilled = Boolean(history[routineDateKey(today)]);
  let count = 0;
  let start = null;
  const probe = new Date();
  if (!todayFilled) {
    probe.setDate(probe.getDate() - 1);
  }
  while (history[routineDateKey(probe)]) {
    count += 1;
    start = routineDateKey(probe);
    probe.setDate(probe.getDate() - 1);
  }
  return { count, start, todayFilled };
}

function renderStreak() {
  document.getElementById("streak-nudge").textContent = "";
  const streak = currentStreak();
  const history = streakHistory();
  const level = streakLevelFor(streak.count);
  const nextLevel = streakLevels.find((item) => item.days > streak.count) || null;

  const flameWrap = document.getElementById("streak-flame");
  flameWrap.classList.remove("lit", "waiting", "ember");
  if (streak.todayFilled) {
    flameWrap.classList.add("lit");
  } else if (streak.count > 0) {
    flameWrap.classList.add("waiting");
  } else {
    flameWrap.classList.add("ember");
  }

  document.getElementById("streak-count").textContent = streak.count;
  document.getElementById("streak-level-title").textContent = level ? level.name : "ยังไม่จุดไฟ";

  if (streak.todayFilled) {
    document.getElementById("streak-message").textContent =
      `คุณรักษาไฟแห่งความดีต่อเนื่องมาแล้ว ${streak.count} วัน!`;
    document.getElementById("streak-sub").textContent = "สุดยอดมาก พรุ่งนี้กลับมาเติมไฟต่อกันนะ";
  } else if (streak.count > 0) {
    document.getElementById("streak-message").textContent =
      `ไฟของคุณลุกโชนมาแล้ว ${streak.count} วันต่อเนื่อง`;
    document.getElementById("streak-sub").textContent = "กลับมาทำกิจวัตรวันนี้เพื่อรักษาไฟของคุณ";
  } else {
    document.getElementById("streak-message").textContent = "ไฟกำลังรอถูกจุด";
    document.getElementById("streak-sub").textContent = "ทำกิจวัตรอย่างน้อย 1 รายการแล้วติ๊กเช็ก ไฟจะลุกขึ้นเองเลย";
  }

  const streakBtn = document.getElementById("streak-btn");
  if (streak.todayFilled) {
    streakBtn.textContent = "เติมไฟวันนี้แล้ว ✓";
    streakBtn.classList.add("streak-filled");
  } else {
    streakBtn.textContent = "เติมไฟวันนี้ 🔥";
    streakBtn.classList.remove("streak-filled");
  }

  const hitLevel = streakLevels.find((item) => item.days === streak.count) || null;
  const congrats = document.getElementById("streak-congrats");
  if (streak.todayFilled && hitLevel) {
    congrats.textContent = `🎉 ยินดีด้วย! คุณได้รับระดับ “${hitLevel.name}” แล้ว`;
    congrats.hidden = false;
  } else {
    congrats.hidden = true;
  }

  document.getElementById("streak-next").textContent = nextLevel
    ? `อีก ${nextLevel.days - streak.count} วัน จะถึงระดับ “${nextLevel.name}”`
    : "คุณอยู่ในระดับสูงสุดแล้ว อลังการมาก!";

  const todayKey = routineDateKey(new Date());
  if (streak.todayFilled) {
    const filledAt = new Date(history[todayKey]).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
    document.getElementById("streak-today-status").textContent = `วันนี้: เติมไฟแล้ว ✓ (เติมเมื่อ ${filledAt} น.)`;
  } else {
    document.getElementById("streak-today-status").textContent =
      "วันนี้: ยังไม่ได้เติมไฟ — ติ๊กกิจวัตรสำเร็จอย่างน้อย 1 รายการ แล้วไฟจะลุกขึ้นเอง";
  }

  const keys = Object.keys(history).sort();
  const lastKey = keys[keys.length - 1];
  document.getElementById("streak-last-fill").textContent = lastKey
    ? "เติมไฟล่าสุด: " + new Date(lastKey + "T00:00:00").toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" })
    : "เติมไฟล่าสุด: ยังไม่เคยเติมไฟ";

  document.getElementById("streak-start-line").textContent = streak.start
    ? "Streak ปัจจุบันเริ่มตั้งแต่: " + new Date(streak.start + "T00:00:00").toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" })
    : "Streak ปัจจุบัน: ยังไม่เริ่มนับ";

  document.getElementById("streak-best").textContent = computeBestStreak(history);
  document.getElementById("streak-total").textContent = keys.length;

  renderStreakCalendar();
  renderLevelTrack(streak.count);
}

function renderStreakCalendar() {
  const history = streakHistory();
  const now = new Date();
  document.getElementById("streak-cal-title").textContent =
    "ปฏิทินเติมไฟ · " + now.toLocaleDateString("th-TH", { month: "long", year: "numeric" });

  let html = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"]
    .map((name) => `<span class="cal-head">${name}</span>`)
    .join("");

  const firstDow = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  for (let i = 0; i < firstDow; i += 1) {
    html += `<span class="cal-day blank"></span>`;
  }

  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day += 1) {
    const key = routineDateKey(new Date(now.getFullYear(), now.getMonth(), day));
    const classes = ["cal-day"];
    if (history[key]) {
      classes.push("fire");
    }
    if (day === now.getDate()) {
      classes.push("today");
    }
    if (day > now.getDate()) {
      classes.push("future");
    }
    html += `<span class="${classes.join(" ")}">${day}</span>`;
  }

  document.getElementById("streak-calendar").innerHTML = html;
}

function renderLevelTrack(count) {
  const track = document.getElementById("level-track");
  const level = streakLevelFor(count);
  track.innerHTML = "";
  streakLevels.forEach((item) => {
    const chip = document.createElement("div");
    chip.className = "level-chip";
    if (count >= item.days) {
      chip.classList.add("done");
    }
    if (level && item.days === level.days) {
      chip.classList.add("current");
    }
    chip.innerHTML =
      `<span class="level-days">🔥 ${item.days} วัน</span>` +
      `<span class="level-name">${item.name}</span>`;
    track.appendChild(chip);
  });
}

function animateStreakCount(from, to) {
  const el = document.getElementById("streak-count");
  if (from === to) {
    el.textContent = to;
    return;
  }
  const duration = 900;
  const start = performance.now();
  el.textContent = from;
  function frame(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(from + (to - from) * eased);
    if (progress < 1) {
      requestAnimationFrame(frame);
    }
  }
  requestAnimationFrame(frame);
}

function celebrateStreak(before, after) {
  const flame = document.getElementById("streak-flame");
  flame.classList.remove("ignite");
  void flame.offsetWidth;
  flame.classList.add("ignite");
  animateStreakCount(before, after);
}

function initRoutineFeature() {
  const categorySelect = document.getElementById("routine-category");
  routineCategories.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat.id;
    option.textContent = cat.icon + " " + cat.name;
    categorySelect.appendChild(option);
  });

  document.getElementById("open-add").addEventListener("click", openAddRoutine);
  document.getElementById("routine-modal-close").addEventListener("click", closeRoutineModal);
  document.getElementById("routine-cancel").addEventListener("click", closeRoutineModal);
  document.getElementById("routine-form").addEventListener("submit", submitRoutineForm);
  document.getElementById("repeat-daily").addEventListener("change", syncRepeatDateInput);
  document.getElementById("repeat-once").addEventListener("change", syncRepeatDateInput);

  const routineModal = document.getElementById("routine-modal");
  routineModal.addEventListener("click", (event) => {
    if (event.target === routineModal) {
      closeRoutineModal();
    }
  });

  const confirmModal = document.getElementById("confirm-modal");
  confirmModal.addEventListener("click", (event) => {
    if (event.target === confirmModal) {
      closeConfirmModal();
    }
  });

  document.getElementById("confirm-cancel").addEventListener("click", closeConfirmModal);
  document.getElementById("confirm-ok").addEventListener("click", confirmDeleteRoutine);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeRoutineModal();
      closeConfirmModal();
    }
  });

  document.getElementById("routine-table").addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-toggle]");
    if (toggle) {
      toggleRoutineDone(toggle.dataset.toggle, toggle.dataset.date);
      return;
    }
    const edit = event.target.closest("[data-edit]");
    if (edit) {
      openEditRoutine(edit.dataset.edit);
      return;
    }
    const remove = event.target.closest("[data-delete]");
    if (remove) {
      openConfirmDelete(remove.dataset.delete);
    }
  });

  document.getElementById("streak-btn").addEventListener("click", () => {
    const key = routineDateKey(new Date());
    if (streakHistory()[key]) {
      return;
    }
    if (routineStats(key).done > 0) {
      renderRoutineBoard();
      return;
    }
    document.getElementById("streak-nudge").textContent =
      "ยังไม่มีกิจวัตรที่ติ๊กสำเร็จในวันนี้ ติ๊กอย่างน้อย 1 รายการแล้วไฟจะลุกขึ้นเองเลย 🔥";
  });

  initAuthFlow();
}

initRoutineFeature();
