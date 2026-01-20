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
            parsedSubtitles: request.parsedSubtitles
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
