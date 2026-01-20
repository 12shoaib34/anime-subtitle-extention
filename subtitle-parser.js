// Subtitle Parser - Handles SRT and VTT parsing

class SubtitleParser {
  constructor() {
    this.parsedData = null;
    this.fileType = null;
  }

  // Parse subtitle file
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

  // Parse SRT format
  parseSRT(content) {
    const blocks = content.trim().split(/\n\s*\n/);
    const subtitles = [];

    for (const block of blocks) {
      const lines = block.split('\n');

      if (lines.length < 3) continue;

      // Line 1: Index (skip)
      // Line 2: Timestamp
      const timestamp = lines[1];
      const [start, end] = timestamp.split(' --> ').map(t => t.trim());

      // Line 3+: Subtitle text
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

  // Parse VTT format
  parseVTT(content) {
    // Remove WEBVTT header
    const cleanContent = content.replace(/^WEBVTT.*?\n\n/i, '');

    // VTT has similar structure to SRT
    const blocks = cleanContent.trim().split(/\n\s*\n/);
    const subtitles = [];

    for (const block of blocks) {
      const lines = block.split('\n');

      if (lines.length < 2) continue;

      // Find timestamp line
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

  // Parse timestamp to seconds
  parseTimestamp(timestamp) {
    // Format: HH:MM:SS,mmm or HH:MM:SS.mmm
    timestamp = timestamp.replace(',', '.');

    const parts = timestamp.split(':');
    const hours = parseInt(parts[0]) || 0;
    const minutes = parseInt(parts[1]) || 0;
    const seconds = parseFloat(parts[2]) || 0;

    return hours * 3600 + minutes * 60 + seconds;
  }

  // Convert SRT to VTT format
  convertSRTtoVTT(srtContent) {
    let vttContent = 'WEBVTT\n\n';

    const blocks = srtContent.trim().split(/\n\s*\n/);

    for (const block of blocks) {
      const lines = block.split('\n');

      if (lines.length < 3) continue;

      // Convert timestamp format (comma to period)
      const timestamp = lines[1].replace(/,/g, '.');

      // Add to VTT
      vttContent += timestamp + '\n';
      vttContent += lines.slice(2).join('\n') + '\n\n';
    }

    return vttContent;
  }

  // Get parsed data
  getParsedData() {
    return this.parsedData;
  }

  // Get file type
  getFileType() {
    return this.fileType;
  }
}

// Export for use in other scripts
window.SubtitleParser = SubtitleParser;
