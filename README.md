# Roman Urdu Subtitle Injector

A Chrome extension for injecting custom Roman Urdu subtitles into anime streaming websites.

## Supported Websites

- 9anime.to
- AniWatch.to
- HIanime.to

## Features (Phase 1 - MVP)

- Manual subtitle file upload (.srt and .vtt formats)
- Track-based subtitle injection
- Clean, modern modal UI
- Automatic video element detection

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" in the top right corner
3. Click "Load unpacked"
4. Select this extension directory
5. The extension icon will appear in your toolbar

## Adding Extension Icons (Optional)

To add custom icons:

1. Create three PNG images:
   - `icons/icon16.png` (16x16px)
   - `icons/icon48.png` (48x48px)
   - `icons/icon128.png` (128x128px)

2. Or use placeholder images:
   ```bash
   # You can use any image editor to create simple icons
   # For testing, you can temporarily comment out the "icons" section in manifest.json
   ```

## Usage

1. Navigate to a supported anime streaming website
2. Start playing a video
3. Click the extension icon in your Chrome toolbar
4. A modal will open on the page
5. Click "Choose File" to upload your subtitle file (.srt or .vtt)
6. Select "Track-based Injection" (recommended)
7. Click "Inject Subtitles"
8. Your subtitles will appear on the video!

## File Structure

```
anime-subtitle-extention/
├── manifest.json           # Extension configuration
├── background.js          # Service worker
├── content.js             # Content script (modal injection)
├── modal.html             # Modal structure (not used, injected via JS)
├── modal.css              # Modal styling
├── modal.js               # Modal controller
├── subtitle-parser.js     # SRT/VTT parser
├── subtitle-injector.js   # Subtitle injection logic
├── icons/                 # Extension icons
└── README.md             # This file
```

## How It Works

1. **Extension Icon Click**: When you click the extension icon, `background.js` sends a message to the content script
2. **Modal Injection**: `content.js` injects a custom modal into the webpage
3. **File Upload**: User uploads a subtitle file
4. **Parsing**: `subtitle-parser.js` parses the SRT/VTT file
5. **Conversion**: If needed, SRT is converted to VTT format
6. **Injection**: `subtitle-injector.js` creates a track element and adds it to the video
7. **Display**: Subtitles appear on the video!

## Current Limitations

- Only track-based injection is available
- Custom overlay mode is coming soon
- Platform-specific video detection coming soon
- No subtitle offset controls yet

## Future Features

### Phase 2
- Platform-specific video detection
- Subtitle offset controls
- Better error handling
- Multiple video element support

### Phase 3
- AI-based Roman Urdu translation
- Subtitle caching
- Smart track vs overlay fallback

## Troubleshooting

**Modal doesn't open:**
- Make sure you're on a supported website
- Check the browser console for errors

**Video not detected:**
- Wait for the video to load completely
- Try clicking the extension icon again

**Subtitles not showing:**
- Make sure your subtitle file is valid
- Check that the video has loaded
- Try refreshing the page and uploading again

## Development

This is a personal project for learning and personal use only.

### Technologies Used
- Vanilla JavaScript (no frameworks)
- Chrome Extension Manifest V3
- HTML5 Video API
- FileReader API
- Blob URLs

## License

Personal use only. Not for distribution.
