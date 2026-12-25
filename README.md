# Undercover Pass

[Open Undercover Pass](https://peterkuo.github.io/undercover-pass/) · [App directory](https://peterkuo.github.io/webApps/)

A one-phone pass-and-play **Undercover** party game designed for dinners, bars, and camping nights. Zero sign-up, zero ads, zero tracking of game data, and 100% offline-ready. Ships with **18 UI languages**, **64 curated word pairs**, and **optional custom word-pack import**.

## Features

- **3-second setup**: 4–10 players, 1–2 undercovers (4-player games automatically lock to 1 spy to prevent instant ties), tap any player chip to edit nicknames.
- **64 curated word pairs (6 themed packs + Random Mix)**: Night Market (12), Party & Drinks (10), Classic Comedy (10), Office & Work (12), Anime & Movies (10), and Campus Life (10). Pairs never repeat until the pool is exhausted, and Civilian / Undercover word assignment flips randomly each round.
- **Custom word import (inside `?`)**: Paste up to 30 inside-joke pairs (`Word A / Word B` per line, separating with `/`, `|`, `｜`, `,`, `，`, or tab) in any language. Stored locally on your device only.
- **Anti-peek hold-to-reveal**: Press and hold the secret card to peek; release immediately to hide. Switching apps, losing focus, or leaving the card surface hides it automatically. Next stays locked until the player has peeked.
- **Discussion & dramatic elimination**: Random first speaker with reroll, timestamp-based `02:00` countdown timer, two-step suspect lock & elimination modal with WebAudio feedback (synthesized on demand; no silent keep-alive audio).
- **9:16 MVP Story Poster**: Offline HTML5 Canvas generator (`720×1280` PNG) awarding Best Actor MVP, Clumsiest Spy, First Scapegoat, or Master Detective. Download directly or share via Web Share API.

## Languages

Automatic mode uses the browser’s primary language (falling back to English when unsupported). The game UI, dialogs, help guide, update notices, and directory metadata support all **18 languages** (including RTL layout for Arabic). Built-in 64 word pairs ship in **English (`en`)**, **Traditional Chinese — Taiwan (`zh-TW`)**, and **Simplified Chinese (`zh-CN`)**; other locales use English built-in words and can import custom pairs in any language inside **? → Custom Word Pairs**.

## Privacy & page views

- All gameplay runs locally in your browser with no server or account.
- Only language preference, sound toggle, setup options (player count, spy count, selected pack, nicknames), and your optional custom word list are stored in `localStorage`. Active round word assignments exist in memory only and clear on reload.
- On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/undercover-pass/` with a fixed title and random cache buster. URL parameters (including `from=webApps`), fragments, player names, custom words, and actions are never sent. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and offline use

- **Browser tabs & directory launches (`from=webApps`)** check for updates automatically on open or reload.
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
