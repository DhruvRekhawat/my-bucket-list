// Shared helpers for the API routes. Files starting with "_" are not routes on Vercel.
import { neon } from "@neondatabase/serverless";
import { timingSafeEqual, createHash } from "node:crypto";

let _sql;
export function sql() {
  if (!_sql) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    _sql = neon(process.env.DATABASE_URL);
  }
  return _sql;
}

let _schema;
export function ensureSchema() {
  if (!_schema) {
    const q = sql();
    _schema = (async () => {
      await q`CREATE TABLE IF NOT EXISTS card_state (
        card_id    text PRIMARY KEY,
        done       boolean NOT NULL DEFAULT false,
        done_at    timestamptz,
        updated_at timestamptz NOT NULL DEFAULT now()
      )`;
      await q`CREATE TABLE IF NOT EXISTS card_photo (
        card_id    text PRIMARY KEY,
        mime       text NOT NULL,
        data       text NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )`;
      await q`CREATE TABLE IF NOT EXISTS goal (
        id         text PRIMARY KEY,
        name       text NOT NULL,
        suit       text NOT NULL,
        rarity     text NOT NULL,
        stats      smallint[] NOT NULL,
        age        smallint,
        needs      text NOT NULL DEFAULT '',
        art        text NOT NULL,
        hue        smallint NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
    })().catch((e) => { _schema = undefined; throw e; });
  }
  return _schema;
}

const ID_RE = /^[a-z0-9-]{1,64}$/i;
export const validId = (id) => typeof id === "string" && ID_RE.test(id);

const digest = (s) => createHash("sha256").update(String(s)).digest();
export function keyOk(given) {
  const real = process.env.EDIT_KEY;
  if (!real || !given) return false;
  return timingSafeEqual(digest(given), digest(real));
}
export const canEdit = (req) => keyOk(req.headers["x-edit-key"]);

export function requireEdit(req, res) {
  if (!process.env.EDIT_KEY) {
    res.status(500).json({ error: "EDIT_KEY is not configured on the server" });
    return false;
  }
  if (!canEdit(req)) {
    res.status(401).json({ error: "Wrong or missing passcode" });
    return false;
  }
  return true;
}

export function wrap(handler) {
  return async (req, res) => {
    try {
      await ensureSchema();
      await handler(req, res);
    } catch (e) {
      console.error(e);
      if (!res.headersSent) res.status(500).json({ error: "Server error" });
    }
  };
}

export const toGoal = (r) => ({
  id: r.id, name: r.name, suit: r.suit, rar: r.rarity, s: r.stats.map(Number),
  age: r.age == null ? null : Number(r.age), req: r.needs, art: r.art, hue: Number(r.hue),
});

