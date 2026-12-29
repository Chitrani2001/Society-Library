# Society Library

A design concept for borrowing and lending inside a gated society, drawn as a new section of the Mygate app. Sample people, items and payments. Not made by or connected to Mygate.

## Run it

```bash
npm install
npm run web -- --port 8082
```

Open http://localhost:8082. `npm run android` and `npm run ios` open it on a phone or emulator.

## Where things are

- `engine/`: the lending rules, with no screens. `npm test` checks them.
- `src/app/`: one file per screen. `/stage` shows four phones side by side, `/events` moves the clock.
- `src/lib/store.tsx`: keeps everything on this device. All tabs of one browser share it.

## Rules

| Rule | Value |
|---|---|
| Who | Verified residents of one society |
| Price | Free, with a deposit that is held and not charged |
| Ahead | 30 days, up to 14 days a loan |
| Owner answers | 24 hours, or the hold is released |
| Photos | Four at pickup, the same four at return |
| Owner checks the return | 24 hours (48 at the gate), or the deposit is released |
| Late | No fine. Borrowing is paused. After 3 days the owner can ask for the deposit |
| Damage | Borrower has 48 hours to agree. Otherwise the committee decides |

A real version would hold the deposit with a UPI one-time mandate, which payment companies document as lasting up to 60 days.

## Put it on Vercel

1. Push this folder to a Git repository.
2. In Vercel, choose **Add New > Project** and import the repository.
3. Leave the settings as they are and press **Deploy**. `vercel.json` has the build command and output folder.

There is no server and there are no keys to set. Each visitor gets their own copy of the sample society in their browser.

## Open it in Figma

1. In the Figma desktop app, open a **new, empty** design file.
2. Go to **Plugins > Development > Import plugin from manifest** and pick `figma/manifest.json`.
3. Run **Society Library builder** from the same menu. It draws 68 screens, the components and the prototype.

## Credits

Item photos are listed in [PHOTO-CREDITS.md](PHOTO-CREDITS.md).
