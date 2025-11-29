# Quick Setup Guide

## Step-by-Step Installation

### 1. Install Node.js
- Download from [nodejs.org](https://nodejs.org/)
- Install and verify: `node --version`

### 2. Install Python (for yt-dlp)
- Download from [python.org](https://www.python.org/downloads/)
- During installation, check "Add Python to PATH"
- Verify: `python --version` or `python3 --version`

### 3. Install FFmpeg

**Windows:**
1. Download from [ffmpeg.org](https://ffmpeg.org/download.html)
2. Extract to a folder (e.g., `C:\ffmpeg`)
3. Add to PATH:
   - Right-click "This PC" → Properties
   - Advanced System Settings → Environment Variables
   - Edit "Path" → Add `C:\ffmpeg\bin`
4. Verify: Open new terminal and run `ffmpeg -version`

**Mac:**
```bash
brew install ffmpeg
```

**Linux:**
```bash
sudo apt-get update
sudo apt-get install ffmpeg
# or
sudo yum install ffmpeg
```

### 4. Install Project Dependencies

```bash
npm install
```

### 5. Install yt-dlp (Recommended)

```bash
pip install yt-dlp
# or
pip3 install yt-dlp
```

Verify installation:
```bash
yt-dlp --version
```

### 6. Start the Server

**Option A: Using yt-dlp (Recommended)**
```bash
npm run start:ytdlp
```

**Option B: Using ytdl-core**
```bash
npm start
```

### 7. Open in Browser

Navigate to: `http://localhost:3000`

## Troubleshooting

### "yt-dlp not found"
- Make sure Python is installed and in PATH
- Try: `python -m pip install yt-dlp`
- Or: `python3 -m pip install yt-dlp`

### "FFmpeg not found"
- Verify FFmpeg is installed: `ffmpeg -version`
- Make sure it's added to system PATH
- Restart terminal/command prompt after installation

### "Port 3000 already in use"
- Change port in `server.js` or `server-ytdlp.js`
- Or stop the process using port 3000

### "Cannot find module"
- Run `npm install` again
- Delete `node_modules` folder and `package-lock.json`
- Run `npm install` again

## Testing the Setup

1. Start the server
2. Open `http://localhost:3000`
3. Paste a YouTube URL (e.g., `https://www.youtube.com/watch?v=dQw4w9WgXcQ`)
4. Select format (MP3 or MP4)
5. Click "Download Now"
6. Wait for processing
7. Click "Download" to save the file

If everything works, you're all set! 🎉

