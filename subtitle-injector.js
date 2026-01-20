// Subtitle Injector - Handles subtitle injection into video element

class SubtitleInjector {
  constructor() {
    this.videoElement = null;
    this.trackElement = null;
    this.observer = null;
  }

  // Detect video element on the page
  detectVideoElement() {
    // Try to find video element
    let video = document.querySelector('video');

    // If not found, use MutationObserver to wait for it
    if (!video) {
      return this.waitForVideo();
    }

    this.videoElement = video;
    return Promise.resolve(video);
  }

  // Wait for video element to appear (for SPAs)
  waitForVideo() {
    return new Promise((resolve, reject) => {
      // Check periodically
      let attempts = 0;
      const maxAttempts = 20; // 10 seconds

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

  // Inject subtitles using track element
  injectTrackBasedSubtitles(vttContent) {
    if (!this.videoElement) {
      throw new Error('No video element detected');
    }

    // Remove existing custom track if any
    if (this.trackElement) {
      this.trackElement.remove();
    }

    // Create blob URL for VTT content
    const blob = new Blob([vttContent], { type: 'text/vtt' });
    const url = URL.createObjectURL(blob);

    // Create track element
    const track = document.createElement('track');
    track.kind = 'subtitles';
    track.label = 'Custom Subtitles';
    track.srclang = 'ur'; // Roman Urdu
    track.src = url;
    track.default = true;

    // Add track to video
    this.videoElement.appendChild(track);
    this.trackElement = track;

    // Enable the track
    track.addEventListener('load', () => {
      track.track.mode = 'showing';
    });

    return true;
  }

  // Inject custom overlay subtitles (Coming Soon)
  injectCustomOverlay(parsedSubtitles) {
    throw new Error('Custom overlay mode is coming soon!');
  }

  // Remove injected subtitles
  removeSubtitles() {
    if (this.trackElement) {
      this.trackElement.remove();
      this.trackElement = null;
    }
  }

  // Get video element
  getVideoElement() {
    return this.videoElement;
  }

  // Check if video exists
  hasVideo() {
    return !!this.videoElement;
  }
}

// Export for use in other scripts
window.SubtitleInjector = SubtitleInjector;
