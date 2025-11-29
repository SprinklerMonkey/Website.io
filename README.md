# YouTube Downloader

A modern web application for downloading YouTube videos and audio in MP3 or MP4 format.

## Features

- 🎥 Download YouTube videos in MP4 format
- 🎵 Download YouTube audio in MP3 format
- 🎨 Modern, professional UI
- ⚡ Fast and efficient downloads
- 📱 Responsive design

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v14 or higher) - [Download](https://nodejs.org/)
- **Python 3** (for yt-dlp) - [Download](https://www.python.org/downloads/)
- **FFmpeg** - Required for audio conversion
  - **Windows**: Download from [ffmpeg.org](https://ffmpeg.org/download.html) and add to PATH
  - **Mac**: `brew install ffmpeg`
  - **Linux**: `sudo apt-get install ffmpeg` or `sudo yum install ffmpeg`

### Installing yt-dlp (Recommended)

**Option 1: Using yt-dlp (More Reliable)**
```bash
# Install yt-dlp
pip install yt-dlp
# or
pip3 install yt-dlp
```

**Option 2: Using ytdl-core (Simpler, but may have limitations)**
- No additional installation needed, uses npm package

## Installation

1. **Install Node.js dependencies:**
   ```bash
   npm install
   ```

2. **Verify FFmpeg installation:**
   ```bash
   ffmpeg -version
   ```
   If this command doesn't work, make sure FFmpeg is installed and added to your system PATH.

## Running the Application

### Option 1: Using yt-dlp (Recommended - More Reliable)

1. **Install yt-dlp:**
   ```bash
   pip install yt-dlp
   ```

2. **Start the server with yt-dlp:**
   ```bash
   node server-ytdlp.js
   ```

### Option 2: Using ytdl-core (Simpler Setup)

1. **Start the backend server:**
   ```bash
   npm start
   ```
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

   This uses `server.js` which relies on the `ytdl-core` npm package.

2. **Open your browser:**
   Navigate to `http://localhost:3000`

3. **Use the application:**
   - Paste a YouTube URL
   - Select MP3 or MP4 format
   - Click "Download Now"
   - Wait for processing
   - Click "Download" to save the file

## API Endpoints

### POST `/api/video-info`
Get video information without downloading.

**Request:**
```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID"
}
```

**Response:**
```json
{
  "title": "Video Title",
  "duration": "3:45",
  "thumbnail": "https://...",
  "videoId": "VIDEO_ID",
  "author": "Channel Name"
}
```

### POST `/api/download`
Download video or audio file.

**Request:**
```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "format": "mp3" // or "mp4"
}
```

**Response:**
Returns the file as a download.

## Project Structure

```
.
├── index.html          # Frontend HTML
├── styles.css          # Frontend styles
├── script.js           # Frontend JavaScript
├── server.js           # Backend server
├── package.json        # Node.js dependencies
├── downloads/          # Temporary download files (auto-created)
└── README.md           # This file
```

## Configuration

### Change Backend Port

Edit `server.js`:
```javascript
const PORT = process.env.PORT || 3000; // Change 3000 to your preferred port
```

### Change API URL (Frontend)

Edit `script.js`:
```javascript
const API_BASE_URL = 'http://localhost:3000/api'; // Change if backend is on different port/domain
```

## Troubleshooting

### "FFmpeg not found" error
- Make sure FFmpeg is installed
- Verify it's in your system PATH
- Restart your terminal/command prompt after installation

### "Download failed" error
- Check that the YouTube URL is valid
- Ensure the video is not age-restricted or private
- Check server console for detailed error messages

### Port already in use
- Change the PORT in `server.js`
- Or kill the process using the port:
  - Windows: `netstat -ano | findstr :3000` then `taskkill /PID <PID> /F`
  - Mac/Linux: `lsof -ti:3000 | xargs kill`

## Notes

- Downloaded files are temporarily stored in the `downloads/` folder
- Files are automatically cleaned up after 30 minutes
- The application respects YouTube's terms of service
- Only use for downloading content you have permission to download

## License

MIT License - Feel free to use this project for personal or commercial purposes.

## Support

If you encounter any issues:
1. Check the troubleshooting section
2. Verify all prerequisites are installed
3. Check the server console for error messages
4. Ensure your internet connection is stable
