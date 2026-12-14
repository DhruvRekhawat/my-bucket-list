// POST   /api/goals { name, suit, rarity, stats[5], age?, needs?, art, hue? } -> add your own goal (passcode)
// DELETE /api/goals?id=g-xxxx -> remove one of your own goals, with its done mark and photo (passcode)
// Goals are listed by GET /api/state.
import { randomBytes } from "node:crypto";
import { sql, wrap, requireEdit, toGoal } from "./_lib.js";

const SUITS = ["body", "mountains", "adrenaline", "places", "money", "create", "frontier", "impact", "life", "indiahikes", "world"];
const RARITIES = ["common", "rare", "epic", "legendary", "mythic"];
const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const GOAL_ID = /^g-[a-z0-9]{6,20}$/;

function parse(b) {
  if (!b || typeof b !== "object") return "Bad request";
  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (name.length < 1 || name.length > 60) return "Name must be 1–60 characters";
  if (!SUITS.includes(b.suit)) return "Pick a suit";
  if (!RARITIES.includes(b.rarity)) return "Pick a rarity";
  if (!Array.isArray(b.stats) || b.stats.length !== 5 || !b.stats.every((n) => isInt(n, 1, 5))) return "Each stat must be 1–5";
  const age = b.age === null || b.age === undefined || b.age === "" ? null : b.age;
  if (age !== null && !isInt(age, 1, 120)) return "Age must be a whole number from 1 to 120";
  const needs = typeof b.needs === "string" ? b.needs.trim() : "";
  if (needs.length > 140) return "Needs must be 140 characters or fewer";
  if (typeof b.art !== "string" || !/^[a-z0-9-]{1,30}$/.test(b.art)) return "Pick a picture";
  const hue = b.hue ?? 0;
  if (!isInt(hue, -180, 180)) return "Bad colour shift";
  return { name, suit: b.suit, rarity: b.rarity, stats: b.stats, age, needs, art: b.art, hue };
}

export default wrap(async (req, res) => {
  const q = sql();

  if (req.method === "POST") {
    if (!requireEdit(req, res)) return;
    const g = parse(req.body);
    if (typeof g === "string") return res.status(400).json({ error: g });
    const id = "g-" + randomBytes(6).toString("hex");
    const rows = await q`
      INSERT INTO goal (id, name, suit, rarity, stats, age, needs, art, hue)
      VALUES (${id}, ${g.name}, ${g.suit}, ${g.rarity}, ${g.stats}, ${g.age}, ${g.needs}, ${g.art}, ${g.hue})
      RETURNING *`;
    return res.status(201).json({ goal: toGoal(rows[0]) });
  }

  if (req.method === "DELETE") {
    if (!requireEdit(req, res)) return;
    const id = req.query?.id;
    if (typeof id !== "string" || !GOAL_ID.test(id)) return res.status(400).json({ error: "Only goals you added can be deleted" });
    await q.transaction([
      q`DELETE FROM goal WHERE id = ${id}`,
      q`DELETE FROM card_state WHERE card_id = ${id}`,
      q`DELETE FROM card_photo WHERE card_id = ${id}`,
    ]);
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: "Method not allowed" });
});
