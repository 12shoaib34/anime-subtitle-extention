# Extension Pack Karne Ka Complete Guide

## Method 1: ZIP File Banana (Recommended for Kiwi Browser)

### Step 1: Terminal se ZIP banana

```bash
cd /home/shoaibraza/Desktop/Others/
zip -r anime-subtitle-extension.zip anime-subtitle-extention/ -x "*.git*" "node_modules/*" "*.md"
```

### Step 2: ZIP ko Phone par Transfer karo

**Option A: Google Drive**
```bash
# Google Drive folder me copy karo
cp anime-subtitle-extension.zip ~/Google\ Drive/
```

**Option B: ADB (USB Cable)**
```bash
adb push anime-subtitle-extension.zip /sdcard/Download/
```

**Option C: Email/WhatsApp**
- ZIP file ko khud ko email karo
- Ya WhatsApp par send karo

### Step 3: Phone par Extract karo
1. **ZArchiver** ya **RAR** app download karo
2. Download folder me ZIP file kholo
3. Extract karo kisi folder me (e.g., `/sdcard/Extensions/anime-subtitle/`)

### Step 4: Kiwi Browser me Load karo
1. Kiwi Browser open karo
2. Address bar me type: `chrome://extensions`
3. **Developer mode** ON karo (top right toggle)
4. **Load unpacked** button click karo
5. Extracted folder select karo
6. Done! ✅

---

## Method 2: Direct Folder Transfer (Advanced)

### Step 1: Folder ko Phone par Copy
```bash
# ADB se direct folder push karo
adb push /home/shoaibraza/Desktop/Others/anime-subtitle-extention /sdcard/Extensions/anime-subtitle/
```

### Step 2: Kiwi me Load karo
- Same steps as Method 1, Step 4

---

## Method 3: Packed .CRX File (Production-Ready)

**Note:** Yeh method signing ke liye Chrome Web Store account chahiye

```bash
# Chrome se pack karo (Desktop)
1. Chrome me chrome://extensions kholo
2. Developer mode ON karo
3. "Pack extension" button click karo
4. Extension root directory select karo
5. .crx file ban jayega
```

---

## Quick Install Script

Yeh script automatically ZIP bana ke phone par push karega:

```bash
#!/bin/bash

# Extension folder
EXT_DIR="/home/shoaibraza/Desktop/Others/anime-subtitle-extention"
ZIP_NAME="anime-subtitle-extension.zip"

# ZIP banana
echo "Creating ZIP file..."
cd $(dirname $EXT_DIR)
zip -r $ZIP_NAME $(basename $EXT_DIR) \
  -x "*.git*" \
  -x "*.md" \
  -x "node_modules/*" \
  -x "*.sh"

# Phone par push karna (ADB required)
echo "Pushing to phone..."
adb push $ZIP_NAME /sdcard/Download/

echo "Done! Check /sdcard/Download/$ZIP_NAME on your phone"
```

Save as `pack-and-push.sh` and run:
```bash
chmod +x pack-and-push.sh
./pack-and-push.sh
```

---

## Testing Checklist

Mobile par test karte waqt check karo:

### ✅ Basic Functionality
- [ ] Extension load hota hai without errors
- [ ] Modal open hota hai (Extension menu se)
- [ ] File upload kaam karta hai
- [ ] Subtitle inject hoti hai
- [ ] Settings icon (⚙️) dikhta hai video par
- [ ] Touch events kaam karti hain

### ✅ UI/UX
- [ ] Modal mobile screen par fit hota hai
- [ ] Buttons clickable hain (proper size)
- [ ] Text readable hai
- [ ] Scrolling smooth hai

### ✅ Performance
- [ ] Subtitle sync proper hai
- [ ] No lag during playback
- [ ] File loading fast hai

### ✅ Compatibility
- [ ] hianime.to par kaam karta hai
- [ ] 9anime.to par kaam karta hai
- [ ] Iframe detection kaam karti hai

---

## Troubleshooting Mobile

### Problem: "Failed to load extension"
**Fix:**
- Developer mode ON hai check karo
- Folder permissions dekho
- Manifest.json valid hai confirm karo

### Problem: "This extension is not from Chrome Web Store"
**Fix:**
- Ignore karo, "Load anyway" click karo
- Normal hai developer mode me

### Problem: File upload nahi ho raha
**Fix:**
- Storage permission check karo Android settings me
- File size check karo (too large?)

### Problem: Subtitles nahi dikh rahe
**Fix:**
- Console logs check karo (chrome://inspect)
- Video element detect hua hai confirm karo
- 5-10 seconds wait karo

---

## Files to Include in ZIP

**Must Include:**
- ✅ manifest.json
- ✅ content.js
- ✅ background.js
- ✅ modal.css
- ✅ icons/ folder (if any)

**Optional (Exclude karo):**
- ❌ .git/
- ❌ node_modules/
- ❌ *.md files (README, etc.)
- ❌ .vscode/
- ❌ *.sh scripts

---

## One-Line Command (Fastest)

```bash
cd /home/shoaibraza/Desktop/Others && zip -r anime-subtitle-extension.zip anime-subtitle-extention -x "*.git*" "*.md" && adb push anime-subtitle-extension.zip /sdcard/Download/ && echo "✅ Done! Extract on phone and load in Kiwi Browser"
```

---

## Next Steps After Installation

1. Open hianime.to on Kiwi Browser
2. Play any episode
3. Kiwi menu (⋮) → Extensions → Roman Urdu Subtitle Injector
4. Modal open hoga
5. Subtitle file upload karo
6. Inject button click karo
7. Enjoy! 🎉

---

**Questions?** GitHub issue create karo!
