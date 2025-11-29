const express = require('express');
const cors = require('cors');
const fs = require('fs-extra');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.')); // Serve static files from root directory

// Create downloads directory if it doesn't exist
const downloadsDir = path.join(__dirname, 'downloads');
fs.ensureDirSync(downloadsDir);

// Check if yt-dlp is installed
async function checkYtDlp() {
    try {
        await execAsync('yt-dlp --version');
        return true;
    } catch (error) {
        console.error('yt-dlp not found. Please install yt-dlp:');
        console.error('Windows: pip install yt-dlp');
        console.error('Mac/Linux: pip3 install yt-dlp');
        return false;
    }
}

// Clean up old files function
async function cleanupOldFiles() {
    try {
        const files = await fs.readdir(downloadsDir);
        const now = Date.now();
        const maxAge = 30 * 60 * 1000; // 30 minutes

        for (const file of files) {
            const filePath = path.join(downloadsDir, file);
            const stats = await fs.stat(filePath);
            if (now - stats.mtime.getTime() > maxAge) {
                await fs.remove(filePath);
                console.log(`Cleaned up old file: ${file}`);
            }
        }
    } catch (error) {
        console.error('Error cleaning up files:', error);
    }
}

// Run cleanup every 10 minutes
setInterval(cleanupOldFiles, 10 * 60 * 1000);

// API Routes

// Get video info
app.post('/api/video-info', async (req, res) => {
    try {
        const { url } = req.body;

        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }

        // Use yt-dlp to get video info
        const command = `yt-dlp --dump-json --no-warnings "${url}"`;
        const { stdout } = await execAsync(command);
        const videoInfo = JSON.parse(stdout);

        res.json({
            title: videoInfo.title,
            duration: formatDuration(videoInfo.duration),
            thumbnail: videoInfo.thumbnail,
            videoId: videoInfo.id,
            author: videoInfo.uploader || videoInfo.channel || 'Unknown'
        });
    } catch (error) {
        console.error('Error fetching video info:', error);
        res.status(500).json({ error: 'Failed to fetch video information: ' + error.message });
    }
});

// Download video/audio
app.post('/api/download', async (req, res) => {
    let outputFilePath = null;

    try {
        const { url, format } = req.body;

        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }

        if (!format || !['mp3', 'mp4'].includes(format)) {
            return res.status(400).json({ error: 'Invalid format. Use mp3 or mp4' });
        }

        // Get video info first
        const infoCommand = `yt-dlp --dump-json --no-warnings "${url}"`;
        const { stdout: infoStdout } = await execAsync(infoCommand);
        const videoInfo = JSON.parse(infoStdout);
        const videoId = videoInfo.id;
        const title = sanitizeFilename(videoInfo.title);

        // Generate file path
        const timestamp = Date.now();
        const outputFileName = `${title}_${timestamp}.${format}`;
        outputFilePath = path.join(downloadsDir, outputFileName);

        // Build yt-dlp command
        let command;
        if (format === 'mp3') {
            // Download as audio and convert to MP3
            command = `yt-dlp -x --audio-format mp3 --audio-quality 192K -o "${outputFilePath}" --no-warnings "${url}"`;
        } else {
            // Download as MP4
            command = `yt-dlp -f "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best" -o "${outputFilePath}" --no-warnings "${url}"`;
        }

        console.log(`Downloading: ${title} (${format.toUpperCase()})`);
        await execAsync(command);

        // Check if file exists
        if (!await fs.pathExists(outputFilePath)) {
            // yt-dlp might add extension, try to find the actual file
            const files = await fs.readdir(downloadsDir);
            const matchingFile = files.find(f => f.includes(title) && f.includes(timestamp.toString()));
            if (matchingFile) {
                const actualPath = path.join(downloadsDir, matchingFile);
                // Rename to correct extension if needed
                if (!matchingFile.endsWith(`.${format}`)) {
                    await fs.move(actualPath, outputFilePath);
                } else {
                    outputFilePath = actualPath;
                }
            } else {
                throw new Error('Downloaded file not found');
            }
        }

        // Send file
        res.download(outputFilePath, outputFileName, async (err) => {
            if (err) {
                console.error('Error sending file:', err);
            } else {
                // Clean up file after sending
                setTimeout(async () => {
                    try {
                        await fs.remove(outputFilePath);
                        console.log(`Cleaned up: ${outputFileName}`);
                    } catch (cleanupError) {
                        console.error('Error cleaning up file:', cleanupError);
                    }
                }, 5000);
            }
        });

    } catch (error) {
        console.error('Download error:', error);
        
        // Clean up file on error
        if (outputFilePath) {
            try {
                await fs.remove(outputFilePath);
            } catch (e) {
                console.error('Error removing output file:', e);
            }
        }

        res.status(500).json({ 
            error: 'Failed to download video: ' + error.message,
            details: 'Make sure yt-dlp is installed and the URL is valid'
        });
    }
});

// Health check
app.get('/api/health', async (req, res) => {
    const ytdlpInstalled = await checkYtDlp();
    res.json({ 
        status: 'ok', 
        message: 'Server is running',
        ytdlpInstalled: ytdlpInstalled
    });
});

// Helper functions
function formatDuration(seconds) {
    if (!seconds) return '--:--';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

function sanitizeFilename(filename) {
    return filename
        .replace(/[<>:"/\\|?*]/g, '')
        .replace(/\s+/g, '_')
        .substring(0, 100); // Limit length
}

// Start server
app.listen(PORT, async () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`API endpoints available at http://localhost:${PORT}/api`);
    
    const ytdlpInstalled = await checkYtDlp();
    if (!ytdlpInstalled) {
        console.warn('\n⚠️  WARNING: yt-dlp is not installed!');
        console.warn('Please install yt-dlp for the server to work properly.');
        console.warn('Installation: pip install yt-dlp (or pip3 install yt-dlp)\n');
    } else {
        console.log('✓ yt-dlp is installed and ready\n');
    }
});

