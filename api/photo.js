// GET    /api/photo?id=x[&v=123] -> the image
// PUT    /api/photo?id=x { dataUrl } -> save a photo (passcode)
// DELETE /api/photo?id=x -> remove it (passcode)
import { sql, wrap, requireEdit, validId } from "./_lib.js";

const MAX_BYTES = 2_500_000; // decoded image size cap
const DATA_URL_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

export default wrap(async (req, res) => {
  const id = req.query?.id;
  if (!validId(id)) return res.status(400).json({ error: "Bad id" });
  const q = sql();

  if (req.method === "GET") {
    const rows = await q`SELECT mime, data FROM card_photo WHERE card_id = ${id}`;
    if (!rows.length) return res.status(404).json({ error: "Not found" });
    const buf = Buffer.from(rows[0].data, "base64");
    res.setHeader("Content-Type", rows[0].mime);
    res.setHeader("Content-Length", buf.length);
    // Versioned URLs (?v=) never change, so they can be cached hard.
    res.setHeader("Cache-Control", req.query.v ? "public, max-age=31536000, immutable" : "no-cache");
    return res.status(200).send(buf);
  }

  if (req.method === "PUT") {
    if (!requireEdit(req, res)) return;
    const m = DATA_URL_RE.exec(req.body?.dataUrl || "");
    if (!m) return res.status(400).json({ error: "Expected a JPEG, PNG or WebP data URL" });
    if (Math.floor((m[2].length * 3) / 4) > MAX_BYTES) return res.status(413).json({ error: "Image too large" });
    const rows = await q`
      INSERT INTO card_photo (card_id, mime, data, updated_at)
      VALUES (${id}, ${m[1]}, ${m[2]}, now())
      ON CONFLICT (card_id) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data, updated_at = now()
      RETURNING (extract(epoch FROM updated_at) * 1000)::bigint AS v`;
    return res.status(200).json({ ok: true, v: String(rows[0].v) });
  }

  if (req.method === "DELETE") {
    if (!requireEdit(req, res)) return;
    await q`DELETE FROM card_photo WHERE card_id = ${id}`;
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: "Method not allowed" });
});
