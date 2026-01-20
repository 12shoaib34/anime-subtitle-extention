# Roman Urdu Subtitle Injector – Chrome Extension (Personal Project)

## Project Overview

This is a **personal Chrome extension** built for anime streaming websites such as **9anime, AniWatch, and HIanime**.

The purpose of this extension is to allow the user to:

- Upload a subtitle file manually (SRT / VTT)
- Inject and render subtitles directly on top of the anime video
- Control all functionality through a **custom modal UI injected into the website**

This project is for **personal use only**.

---

## Current Phase (Phase 1 – MVP)

### What is included in this phase

- No AI translation
- No automatic subtitle fetching
- Manual subtitle file upload
- Subtitle injection into video
- Custom modal UI inside the website
- Clean and extendable code structure

---

## Core UX Concept (Important)

### Extension Click Behavior

When the user clicks the **Chrome extension icon**:

- A **custom modal** should open **inside the current website**
- No separate popup window
- All controls live inside this injected modal

---

## Modal UI Structure

### Layout

- Modal centered on the screen
- Left side: **Vertical side menu**
- Right side: **Main content area**

### Side Menu Items

1. **Upload Subtitles** (Active)
2. **Fonts** (Coming Soon)
3. **Settings** (Coming Soon)
4. **Platforms** (Coming Soon)

Only **Upload Subtitles** is functional in Phase 1.

---

## Upload Subtitles Section (Phase 1)

### Features

- File input for `.srt` and `.vtt`
- Read file using FileReader API
- Parse subtitle content into structured timing data

---

## Subtitle Injection Mode Selection

When a subtitle file is uploaded, ask the user to select one option:

### Option 1: Inject into Video (Track-based)

- Dynamically append a `<track>` element to the detected `<video>`
- Convert subtitles to WebVTT if required
- Enable the track using `track.mode = "showing"`
- This is the **default and recommended approach**

### Option 2: Custom Subtitle Element

- Custom subtitle overlay synced with video time
- For now, selecting this option should display:
  **"Coming Soon"**

---

## Video Element Detection

- Detect HTML5 `<video>` element dynamically from the DOM
- Handle SPA navigation and delayed video loading
- Use MutationObserver if necessary

### Current Behavior

- Automatically select the first detected `<video>` element

### Future Behavior (Coming Soon)

- Platform-specific hardcoded selectors
- Manual override if multiple video elements exist

---

## Platform Selection (Coming Soon)

Provide a dropdown with:

- HIanime
- AniWatch
- 9anime

Current behavior:

- UI only
- Selecting any platform shows **"Coming Soon"**

Purpose:

- In the future, platform selection will determine which video selector or class name to use when multiple videos exist on the page

---

## What is Explicitly Out of Scope (For Now)

- AI translation
- OpenSubtitles API integration
- Backend or server
- Public Chrome Web Store release

---

## Technical Constraints

- No backend required
- Everything runs in the browser via content scripts
- All state can be stored locally
- Must support adding new features without breaking existing logic

---

## Future Roadmap (High Level)

### Phase 2

- Platform-specific video detection
- Subtitle offset controls
- Better error handling

### Phase 3

- AI-based Roman Urdu translation
- Subtitle caching
- Track vs overlay intelligent fallback

---

## Development Philosophy

- Start with the simplest working version
- Prefer native browser features like `<track>`
- Build UI first, logic second
- Treat this like a real product even though it is personal

---

## Final Goal

A powerful personal Chrome extension that allows seamless subtitle injection and later evolves into an intelligent anime subtitle system.
