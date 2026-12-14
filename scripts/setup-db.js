// Creates the tables (safe to run more than once). Usage: npm run db:setup
import { ensureSchema, sql } from "../api/_lib.js";

await ensureSchema();
const tables = await sql()`SELECT table_name FROM information_schema.tables
  WHERE table_schema = 'public' AND table_name IN ('card_state', 'card_photo', 'goal') ORDER BY 1`;
console.log("Ready:", tables.map((t) => t.table_name).join(", "));
