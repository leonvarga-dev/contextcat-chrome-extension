# Chrome Web Store Listing — ContextCat

Ready-to-paste submission pack for **ContextCat — Graded Foreign Short Stories** (`v1.0.0`).

---

## Store Listing Fields

### Extension Name (max 75 chars)
```
ContextCat — Graded Foreign Short Stories
```
*(41 characters)*

### Short Summary / Description (max 132 chars)
```
Read free A1–C1 graded short stories in 39 languages. Instant language picker & 1-click Episode 1 reader with tap-to-explain.
```
*(125 characters — matches `manifest.json` `description`)*

### Category
- **Primary Category:** `Education`
- **Language:** `English`

### Official URLs
- **Homepage URL:** `https://contextcat.app/read`
- **Support URL:** `https://contextcat.app/support`
- **Privacy Policy URL:** `https://contextcat.app/privacy`

---

## Detailed Description (SEO & LLM-Ready)

```text
Read graded short stories in 39 foreign languages directly from your Chrome toolbar — no account, no dictionary tab-switching, and zero tracking.

ContextCat turns short reading breaks into real language immersion. Pick any of 39 supported languages and launch a free interactive Episode 1 graded story in your browser, where tapping any word reveals its exact meaning in that sentence's context.

WHAT YOU GET IN ONE CLICK
• Instant 39-Language Picker: Switch between popular picks (Spanish, Japanese, Danish, Dutch, German, French, Korean, Slovak, Italian, English) or type any language name, native script, or ISO code (like "danish", "ja", "pt-br", or "sk") to jump instantly.
• 3 Graded Stories at Every CEFR Level (per language):
  – Lost Things Office (A1–A2 Beginner): On her first day at a station lost-and-found office, a clerk finds an old key tagged with her own name.
  – The Swap (B1–B2 Intermediate): A house-swap arrangement turns strange when clues inside the flat suggest the owner is still watching.
  – Margin Notes (C1 Advanced): Handwritten annotations in the margins of a borrowed book pull a reader into an older mystery.
  – Plus Yuki in London (A2–B1 Daily Serial) for English learners.
• Tap-to-Explain Browser Reader: Every story opens free on contextcat.app/read where idioms, phrasal verbs, and grammar forms explain themselves in context instead of generic dictionary definitions.
• Right-Click Context Menu: Right-click any page or highlighted text and choose "ContextCat: Open Free 39-Language Story Reader" to jump straight to the 39-language reading hub.

ALL 39 SUPPORTED LANGUAGES
Albanian, Arabic, Bulgarian, Catalan, Chinese (Simplified), Chinese (Traditional), Croatian, Czech, Danish, Dutch, English, Estonian, Finnish, French, German, Greek, Hebrew, Hungarian, Icelandic, Italian, Japanese, Korean, Latvian, Lithuanian, Maltese, Norwegian, Polish, Portuguese, Portuguese (Brazil), Romanian, Russian, Serbian, Slovak, Slovenian, Spanish, Swedish, Thai, Turkish, and Ukrainian.

CONTINUE ON iOS & ANDROID
Love Episode 1? Continue Episode 2+, import your own PDFs, EPUBs, and articles, save contextual flashcards, and listen with natural text-to-speech in the ContextCat mobile app:
• iOS App Store: https://apps.apple.com/app/id6737737343
• Google Play: https://play.google.com/store/apps/details?id=com.canerg.contextcat

BUILT FOR PRIVACY & SPEED
• Minimal permissions: requests ONLY "contextMenus" — never reads your tabs, browsing history, or webpage content.
• Zero third-party trackers, zero telemetry, zero remote scripts.
• Strict Manifest V3 Content Security Policy.
```

---

## Privacy Practices Tab (Chrome Web Store Dashboard)

### Single Purpose Description
```
Quickly select a target language from 39 supported languages and open free ContextCat graded short story Episode 1 pages in the browser, either from the toolbar popup or via a right-click context menu shortcut.
```

### Permission Justifications
- **`contextMenus`**: Required solely to add a single right-click menu item ("ContextCat: Open Free 39-Language Story Reader") that opens `https://contextcat.app/read` in a new tab when explicitly clicked by the user.
- **Host permissions:** None requested.
- **Remote code:** No remote code is used (`script-src 'self'; object-src 'self'; base-uri 'none';`).

### Data Usage Disclosures
- **Does this extension collect or transmit user data?** **No — Zero data collected.**
- All data types (Personally identifiable information, Health, Financial, Authentication, Personal communications, Location, Web history, User activity, Website content): **Unchecked (Not collected)**.
- **Certifications (all 3 checked):**
  - [x] I do not sell or transfer user data to third parties, outside of the approved use cases.
  - [x] I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
  - [x] I do not use or transfer user data to determine creditworthiness or for lending purposes.
- Note: The user's last picked language code (e.g. `es` or `da`) is stored strictly locally in the extension popup's browser `localStorage` and is never transmitted anywhere.

---

## Graphic Assets Checklist

| Asset | File | Dimensions |
|---|---|---|
| Store Icon | `extension/icons/icon-128.png` | `128 × 128` PNG |
| Screenshot 1 (Popup Overview) | `store-assets/screenshot-1-popup.png` | `1280 × 800` PNG |
| Screenshot 2 (Instant Language Filter) | `store-assets/screenshot-2-danish-filter.png` | `1280 × 800` PNG |
| Screenshot 3 (Graded Stories A1–C1 + EN Serial) | `store-assets/screenshot-3-stories.png` | `1280 × 800` PNG |
| Small Promo Tile (Marquee) | `store-assets/marquee-440x280.png` | `440 × 280` PNG |
| Upload Package | `dist/contextcat-chrome-extension-v1.0.0.zip` | Manifest V3 ZIP |
