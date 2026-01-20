// Modal Controller - Handles all modal interactions

(function() {
  'use strict';

  // Load dependencies
  const loadScript = (src) => {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = chrome.runtime.getURL(src);
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  };

  // Load required modules
  Promise.all([
    loadScript('subtitle-parser.js'),
    loadScript('subtitle-injector.js')
  ]).then(() => {
    initializeModal();
  });

  // State
  let parser = null;
  let injector = null;
  let currentFile = null;
  let currentFileContent = null;

  function initializeModal() {
    // Initialize modules
    parser = new window.SubtitleParser();
    injector = new window.SubtitleInjector();

    // Get DOM elements
    const closeBtn = document.getElementById('closeModal');
    const uploadBtn = document.getElementById('uploadBtn');
    const fileInput = document.getElementById('subtitleFileInput');
    const injectBtn = document.getElementById('injectBtn');
    const statusMessage = document.getElementById('statusMessage');

    // Menu items
    const menuItems = document.querySelectorAll('.menu-item');
    const contentSections = document.querySelectorAll('.content-section');

    // Event Listeners

    // Close modal
    closeBtn.addEventListener('click', () => {
      const modal = document.getElementById('subtitle-injector-modal');
      modal.style.display = 'none';
    });

    // Close on overlay click
    document.querySelector('.modal-overlay').addEventListener('click', () => {
      const modal = document.getElementById('subtitle-injector-modal');
      modal.style.display = 'none';
    });

    // Upload button click
    uploadBtn.addEventListener('click', () => {
      fileInput.click();
    });

    // File input change
    fileInput.addEventListener('change', (e) => {
      handleFileUpload(e.target.files[0]);
    });

    // Inject button click
    injectBtn.addEventListener('click', () => {
      handleSubtitleInjection();
    });

    // Menu navigation
    menuItems.forEach(item => {
      item.addEventListener('click', () => {
        if (item.classList.contains('disabled')) {
          showStatus('This feature is coming soon!', 'info');
          return;
        }

        // Update active menu item
        menuItems.forEach(m => m.classList.remove('active'));
        item.classList.add('active');

        // Show corresponding content section
        const section = item.getAttribute('data-section');
        contentSections.forEach(s => s.classList.remove('active'));
        document.getElementById(section + 'Section').classList.add('active');
      });
    });

    // Radio button change
    const radioButtons = document.querySelectorAll('input[name="mode"]');
    radioButtons.forEach(radio => {
      radio.addEventListener('change', (e) => {
        if (e.target.value === 'custom') {
          showStatus('Custom overlay mode is coming soon!', 'info');
          // Reset to track mode
          document.querySelector('input[value="track"]').checked = true;
        }
      });
    });
  }

  // Handle file upload
  function handleFileUpload(file) {
    if (!file) return;

    const fileName = document.getElementById('fileName');
    const injectionMode = document.getElementById('injectionMode');

    // Validate file type
    if (!file.name.endsWith('.srt') && !file.name.endsWith('.vtt')) {
      showStatus('Please upload a .srt or .vtt file', 'error');
      return;
    }

    // Update UI
    fileName.textContent = file.name;
    currentFile = file;

    // Read file
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        currentFileContent = e.target.result;

        // Parse file
        parser.parseFile(currentFileContent, file.name);

        // Show injection mode options
        injectionMode.style.display = 'block';

        showStatus('File loaded successfully! Select injection mode and click "Inject Subtitles"', 'success');
      } catch (error) {
        showStatus('Error parsing file: ' + error.message, 'error');
        injectionMode.style.display = 'none';
      }
    };

    reader.onerror = () => {
      showStatus('Error reading file', 'error');
    };

    reader.readAsText(file);
  }

  // Handle subtitle injection
  async function handleSubtitleInjection() {
    if (!currentFile || !currentFileContent) {
      showStatus('Please upload a subtitle file first', 'error');
      return;
    }

    try {
      // Get selected mode
      const selectedMode = document.querySelector('input[name="mode"]:checked').value;

      if (selectedMode === 'custom') {
        showStatus('Custom overlay mode is coming soon!', 'info');
        return;
      }

      // Detect video element
      showStatus('Detecting video element...', 'info');

      await injector.detectVideoElement();

      if (!injector.hasVideo()) {
        showStatus('No video element found on this page', 'error');
        return;
      }

      // Convert to VTT if needed
      let vttContent = currentFileContent;

      if (parser.getFileType() === 'srt') {
        showStatus('Converting SRT to VTT format...', 'info');
        vttContent = parser.convertSRTtoVTT(currentFileContent);
      }

      // Inject subtitles
      showStatus('Injecting subtitles...', 'info');

      injector.injectTrackBasedSubtitles(vttContent);

      showStatus('Subtitles injected successfully!', 'success');

      // Close modal after 2 seconds
      setTimeout(() => {
        const modal = document.getElementById('subtitle-injector-modal');
        modal.style.display = 'none';
      }, 2000);

    } catch (error) {
      showStatus('Error injecting subtitles: ' + error.message, 'error');
    }
  }

  // Show status message
  function showStatus(message, type) {
    const statusMessage = document.getElementById('statusMessage');
    statusMessage.textContent = message;
    statusMessage.className = 'status-message ' + type;
  }
})();
