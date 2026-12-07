# InstaAudit

See who stopped following you on Instagram, and when.

Add your followers list now and again later. Each list becomes a station on your follower line,
and InstaAudit shows who left, who joined and who changed their @handle between any two of them.

**Live:** https://ncali1.github.io/InstaAudit/

## Private by construction

- Everything runs in your browser. Lists are read locally and kept in the browser's IndexedDB.
  Nothing is uploaded.
- The page contacts no other site. Its Content Security Policy allows only its own origin, the
  fonts are self-hosted, and avatars are patterns drawn from each handle, not Instagram pictures.
- History stays in the browser where you added it. To move it to another computer, use
  **Export history** and add that file there.

## Getting your followers list

Open **How to get your list** in the app. There are three ways:

1. **Console script.** Copy the script from the app, paste it into the DevTools console on
   instagram.com while logged in, then press **Copy** in the box it shows and **Paste** in
   InstaAudit.
2. **Userscript.** Install [Tampermonkey](https://www.tampermonkey.net/), then install
   `instaaudit.user.js` from the app. When you open Instagram and your last scan is 7 or more
   days old, it saves `instagram-followers-YYYY-MM-DD.json` to your Downloads. Drop that file
   on the page.
3. **Instagram's data export.** The followers JSON, CSV or TXT from Instagram's official export
   also works.

Both scripts only read your followers list. They never follow, unfollow or post anything.

The scripts record each account's id. Instagram's official export doesn't, so with it a renamed
account appears as one that left plus one that joined, not as a rename.

## Using it

- **Add lists** with **Add list**, **Paste**, or by dropping `.json`, `.csv` or `.txt` files
  anywhere on the page. The date comes from the file name when there is one.
- **Compare** any two snapshots: pick A and B in the snapshot list, or select a station on the
  line to compare it with the one before.
- **Read the result** in three lists: *Not in B* (left, or the account was deactivated or
  banned), *Renamed*, and *New in B*. Filter with `/`, copy one handle or the whole list, open
  profiles, or download the list as CSV.

## Development

Requires Node 22.12+, 24, or 26+ (see `.nvmrc`).

```sh
npm ci
npm run dev      # dev server
npm test         # unit tests (Vitest)
npm run build    # type-check and build to site/
npm run preview  # serve the built site
```

| Path | What it holds |
| --- | --- |
| `src/App.tsx`, `src/components/` | The interface. `RouteMap.tsx` draws the follower line. |
| `src/shared/` | Parsing, comparison, snapshots and trend logic, with tests beside each file |
| `src/history.ts` | IndexedDB storage and history export |
| `src/scripts/` | The scan code shared by the console script and the userscript |
| `vite.config.ts` | Builds both scripts from that one scan file |
| `PRODUCT.md`, `DESIGN.md` | Product brief and design system |

If a scan breaks after an Instagram change, start with the `SCAN` settings at the top of
`src/scripts/scan-core.js`. They hold the endpoint and the two header ids.

## Contributing and security

Every change reaches `main` through a pull request that must pass tests, CodeQL, Semgrep, a
secret scan and a dependency scan. See [docs/devsecops.md](docs/devsecops.md).

Please report vulnerabilities privately, as described in [SECURITY.md](SECURITY.md).

InstaAudit is not affiliated with Instagram or Meta.
