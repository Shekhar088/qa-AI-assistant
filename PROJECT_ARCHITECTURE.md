# QA AI Assistant - Project Architecture

## 📋 Overview

**QA Sentinel** is an intelligent test automation system that combines **LLM-powered test planning** with **Playwright browser automation**. It captures user intent in natural language, generates executable test plans, runs them with automated healing/recovery, and records test sessions for review.

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        User Interface                               │
│                   (index.html - Web Dashboard)                      │
│  ┌────────────────┬────────────────┬────────────────────────────┐  │
│  │ Scenario List  │ Test Execution │  Report Drawer (4 Tabs)    │  │
│  │ (Modules)      │ (Progress)     │  • All / Passed / Failed   │  │
│  │                │                │  • Skipped / Healed        │  │
│  └────────────────┴────────────────┴────────────────────────────┘  │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ WebSocket
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   Express Server (server.js)                        │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ WebSocket Handler: Orchestrates entire test flow             │  │
│  │  • Scenario selection & confirmation                         │  │
│  │  • LLM-powered plan generation                               │  │
│  │  • Step-by-step execution tracking                           │  │
│  │  • Auto-healing on failure                                   │  │
│  │  • Video recording management                                │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ Static Routes:                                               │  │
│  │  • / → index.html (Main dashboard)                           │  │
│  │  • /dashboard → public/dashboard.html                        │  │
│  │  • /projects, /profile → Public pages                        │  │
│  │  • /testapp → Test application login                         │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────┬──────────────────────────────────────────────────┬────────────┘
      │                                                  │
      ▼                                                  ▼
 ┌─────────────────────────┐                    ┌──────────────────┐
 │   LLM Services          │                    │  Playwright      │
 │  (llm.js)              │                    │  Browser Engine  │
 │                        │                    │  (executor.js)   │
 │ • Google Gemini        │                    │                  │
 │ • HuggingFace Fallback │                    │ • Headless Chrom │
 │ • Plan Generation      │                    │ • Step Execution │
 │ • Step Fixing/Healing  │                    │ • Video Recording│
 └─────────────────────────┘                    └──────────────────┘
                                                      │
                                                      ▼
                                           ┌──────────────────────┐
                                           │  Test App (testapp)  │
                                           │                      │
                                           │ • Login page         │
                                           │ • Dashboard          │
                                           │ • Profile            │
                                           │ • Projects           │
                                           └──────────────────────┘
```

---

## 📂 Project Structure

```
qa-AI-assistant/
├── index.html                    # Main QA dashboard (web interface)
├── memory.json                   # Cached successful test plans
├── package.json                  # Dependencies & scripts
├── README.md                      # User documentation
├── PROJECT_ARCHITECTURE.md        # This file
│
├── docs/                         # Test scenario documentation
│   ├── login.md
│   ├── dashboard.md
│   ├── profile.md
│   ├── projects.md
│   └── navigation.md
│
├── public/                       # Static web pages
│   ├── dashboard.html            # Legacy dashboard
│   ├── profile.html
│   ├── projects.html
│   └── testapp.html             # Login page for test app
│
├── scripts/                      # Node.js backend
│   ├── server.js                 # Main Express server + WebSocket
│   ├── executor.js               # Playwright test execution engine
│   ├── llm.js                    # LLM provider abstraction
│   ├── classifier.js             # Request routing logic
│   ├── context-gatherer.js       # Browser context capture
│   ├── context.js                # DOM snapshot utilities
│   ├── guard.js                  # Security & access control
│   ├── memory.js                 # Plan caching system
│   ├── recording-manager.js      # Video storage & metadata
│   ├── validator.js              # Plan validation
│   ├── test-agent.js             # Test runner utility
│   ├── test-login.js             # Login test example
│   └── index.js                  # Main entry point
│
└── recordings/                   # Video storage (auto-created)
    ├── metadata.json             # Recording index
    └── *.webm                    # Video files
```

---

## 🔄 Execution Flow

### 1. **User Request → Classification**
```
User: "Test login with valid credentials"
              ↓
        classifier.js
              ↓
    Routes to: SPECIFIC scenario
              ↓
    Confirm with user via WebSocket
```

### 2. **Plan Generation (LLM)**
```
Request: Test scenario + documentation
              ↓
         llm.js
              ↓
      Google Gemini API
              ↓
Returns: Array of automated steps
  [{action: 'navigate', value: '/testapp'},
   {action: 'fill', selector: '#username', value: 'admin'},
   {action: 'fill', selector: '#password', value: 'admin'},
   {action: 'click', selector: '#submit-btn'},
   {action: 'verifyurl', value: '/dashboard'}]
```

### 3. **Execution (Playwright)**
```
runSteps() → For each step:
   ├─ Wait for element
   ├─ Perform action (click, fill, navigate, verify)
   ├─ Capture result (success/fail)
   └─ Record video frame
                ↓
         All steps success?
          ├─ YES → Mark as 'success'
          └─ NO  → Capture failure details
                   → Offer healing option
```

### 4. **Auto-Healing (LLM)**
```
Test failed at step 3
              ↓
    Capture DOM + error
              ↓
    llm.js: "Fix the failing step"
              ↓
    New plan with corrected step
              ↓
    Re-run only fixed steps
              ↓
    Success? → Mark test as HEALED
```

### 5. **Recording & Storage**
```
If test status === 'success':
   ├─ Playwright video file
   ├─ Rename to: module_scenario_timestamp.webm
   ├─ Save metadata (title, status, duration, etc.)
   ├─ Store in recordings/ directory
   └─ Index in metadata.json
```

---

## 🔌 Core Modules

### **server.js** - WebSocket Orchestrator
- **Role**: Main coordinator between frontend and backend services
- **Responsibilities**:
  - Accept WebSocket connections from dashboard
  - Route user requests (emotional, exploration, specific, analyze)
  - Initiate scenario execution
  - Manage confirmation dialogs
  - Emit real-time step progress
  - Save recordings after successful tests
  - Handle multiple concurrent executions

**Key Functions**:
```javascript
executePlan(ws, plan, scenario, userInput, baseUrl, browser)
  ↓ Calls: runSteps() with video recording options
  ↓ Returns: {status, results, recordingFile, duration}
  ↓ Saves: Recording metadata (only if status === 'success')

runScenarios(ws, toRun, getPlan, userInput, baseUrl, browser)
  ↓ Iterates over multiple scenarios
  ↓ Handles batch execution
  ↓ Collects final report data
```

### **executor.js** - Playwright Engine
- **Role**: Execute actual browser automation steps
- **Capabilities**:
  - Smart element selection (CSS selector → text → role fallback)
  - Multi-action support: navigate, click, type, wait, assert, verify
  - Video recording (WebM format, 1280x720)
  - Automatic browser cleanup
  - Error handling with detailed messages

**Key Functions**:
```javascript
runSteps(steps, { browser, baseUrl, onStep, onLog, recordingOptions })
  ├─ Setup browser context with video recording
  ├─ Execute each step with smart fallbacks
  ├─ Finalize video: rename auto-generated file
  ├─ Close browser/context cleanly
  └─ Return: {status, results, recordingFile, duration}
```

### **llm.js** - LLM Provider Abstraction
- **Role**: Generate and fix test plans
- **Providers**:
  - **Primary**: Google Gemini (via genai.js)
  - **Fallback**: HuggingFace Inference API

**Key Functions**:
```javascript
generatePlan(docSections, userInput, baseUrl)
  → Sends scenario doc + user request to LLM
  → Returns parsed JSON plan

fixSteps(plan, error, userInput, healContext)
  → Takes failed plan + error + DOM snapshot
  → Asks LLM to fix the failing step
  → Returns corrected plan
```

### **memory.js** - Plan Caching
- **Role**: Store successful test plans for reuse
- **Storage**: `memory.json` (local JSON file)
- **Logic**: Cache plans by key `module__scenario`
- **Usage**: Skip LLM call if plan exists in cache

**Key Functions**:
```javascript
saveToMemory(plan)      // Save successful plan
loadFromMemory(key)     // Retrieve cached plan
```

### **recording-manager.js** - Video Management
- **Role**: Store and index test recordings
- **Storage Structure**:
  ```
  recordings/
  ├── metadata.json      // Index of all recordings
  └── *.webm            // Video files
  ```
- **Metadata Fields**: `id, title, module, scenario, filename, status, timestamp, duration, steps, error`

**Key Functions**:
```javascript
saveRecording(data)         // Add to metadata.json
getAllRecordings()          // Retrieve all recordings
getRecordingsByModule(m)    // Filter by test module
getRecordingPath(filename)  // Get full file path
deleteRecording(id)         // Remove recording
```

### **context-gatherer.js** - DOM Capture
- **Role**: Capture current browser DOM state
- **Usage**: Sent to LLM for healing context
- **Output**: Human-readable DOM tree (simplified)

**Key Functions**:
```javascript
captureBrowserContext(baseUrl)
  → Navigate to base URL
  → Extract DOM structure
  → Return formatted HTML/text
```

### **classifier.js** - Request Router
- **Role**: Determine what type of request user made
- **Classifications**:
  - `EMOTIONAL`: "hello", "thanks", etc. → respond conversationally
  - `EXPLORE`: "what scenarios?", "show me available" → list scenarios
  - `SPECIFIC`: "test login" → find matching scenario
  - `MODULE`: "test this module" → run all scenarios in module
  - `ANALYZE`: Fallback to analyze request against available scenarios

---

## 💾 Data Flow

### **Successful Test Lifecycle**
```
1. User Input
   ↓
2. Classification
   ↓
3. LLM Plan Generation
   ↓
4. Playwr Execute + Record
   ↓
5. All steps pass?
   ├─ YES → 6. Save Recording Metadata
   ├─ NO  → 7. Offer Healing
   │         └─ If healed → Step 6
   │
6. Store in memory.json
   └─ Cache for next time
```

### **Recording Storage**
```
Test Execution
    ↓
Playwright auto-saves to: recordings/random-uuid.webm
    ↓
executor.js renames to: recordings/module_scenario_timestamp.webm
    ↓
recording-manager.js saves metadata:
{
  "id": "1703001234567",
  "title": "projects - Create Project",
  "module": "projects",
  "scenario": "Create Project",
  "filename": "projects_Create_Project_2026-04-19T11-07-20.webm",
  "status": "success",
  "timestamp": "2026-04-19T11:07:25.123Z",
  "duration": 8234,
  "steps": [...],
  "error": null
}
```

---

## 🎥 Screen Recording Implementation

### **Recording Lifecycle**
```
Browser Context Created
   ├─ recordVideo: { dir: './recordings' }
   │
Step Execution (all actions recorded)
   │
Test Complete
   ├─ page.close()
   ├─ Wait 1s for video write
   ├─ Get actual file path from video.path()
   ├─ Rename to desired filename
   └─ Store metadata in metadata.json
```

### **Video Format**
- **Codec**: WebM (VP8 video + Vorbis audio)
- **Resolution**: 1280×720
- **Typical Size**: 2-5 MB per test
- **Storage**: `./recordings/` directory
- **Index**: `./recordings/metadata.json`

### **Why Recordings Only on Success**
- Recording starts at test beginning
- If test fails, recording captures the failure (useful for debugging)
- Initial run records failure + healing steps = confusing video
- **Solution**: Save recording metadata only after final test status is 'success'
- Preserves clarity: dashboard shows only successful test recordings

---

## 🔒 Security & Validation

### **Input Validation**
- **URLs**: Validated in `executor.js` before navigation
- **Selectors**: Tested with smart fallbacks (selector → text → role)
- **Steps**: Validated in `validator.js` for required fields
- **User Requests**: Classified and constrained to available scenarios

### **Access Control** (guard.js)
- Identity-based access verification
- Scenario-level permissions
- Request sanitization

### **Error Handling**
- Try-catch wrapping in critical paths
- Graceful degradation (fallback selectors, etc.)
- Comprehensive logging via WebSocket

---

## 🚀 Execution Flow Example

### **User Story**: "Test login with valid credentials"

```
Step 1: Dashboard Receives Request
  User types: "Test login with valid credentials"
              ↓
Step 2: WebSocket Message
  ws.send({ type: 'user_input', data: { text: '...' } })
              ↓
Step 3: Classification (classifier.js)
  Matches: SPECIFIC → 'login' scenario
              ↓
Step 4: User Confirmation
  "Run scenario 'Login' with 5 steps?"
  User: "Yes"
              ↓
Step 5: Plan Generation (llm.js)
  Scenario doc + request → Google Gemini
  Returns: [{action: 'navigate', ...}, {...}, ...]
              ↓
Step 6: Execution (executor.js)
  Start recording
  Step 1: navigate → success ✓
  Step 2: fill username → success ✓
  Step 3: fill password → success ✓
  Step 4: click submit → success ✓
  Step 5: verifyurl → success ✓
  Stop recording
              ↓
Step 7: Recording Save (recording-manager.js)
  Status: 'success' (all steps passed)
  → Save metadata to metadata.json
  → Filename: login_Login_2026-04-19T11-07-20.webm
              ↓
Step 8: Report to Dashboard
  {
    status: 'success',
    results: [{index: 0, status: 'success'}, ...],
    recordingFile: 'login_Login_2026-04-19T11-07-20.webm',
    duration: 5234
  }
              ↓
Step 9: UI Update
  Show green checkmark
  Update report with test status
  Display recording in recordings folder
```

---

## 🛠️ Tech Stack

| Layer | Technology | Role |
|-------|-----------|------|
| **Frontend** | HTML5 + CSS + Vanilla JS | Interactive dashboard |
| **Backend** | Node.js + Express | Server & WebSocket |
| **Browser Automation** | Playwright (Chromium) | Test execution |
| **LLM** | Google Gemini API | Plan generation & healing |
| **Storage** | Local file system | Video + metadata |
| **Communication** | WebSocket | Real-time updates |
| **Documentation** | Markdown files | Scenario definitions |

---

## 🔄 Key Concepts

### **Smart Selection** (executor.js)
Tests fail because selectors change. Solution:
1. Try provided CSS selector
2. Fall back to visible text match
3. Fall back to role-based selection (button, link, etc.)

### **Auto-Healing**
When a step fails:
1. Capture current DOM state
2. Send to LLM: "Here's the error, here's the current page"
3. LLM suggests corrected step
4. Re-execute with corrected step
5. If success → Mark test as HEALED

### **Plan Caching**
Successful plans stored in `memory.json`:
- Key: `module__scenario`
- Benefit: Skip LLM call on repeat execution
- Automatic refresh: New plans overwrite old ones

### **Video Recording**
- Starts when test begins
- Captures all browser activity
- Automatically finalized when page closes
- Only saved if test ultimately succeeds
- Can be viewed in file system at `./recordings/`

---

## 📊 Database Schema

### **memory.json** (Plan Cache)
```json
{
  "module__scenario": {
    "module": "login",
    "scenario": "Valid Login",
    "steps": [
      { "action": "navigate", "value": "/testapp" },
      { "action": "fill", "selector": "#username", "value": "admin" },
      ...
    ]
  }
}
```

### **recordings/metadata.json** (Recording Index)
```json
{
  "recordings": [
    {
      "id": "1703001234567",
      "title": "login - Valid Login",
      "module": "login",
      "scenario": "Valid Login",
      "filename": "login_Valid_Login_2026-04-19T11-07-20.webm",
      "status": "success",
      "timestamp": "2026-04-19T11:07:25.123Z",
      "duration": 5234,
      "steps": [...],
      "error": null
    }
  ]
}
```

---

## 🎯 Performance Considerations

1. **Browser Reuse**: Single browser instance for batch execution
2. **Plan Caching**: Eliminates LLM latency on repeated tests
3. **Smart Selectors**: Reduces false negatives from DOM changes
4. **Streaming Results**: WebSocket updates show progress in real-time
5. **Video Encoding**: WebM provides good compression (2-5 MB per test)

---

## 📝 Extension Points

### **Add New Actions** (executor.js)
```javascript
case 'myaction':
  // Implement action
  break;
```

### **Add LLM Provider** (llm.js)
```javascript
if (provider === 'my-provider') {
  // Call custom LLM
}
```

### **Add New Scenario** (docs/)
```markdown
# New Scenario
- Step 1: Navigate to page
- Step 2: Perform action
```

### **Custom Validation** (validator.js)
```javascript
export function validateMyPlan(plan) {
  // Custom rules
}
```

---

## 🎓 Usage

```bash
# Install dependencies
npm install

# Start server
npm start

# Run login test
npm run test-login

# Run all tests
npm run test-agent
```

Access dashboard at: **http://localhost:4000**

---

## 📌 Summary

**QA Sentinel** combines intelligent LLM-powered test planning with robust Playwright automation. The system:
- 🧠 Understands natural language test requests
- 🎯 Generates executable automation plans
- ▶️ Runs tests with auto-healing capabilities
- 🎥 Records all successful test sessions
- 💾 Caches plans for quick reuse
- 📊 Provides real-time progress updates
- 🔍 Enables comprehensive test review

This architecture supports easy expansion with new scenarios, LLM providers, and test actions while maintaining reliability and performance.
