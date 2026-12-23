# InstaAudit

See who stopped following you on Instagram, and when.

Add your followers list now and again later. Every account in it gets a seat in an auditorium,
seen from the stage, and InstaAudit shows whose seat is empty, who just sat down and who changed
their @handle between any two lists.

**Live:** https://ncali1.github.io/InstaAudit/ (or
[look around with a made-up audience](https://ncali1.github.io/InstaAudit/#demo))

## Private by construction

- Everything runs in your browser. Lists are read locally and kept in the browser's IndexedDB.
  Nothing is uploaded.
- The page contacts no other site. Its Content Security Policy allows only its own origin, the
  fonts are self-hosted, and no profile pictures are loaded.
- History stays in the browser where you added it, until you copy it to another device yourself.
  That goes from screen to camera, or as a file, and never through a server.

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
- **Compare** any two lists by dragging either end of the timeline, or press **Compare** beside
  one in **Your lists** to compare it with the one before.
- **Read the result** in the house or in its four lists: *Gone* (left, or the account was
  deactivated or banned), *New*, *Renamed* and *Still here*. Point at a row to light up its seat,
  or pick a seat to find its row.
- **Find someone** with `/`. The filter searches all four lists, so it also answers "do they still
  follow me?". Copy one handle or the whole list, open profiles, or download the list as CSV.

## On your phone

The scan scripts need a computer, but you can carry the results with you.

1. On the computer, open **Your lists** and press **Copy to your phone**. Scan the code it shows to
   open InstaAudit on the phone.
2. On an iPhone, choose **Add to Home Screen** from the Share menu and open InstaAudit from there.
   Safari can clear what a site has saved after a week without a visit, and the app on the Home
   Screen keeps its own lists, separate from Safari's.
3. On the phone, press **Copy from your computer** and point it at the moving code.

After the first visit it opens without a connection too, on the phone and on the computer. When
there is one, you always get the newest version.

Everything you have added is copied: about 4 seconds for eight lists of 900 followers. After your
next scan, do it again; lists that are already on the phone stay as they are. It works the other
way round too, with a webcam. Without a camera, use **Export history** and add that file on the
other device.

The moving code is a run of QR codes. It repeats in new mixtures, so it doesn't matter which ones
the camera misses, and nothing is saved until all of it has arrived and matches its checksum.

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
| `src/App.tsx`, `src/components/` | The interface. `House.tsx` and `housePainter.ts` draw the auditorium. |
| `src/shared/` | Parsing, comparison, snapshots, seating and trend logic, with tests beside each file |
| `src/history.ts` | IndexedDB storage and history export |
| `src/shared/bundle.ts`, `src/shared/frames.ts`, `src/camera.ts` | Copying a history from one screen to another device's camera |
| `src/sw.js`, `src/offline.ts` | The copy of the app that opens without a connection. Only the built site has it, so use `npm run preview` to try it. |
| `src/scripts/` | The scan code shared by the console script and the userscript |
| `vite.config.ts` | Builds both scripts from that one scan file, and lists the files to keep for offline use |
| `PRODUCT.md`, `DESIGN.md` | Product brief and design system |

If a scan breaks after an Instagram change, start with the `SCAN` settings at the top of
`src/scripts/scan-core.js`. They hold the endpoint and the two header ids.

## Contributing and security

Every change reaches `main` through a pull request that must pass tests, CodeQL, Semgrep, a
secret scan and a dependency scan. See [docs/devsecops.md](docs/devsecops.md).

Please report vulnerabilities privately, as described in [SECURITY.md](SECURITY.md).

InstaAudit is not affiliated with Instagram or Meta.
