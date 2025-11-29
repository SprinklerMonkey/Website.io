const express = require('express');
const cors = require('cors');
const ytdl = require('ytdl-core');
const ffmpeg = require('fluent-ffmpeg');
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

        if (!url || !ytdl.validateURL(url)) {
            return res.status(400).json({ error: 'Invalid YouTube URL' });
        }

        const videoInfo = await ytdl.getInfo(url);
        const videoDetails = videoInfo.videoDetails;

        res.json({
            title: videoDetails.title,
            duration: formatDuration(parseInt(videoDetails.lengthSeconds)),
            thumbnail: videoDetails.thumbnails[videoDetails.thumbnails.length - 1].url,
            videoId: videoDetails.videoId,
            author: videoDetails.author.name
        });
    } catch (error) {
        console.error('Error fetching video info:', error);
        res.status(500).json({ error: 'Failed to fetch video information' });
    }
});

// Download video/audio
app.post('/api/download', async (req, res) => {
    let tempFilePath = null;
    let outputFilePath = null;

    try {
        const { url, format } = req.body;

        if (!url || !ytdl.validateURL(url)) {
            return res.status(400).json({ error: 'Invalid YouTube URL' });
        }

        if (!format || !['mp3', 'mp4'].includes(format)) {
            return res.status(400).json({ error: 'Invalid format. Use mp3 or mp4' });
        }

        // Get video info
        const videoInfo = await ytdl.getInfo(url);
        const videoId = videoInfo.videoDetails.videoId;
        const title = sanitizeFilename(videoInfo.videoDetails.title);

        // Generate file paths
        const timestamp = Date.now();
        const tempFileName = `${videoId}_${timestamp}.mp4`;
        const outputFileName = `${title}_${timestamp}.${format}`;
        tempFilePath = path.join(downloadsDir, tempFileName);
        outputFilePath = path.join(downloadsDir, outputFileName);

        // Download video
        console.log(`Downloading video: ${title}`);
        const videoStream = ytdl(url, {
            quality: format === 'mp4' ? 'highest' : 'lowest',
            filter: format === 'mp4' ? 'videoandaudio' : 'audioonly'
        });

        const writeStream = fs.createWriteStream(tempFilePath);

        videoStream.pipe(writeStream);

        await new Promise((resolve, reject) => {
            writeStream.on('finish', resolve);
            writeStream.on('error', reject);
            videoStream.on('error', reject);
        });

        // If MP3, convert to audio
        if (format === 'mp3') {
            console.log('Converting to MP3...');
            await new Promise((resolve, reject) => {
                ffmpeg(tempFilePath)
                    .toFormat('mp3')
                    .audioBitrate(192)
                    .on('end', () => {
                        console.log('Conversion finished');
                        resolve();
                    })
                    .on('error', (err) => {
                        console.error('FFmpeg error:', err);
                        reject(err);
                    })
                    .save(outputFilePath);
            });

            // Remove temp file
            await fs.remove(tempFilePath);
        } else {
            // For MP4, just rename
            await fs.move(tempFilePath, outputFilePath);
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
        
        // Clean up temp files on error
        if (tempFilePath) {
            try {
                await fs.remove(tempFilePath);
            } catch (e) {
                console.error('Error removing temp file:', e);
            }
        }
        if (outputFilePath) {
            try {
                await fs.remove(outputFilePath);
            } catch (e) {
                console.error('Error removing output file:', e);
            }
        }

        res.status(500).json({ error: 'Failed to download video. Please try again.' });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Server is running' });
});

// Helper functions
function formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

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
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`API endpoints available at http://localhost:${PORT}/api`);
});

