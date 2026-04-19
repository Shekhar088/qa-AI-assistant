# Quick Start: Screen Recording Feature

## Getting Started

### 1. Start the Server
```bash
npm install  # If not done already
node scripts/server.js
```

### 2. Access Dashboard
Open your browser:
- **Main Dashboard**: http://localhost:4000/dashboard
- **Recordings Dashboard**: http://localhost:4000/recordings

### 3. Run a Test
Send a test request through the agent:
- Example: "Test login with valid credentials"

The test will automatically:
- ✅ Execute with screen recording
- ✅ Save video to `./recordings/`
- ✅ Store metadata in `./recordings/metadata.json`
- ✅ Appear in the dashboard

### 4. View Recordings
Visit http://localhost:4000/recordings to:
- See all test recordings
- Filter by status (All/Passed/Failed)
- Watch recordings with built-in player
- View test details and statistics

## Features Overview

| Feature | Status | Details |
|---------|--------|---------|
| Auto Recording | ✅ Active | Every test automatically records |
| Metadata Tracking | ✅ Active | Title, module, status, duration stored |
| Web Dashboard | ✅ Ready | Full UI at /recordings |
| Video Playback | ✅ Ready | HTML5 player with controls |
| Filtering | ✅ Ready | Filter by All/Passed/Failed |
| Statistics | ✅ Ready | Pass rate, counts, totals |
| API Endpoints | ✅ Ready | 5 REST endpoints |
| Delete Recordings | ✅ Ready | Per-recording deletion |
| Recording Manager | ✅ Ready | Programmatic API |

## API Endpoints

```bash
# Get all recordings
curl http://localhost:4000/api/recordings

# Get statistics
curl http://localhost:4000/api/recordings/stats

# Get recordings by module
curl http://localhost:4000/api/recordings/module/login

# Stream video
curl http://localhost:4000/api/recordings/video/{id} > video.webm

# Delete recording
curl -X DELETE http://localhost:4000/api/recordings/{id}
```

## File Structure

```
recordings/
├── metadata.json                          # Metadata index
├── login_valid_login_2024-04-19T10-30-45.webm
├── login_invalid_password_2024-04-19T10-31-20.webm
├── dashboard_load_2024-04-19T10-32-00.webm
└── ... (more recordings)
```

## Key Implementation Details

### New Files Added
- `scripts/recording-manager.js` - Recording storage & retrieval
- `public/recordings-dashboard.html` - Dashboard UI
- `RECORDING_FEATURE.md` - Full documentation

### Files Modified
- `scripts/executor.js` - Added video recording to context
- `scripts/server.js` - Added recording endpoints & management
- `public/dashboard.html` - Added link to recordings

### Recording Format
- **Codec**: WebM (VP8 video + Vorbis audio)
- **Quality**: 1280x720 @ variable bitrate
- **Size**: ~2-5 MB per minute typical

## Storage Management

### View Storage Usage
```bash
du -sh ./recordings/
ls -lh ./recordings/*.webm | wc -l  # Count of videos
```

### Cleanup Old Recordings
```bash
# Delete recordings older than 7 days
find ./recordings -name "*.webm" -mtime +7 -delete

# Or use dashboard UI to delete manually
```

## Troubleshooting

### Recordings not appearing
- Check http://localhost:4000/api/recordings
- Verify `./recordings/` directory exists
- Check browser console (F12) for errors

### Videos won't play
- Try different browser (WebM support)
- Verify file exists: `ls ./recordings/`
- Check video size: `ls -lh ./recordings/*.webm`

### Large file sizes
- Normal: 2-5 MB per minute
- Check resolution in executor.js (1280x720)
- Consider reducing viewport size if needed

## Next Steps

1. ✅ Run first test to generate recording
2. ✅ Visit dashboard to view recording
3. ✅ Test video playback
4. ✅ Try filtering and deletion
5. ✅ Check API endpoints
6. ✅ Review metadata format

## Support

For issues or questions:
- Check [RECORDING_FEATURE.md](./RECORDING_FEATURE.md) for full docs
- Review executor.js implementation
- Check server logs for errors
- Verify WebM codec browser support

---

**Recording feature is ready to use! 🎬**
