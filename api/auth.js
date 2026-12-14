// POST /api/auth { key } -> checks the edit passcode.
import { wrap, keyOk } from "./_lib.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default wrap(async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!process.env.EDIT_KEY) return res.status(500).json({ error: "EDIT_KEY is not configured on the server" });
  const ok = keyOk(req.body?.key);
  if (!ok) await sleep(600); // slow down guessing
  res.status(ok ? 200 : 401).json({ ok });
});
