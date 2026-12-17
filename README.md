# ContextCat — Graded Foreign Short Stories (Chrome Extension)

A lightweight, zero-tracking Manifest V3 Chrome extension for [ContextCat](https://contextcat.app/read) — jump straight into free A1–C1 graded short stories across **39 languages** from your browser toolbar or right-click menu.

## Features

- **Instant 39-Language Picker:** Filter by language name, native name, or ISO code (e.g. `danish`, `dansk`, `ja`, `sk`, `pt-br`) with zero latency and zero network requests.
- **3 Graded Episode 1 Story Cards per Language:**
  - **Lost Things Office** (`A1–A2 Beginner`)
  - **The Swap** (`B1–B2 Intermediate`)
  - **Margin Notes** (`C1 Advanced`)
  - Plus **Yuki in London** (`A2–B1 Daily Serial`) for English.
- **1-Click Interactive Browser Reader:** Opens the free playable Episode 1 on `contextcat.app/read/<lang>/<story>/ep-1` where every word explains itself in context.
- **Right-Click Context Menu:** Right-click any page or highlighted text → **ContextCat: Open Free 39-Language Story Reader**.
- **Strict Minimal Permissions & Zero Tracking:** Uses `["contextMenus"]` only — no `<all_urls>`, no `tabs`, no `activeTab`, no `host_permissions`, no analytics, and zero third-party runtime dependencies.

## Project Structure

- `extension/` — Unpacked Manifest V3 extension (load directly via `chrome://extensions`)
- `dist/` — Upload-ready Chrome Web Store `.zip` package
- `store-assets/` — Chrome Web Store `1280×800` screenshots and `440×280` marquee tile
- `STORE_LISTING.md` — Ready-to-paste Chrome Web Store metadata and privacy disclosures
- `test/` — `node --test` unit & compliance test suite

## Commands

```bash
npm test          # Run manifest, CSP, 39-language catalog & asset dimension tests
npm run build     # Package dist/contextcat-chrome-extension-v1.0.0.zip
npm run screenshots # Capture Chrome Web Store assets via headless Chromium
```

## Mobile Apps

Continue Episode 2+, import your own PDFs & EPUBs, and listen with natural TTS:
- [ContextCat on the App Store (iOS)](https://apps.apple.com/app/id6737737343)
- [ContextCat on Google Play (Android)](https://play.google.com/store/apps/details?id=com.canerg.contextcat)

## License

MIT — see [LICENSE](LICENSE). Bundled Lora fonts are licensed under the SIL Open Font License 1.1 (`extension/fonts/OFL-Lora.txt`).
