# Undercover Pass

[Open Undercover Pass](https://peterkuo.github.io/undercover-pass/) · [App directory](https://peterkuo.github.io/webApps/)

A one-phone pass-and-play **Undercover** party game designed for dinners, bars, and camping nights. Zero sign-up, zero ads, zero tracking of game data, and 100% offline-ready. Currently released as **`v001 · Beta`** with full English and Traditional Chinese (Taiwan) gameplay UI.

## Features

- **3-second setup**: 4–10 players, 1–2 undercovers (4-player games automatically lock to 1 spy to prevent instant ties), tap any player chip to edit nicknames.
- **24 curated bilingual word pairs**: Night Market, Party & Drinks, Classic Comedy, and Random Mix. Pairs never repeat until the pool is exhausted, and Civilian / Undercover word assignment flips randomly each round.
- **Anti-peek hold-to-reveal**: Press and hold the secret card to peek; release immediately to hide. Switching apps, losing focus, or leaving the card surface hides it automatically. Next stays locked until the player has peeked.
- **Discussion & dramatic elimination**: Random first speaker with reroll, timestamp-based `02:00` countdown timer, two-step suspect lock & elimination modal with WebAudio feedback (synthesized on demand; no silent keep-alive audio).
- **9:16 MVP Story Poster**: Offline HTML5 Canvas generator (`720×1280` PNG) awarding Best Actor MVP, Clumsiest Spy, First Scapegoat, or Master Detective. Download directly or share via Web Share API.

## Languages

Automatic mode uses the browser’s primary language (falling back to English when unsupported). This Beta release ships with full **English (`en`)** and **Traditional Chinese — Taiwan (`zh-TW`)** game UI and word pairs, plus 18-locale shared help, update, and offline labels.

## Privacy & page views

- All gameplay runs locally in your browser with no server or account.
- Only language preference, sound toggle, and setup options (player count, spy count, selected pack, nicknames) are stored in `localStorage`. Secret words exist in memory only and clear on reload.
- On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/undercover-pass/` with a fixed title and random cache buster. URL parameters, fragments, player names, and actions are never sent. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and offline use

- **Browser tabs** check for updates automatically on open or reload.
- **Installed Home Screen apps** stay pinned until you tap **? → Check for updates and install**. Active rounds block auto-reload.
- **Offline HTML (`Ctrl+S` / `⌘S` or ? → Download offline HTML)** stays fixed on that release even when online.
- **iPhone / iPad**: Open in Safari → Share → Add to Home Screen → Add.
- **Android**: Open in Chrome → ⋮ menu → Install or Add to Home screen.

## Version history

Open **? → Version history** while online to inspect or download older releases. Each archived copy uses isolated storage keys and never modifies your current app.

## Development

Requires Node.js 22.15+ (tested on Node 24) and Git.

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Preview runs at [http://127.0.0.1:4173/](http://127.0.0.1:4173/). Publish from a clean `main` branch via `node tools/publish.mjs` after filling `tools/directory-names.json`.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md) · [Rights](docs/RIGHTS.md)
