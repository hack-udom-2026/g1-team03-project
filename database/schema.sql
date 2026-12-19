-- โครงสร้างตารางของมุสลิมไลฟ์ (สำหรับอ้างอิง)
-- หมายเหตุ: ตัว Worker (api/index.js) จะสร้างตารางเหล่านี้เองอัตโนมัติ
-- ด้วย CREATE TABLE IF NOT EXISTS ก่อนคำสั่งแรกทุกครั้ง ไม่จำเป็นต้องรันไฟล์นี้เอง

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
);

CREATE TABLE IF NOT EXISTS completions (
  date_key TEXT NOT NULL,
  item_id INTEGER NOT NULL,
  done_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (date_key, item_id)
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  age INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
