// POST /api/done { id, done } -> mark a card done or not done. Needs the passcode.
import { sql, wrap, requireEdit, validId } from "./_lib.js";

export default wrap(async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!requireEdit(req, res)) return;
  const { id, done } = req.body || {};
  if (!validId(id) || typeof done !== "boolean") return res.status(400).json({ error: "Bad request" });
  await sql()`
    INSERT INTO card_state (card_id, done, done_at, updated_at)
    VALUES (${id}, ${done}, ${done ? new Date() : null}, now())
    ON CONFLICT (card_id) DO UPDATE
      SET done = EXCLUDED.done, done_at = EXCLUDED.done_at, updated_at = now()`;
  res.status(200).json({ ok: true });
});
