# Creative Hub

One place to list your plays, stories, music, videos and sites, with a link to wherever each one lives. Live at [creative-hub-omega.vercel.app](https://creative-hub-omega.vercel.app).

## What it does

- Add works one at a time or paste a list. Each can link to Google Drive, YouTube, your own site or any other web address, and a link can be added later. **Needs link** shows the ones still waiting.
- Paste the **full text** of a poem, story or script, or load a text file, and it can be read right here. Line breaks and indents are kept.
- Sort works into collections, tag them, star the best, search and set your own order.
- **Share** makes a link to a read-only portfolio. The link itself carries a copy of the works and profile, so it opens in anyone's browser with no account.
- **Share → Download website** makes one `index.html` with the profile, works and full texts. It has no scripts, so it can be opened, sent, printed or put on any host.
- **Export** saves works, collections and profile to a file. **Import** adds that file to what is here or replaces it. Adding skips works that are already listed.
- **Load seed** adds the starter list in `public/creative-works-seed.json`. Those entries are titles only.

## Where things are kept

Works are saved in the browser that added them. Clearing the browser's data deletes them, so export a backup now and then.

A share link is a snapshot: later edits need a new link, and an old link keeps working for anyone who has it. The portfolio sits after the `#` in the address, which browsers do not send to the server. A long list makes a long link, and some chat apps cut those. Full texts go in the link by default only when they are short.

### Optional Firebase copy

Set `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` and `VITE_FIREBASE_APP_ID` to also store works in Firestore, using the rules in `firestore.rules`. Sign-in is anonymous, so each browser has its own copy. It does not move works between devices.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run lint
npm test           # links, backups, sharing, ordering
npx playwright install chromium
npm run test:e2e   # the built app in a real browser
```

Set `CHROMIUM_PATH` to use a Chromium you already have.

## Deploy

Vercel serves the app from `/`. Pushing to `main` also publishes it to GitHub Pages at `/creative-hub/`. `vite.config.ts` picks the right base path for each.
