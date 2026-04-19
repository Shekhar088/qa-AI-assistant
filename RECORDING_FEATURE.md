# Screen Recording Feature for QA AI Assistant

## Overview

The QA AI Assistant now includes automatic screen recording functionality that captures videos of all automated test executions. Each test run generates a WebM video file with metadata for easy playback and analysis from the QA Agent Dashboard.

## Features

- ✅ **Automatic Recording**: Every test automatically records the browser session
- ✅ **Metadata Tracking**: Captures test title, module, scenario, status, duration, and timestamp
- ✅ **Web-based Dashboard**: View all recordings with filtering by status
- ✅ **Easy Playback**: Built-in video player in the dashboard
- ✅ **Recording Management**: Delete individual recordings or clear all
- ✅ **Statistics**: Tracks total tests, pass/fail counts, and pass rate
- ✅ **REST API**: Programmatic access to recording data and files

## Directory Structure

```
qa-AI-assistant/
├── recordings/                      # Recording storage directory
│   ├── metadata.json               # Recording metadata index
│   └── *.webm                      # Video files (one per test)
├── scripts/
│   ├── executor.js                 # (Updated) Screen recording support
│   ├── server.js                   # (Updated) Recording endpoints
│   └── recording-manager.js        # New: Recording management module
├── public/
│   ├── recordings-dashboard.html   # New: Dashboard UI
│   └── dashboard.html              # (Updated) Link to recordings
```

## How It Works

### 1. Recording Capture

When a test is executed via the agent:

```javascript
// In executor.js - automatically records with video capture
const contextOptions = {
  recordVideo: { dir: RECORDINGS_DIR }
};
```

The Playwright context captures video during the test run.

### 2. Metadata Storage

After test execution, metadata is saved:

```json
{
  "id": "1234567890",
  "title": "Login - Valid Credentials",
  "module": "login",
  "scenario": "valid_login",
  "filename": "login_valid_login_2024-04-19T10-30-45.webm",
  "status": "pass",
  "duration": 5234,
  "timestamp": "2024-04-19T10:30:45.123Z",
  "steps": [...],
  "error": null
}
```

### 3. Dashboard Access

Access the recordings dashboard at: **http://localhost:4000/recordings**

Features:
- View all test recordings with thumbnails
- Filter by status (All, Passed, Failed)
- Play recordings with controls
- See test details (module, scenario, duration)
- Delete individual recordings
- View statistics (total, passed, failed, pass rate)

## API Endpoints

### Get All Recordings
```bash
GET /api/recordings
Response: { recordings: [...] }
```

### Get Recording Statistics
```bash
GET /api/recordings/stats
Response: { total: 42, passed: 40, failed: 2, passRate: "95.24" }
```

### Get Recordings by Module
```bash
GET /api/recordings/module/:module
Response: { recordings: [...] }
```

### Stream Video File
```bash
GET /api/recordings/video/:id
Response: WebM video file with Content-Type: video/webm
```

### Delete Recording
```bash
DELETE /api/recordings/:id
Response: { success: true, message: "Recording deleted" }
```

## Recording Manager Module

Located at: `scripts/recording-manager.js`

### Key Functions

#### Save Recording
```javascript
import { saveRecording } from './recording-manager.js';

const recording = saveRecording({
  title: "Test Name",
  module: "login",
  scenario: "valid_login",
  filename: "login_valid_login_2024-04-19T10-30-45.webm",
  status: "pass",
  duration: 5234,
  steps: [...],
  error: null
});
```

#### Get All Recordings
```javascript
const recordings = getAllRecordings();
```

#### Get Statistics
```javascript
const stats = getRecordingStats();
// Returns: { total, passed, failed, passRate }
```

#### Get Recordings by Module
```javascript
const loginRecordings = getRecordingsByModule("login");
```

#### Delete Recording
```javascript
const success = deleteRecording(recordingId);
```

## Dashboard Features

### Statistics Section
Shows at-a-glance metrics:
- **Tests Recorded**: Total number of test executions
- **Pass Rate**: Percentage of passed tests
- **Passed Tests**: Count of successful tests
- **Failed Tests**: Count of failed tests

### Recordings Grid
Displays recording cards with:
- Play button with hover effect
- Test title
- Module and scenario information
- Pass/Fail status badge
- Duration in milliseconds
- Timestamp
- Action buttons (Watch, Delete)

### Filtering
Quick filter buttons:
- **All**: Show all recordings
- **Passed**: Show only passed tests
- **Failed**: Show only failed tests

### Video Player Modal
Full-screen video player with:
- Standard HTML5 video controls
- Test metadata display
- Play, pause, fullscreen, speed controls

## Configuration

### Enable/Disable Recording

By default, recording is enabled for all tests. To disable:

Edit `executor.js` and set:
```javascript
recordingOptions: {
  enabled: false,  // Set to false to disable
  filename: recordingFilename,
}
```

### Custom Recording Directory

By default, recordings are stored in `./recordings/`. To change:

Edit `recording-manager.js`:
```javascript
const RECORDINGS_DIR = path.join(__dirname, '..', 'YOUR_PATH');
```

## Storage Considerations

### Disk Usage
- Typical test recording: 2-5 MB per minute
- Plan storage accordingly
- Consider cleaning old recordings periodically

### Cleanup Commands

Delete old recordings manually:
```bash
# Remove recordings older than 7 days
find ./recordings -name "*.webm" -mtime +7 -delete
```

Or use the dashboard UI to delete specific recordings.

## Integration with Test Workflow

### Automatic Recording During Test Execution

1. User requests test: "Test login with valid credentials"
2. Agent generates test plan
3. Executor runs steps WITH automatic screen recording
4. Recording saved with metadata
5. Dashboard updated automatically
6. User can immediately review video

### Server Events

When a recording is saved, the server emits:
```javascript
send(ws, 'recording_saved', {
  id: "1234567890",
  title: "Login - Valid Credentials",
  // ... full recording metadata
});
```

## Browser Compatibility

Video recordings use WebM codec (VP8 video + Vorbis audio):
- ✅ Chrome/Chromium-based
- ✅ Firefox
- ✅ Edge
- ✅ Opera
- ⚠️ Safari (requires player library)

Most modern browsers support WebM natively.

## Troubleshooting

### Recordings Not Being Created
1. Check `./recordings/` directory exists
2. Ensure disk space available
3. Check browser console for errors
4. Verify `recordingOptions.enabled` is `true`

### Videos Won't Play
1. Check WebM codec support in browser
2. Verify video file exists: `ls ./recordings/`
3. Check API endpoint: `http://localhost:4000/api/recordings`

### Large File Sizes
- Typical: 2-5 MB per minute
- If larger: Check video resolution in executor.js
- Can reduce with: `{ width: 640, height: 480 }` viewport

### Metadata Not Updating
1. Refresh the dashboard (F5)
2. Check `./recordings/metadata.json` exists
3. Verify server logs for errors

## Example Workflow

```
1. User: "Test login with invalid password"
   ↓
2. Agent: Analyzes request, generates test plan
   ↓
3. Executor: Runs steps with screen recording enabled
   ↓
4. Recording saved: login_invalid_password_2024-04-19T10-30-45.webm
   ↓
5. Metadata saved: { id, title, module, scenario, status, ... }
   ↓
6. Dashboard: Automatically displays new recording
   ↓
7. QA Engineer: Opens dashboard, clicks "Watch"
   ↓
8. Video Player: Streams recording with full controls
```

## Performance Impact

- Recording adds minimal overhead (~5-10% CPU)
- Videos are compressed on-the-fly
- No noticeable impact on test execution time
- Storage is the main consideration

## Future Enhancements

Potential features for future releases:
- [ ] Screenshot extraction at key points
- [ ] Playback speed control (already available in HTML5)
- [ ] Recording annotations/comments
- [ ] Cloud storage integration
- [ ] Video compression options
- [ ] Automatic cleanup policies
- [ ] Recording streaming to CI/CD systems

## License & Attribution

Uses Playwright's built-in video recording feature with WebM codec.
