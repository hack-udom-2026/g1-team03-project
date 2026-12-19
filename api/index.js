import express from "express";
import { createServer } from "node:http";
import { httpServerHandler } from "cloudflare:node";
import { env } from "cloudflare:workers";

const app = express();
app.use(express.json());

const seedItems = [
  { title: "ละหมาดซุบฮี", detail: "", category: "prayer", time: "05:00", repeat: "daily", date: null },
  { title: "ละหมาดซุฮ์รี", detail: "", category: "prayer", time: "12:15", repeat: "daily", date: null },
  { title: "ละหมาดอัศรี", detail: "", category: "prayer", time: "15:30", repeat: "daily", date: null },
  { title: "ละหมาดมัฆริบ", detail: "", category: "prayer", time: "18:15", repeat: "daily", date: null },
  { title: "ละหมาดอิชาอ์", detail: "", category: "prayer", time: "19:30", repeat: "daily", date: null },
  { title: "อ่านอัลกุรอาน 1 หน้า", detail: "", category: "quran", time: "20:30", repeat: "daily", date: null },
  { title: "อ่านดุอาร์ก่อนนอน", detail: "", category: "dua", time: "22:00", repeat: "daily", date: null },
  { title: "อ่านหนังสือ 15 นาที", detail: "", category: "learn", time: "18:30", repeat: "daily", date: null },
  { title: "ออกกำลังกาย 30 นาที", detail: "", category: "health", time: "07:00", repeat: "daily", date: null }
];

async function initDatabase() {
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'other',
      time TEXT NOT NULL DEFAULT '',
      repeat TEXT NOT NULL DEFAULT 'daily',
      date TEXT,
      done INTEGER NOT NULL DEFAULT 0,
      user_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `).run();
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS completions (
      date_key TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      done_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (date_key, item_id)
    )
  `).run();
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      age INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `).run();
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `).run();
  await addColumnIfMissing("items", "user_id", "INTEGER");
  await addColumnIfMissing("users", "phone", "TEXT");
  await addColumnIfMissing("users", "age", "INTEGER");
}

async function addColumnIfMissing(table, column, type) {
  try {
    await env.DB.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`).run();
  } catch (error) {
    if (!String(error && error.message).includes("duplicate column")) {
      throw error;
    }
  }
}

let databaseReady = null;

function ensureDatabase() {
  if (!databaseReady) {
    databaseReady = initDatabase();
    databaseReady.catch(() => {
      databaseReady = null;
    });
  }
  return databaseReady;
}

function hexRandom(bytes) {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  return Array.from(buffer, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 },
    key,
    256
  );
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
}

function sessionCookie(token) {
  return token
    ? `session=${token}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax`
    : `session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`;
}

function tokenFromRequest(req) {
  const cookie = req.headers.cookie || "";
  const match = cookie.match(/(?:^|;\s*)session=([a-f0-9]{64})/);
  return match ? match[1] : null;
}

async function createSession(userId) {
  const token = hexRandom(32);
  await env.DB.prepare(
    "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))"
  ).bind(token, userId).run();
  return token;
}

async function currentUser(req) {
  const token = tokenFromRequest(req);
  if (!token) {
    return null;
  }
  const row = await env.DB.prepare(`
    SELECT u.id, u.username
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > datetime('now')
  `).bind(token).first();
  return row || null;
}

async function requireUser(req, res) {
  const user = await currentUser(req);
  if (!user) {
    res.status(401).json({ error: "กรุณาเข้าสู่ระบบก่อนใช้งานกิจวัตร" });
    return null;
  }
  return user;
}

function toItem(row) {
  return {
    id: row.id,
    title: row.title,
    detail: row.detail,
    category: row.category,
    time: row.time,
    repeat: row["repeat"],
    date: row.date,
    done: Boolean(row.done),
    createdAt: row.created_at
  };
}

function badId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function checkFields(body, { requireTitle }) {
  const values = {};
  if (body.title !== undefined || requireTitle) {
    if (typeof body.title !== "string" || body.title.trim() === "") {
      return { error: "กรุณาระบุ title" };
    }
    values.title = body.title.trim();
  }
  if (body.detail !== undefined) {
    if (typeof body.detail !== "string") return { error: "detail ต้องเป็นข้อความ" };
    values.detail = body.detail.trim();
  }
  if (body.category !== undefined) {
    if (typeof body.category !== "string" || body.category.trim() === "") {
      return { error: "category ไม่ถูกต้อง" };
    }
    values.category = body.category.trim();
  }
  if (body.time !== undefined) {
    if (typeof body.time !== "string" || (body.time !== "" && !/^\d{2}:\d{2}$/.test(body.time))) {
      return { error: "time ต้องอยู่ในรูปแบบ HH:MM" };
    }
    values.time = body.time;
  }
  if (body.repeat !== undefined) {
    if (body.repeat !== "daily" && body.repeat !== "once") {
      return { error: "repeat ต้องเป็น daily หรือ once" };
    }
    values.repeat = body.repeat;
  }
  if (body.date !== undefined) {
    if (body.date === null) {
      values.date = null;
    } else if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
      return { error: "date ต้องอยู่ในรูปแบบ YYYY-MM-DD" };
    } else {
      values.date = body.date;
    }
  }
  if (body.done !== undefined) {
    values.done = body.done ? 1 : 0;
  }
  return { values };
}

app.post("/api/auth/register", async (req, res) => {
  await ensureDatabase();
  const body = req.body || {};
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (username.length < 2 || username.length > 30) {
    res.status(400).json({ error: "ชื่อผู้ใช้ต้องยาว 2-30 ตัวอักษร" });
    return;
  }
  if (password.length < 4) {
    res.status(400).json({ error: "รหัสผ่านต้องมีอย่างน้อย 4 ตัว" });
    return;
  }
  const phone = typeof body.phone === "string" ? body.phone.replace(/[\s-]/g, "") : "";
  if (!/^\d{9,10}$/.test(phone)) {
    res.status(400).json({ error: "เบอร์โทรต้องเป็นตัวเลข 9-10 หลัก" });
    return;
  }
  const age = Number(body.age);
  if (!Number.isInteger(age) || age < 1 || age > 120) {
    res.status(400).json({ error: "อายุต้องเป็นตัวเลข 1-120" });
    return;
  }
  const taken = await env.DB.prepare(
    "SELECT id FROM users WHERE username = ?"
  ).bind(username).first();
  if (taken) {
    res.status(400).json({ error: "มีคนใช้ชื่อนี้แล้ว กรุณาตั้งชื่อใหม่" });
    return;
  }
  const salt = hexRandom(16);
  const passwordHash = await hashPassword(password, salt);
  const user = await env.DB.prepare(
    "INSERT INTO users (username, password_hash, salt, phone, age) VALUES (?, ?, ?, ?, ?) RETURNING id, username"
  ).bind(username, passwordHash, salt, phone, age).first();
  for (const item of seedItems) {
    await env.DB.prepare(
      "INSERT INTO items (title, detail, category, time, repeat, date, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(item.title, item.detail, item.category, item.time, item.repeat, item.date, user.id).run();
  }
  const token = await createSession(user.id);
  res.setHeader("Set-Cookie", sessionCookie(token));
  res.status(201).json({ username: user.username });
});

app.post("/api/auth/login", async (req, res) => {
  await ensureDatabase();
  const body = req.body || {};
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const user = await env.DB.prepare(
    "SELECT id, username, password_hash, salt FROM users WHERE username = ?"
  ).bind(username).first();
  if (!user) {
    res.status(401).json({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
    return;
  }
  const passwordHash = await hashPassword(password, user.salt);
  if (passwordHash !== user.password_hash) {
    res.status(401).json({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
    return;
  }
  const token = await createSession(user.id);
  res.setHeader("Set-Cookie", sessionCookie(token));
  res.json({ username: user.username });
});

app.post("/api/auth/logout", async (req, res) => {
  await ensureDatabase();
  const token = tokenFromRequest(req);
  if (token) {
    await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
  }
  res.setHeader("Set-Cookie", sessionCookie(null));
  res.json({ ok: true });
});

app.get("/api/auth/me", async (req, res) => {
  await ensureDatabase();
  const user = await currentUser(req);
  if (!user) {
    res.status(401).json({ error: "ยังไม่ได้เข้าสู่ระบบ" });
    return;
  }
  res.json({ username: user.username });
});

app.get("/api/items", async (req, res) => {
  await ensureDatabase();
  const user = await requireUser(req, res);
  if (!user) return;
  const result = await env.DB.prepare(
    "SELECT * FROM items WHERE user_id = ? ORDER BY time ASC, id ASC"
  ).bind(user.id).all();
  res.json(result.results.map(toItem));
});

app.post("/api/items", async (req, res) => {
  await ensureDatabase();
  const user = await requireUser(req, res);
  if (!user) return;
  const body = req.body || {};
  const check = checkFields(body, { requireTitle: true });
  if (check.error) {
    res.status(400).json({ error: check.error });
    return;
  }
  const v = check.values;
  if ((v.repeat || "daily") === "once" && !v.date) {
    res.status(400).json({ error: "กรุณาระบุ date สำหรับกิจวัตรแบบเฉพาะวัน" });
    return;
  }
  const result = await env.DB.prepare(
    "INSERT INTO items (title, detail, category, time, repeat, date, user_id) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *"
  ).bind(
    v.title,
    v.detail || "",
    v.category || "other",
    v.time || "",
    v.repeat || "daily",
    v.date || null,
    user.id
  ).first();
  res.status(201).json(toItem(result));
});

app.put("/api/items/:id", async (req, res) => {
  await ensureDatabase();
  const user = await requireUser(req, res);
  if (!user) return;
  const id = badId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "id ไม่ถูกต้อง" });
    return;
  }
  const existing = await env.DB.prepare(
    "SELECT * FROM items WHERE id = ? AND user_id = ?"
  ).bind(id, user.id).first();
  if (!existing) {
    res.status(404).json({ error: "ไม่พบรายการ" });
    return;
  }
  const body = req.body || {};
  const check = checkFields(body, { requireTitle: false });
  if (check.error) {
    res.status(400).json({ error: check.error });
    return;
  }
  const v = check.values;
  const repeat = v.repeat !== undefined ? v.repeat : existing["repeat"];
  const date = repeat === "once"
    ? (v.date !== undefined ? v.date : existing.date)
    : null;
  const updated = await env.DB.prepare(
    "UPDATE items SET title = ?, detail = ?, category = ?, time = ?, repeat = ?, date = ?, done = ? WHERE id = ? RETURNING *"
  ).bind(
    v.title !== undefined ? v.title : existing.title,
    v.detail !== undefined ? v.detail : existing.detail,
    v.category !== undefined ? v.category : existing.category,
    v.time !== undefined ? v.time : existing.time,
    repeat,
    date,
    v.done !== undefined ? v.done : existing.done,
    id
  ).first();
  res.json(toItem(updated));
});

app.delete("/api/items/:id", async (req, res) => {
  await ensureDatabase();
  const user = await requireUser(req, res);
  if (!user) return;
  const id = badId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "id ไม่ถูกต้อง" });
    return;
  }
  const result = await env.DB.prepare(
    "DELETE FROM items WHERE id = ? AND user_id = ?"
  ).bind(id, user.id).run();
  if (!result.meta || result.meta.changes === 0) {
    res.status(404).json({ error: "ไม่พบรายการ" });
    return;
  }
  await env.DB.prepare("DELETE FROM completions WHERE item_id = ?").bind(id).run();
  res.status(204).end();
});

app.get("/api/completions", async (req, res) => {
  await ensureDatabase();
  const user = await requireUser(req, res);
  if (!user) return;
  const result = await env.DB.prepare(`
    SELECT c.date_key, c.item_id, c.done_at
    FROM completions c JOIN items i ON i.id = c.item_id
    WHERE i.user_id = ?
    ORDER BY c.date_key ASC
  `).bind(user.id).all();
  res.json(result.results.map((row) => ({
    date: row.date_key,
    itemId: row.item_id,
    doneAt: row.done_at
  })));
});

app.post("/api/completions", async (req, res) => {
  await ensureDatabase();
  const user = await requireUser(req, res);
  if (!user) return;
  const body = req.body || {};
  const date = typeof body.date === "string" ? body.date : "";
  const itemId = badId(body.itemId);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !itemId) {
    res.status(400).json({ error: "กรุณาระบุ date (YYYY-MM-DD) และ itemId" });
    return;
  }
  const item = await env.DB.prepare(
    "SELECT id FROM items WHERE id = ? AND user_id = ?"
  ).bind(itemId, user.id).first();
  if (!item) {
    res.status(404).json({ error: "ไม่พบรายการ" });
    return;
  }
  let doneAt = null;
  if (body.doneAt !== undefined && body.doneAt !== null) {
    if (typeof body.doneAt !== "string" || Number.isNaN(Date.parse(body.doneAt))) {
      res.status(400).json({ error: "doneAt ต้องเป็นวันที่ที่ถูกต้อง" });
      return;
    }
    doneAt = body.doneAt;
  }
  const row = await env.DB.prepare(
    "INSERT OR REPLACE INTO completions (date_key, item_id, done_at) VALUES (?, ?, ?) RETURNING date_key, item_id, done_at"
  ).bind(date, itemId, doneAt || new Date().toISOString()).first();
  res.status(201).json({ date: row.date_key, itemId: row.item_id, doneAt: row.done_at });
});

app.delete("/api/completions/:date/:itemId", async (req, res) => {
  await ensureDatabase();
  const user = await requireUser(req, res);
  if (!user) return;
  const itemId = badId(req.params.itemId);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(req.params.date) || !itemId) {
    res.status(400).json({ error: "date หรือ itemId ไม่ถูกต้อง" });
    return;
  }
  const item = await env.DB.prepare(
    "SELECT id FROM items WHERE id = ? AND user_id = ?"
  ).bind(itemId, user.id).first();
  if (!item) {
    res.status(404).json({ error: "ไม่พบรายการที่ทำสำเร็จนี้" });
    return;
  }
  const result = await env.DB.prepare(
    "DELETE FROM completions WHERE date_key = ? AND item_id = ?"
  ).bind(req.params.date, itemId).run();
  if (!result.meta || result.meta.changes === 0) {
    res.status(404).json({ error: "ไม่พบรายการที่ทำสำเร็จนี้" });
    return;
  }
  res.status(204).end();
});

const mockItemTitles = [
  "ละหมาดซุบฮี",
  "อ่านอัลกุรอาน 1 หน้า",
  "อ่านดุอาร์ก่อนนอน",
  "ออกกำลังกาย 30 นาที",
  "อ่านหนังสือ 15 นาที"
];

const mockItems = [];
mockItemTitles.forEach((title) => {
  [0, 1].forEach(() => {
    mockItems.push({
      id: mockItems.length + 1,
      title,
      detail: "",
      category: "other",
      time: "",
      repeat: "daily",
      date: null,
      done: false,
      createdAt: "2026-12-18 00:00:00"
    });
  });
});

app.get("/api/mock-items", (req, res) => {
  res.json(mockItems);
});

app.use("/api", (req, res) => {
  res.status(404).json({ error: "ไม่พบ path ของ API นี้" });
});

app.use((err, req, res, next) => {
  const status = err && err.status ? err.status : 500;
  const message = err && err.type === "entity.parse.failed"
    ? "JSON ที่ส่งมาไม่ถูกต้อง"
    : (err && err.message ? err.message : "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์");
  res.status(status).json({ error: message });
});

createServer(app).listen(8080);
export default httpServerHandler({ port: 8080 });
