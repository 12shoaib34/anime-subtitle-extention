// Content Script - Roman Urdu Subtitle Injector
// All code in one file to avoid Chrome extension isolated world issues

// =============================================================================
// SUBTITLE PARSER CLASS
// =============================================================================

class SubtitleParser {
  constructor() {
    this.parsedData = null;
    this.fileType = null;
  }

  parseFile(fileContent, fileName) {
    const extension = fileName.split('.').pop().toLowerCase();

    if (extension === 'srt') {
      this.fileType = 'srt';
      return this.parseSRT(fileContent);
    } else if (extension === 'vtt') {
      this.fileType = 'vtt';
      return this.parseVTT(fileContent);
    } else {
      throw new Error('Unsupported file format. Please use .srt or .vtt files.');
    }
  }

  parseSRT(content) {
    const blocks = content.trim().split(/\n\s*\n/);
    const subtitles = [];

    for (const block of blocks) {
      const lines = block.split('\n');
      if (lines.length < 3) continue;

      const timestamp = lines[1];
      const [start, end] = timestamp.split(' --> ').map(t => t.trim());
      const text = lines.slice(2).join('\n');

      subtitles.push({
        start: this.parseTimestamp(start),
        end: this.parseTimestamp(end),
        text: this.stripHtmlTags(text)
      });
    }

    this.parsedData = subtitles;
    return subtitles;
  }

  parseVTT(content) {
    const cleanContent = content.replace(/^WEBVTT.*?\n\n/i, '');
    const blocks = cleanContent.trim().split(/\n\s*\n/);
    const subtitles = [];

    for (const block of blocks) {
      const lines = block.split('\n');
      if (lines.length < 2) continue;

      let timestampLine = null;
      let textStartIndex = 0;

      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('-->')) {
          timestampLine = lines[i];
          textStartIndex = i + 1;
          break;
        }
      }

      if (!timestampLine) continue;

      const [start, end] = timestampLine.split(' --> ').map(t => t.trim());
      const text = lines.slice(textStartIndex).join('\n');

      subtitles.push({
        start: this.parseTimestamp(start),
        end: this.parseTimestamp(end),
        text: this.stripHtmlTags(text)
      });
    }

    this.parsedData = subtitles;
    return subtitles;
  }

  parseTimestamp(timestamp) {
    timestamp = timestamp.replace(',', '.');
    const parts = timestamp.split(':');
    const hours = parseInt(parts[0]) || 0;
    const minutes = parseInt(parts[1]) || 0;
    const seconds = parseFloat(parts[2]) || 0;

    return hours * 3600 + minutes * 60 + seconds;
  }

  convertSRTtoVTT(srtContent) {
    let vttContent = 'WEBVTT\n\n';
    const blocks = srtContent.trim().split(/\n\s*\n/);

    for (const block of blocks) {
      const lines = block.split('\n');
      if (lines.length < 3) continue;

      const timestamp = lines[1].replace(/,/g, '.');
      vttContent += timestamp + '\n';
      vttContent += lines.slice(2).join('\n') + '\n\n';
    }

    return vttContent;
  }

  getParsedData() {
    return this.parsedData;
  }

  getFileType() {
    return this.fileType;
  }

  stripHtmlTags(text) {
    // Remove HTML tags like <i>, </i>, <b>, </b>, <u>, </u>, <font>, etc.
    // Also handle self-closing tags and tags with attributes
    return text.replace(/<[^>]*>/g, '');
  }
}

// =============================================================================
// SUBTITLE INJECTOR CLASS
// =============================================================================

class SubtitleInjector {
  constructor() {
    this.videoElement = null;
    this.trackElement = null;
    this.observer = null;
    this.customOverlay = null;
    this.subtitleData = null;
    this.updateInterval = null;
    this.settingsIcon = null;
    this.isSubtitleActive = false;
    this.currentMode = null;
  }

  detectVideoElement() {
    let video = document.querySelector('video');

    if (!video) {
      console.log('[Subtitle Injector] No video found in current frame, waiting...');
      return this.waitForVideo();
    }

    console.log('[Subtitle Injector] Video element detected!');
    console.log('[Subtitle Injector] Frame location:', window.location.href);
    console.log('[Subtitle Injector] Is top frame:', window === window.top);
    this.videoElement = video;
    return Promise.resolve(video);
  }

  waitForVideo() {
    return new Promise((resolve, reject) => {
      let attempts = 0;
      const maxAttempts = 20;

      const interval = setInterval(() => {
        const video = document.querySelector('video');

        if (video) {
          clearInterval(interval);
          this.videoElement = video;
          resolve(video);
        }

        attempts++;
        if (attempts >= maxAttempts) {
          clearInterval(interval);
          reject(new Error('Video element not found on page'));
        }
      }, 500);
    });
  }

  injectTrackBasedSubtitles(vttContent) {
    if (!this.videoElement) {
      throw new Error('No video element detected');
    }

    if (this.trackElement) {
      this.trackElement.remove();
    }

    const blob = new Blob([vttContent], { type: 'text/vtt' });
    const url = URL.createObjectURL(blob);

    const track = document.createElement('track');
    track.kind = 'subtitles';
    track.label = 'Custom Subtitles';
    track.srclang = 'ur';
    track.src = url;
    track.default = true;

    this.videoElement.appendChild(track);
    this.trackElement = track;

    track.addEventListener('load', () => {
      track.track.mode = 'showing';
    });

    this.isSubtitleActive = true;
    this.currentMode = 'track';

    // Create settings icon
    this.createSettingsIcon();

    return true;
  }

  injectCustomOverlay(parsedSubtitles, fontSize = 24) {
    if (!this.videoElement) {
      throw new Error('No video element detected');
    }

    // Remove existing overlay if any
    if (this.customOverlay) {
      this.customOverlay.remove();
      this.customOverlay = null;
    }

    // Clear existing interval
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }

    // Store subtitle data
    this.subtitleData = parsedSubtitles;

    // Create overlay container
    const overlay = document.createElement('div');
    overlay.id = 'custom-subtitle-overlay';
    overlay.className = 'custom-subtitle-overlay';
    overlay.style.fontSize = fontSize + 'px';

    // Ensure video parent has relative positioning (only if not already set)
    const parent = this.videoElement.parentElement;
    if (window.getComputedStyle(parent).position === 'static') {
      parent.style.position = 'relative';
    }

    // Insert overlay
    parent.appendChild(overlay);

    this.customOverlay = overlay;
    this.isSubtitleActive = true;
    this.currentMode = 'custom';

    // Create settings icon
    this.createSettingsIcon();

    // Start syncing with video
    this.startSubtitleSync();

    console.log('[Subtitle Injector] Custom overlay created and synced with font size:', fontSize);
    return true;
  }

  startSubtitleSync() {
    // Update subtitle on timeupdate event (more efficient)
    const updateSubtitle = () => {
      if (!this.videoElement || !this.customOverlay || !this.subtitleData) return;

      // Don't update if subtitles are hidden
      if (!this.isSubtitleActive) return;

      const currentTime = this.videoElement.currentTime;
      const currentSubtitle = this.findSubtitleAtTime(currentTime);

      if (currentSubtitle) {
        this.customOverlay.textContent = currentSubtitle.text;
        this.customOverlay.style.display = 'block';
        this.customOverlay.style.visibility = 'visible';
      } else {
        this.customOverlay.style.display = 'none';
      }
    };

    // Listen to timeupdate event
    this.videoElement.addEventListener('timeupdate', updateSubtitle);

    // Also update on seek
    this.videoElement.addEventListener('seeked', updateSubtitle);

    console.log('[Subtitle Injector] Subtitle sync started');
  }

  findSubtitleAtTime(time) {
    if (!this.subtitleData) return null;

    for (const subtitle of this.subtitleData) {
      if (time >= subtitle.start && time <= subtitle.end) {
        return subtitle;
      }
    }

    return null;
  }

  removeCustomOverlay() {
    if (this.customOverlay) {
      this.customOverlay.remove();
      this.customOverlay = null;
    }

    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }

    this.subtitleData = null;
  }

  createSettingsIcon() {
    // Remove existing icon if any
    if (this.settingsIcon) {
      this.settingsIcon.remove();
    }

    const icon = document.createElement('div');
    icon.id = 'subtitle-settings-icon';
    icon.className = 'subtitle-settings-icon';
    icon.innerHTML = '⚙️';
    icon.title = 'Subtitle Settings';

    // Add click handler (with touch support for mobile)
    const handleIconClick = (e) => {
      // Only stop propagation on the icon itself, not in capture phase
      e.stopPropagation();
      e.preventDefault();

      console.log('[Subtitle Injector] Settings icon clicked');
      console.log('[Subtitle Injector] Is top frame?', window === window.top);

      // Send message to open modal
      if (window === window.top) {
        console.log('[Subtitle Injector] Toggling modal directly (top frame)');
        toggleModal();
      } else {
        console.log('[Subtitle Injector] Sending toggleModal to background (iframe)');
        chrome.runtime.sendMessage({ action: 'toggleModal' }, (response) => {
          if (chrome.runtime.lastError) {
            console.error('[Subtitle Injector] Error:', chrome.runtime.lastError);
          } else {
            console.log('[Subtitle Injector] Modal toggle response:', response);
          }
        });
      }
    };

    // Use normal event phase (not capture) to avoid blocking video clicks
    icon.addEventListener('click', handleIconClick);
    icon.addEventListener('touchend', handleIconClick);

    // Insert into video parent
    this.videoElement.parentElement.appendChild(icon);
    this.settingsIcon = icon;

    console.log('[Subtitle Injector] Settings icon created in frame:', window.location.href);
  }

  hideSubtitles() {
    if (this.currentMode === 'custom' && this.customOverlay) {
      this.customOverlay.style.display = 'none';
      this.customOverlay.style.visibility = 'hidden';
    } else if (this.currentMode === 'track' && this.trackElement) {
      this.trackElement.track.mode = 'hidden';
    }
    this.isSubtitleActive = false;
    console.log('[Subtitle Injector] Subtitles hidden');
  }

  showSubtitles() {
    if (this.currentMode === 'custom' && this.customOverlay) {
      this.customOverlay.style.display = 'block';
      this.customOverlay.style.visibility = 'visible';
    } else if (this.currentMode === 'track' && this.trackElement) {
      this.trackElement.track.mode = 'showing';
    }
    this.isSubtitleActive = true;
    console.log('[Subtitle Injector] Subtitles shown');
  }

  removeSubtitles() {
    // Remove overlay
    if (this.customOverlay) {
      this.customOverlay.remove();
      this.customOverlay = null;
    }

    // Remove track
    if (this.trackElement) {
      this.trackElement.remove();
      this.trackElement = null;
    }

    // Remove settings icon
    if (this.settingsIcon) {
      this.settingsIcon.remove();
      this.settingsIcon = null;
    }

    // Clear data
    this.subtitleData = null;
    this.isSubtitleActive = false;
    this.currentMode = null;

    console.log('[Subtitle Injector] All subtitles removed');
  }

  getVideoElement() {
    return this.videoElement;
  }

  hasVideo() {
    return !!this.videoElement;
  }

  isActive() {
    return this.isSubtitleActive;
  }

  getMode() {
    return this.currentMode;
  }

  updateFontSize(fontSize) {
    if (this.currentMode === 'custom' && this.customOverlay) {
      this.customOverlay.style.fontSize = fontSize + 'px';
      console.log('[Subtitle Injector] Font size updated to:', fontSize);
      return true;
    } else if (this.currentMode === 'track') {
      // For track-based, we need to update CSS
      console.log('[Subtitle Injector] Track mode detected, CSS will be updated globally');
      return true;
    }
    return false;
  }
}

// =============================================================================
// FRAME DETECTION
// =============================================================================

const isTopFrame = window === window.top;

// =============================================================================
// MODAL STATE
// =============================================================================

let modalInjected = false;
let modalElement = null;
let parser = null;
let injector = null;
let currentFile = null;
let currentFileContent = null;
let isSubtitleActive = false; // Track subtitle state globally
let subtitleMode = null; // Track current mode
let currentFontSize = 24; // Default font size in pixels

// =============================================================================
// MESSAGE LISTENER
// =============================================================================

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  // Only handle modal toggle in top frame
  if (request.action === 'toggleModal' && isTopFrame) {
    console.log('[Subtitle Injector] Received toggleModal in top frame');
    toggleModal();
    sendResponse({ success: true });
    return true;
  }

  // Handle subtitle injection request in all frames
  if (request.action === 'injectSubtitles') {
    handleIframeInjection(request.vttContent, request.mode, request.parsedSubtitles, request.fontSize || 24)
      .then(result => {
        // If successful in iframe, notify top frame
        if (result.success && !isTopFrame) {
          chrome.runtime.sendMessage({
            action: 'subtitleActivated',
            mode: result.mode
          });
        }
        sendResponse(result);
      })
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }

  // Handle subtitle activation notification in top frame
  if (request.action === 'subtitleActivated' && isTopFrame) {
    console.log('[Subtitle Injector] Subtitle activated notification received');
    isSubtitleActive = true;
    subtitleMode = request.mode || 'custom';
    sendResponse({ success: true });
    return true;
  }

  // Handle subtitle controls actions from top frame to iframe
  if (request.action === 'hideSubtitles' && !isTopFrame) {
    console.log('[Subtitle Injector] Hide request received in iframe');
    if (injector && injector.isActive()) {
      injector.hideSubtitles();
      console.log('[Subtitle Injector] Subtitles hidden in iframe');
      sendResponse({ success: true });
    } else {
      console.log('[Subtitle Injector] No active injector in iframe');
      sendResponse({ success: false });
    }
    return true;
  }

  if (request.action === 'showSubtitles' && !isTopFrame) {
    console.log('[Subtitle Injector] Show request received in iframe');
    if (injector) {
      injector.showSubtitles();
      console.log('[Subtitle Injector] Subtitles shown in iframe');
      sendResponse({ success: true });
    } else {
      console.log('[Subtitle Injector] No injector in iframe');
      sendResponse({ success: false });
    }
    return true;
  }

  if (request.action === 'removeSubtitles' && !isTopFrame) {
    console.log('[Subtitle Injector] Remove request received in iframe');
    if (injector) {
      injector.removeSubtitles();
      console.log('[Subtitle Injector] Subtitles removed in iframe');
      sendResponse({ success: true });
    } else {
      console.log('[Subtitle Injector] No injector in iframe');
      sendResponse({ success: false });
    }
    return true;
  }

  // Handle font size update in all frames
  if (request.action === 'updateFontSize') {
    console.log('[Font Settings] Font size update request received:', request.fontSize);
    currentFontSize = request.fontSize;

    // Update injector if active
    if (injector && injector.isActive()) {
      injector.updateFontSize(currentFontSize);
    }

    // Apply ::cue style for track-based subtitles
    applyTrackFontSize();

    sendResponse({ success: true });
    return true;
  }
});

// =============================================================================
// IFRAME INJECTION HANDLER
// =============================================================================

async function handleIframeInjection(vttContent, mode = 'track', parsedSubtitles = null, fontSize = 24) {
  // Initialize injector if not already done
  if (!injector) {
    injector = new SubtitleInjector();
  }

  try {
    // Try to find video in this frame
    await injector.detectVideoElement();

    if (injector.hasVideo()) {
      console.log('[Subtitle Injector] Video found in this frame, injecting...');
      console.log('[Subtitle Injector] Mode:', mode, 'Font size:', fontSize);

      if (mode === 'custom') {
        // Use custom overlay mode
        if (!parsedSubtitles) {
          return { success: false, error: 'No parsed subtitle data for custom mode' };
        }
        injector.injectCustomOverlay(parsedSubtitles, fontSize);
      } else {
        // Use track-based mode (default)
        injector.injectTrackBasedSubtitles(vttContent);
        // Apply ::cue font size for track-based
        applyTrackFontSize();
      }

      return { success: true, frame: window.location.href, mode: mode };
    } else {
      return { success: false, error: 'No video in this frame' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// =============================================================================
// MODAL FUNCTIONS
// =============================================================================

function toggleModal() {
  if (!modalInjected) {
    injectModal();
  } else {
    const modal = document.getElementById('subtitle-injector-modal');
    if (modal) {
      const isHidden = modal.style.display === 'none';
      modal.style.display = isHidden ? 'flex' : 'none';

      // Update subtitle controls UI when opening modal
      if (isHidden) {
        console.log('[Subtitle Injector] Modal opening, updating UI');
        updateSubtitleControlsUI();
      }
    }
  }
}

function injectModal() {
  // Only inject modal in top frame
  if (!isTopFrame) {
    console.log('[Subtitle Injector] Skipping modal injection - not in top frame');
    return;
  }

  if (modalInjected) return;

  const modal = document.createElement('div');
  modal.id = 'subtitle-injector-modal';
  modal.className = 'subtitle-modal';

  modal.innerHTML = `
    <div class="modal-overlay"></div>
    <div class="modal-container">
      <div class="modal-header">
        <h2>Roman Urdu Subtitle Injector</h2>
        <button class="close-btn" id="closeModal">&times;</button>
      </div>

      <div class="modal-body">
        <div class="sidebar-menu">
          <ul>
            <li class="menu-item active" data-section="upload">
              <span class="menu-icon">📁</span>
              <span>Upload Subtitles</span>
            </li>
            <li class="menu-item" data-section="fonts">
              <span class="menu-icon">🔤</span>
              <span>Fonts</span>
            </li>
            <li class="menu-item disabled" data-section="settings">
              <span class="menu-icon">⚙️</span>
              <span>Settings</span>
              <span class="badge">Soon</span>
            </li>
            <li class="menu-item disabled" data-section="platforms">
              <span class="menu-icon">🎬</span>
              <span>Platforms</span>
              <span class="badge">Soon</span>
            </li>
          </ul>
        </div>

        <div class="content-area">
          <div class="content-section active" id="uploadSection">
            <h3>Upload Subtitle File</h3>
            <p class="section-description">Upload your .srt or .vtt subtitle file</p>

            <div class="upload-container">
              <button class="upload-btn" id="uploadBtn">
                Choose File
              </button>
              <p class="file-name" id="fileName">No file selected</p>
            </div>

            <div class="injection-mode" id="injectionMode" style="display: none;">
              <h4>Ready to Inject</h4>
              <p class="injection-desc">Subtitles will be displayed as custom overlay on video</p>
              <button class="inject-btn" id="injectBtn">Inject Subtitles</button>
            </div>

            <div class="subtitle-controls" id="subtitleControls" style="display: none;">
              <h4>Active Subtitles</h4>
              <div class="subtitle-info">
                <p><strong>File:</strong> <span id="activeFileName">-</span></p>
                <p><strong>Mode:</strong> <span id="activeMode">-</span></p>
                <p><strong>Status:</strong> <span style="color: #2ecc71;">Active ✓</span></p>
              </div>
              <p class="subtitle-note">Subtitles are currently active on the video.</p>
            </div>

            <div class="status-message" id="statusMessage"></div>
          </div>

          <div class="content-section" id="fontsSection">
            <h3>Font Settings</h3>
            <p class="section-description">Customize subtitle font size</p>

            <div class="font-controls">
              <div class="font-size-control">
                <label for="fontSizeInput">Font Size (px)</label>
                <div class="font-size-input-group">
                  <input type="number" id="fontSizeInput" min="12" max="72" value="24" step="2">
                  <div class="font-size-buttons">
                    <button class="font-size-btn" id="decreaseFontSize">-</button>
                    <button class="font-size-btn" id="increaseFontSize">+</button>
                  </div>
                </div>
                <p class="input-hint">Default: 24px (Range: 12-72px)</p>
              </div>

              <div class="preview-container">
                <h4>Preview</h4>
                <div class="subtitle-preview" id="subtitlePreview">
                  <p id="previewText">Roman Urdu Subtitle Preview</p>
                </div>
              </div>

              <button class="apply-font-btn" id="applyFontSize">Apply Font Size</button>
            </div>

            <div class="status-message" id="fontStatusMessage"></div>
          </div>

          <div class="content-section" id="settingsSection">
            <h3>Settings</h3>
            <p class="coming-soon">Coming Soon</p>
          </div>

          <div class="content-section" id="platformsSection">
            <h3>Platform Selection</h3>
            <p class="coming-soon">Coming Soon</p>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  modalElement = modal;
  modalInjected = true;

  initializeModal();
  modal.style.display = 'flex';
}

function initializeModal() {
  console.log('[Subtitle Injector] Initializing modal...');

  // Initialize classes
  parser = new SubtitleParser();
  injector = new SubtitleInjector();

  // Remove old file input if exists
  const oldFileInput = document.getElementById('subtitle-file-input-external');
  if (oldFileInput) {
    oldFileInput.remove();
    console.log('[Subtitle Injector] Removed old file input');
  }

  // Create file input outside modal (important for Chrome extension compatibility)
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.srt,.vtt,text/plain,text/vtt';
  fileInput.style.display = 'none';
  fileInput.id = 'subtitle-file-input-external';
  document.body.appendChild(fileInput);

  console.log('[Subtitle Injector] Created new external file input:', fileInput);

  // Get DOM elements
  const closeBtn = document.getElementById('closeModal');
  const uploadBtn = document.getElementById('uploadBtn');
  const injectBtn = document.getElementById('injectBtn');

  // Close modal
  closeBtn?.addEventListener('click', () => {
    const modal = document.getElementById('subtitle-injector-modal');
    modal.style.display = 'none';
  });

  // Close on overlay click
  document.querySelector('.modal-overlay')?.addEventListener('click', () => {
    const modal = document.getElementById('subtitle-injector-modal');
    modal.style.display = 'none';
  });

  // Upload button click
  uploadBtn?.addEventListener('click', () => {
    console.log('[Subtitle Injector] Upload button clicked');
    console.log('[Subtitle Injector] File input element:', fileInput);
    fileInput.click();
  });

  // File input change
  fileInput?.addEventListener('change', (e) => {
    console.log('[Subtitle Injector] File input change event fired');
    console.log('[Subtitle Injector] Files:', e.target.files);
    console.log('[Subtitle Injector] Number of files:', e.target.files.length);

    if (e.target.files.length > 0) {
      console.log('[Subtitle Injector] File selected:', e.target.files[0].name);
      handleFileUpload(e.target.files[0]);
    } else {
      console.log('[Subtitle Injector] No file selected');
    }
  });

  // Also add input event as backup
  fileInput?.addEventListener('input', (e) => {
    console.log('[Subtitle Injector] File input INPUT event fired');
    if (e.target.files.length > 0) {
      handleFileUpload(e.target.files[0]);
    }
  });

  // Inject button click
  injectBtn?.addEventListener('click', () => {
    console.log('[Subtitle Injector] Inject button clicked');
    handleSubtitleInjection();
  });

  // Menu navigation
  const menuItems = document.querySelectorAll('.menu-item');
  const contentSections = document.querySelectorAll('.content-section');

  menuItems.forEach(item => {
    item.addEventListener('click', () => {
      if (item.classList.contains('disabled')) {
        showStatus('This feature is coming soon!', 'info');
        return;
      }

      menuItems.forEach(m => m.classList.remove('active'));
      item.classList.add('active');

      const section = item.getAttribute('data-section');
      contentSections.forEach(s => s.classList.remove('active'));
      document.getElementById(section + 'Section').classList.add('active');
    });
  });

  // Font size controls
  const fontSizeInput = document.getElementById('fontSizeInput');
  const decreaseFontBtn = document.getElementById('decreaseFontSize');
  const increaseFontBtn = document.getElementById('increaseFontSize');
  const applyFontBtn = document.getElementById('applyFontSize');
  const previewText = document.getElementById('previewText');

  // Load saved font size from localStorage
  loadFontSize();
  updatePreview();

  // Font size input change
  fontSizeInput?.addEventListener('input', (e) => {
    const size = parseInt(e.target.value);
    if (size >= 12 && size <= 72) {
      currentFontSize = size;
      updatePreview();
    }
  });

  // Decrease font size button
  decreaseFontBtn?.addEventListener('click', () => {
    const currentValue = parseInt(fontSizeInput.value);
    const newValue = Math.max(12, currentValue - 2);
    fontSizeInput.value = newValue;
    currentFontSize = newValue;
    updatePreview();
  });

  // Increase font size button
  increaseFontBtn?.addEventListener('click', () => {
    const currentValue = parseInt(fontSizeInput.value);
    const newValue = Math.min(72, currentValue + 2);
    fontSizeInput.value = newValue;
    currentFontSize = newValue;
    updatePreview();
  });

  // Apply font size button
  applyFontBtn?.addEventListener('click', () => {
    applyFontSize();
  });

  console.log('[Subtitle Injector] Modal initialized successfully');

  // Update UI if subtitles are already active
  if (isSubtitleActive) {
    console.log('[Subtitle Injector] Subtitles already active, updating UI');
    updateSubtitleControlsUI();
  }
}

// =============================================================================
// FILE HANDLING
// =============================================================================

function handleFileUpload(file) {
  console.log('[Subtitle Injector] handleFileUpload called');
  console.log('[Subtitle Injector] File object:', file);

  if (!file) {
    console.log('[Subtitle Injector] No file provided to handleFileUpload');
    return;
  }

  console.log('[Subtitle Injector] Processing file:', file.name);

  const fileName = document.getElementById('fileName');
  const injectionMode = document.getElementById('injectionMode');

  if (!file.name.endsWith('.srt') && !file.name.endsWith('.vtt')) {
    showStatus('Please upload a .srt or .vtt file', 'error');
    return;
  }

  // Check if file is empty
  if (file.size === 0) {
    showStatus('Error: Selected file is empty (0 bytes)', 'error');
    console.error('[Subtitle Injector] Empty file selected');
    return;
  }

  fileName.textContent = file.name;
  currentFile = file;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      currentFileContent = e.target.result;
      console.log('[Subtitle Injector] File loaded, size:', currentFileContent.length);

      parser.parseFile(currentFileContent, file.name);
      console.log('[Subtitle Injector] File parsed successfully');

      injectionMode.style.display = 'block';
      showStatus('File loaded successfully! Select injection mode and click "Inject Subtitles"', 'success');
    } catch (error) {
      console.error('[Subtitle Injector] Parse error:', error);
      showStatus('Error parsing file: ' + error.message, 'error');
      injectionMode.style.display = 'none';
    }
  };

  reader.onerror = () => {
    showStatus('Error reading file', 'error');
  };

  reader.readAsText(file);
}

async function handleSubtitleInjection() {
  console.log('[Subtitle Injector] handleSubtitleInjection called');
  console.log('[Subtitle Injector] currentFile:', currentFile);
  console.log('[Subtitle Injector] currentFileContent length:', currentFileContent?.length);

  if (!currentFile || !currentFileContent) {
    showStatus('Please upload a subtitle file first', 'error');
    return;
  }

  console.log('[Subtitle Injector] Starting injection...');

  try {
    // Always use custom overlay mode
    const selectedMode = 'custom';

    let vttContent = currentFileContent;
    let parsedSubtitles = parser.getParsedData();

    showStatus('Detecting video and injecting subtitles...', 'info');
    console.log('[Subtitle Injector] Using Custom Overlay mode');

    // Broadcast to all frames via background script
    chrome.runtime.sendMessage(
      {
        action: 'broadcastToAllFrames',
        vttContent: vttContent,
        mode: selectedMode,
        parsedSubtitles: parsedSubtitles,
        fontSize: currentFontSize
      },
      (response) => {
        if (chrome.runtime.lastError) {
          console.error('[Subtitle Injector] Broadcast error:', chrome.runtime.lastError);
          showStatus('Error broadcasting to frames', 'error');
        } else if (response && response.success) {
          console.log('[Subtitle Injector] Broadcast to', response.frameCount, 'frames');
          showStatus('Subtitles injected successfully! Check video!', 'success');

          // Set subtitle active state
          isSubtitleActive = true;
          subtitleMode = selectedMode;

          // Update UI to show controls
          setTimeout(() => {
            updateSubtitleControlsUI();
          }, 500);

          setTimeout(() => {
            const modal = document.getElementById('subtitle-injector-modal');
            modal.style.display = 'none';
          }, 2000);
        }
      }
    );

  } catch (error) {
    console.error('[Subtitle Injector] Injection error:', error);
    showStatus('Error: ' + error.message, 'error');
  }
}

function showStatus(message, type) {
  const statusMessage = document.getElementById('statusMessage');
  statusMessage.textContent = message;
  statusMessage.className = 'status-message ' + type;
  console.log(`[Subtitle Injector] ${type.toUpperCase()}: ${message}`);
}

function updateSubtitleControlsUI() {
  const injectionMode = document.getElementById('injectionMode');
  const subtitleControls = document.getElementById('subtitleControls');

  console.log('[Subtitle Injector] Updating UI - isSubtitleActive:', isSubtitleActive, 'currentFile:', currentFile?.name);

  if (isSubtitleActive) {
    // Show controls, hide injection mode
    injectionMode.style.display = 'none';
    subtitleControls.style.display = 'block';

    // Update info
    document.getElementById('activeFileName').textContent = currentFile?.name || '-';
    document.getElementById('activeMode').textContent = 'Custom Overlay';
  } else {
    // Show injection mode if file is loaded
    if (currentFile && currentFileContent) {
      injectionMode.style.display = 'block';
      subtitleControls.style.display = 'none';
    } else {
      injectionMode.style.display = 'none';
      subtitleControls.style.display = 'none';
    }
  }
}

// =============================================================================
// FONT SIZE FUNCTIONS
// =============================================================================

function loadFontSize() {
  try {
    const savedSize = localStorage.getItem('subtitle-font-size');
    if (savedSize) {
      currentFontSize = parseInt(savedSize);
      const fontSizeInput = document.getElementById('fontSizeInput');
      if (fontSizeInput) {
        fontSizeInput.value = currentFontSize;
      }
      console.log('[Font Settings] Loaded font size from storage:', currentFontSize);
    }
  } catch (error) {
    console.error('[Font Settings] Error loading font size:', error);
  }
}

function saveFontSize() {
  try {
    localStorage.setItem('subtitle-font-size', currentFontSize.toString());
    console.log('[Font Settings] Saved font size to storage:', currentFontSize);
  } catch (error) {
    console.error('[Font Settings] Error saving font size:', error);
  }
}

function updatePreview() {
  const previewText = document.getElementById('previewText');
  if (previewText) {
    previewText.style.fontSize = currentFontSize + 'px';
  }
}

function applyFontSize() {
  console.log('[Font Settings] Applying font size:', currentFontSize);

  // Save to localStorage
  saveFontSize();

  // Apply to custom overlay if active
  const customOverlay = document.getElementById('custom-subtitle-overlay');
  if (customOverlay) {
    customOverlay.style.fontSize = currentFontSize + 'px';
    console.log('[Font Settings] Applied to custom overlay');
  }

  // Apply to track-based subtitles using CSS
  applyTrackFontSize();

  // Broadcast to all frames to update their subtitles
  chrome.runtime.sendMessage({
    action: 'applyFontSizeToFrames',
    fontSize: currentFontSize
  }, (response) => {
    if (chrome.runtime.lastError) {
      console.error('[Font Settings] Broadcast error:', chrome.runtime.lastError);
    } else {
      console.log('[Font Settings] Font size applied to all frames');
    }
  });

  showFontStatus('Font size applied successfully!', 'success');
}

function applyTrackFontSize() {
  // Remove existing style if present
  let styleElement = document.getElementById('subtitle-font-style');
  if (styleElement) {
    styleElement.remove();
  }

  // Create new style element for ::cue selector
  styleElement = document.createElement('style');
  styleElement.id = 'subtitle-font-style';
  styleElement.textContent = `
    video::cue {
      font-size: ${currentFontSize}px !important;
    }
  `;
  document.head.appendChild(styleElement);
  console.log('[Font Settings] Applied ::cue style for track-based subtitles');
}

function showFontStatus(message, type) {
  const statusMessage = document.getElementById('fontStatusMessage');
  if (statusMessage) {
    statusMessage.textContent = message;
    statusMessage.className = 'status-message ' + type;

    // Auto-hide after 3 seconds
    setTimeout(() => {
      statusMessage.className = 'status-message';
    }, 3000);
  }
  console.log(`[Font Settings] ${type.toUpperCase()}: ${message}`);
}
