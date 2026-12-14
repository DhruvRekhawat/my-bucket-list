// GET /api/state -> your added goals, which cards are done, which have photos, and whether the caller can edit.
import { sql, wrap, canEdit, toGoal } from "./_lib.js";

export default wrap(async (req, res) => {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const q = sql();
  const [done, photos, goals] = await Promise.all([
    q`SELECT card_id FROM card_state WHERE done ORDER BY done_at NULLS LAST`,
    q`SELECT card_id, (extract(epoch FROM updated_at) * 1000)::bigint AS v FROM card_photo`,
    q`SELECT * FROM goal ORDER BY created_at`,
  ]);
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    done: done.map((r) => r.card_id),
    photos: Object.fromEntries(photos.map((r) => [r.card_id, String(r.v)])),
    goals: goals.map(toGoal),
    canEdit: canEdit(req),
  });
});
