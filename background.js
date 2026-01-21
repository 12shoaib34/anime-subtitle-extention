// Background Service Worker for Roman Urdu Subtitle Injector

// Listen for extension icon clicks
chrome.action.onClicked.addListener((tab) => {
  // Send message to content script to toggle modal
  // Note: For testing, this works on all websites
  // In production, you can uncomment the isSupportedWebsite check
  chrome.tabs.sendMessage(tab.id, { action: 'toggleModal' });
});

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Handle toggleModal from iframe - forward to top frame
  if (request.action === 'toggleModal') {
    const tabId = sender.tab.id;
    console.log('[Background] Forwarding toggleModal to top frame');

    // Send to top frame (frameId: 0)
    chrome.tabs.sendMessage(
      tabId,
      { action: 'toggleModal' },
      { frameId: 0 },
      (response) => {
        if (chrome.runtime.lastError) {
          console.error('[Background] Error sending to top frame:', chrome.runtime.lastError.message);
          sendResponse({ success: false });
        } else {
          console.log('[Background] Modal toggle sent to top frame');
          sendResponse({ success: true });
        }
      }
    );

    return true; // Keep channel open for async response
  }

  // Broadcast control actions (hide/show/remove) to all frames
  if (request.action === 'broadcastControlToFrames') {
    const tabId = sender.tab.id;
    const controlAction = request.controlAction;

    console.log('[Background] Broadcasting control action:', controlAction);

    chrome.webNavigation.getAllFrames({ tabId: tabId }, (frames) => {
      if (chrome.runtime.lastError) {
        console.error('[Background] Error getting frames:', chrome.runtime.lastError);
        sendResponse({ success: false });
        return;
      }

      frames.forEach(frame => {
        chrome.tabs.sendMessage(
          tabId,
          { action: controlAction },
          { frameId: frame.frameId },
          (response) => {
            if (!chrome.runtime.lastError && response && response.success) {
              console.log('[Background] Control action', controlAction, 'executed in frame:', frame.frameId);
            }
          }
        );
      });

      sendResponse({ success: true });
    });

    return true;
  }

  if (request.action === 'broadcastToAllFrames') {
    // Broadcast subtitle injection to all frames
    const tabId = sender.tab.id;

    // Get all frames in the tab
    chrome.webNavigation.getAllFrames({ tabId: tabId }, (frames) => {
      if (chrome.runtime.lastError) {
        console.error('[Background] Error getting frames:', chrome.runtime.lastError);
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
        return;
      }

      console.log('[Background] Broadcasting to', frames.length, 'frames');

      frames.forEach(frame => {
        chrome.tabs.sendMessage(
          tabId,
          {
            action: 'injectSubtitles',
            vttContent: request.vttContent,
            mode: request.mode,
            parsedSubtitles: request.parsedSubtitles,
            fontSize: request.fontSize || 24
          },
          { frameId: frame.frameId },
          (response) => {
            if (chrome.runtime.lastError) {
              // Ignore errors for frames that don't have content script
              console.log('[Background] Frame', frame.frameId, 'error:', chrome.runtime.lastError.message);
            } else if (response && response.success) {
              console.log('[Background] Successfully injected in frame:', frame.frameId, response.frame, 'Mode:', response.mode);
            }
          }
        );
      });

      sendResponse({ success: true, frameCount: frames.length });
    });

    return true; // Keep channel open for async response
  }

  // Broadcast font size update to all frames
  if (request.action === 'applyFontSizeToFrames') {
    const tabId = sender.tab.id;
    const fontSize = request.fontSize;

    console.log('[Background] Broadcasting font size update:', fontSize);

    chrome.webNavigation.getAllFrames({ tabId: tabId }, (frames) => {
      if (chrome.runtime.lastError) {
        console.error('[Background] Error getting frames:', chrome.runtime.lastError);
        sendResponse({ success: false });
        return;
      }

      frames.forEach(frame => {
        chrome.tabs.sendMessage(
          tabId,
          {
            action: 'updateFontSize',
            fontSize: fontSize
          },
          { frameId: frame.frameId },
          (response) => {
            if (!chrome.runtime.lastError && response && response.success) {
              console.log('[Background] Font size updated in frame:', frame.frameId);
            }
          }
        );
      });

      sendResponse({ success: true, frameCount: frames.length });
    });

    return true;
  }
});

// Check if URL is a supported website
function isSupportedWebsite(url) {
  const supportedDomains = [
    '9anime.to',
    'aniwatch.to',
    'hianime.to'
  ];

  return supportedDomains.some(domain => url.includes(domain));
}
