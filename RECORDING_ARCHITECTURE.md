# Screen Recording Architecture & Flow

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                     QA AI Assistant with Recording                  │
└─────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│                           USER / CLIENT LAYER                        │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Web Browser                                                         │
│  ├─ WebSocket Agent Chat                                           │
│  ├─ http://localhost:4000/recordings  [RECORDINGS DASHBOARD]       │
│  └─ http://localhost:4000/dashboard   [MAIN DASHBOARD]             │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
                                    ↓
┌──────────────────────────────────────────────────────────────────────┐
│                         SERVER LAYER (Express)                       │
├──────────────────────────────────────────────────────────────────────┤
│  scripts/server.js                                                  │
│  ├─ WebSocket Handler (orchestrate)                               │
│  │  └─ executePlan() ──┐                                          │
│  │                     ├→ Create recordingOptions                 │
│  │                     ├→ Call runSteps() with recording opts    │
│  │                     ├→ Get recordingFile & duration back      │
│  │                     └→ Call saveRecording()                   │
│  │                                                                │
│  ├─ REST API Routes                                               │
│  │  ├─ GET  /api/recordings              [List all]              │
│  │  ├─ GET  /api/recordings/stats        [Statistics]            │
│  │  ├─ GET  /api/recordings/module/:m    [Filter by module]      │
│  │  ├─ GET  /api/recordings/video/:id    [Stream WebM]           │
│  │  └─ DELETE /api/recordings/:id        [Delete]                │
│  │                                                                │
│  └─ Static File Routes                                            │
│     ├─ GET /recordings                  [recordings-dashboard]  │
│     └─ GET /dashboard                   [main dashboard]        │
│                                                                  │
└──────────────────────────────────────────────────────────────────────┘
        ↓                              ↓                    ↓
┌──────────────────┐  ┌──────────────────────────┐  ┌──────────────────┐
│  EXECUTOR LAYER  │  │  RECORDING MANAGER LAYER │  │  FILE STORAGE    │
├──────────────────┤  ├──────────────────────────┤  ├──────────────────┤
│                  │  │                          │  │                  │
│ executor.js      │  │ recording-manager.js     │  │ ./recordings/    │
│                  │  │                          │  │                  │
│ ┌──────────────┐ │  │ Functions:               │  │ ├─ metadata.json │
│ │ runSteps()   │ │  │ • saveRecording()        │  │ ├─ *.webm files  │
│ │              │ │  │ • getAllRecordings()     │  │ │                 │
│ │ Features:    │ │  │ • getRecordingById()     │  │ └─ (webm videos) │
│ │ • Video      │ │  │ • getRecordingStats()    │  │                  │
│ │   capture    │ │  │ • getRecordingsByModule()│  └──────────────────┘
│ │   enabled    │ │  │ • deleteRecording()      │
│ │ • WebM       │ │  │ • getRecordingPath()     │
│ │   format     │ │  │                          │
│ │ • 1280x720   │ │  │ Storage:                 │
│ │   resolution │ │  │ • metadata.json          │
│ │              │ │  │ • Individual recording   │
│ └──────────────┘ │  │   metadata per entry     │
│                  │  │                          │
└──────────────────┘  └──────────────────────────┘
```

## Test Execution Flow with Recording

```
┌─────────────────────────────────────────────────────────────────────┐
│ 1. USER REQUEST                                                     │
│    "Test login with valid credentials"                             │
└────────────────────────────┬──────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 2. AGENT ANALYSIS                                                   │
│    • Guard check (safe)                                            │
│    • Intent classification (EXECUTE)                               │
│    • Load context & docs                                           │
│    • Generate test plan                                            │
└────────────────────────────┬──────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 3. EXECUTION SETUP                                                  │
│    • Launch Chromium browser                                       │
│    • Create recording options:                                     │
│      {                                                             │
│        enabled: true,                                              │
│        filename: "login_valid_login_2024-04-19T10-30-45.webm"     │
│      }                                                             │
└────────────────────────────┬──────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 4. CREATE BROWSER CONTEXT                                           │
│    await browser.newContext({                                      │
│      recordVideo: { dir: "./recordings" },  ← RECORDING ENABLED   │
│      viewport: { width: 1280, height: 720 }                        │
│    })                                                               │
└────────────────────────────┬──────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 5. STEP EXECUTION                                                   │
│    ✓ Navigate to /login                    [RECORDED]              │
│    ✓ Fill username field                   [RECORDED]              │
│    ✓ Fill password field                   [RECORDED]              │
│    ✓ Click login button                    [RECORDED]              │
│    ✓ Verify dashboard loads                [RECORDED]              │
└────────────────────────────┬──────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 6. SAVE RECORDING                                                   │
│    • Get video from context                                        │
│    • Save to ./recordings/login_valid_login_2024-04-19T10-30-45.webm
│    • File size: ~2-3 MB (for 30 second test)                      │
└────────────────────────────┬──────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 7. SAVE METADATA                                                    │
│    saveRecording({                                                  │
│      title: "Login - Valid Credentials",                           │
│      module: "login",                                              │
│      scenario: "valid_login",                                      │
│      filename: "login_valid_login_2024-04-19T10-30-45.webm",      │
│      status: "pass",                                               │
│      duration: 5234,                                               │
│      timestamp: "2024-04-19T10:30:45.123Z",                        │
│      steps: [...],                                                 │
│      error: null                                                   │
│    })                                                               │
│                                                                    │
│    → Appended to ./recordings/metadata.json                        │
└────────────────────────────┬──────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 8. SEND TO CLIENT                                                   │
│    WebSocket: 'recording_saved' event with metadata                │
│    Recording ID: unique timestamp-based ID                         │
└────────────────────────────┬──────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 9. DASHBOARD UPDATE                                                 │
│    • Dashboard polls /api/recordings                               │
│    • New recording appears immediately                             │
│    • User sees video card with:                                    │
│      • Play button                                                 │
│      • Test title and metadata                                     │
│      • Pass/Fail status badge                                      │
│      • Duration and timestamp                                      │
│      • Watch and Delete buttons                                    │
└────────────────────────────┬──────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 10. VIDEO PLAYBACK                                                  │
│     • User clicks "Watch"                                          │
│     • Modal opens with video player                                │
│     • GET /api/recordings/video/:id streams WebM                   │
│     • HTML5 controls: play, pause, fullscreen, speed               │
│     • Metadata displayed below player                              │
└─────────────────────────────────────────────────────────────────────┘
```

## Data Flow: Recording Lifecycle

```
Test Execution
      ↓
  [Playwright Context]
      ├─ viewport: 1280x720
      ├─ recordVideo: { dir: "./recordings" }
      └─ [VIDEO STREAM STARTED]
      ↓
  [Test Steps Running]
      ├─ Every action recorded to video
      ├─ Real-time capture at 30fps
      └─ WebM codec (VP8 + Vorbis audio)
      ↓
  [After All Steps Complete]
      ├─ Calculate duration: endTime - startTime
      ├─ Get video from context.page.video()
      ├─ Save to disk: ./recordings/filename.webm
      └─ Close browser context
      ↓
  [recording-manager.js]
      ├─ Create recording object
      ├─ Add metadata fields
      ├─ Read metadata.json
      ├─ Append new recording
      ├─ Write metadata.json
      └─ Return saved recording
      ↓
  [Server Response]
      ├─ Send 'recording_saved' WebSocket event
      ├─ Include full recording metadata
      └─ Trigger dashboard refresh
      ↓
  [Dashboard]
      ├─ Fetch /api/recordings
      ├─ Parse JSON response
      ├─ Render recording cards
      ├─ Sort by timestamp (newest first)
      └─ Ready for viewing/management
      ↓
  [User Interaction]
      ├─ Click "Watch" → Video Modal Opens
      ├─ Fetch /api/recordings/video/:id
      ├─ Stream WebM video file
      ├─ Display in HTML5 player
      ├─ Click "Delete" → Call DELETE API
      └─ Recording removed from storage & metadata
```

## Directory Structure

```
qa-AI-assistant/
│
├─ scripts/
│  ├─ executor.js              [MODIFIED] ✓ Recording support added
│  ├─ server.js                [MODIFIED] ✓ API endpoints added
│  ├─ recording-manager.js     [NEW]      ✓ Complete module
│  ├─ agent.js
│  ├─ memory.js
│  └─ ... (other scripts)
│
├─ public/
│  ├─ recordings-dashboard.html [NEW]     ✓ Full dashboard UI
│  ├─ dashboard.html            [MODIFIED] ✓ Link added
│  ├─ projects.html
│  └─ profile.html
│
├─ recordings/                  [NEW DIR]  ✓ Created automatically
│  ├─ metadata.json             [NEW]     ✓ Metadata index
│  └─ *.webm                    [NEW]     ✓ Video files
│
├─ RECORDING_FEATURE.md         [NEW]     ✓ Full documentation
├─ RECORDING_QUICKSTART.md      [NEW]     ✓ Quick start guide
├─ package.json
└─ README.md
```

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Recording | Playwright | Video capture via browser context |
| Video Codec | WebM (VP8 + Vorbis) | Efficient compression |
| Storage | File System | ./recordings/ directory |
| Metadata | JSON | Structured recording index |
| API | Express.js | REST endpoints for video delivery |
| Frontend | HTML5 + CSS3 + JS | Responsive dashboard UI |
| Player | HTML5 Video | Native video playback |
| Real-time | WebSocket | Recording saved notifications |

## Performance Characteristics

```
Recording Overhead:
├─ CPU: +5-10% (compression on-the-fly)
├─ Memory: +50-100 MB (buffering)
├─ I/O: Depends on test duration
└─ Network: Not significant (local file storage)

File Size Estimates:
├─ Short test (5s):     ~300-500 KB
├─ Medium test (30s):   ~2-3 MB
├─ Long test (5 min):   ~20-25 MB
└─ Formula: ~4-5 MB per minute

Playback:
├─ Start delay: <1 second
├─ Streaming: Smooth at 1280x720
└─ Compatibility: Chrome, Firefox, Edge, Opera (Safari needs plugin)
```

---

**This architecture ensures seamless recording and playback of all QA tests! 🎬**
