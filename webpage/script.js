const prayerTimesByCountry = {
  "ไทย": ["05:12", "12:18", "15:42", "18:34", "19:51"],
  "มาเลเซีย": ["05:44", "13:12", "16:31", "19:09", "20:23"],
  "อินโดนีเซีย": ["05:10", "12:05", "15:22", "18:01", "19:15"],
  "ซาอุดีอาระเบีย": ["04:38", "12:20", "15:45", "18:22", "19:42"],
  "อียิปต์": ["04:52", "12:31", "16:08", "18:40", "20:02"]
};

const prayerNames = ["ฟัจร์", "ซุฮร์", "อัสรี", "มัฆริบ", "อิชา"];

const select = document.getElementById("country-select");
const timesBox = document.getElementById("prayer-times");

Object.keys(prayerTimesByCountry).forEach((country) => {
  const option = document.createElement("option");
  option.value = country;
  option.textContent = country;
  select.appendChild(option);
});

function showTimes(country) {
  timesBox.innerHTML = "";
  prayerTimesByCountry[country].forEach((time, index) => {
    const card = document.createElement("div");
    card.className = "prayer-time";
    card.innerHTML = `<span class="name">${prayerNames[index]}</span><span class="time">${time}</span>`;
    timesBox.appendChild(card);
  });
}

select.addEventListener("change", () => showTimes(select.value));

showTimes(select.value);

const hijriMonths = [
  "มุฮัรรอม", "ซอฟัร", "รอบีอูลอั่ววอล", "รอบีอูลอาคิร",
  "ญูมาดลอั่ววอล", "ญูมาดลอาคิร", "เราะญับ", "ชะอ์บาน",
  "รอมฎอน", "ชั่ววาล", "ซุลกะอ์ดะห์", "ซุลหิจญ์"
];

function jdFromGregorian(year, month, day) {
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const a = Math.floor(year / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + b - 1524;
}

function hijriFromJD(jd) {
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j = Math.floor((10985 - l) / 5316) * Math.floor(50 * l / 17719)
    + Math.floor(l / 5670) * Math.floor(43 * l / 15238);
  l = l - Math.floor((30 - j) / 15) * Math.floor(17719 * j / 50)
    - Math.floor(j / 15) * Math.floor(15238 * j / 43) + 29;
  const hm = Math.floor(24 * l / 709);
  const hd = l - Math.floor(709 * hm / 24);
  const hy = 30 * n + j - 30;
  return { day: hd, month: hm - 1, year: hy };
}

function jdFromHijri(year, month, day) {
  let lo = jdFromGregorian(600, 1, 1);
  let hi = jdFromGregorian(2200, 1, 1);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const h = hijriFromJD(mid);
    const current = h.year * 12 + h.month;
    const target = year * 12 + month;
    if (current < target || (current === target && h.day < day)) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function daysInHijriMonth(year, month) {
  const h = hijriFromJD(jdFromHijri(year, month, 30));
  return h.year === year && h.month === month ? 30 : 29;
}

const today = new Date();
const hijri = hijriFromJD(
  jdFromGregorian(today.getFullYear(), today.getMonth() + 1, today.getDate())
);

document.getElementById("hijri-day").textContent = hijri.day;
document.getElementById("hijri-month").textContent = hijriMonths[hijri.month];
document.getElementById("hijri-year").textContent = "ฮิจเราะห์ศักราช " + hijri.year;
document.getElementById("gregorian").textContent =
  "ตรงกับวันที่ " + today.getDate() + " " +
  today.toLocaleDateString("th-TH", { month: "long", year: "numeric" });

let viewYear = hijri.year;
let viewMonth = hijri.month;

const panel = document.getElementById("month-panel");
const toggle = document.getElementById("cal-toggle");

toggle.addEventListener("click", () => {
  panel.hidden = !panel.hidden;
  toggle.textContent = panel.hidden ? "ดูปฏิทินทั้งเดือน ▾" : "ปิดปฏิทิน ▴";
});

document.getElementById("prev-month").addEventListener("click", () => {
  viewMonth -= 1;
  if (viewMonth < 0) {
    viewMonth = 11;
    viewYear -= 1;
  }
  renderMonth();
});

document.getElementById("next-month").addEventListener("click", () => {
  viewMonth += 1;
  if (viewMonth > 11) {
    viewMonth = 0;
    viewYear += 1;
  }
  renderMonth();
});

function renderMonth() {
  document.getElementById("calendar-title").textContent =
    hijriMonths[viewMonth] + " " + viewYear;

  const grid = document.getElementById("calendar-grid");
  grid.innerHTML = "";

  const firstDay = jdFromHijri(viewYear, viewMonth, 1);
  const offset = (firstDay % 7 + 1) % 7;
  const total = daysInHijriMonth(viewYear, viewMonth);

  for (let i = 0; i < offset; i++) {
    const blank = document.createElement("div");
    blank.className = "cal-cell blank";
    grid.appendChild(blank);
  }

  for (let day = 1; day <= total; day++) {
    const cell = document.createElement("div");
    cell.className = "cal-cell";
    cell.textContent = day;
    if (viewYear === hijri.year && viewMonth === hijri.month && day === hijri.day) {
      cell.classList.add("today");
    }
    grid.appendChild(cell);
  }
}

renderMonth();
