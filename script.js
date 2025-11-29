// YouTube Downloader JavaScript

// Backend API URL - change this if your backend is on a different port/domain
const API_BASE_URL = 'http://localhost:3000/api';

document.addEventListener('DOMContentLoaded', function() {
    // Initialize the application
    initApp();
});

function initApp() {
    // Navigation functionality
    initNavigation();
    
    // YouTube URL input functionality
    initYouTubeInput();
    
    // Download functionality
    initDownload();
    
    // Contact form functionality
    initContactForm();
    
    // Smooth scrolling for navigation links
    initSmoothScrolling();
}

// Navigation functionality
function initNavigation() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    
    if (hamburger && navMenu) {
        hamburger.addEventListener('click', function() {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
        });
        
        // Close mobile menu when clicking on a link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
            });
        });
    }
}

// YouTube URL input functionality
function initYouTubeInput() {
    const youtubeUrlInput = document.getElementById('youtubeUrl');
    const pasteBtn = document.getElementById('pasteBtn');
    const formatSelection = document.getElementById('formatSelection');
    
    if (youtubeUrlInput) {
        // Handle URL input
        youtubeUrlInput.addEventListener('input', function() {
            const url = this.value.trim();
            if (isValidYouTubeUrl(url)) {
                formatSelection.style.display = 'block';
                youtubeUrlInput.classList.add('valid');
            } else if (url.length > 0) {
                youtubeUrlInput.classList.add('invalid');
                formatSelection.style.display = 'none';
            } else {
                youtubeUrlInput.classList.remove('valid', 'invalid');
                formatSelection.style.display = 'none';
            }
        });
        
        // Handle Enter key
        youtubeUrlInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter' && isValidYouTubeUrl(this.value.trim())) {
                formatSelection.style.display = 'block';
            }
        });
    }
    
    // Paste button functionality
    if (pasteBtn) {
        pasteBtn.addEventListener('click', async function() {
            try {
                const text = await navigator.clipboard.readText();
                if (youtubeUrlInput) {
                    youtubeUrlInput.value = text;
                    youtubeUrlInput.dispatchEvent(new Event('input'));
                    showNotification('URL pasted successfully!', 'success');
                }
            } catch (err) {
                showNotification('Could not paste from clipboard', 'error');
            }
        });
    }
}

// Validate YouTube URL
function isValidYouTubeUrl(url) {
    const patterns = [
        /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\/.+/,
        /^https?:\/\/youtube\.com\/watch\?v=[\w-]+/,
        /^https?:\/\/youtu\.be\/[\w-]+/,
        /^https?:\/\/(www\.)?youtube\.com\/embed\/[\w-]+/,
        /^https?:\/\/(www\.)?youtube\.com\/v\/[\w-]+/
    ];
    
    return patterns.some(pattern => pattern.test(url));
}

// Extract video ID from YouTube URL
function extractVideoId(url) {
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([^&\n?#]+)/,
        /^([\w-]+)$/
    ];
    
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match && match[1]) {
            return match[1];
        }
    }
    
    return null;
}

// Download functionality
function initDownload() {
    const downloadBtn = document.getElementById('downloadBtn');
    const finalDownloadBtn = document.getElementById('finalDownloadBtn');
    const newDownloadBtn = document.getElementById('newDownloadBtn');
    
    if (downloadBtn) {
        downloadBtn.addEventListener('click', startDownload);
    }
    
    if (finalDownloadBtn) {
        finalDownloadBtn.addEventListener('click', handleFinalDownload);
    }
    
    if (newDownloadBtn) {
        newDownloadBtn.addEventListener('click', resetDownloader);
    }
}

function startDownload() {
    const youtubeUrl = document.getElementById('youtubeUrl').value.trim();
    const formatSelection = document.querySelector('input[name="format"]:checked');
    
    if (!isValidYouTubeUrl(youtubeUrl)) {
        showNotification('Please enter a valid YouTube URL', 'error');
        return;
    }
    
    if (!formatSelection) {
        showNotification('Please select a format (MP3 or MP4)', 'error');
        return;
    }
    
    const format = formatSelection.value;
    const videoId = extractVideoId(youtubeUrl);
    
    if (!videoId) {
        showNotification('Could not extract video ID from URL', 'error');
        return;
    }
    
    // Store download info
    window.downloadInfo = {
        url: youtubeUrl,
        videoId: videoId,
        format: format
    };
    
    // Hide format selection and show progress
    document.getElementById('formatSelection').style.display = 'none';
    document.getElementById('progressContainer').style.display = 'block';
    
    // Simulate download process
    simulateDownload(videoId, format);
}

async function simulateDownload(videoId, format) {
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');
    
    try {
        // Step 1: Validate and fetch video info
        progressFill.style.width = '30%';
        progressText.textContent = 'Fetching video information...';
        
        await fetchVideoInfo(window.downloadInfo.url);
        
        // Step 2: Show result
        progressFill.style.width = '100%';
        progressText.textContent = 'Ready to download!';
        
        setTimeout(() => {
            showDownloadResult(videoId, format);
        }, 500);
        
    } catch (error) {
        console.error('Error:', error);
        progressText.textContent = 'Error: ' + (error.message || 'Failed to process video');
        showNotification('Failed to fetch video information. Please check the URL and try again.', 'error');
        
        // Reset after error
        setTimeout(() => {
            document.getElementById('progressContainer').style.display = 'none';
            document.getElementById('formatSelection').style.display = 'block';
        }, 3000);
    }
}

async function fetchVideoInfo(url) {
    try {
        // Try backend API first
        const response = await fetch(`${API_BASE_URL}/video-info`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url: url })
        });

        if (response.ok) {
            const data = await response.json();
            window.videoInfo = {
                title: data.title,
                duration: data.duration,
                thumbnail: data.thumbnail,
                videoId: data.videoId,
                author: data.author
            };
            return window.videoInfo;
        } else {
            throw new Error('Backend API not available, trying fallback...');
        }
    } catch (error) {
        console.log('Backend API error, using fallback:', error);
        
        // Fallback to oEmbed API
        try {
            const videoId = extractVideoId(url);
            const oembedResponse = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`);
            
            if (oembedResponse.ok) {
                const data = await oembedResponse.json();
                window.videoInfo = {
                    title: data.title,
                    duration: '--:--', // oEmbed doesn't provide duration
                    thumbnail: data.thumbnail_url,
                    videoId: videoId
                };
                return window.videoInfo;
            }
        } catch (fallbackError) {
            console.error('Fallback also failed:', fallbackError);
            throw new Error('Could not fetch video information');
        }
    }
}

function showDownloadResult(videoId, format) {
    // Hide progress and show result
    document.getElementById('progressContainer').style.display = 'none';
    document.getElementById('resultContainer').style.display = 'block';
    
    // Update video info
    const videoInfo = window.videoInfo || {
        title: 'YouTube Video',
        duration: '--:--',
        thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
    };
    
    document.getElementById('videoTitle').textContent = videoInfo.title;
    document.getElementById('videoDuration').textContent = `Duration: ${videoInfo.duration}`;
    document.getElementById('formatType').textContent = format.toUpperCase();
    
    // Set thumbnail
    const thumbnail = document.getElementById('videoThumbnail');
    thumbnail.style.backgroundImage = `url(${videoInfo.thumbnail})`;
    thumbnail.style.backgroundSize = 'cover';
    thumbnail.style.backgroundPosition = 'center';
    thumbnail.innerHTML = '';
    
    // Estimate file size (simulated)
    const estimatedSize = format === 'mp3' ? '4.2 MB' : '25.8 MB';
    document.getElementById('fileSize').textContent = `File Size: ${estimatedSize}`;
    
    // Scroll to result
    document.getElementById('resultContainer').scrollIntoView({ behavior: 'smooth' });
    
    showNotification('File ready for download!', 'success');
}

async function handleFinalDownload() {
    if (!window.downloadInfo) {
        showNotification('No download information available', 'error');
        return;
    }
    
    const { url, format } = window.downloadInfo;
    const videoInfo = window.videoInfo || {};
    
    // Show loading state
    const downloadBtn = document.getElementById('finalDownloadBtn');
    const originalText = downloadBtn.innerHTML;
    downloadBtn.disabled = true;
    downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Downloading...';
    
    showNotification(`Starting ${format.toUpperCase()} download...`, 'info');
    
    try {
        // Call backend API to download
        const response = await fetch(`${API_BASE_URL}/download`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                url: url,
                format: format
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Download failed' }));
            throw new Error(errorData.error || 'Download failed');
        }

        // Get the file as blob
        const blob = await response.blob();
        
        // Create download link
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        
        // Get filename from response headers or use default
        const contentDisposition = response.headers.get('content-disposition');
        let filename = `${videoInfo.title || 'video'}.${format}`;
        if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
            if (filenameMatch) {
                filename = filenameMatch[1];
            }
        }
        
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(downloadUrl);
        
        showNotification('Download completed successfully!', 'success');
        
    } catch (error) {
        console.error('Download error:', error);
        showNotification(
            error.message || 'Download failed. Please make sure the backend server is running and try again.',
            'error'
        );
    } finally {
        // Reset button state
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = originalText;
    }
}

function resetDownloader() {
    // Reset all states
    document.getElementById('youtubeUrl').value = '';
    document.getElementById('youtubeUrl').classList.remove('valid', 'invalid');
    document.getElementById('formatSelection').style.display = 'none';
    document.getElementById('progressContainer').style.display = 'none';
    document.getElementById('resultContainer').style.display = 'none';
    
    // Reset format selection
    const mp3Radio = document.querySelector('input[value="mp3"]');
    if (mp3Radio) mp3Radio.checked = true;
    
    // Clear stored data
    window.downloadInfo = null;
    window.videoInfo = null;
    
    // Scroll to top
    document.getElementById('downloader').scrollIntoView({ behavior: 'smooth' });
    
    showNotification('Ready for a new download!', 'info');
}

// Contact form functionality
function initContactForm() {
    const contactForm = document.getElementById('contactForm');
    
    if (contactForm) {
        contactForm.addEventListener('submit', handleContactSubmit);
    }
}

function handleContactSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    // Simulate form submission
    showNotification('Thank you for your message! We\'ll get back to you soon.', 'success');
    e.target.reset();
}

// Smooth scrolling
function initSmoothScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Utility functions
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#17a2b8'};
        color: white;
        padding: 15px 20px;
        border-radius: 10px;
        box-shadow: 0 5px 20px rgba(0,0,0,0.2);
        z-index: 10000;
        transform: translateX(400px);
        transition: transform 0.3s ease;
        max-width: 350px;
        font-size: 0.9rem;
    `;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Remove after 5 seconds (or 8 seconds for info messages)
    const duration = type === 'info' ? 8000 : 5000;
    setTimeout(() => {
        notification.style.transform = 'translateX(400px)';
        setTimeout(() => {
            if (document.body.contains(notification)) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, duration);
}

// Add CSS for notifications
const notificationStyles = `
    .notification-content {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .notification-content i {
        font-size: 1.2rem;
    }
`;

// Inject notification styles
const styleSheet = document.createElement('style');
styleSheet.textContent = notificationStyles;
document.head.appendChild(styleSheet);

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
