# Bucket list deck

Your bucket list as a deck of trading cards, saved in a Neon Postgres database.

- **Anyone with the link** can browse the deck and see what's done.
- **You** tap **Edit**, enter your passcode, and can then:
  - mark cards done,
  - add your own photo to any card,
  - add new goals on the **Add goal** page (`/#add`), with a live card preview,
  - delete goals you added.

## Files

| Path | What it is |
| --- | --- |
| `public/index.html` | The whole frontend (deck + Add goal page) |
| `api/*.js` | API routes (run as Vercel functions, or by `server.js`) |
| `api/_lib.js` | DB connection, table setup, passcode check |
| `server.js` | Plain Node server for local use or hosts like Render/Railway |
| `scripts/setup-db.js` | Creates the tables (they're also created on first request) |
| `.env` | Your secrets — **never commit this** (already in `.gitignore`) |

## Run it locally

Needs Node 22.

```powershell
npm install
```

```powershell
npm start
```

Open http://localhost:3000. Your passcode is the `EDIT_KEY` line in `.env` — change it to anything long you like.

## Deploy to Vercel (recommended)

1. Put this folder in a GitHub repo (the `.gitignore` keeps `.env` out):

   ```powershell
   git init; git add .; git commit -m "Bucket list deck"
   ```

   Then create an empty repo on GitHub and push to it.

2. On vercel.com: **Add New → Project**, import the repo. Framework preset: **Other**. Leave build settings empty.
3. Under **Environment Variables** add:
   - `DATABASE_URL` — your Neon connection string (the pooled one)
   - `EDIT_KEY` — your passcode
4. Deploy. Share the `*.vercel.app` URL.

Or with the CLI: `npx vercel`, then `npx vercel env add DATABASE_URL` and `npx vercel env add EDIT_KEY`, then `npx vercel --prod`.

## Deploy to Render / Railway / any Node host

Start command `npm start`, set `DATABASE_URL` and `EDIT_KEY` as environment variables. The server listens on `PORT`.

## Database

Three tables, created automatically:

- `goal` — goals you added on the Add goal page
- `card_state` — which cards are done (and when)
- `card_photo` — your uploaded photos (resized to max 760 px JPEG in the browser)

The built-in cards live in `public/index.html` (the `CARDS` list); edit that file to change them.

## API

| Method | Path | Passcode? | Does |
| --- | --- | --- | --- |
| GET | `/api/state` | no | Goals you added, done cards, photo versions |
| POST | `/api/auth` | — | Checks a passcode |
| POST | `/api/goals` | yes | Adds a goal |
| DELETE | `/api/goals?id=` | yes | Deletes a goal you added |
| POST | `/api/done` | yes | `{ id, done }` |
| GET | `/api/photo?id=` | no | The photo |
| PUT / DELETE | `/api/photo?id=` | yes | Saves / removes a photo |

The passcode goes in the `x-edit-key` header. It's kept in the browser's localStorage after you unlock; tap **Lock** to forget it on that device.
