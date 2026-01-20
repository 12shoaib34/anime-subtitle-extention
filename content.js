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
        text: text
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
        text: text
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

    return true;
  }

  injectCustomOverlay(parsedSubtitles) {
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

    // Position overlay relative to video
    const videoRect = this.videoElement.getBoundingClientRect();

    // Insert overlay after video element
    this.videoElement.parentElement.style.position = 'relative';
    this.videoElement.parentElement.appendChild(overlay);

    this.customOverlay = overlay;

    // Start syncing with video
    this.startSubtitleSync();

    console.log('[Subtitle Injector] Custom overlay created and synced');
    return true;
  }

  startSubtitleSync() {
    // Update subtitle on timeupdate event (more efficient)
    const updateSubtitle = () => {
      if (!this.videoElement || !this.customOverlay || !this.subtitleData) return;

      const currentTime = this.videoElement.currentTime;
      const currentSubtitle = this.findSubtitleAtTime(currentTime);

      if (currentSubtitle) {
        this.customOverlay.textContent = currentSubtitle.text;
        this.customOverlay.style.display = 'block';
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

  getVideoElement() {
    return this.videoElement;
  }

  hasVideo() {
    return !!this.videoElement;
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

// =============================================================================
// MESSAGE LISTENER
// =============================================================================

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Only handle modal toggle in top frame
  if (request.action === 'toggleModal' && isTopFrame) {
    toggleModal();
  }

  // Handle subtitle injection request in all frames
  if (request.action === 'injectSubtitles') {
    handleIframeInjection(request.vttContent, request.mode, request.parsedSubtitles)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }
});

// =============================================================================
// IFRAME INJECTION HANDLER
// =============================================================================

async function handleIframeInjection(vttContent, mode = 'track', parsedSubtitles = null) {
  // Initialize injector if not already done
  if (!injector) {
    injector = new SubtitleInjector();
  }

  try {
    // Try to find video in this frame
    await injector.detectVideoElement();

    if (injector.hasVideo()) {
      console.log('[Subtitle Injector] Video found in this frame, injecting...');
      console.log('[Subtitle Injector] Mode:', mode);

      if (mode === 'custom') {
        // Use custom overlay mode
        if (!parsedSubtitles) {
          return { success: false, error: 'No parsed subtitle data for custom mode' };
        }
        injector.injectCustomOverlay(parsedSubtitles);
      } else {
        // Use track-based mode (default)
        injector.injectTrackBasedSubtitles(vttContent);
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
      modal.style.display = modal.style.display === 'none' ? 'flex' : 'none';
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
            <li class="menu-item disabled" data-section="fonts">
              <span class="menu-icon">🔤</span>
              <span>Fonts</span>
              <span class="badge">Soon</span>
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
              <h4>Select Injection Mode</h4>
              <div class="mode-options">
                <label class="radio-option">
                  <input type="radio" name="mode" value="track" checked>
                  <div class="option-content">
                    <strong>Track-based Injection</strong>
                    <small>Recommended - Uses native video track</small>
                  </div>
                </label>
                <label class="radio-option">
                  <input type="radio" name="mode" value="custom">
                  <div class="option-content">
                    <strong>Custom Overlay</strong>
                    <small>Advanced - Custom styled overlay</small>
                  </div>
                </label>
              </div>
              <button class="inject-btn" id="injectBtn">Inject Subtitles</button>
            </div>

            <div class="status-message" id="statusMessage"></div>
          </div>

          <div class="content-section" id="fontsSection">
            <h3>Font Settings</h3>
            <p class="coming-soon">Coming Soon</p>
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
  fileInput.accept = '.srt,.vtt';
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

  console.log('[Subtitle Injector] Modal initialized successfully');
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
    const selectedMode = document.querySelector('input[name="mode"]:checked').value;

    let vttContent = currentFileContent;
    let parsedSubtitles = parser.getParsedData();

    // Convert SRT to VTT if needed (for track mode)
    if (parser.getFileType() === 'srt' && selectedMode === 'track') {
      showStatus('Converting SRT to VTT format...', 'info');
      vttContent = parser.convertSRTtoVTT(currentFileContent);
    }

    showStatus('Detecting video and injecting subtitles...', 'info');
    console.log('[Subtitle Injector] Selected mode:', selectedMode);

    // Broadcast to all frames via background script
    chrome.runtime.sendMessage(
      {
        action: 'broadcastToAllFrames',
        vttContent: vttContent,
        mode: selectedMode,
        parsedSubtitles: parsedSubtitles
      },
      (response) => {
        if (chrome.runtime.lastError) {
          console.error('[Subtitle Injector] Broadcast error:', chrome.runtime.lastError);
          showStatus('Error broadcasting to frames', 'error');
        } else if (response && response.success) {
          console.log('[Subtitle Injector] Broadcast to', response.frameCount, 'frames');
          const modeText = selectedMode === 'custom' ? 'Custom Overlay' : 'Track-based';
          showStatus(`Subtitles sent (${modeText} mode). Check video!`, 'success');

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
