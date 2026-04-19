import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RECORDINGS_DIR = path.join(__dirname, '..', 'recordings');
const METADATA_FILE = path.join(RECORDINGS_DIR, 'metadata.json');

// Ensure recordings directory exists
if (!fs.existsSync(RECORDINGS_DIR)) {
  fs.mkdirSync(RECORDINGS_DIR, { recursive: true });
}

/**
 * Initialize metadata file if it doesn't exist
 */
function ensureMetadataFile() {
  if (!fs.existsSync(METADATA_FILE)) {
    fs.writeFileSync(METADATA_FILE, JSON.stringify({ recordings: [] }, null, 2));
  }
}

/**
 * Save recording metadata
 */
export function saveRecording(data) {
  ensureMetadataFile();
  const metadata = JSON.parse(fs.readFileSync(METADATA_FILE, 'utf8'));
  
  const recording = {
    id: Date.now().toString(),
    title: data.title,
    module: data.module,
    scenario: data.scenario,
    filename: data.filename,
    status: data.status, // 'pass' or 'fail'
    timestamp: new Date().toISOString(),
    duration: data.duration,
    steps: data.steps || [],
    error: data.error || null,
  };
  
  metadata.recordings.unshift(recording); // Add to beginning
  fs.writeFileSync(METADATA_FILE, JSON.stringify(metadata, null, 2));
  
  return recording;
}

/**
 * Get all recordings
 */
export function getAllRecordings() {
  ensureMetadataFile();
  const metadata = JSON.parse(fs.readFileSync(METADATA_FILE, 'utf8'));
  return metadata.recordings;
}

/**
 * Get recording by ID
 */
export function getRecordingById(id) {
  const recordings = getAllRecordings();
  return recordings.find(r => r.id === id);
}

/**
 * Get recording file path
 */
export function getRecordingPath(filename) {
  return path.join(RECORDINGS_DIR, filename);
}

/**
 * Delete recording
 */
export function deleteRecording(id) {
  ensureMetadataFile();
  const metadata = JSON.parse(fs.readFileSync(METADATA_FILE, 'utf8'));
  const recording = metadata.recordings.find(r => r.id === id);
  
  if (recording) {
    // Delete video file
    const videoPath = getRecordingPath(recording.filename);
    if (fs.existsSync(videoPath)) {
      fs.unlinkSync(videoPath);
    }
    
    // Remove from metadata
    metadata.recordings = metadata.recordings.filter(r => r.id !== id);
    fs.writeFileSync(METADATA_FILE, JSON.stringify(metadata, null, 2));
    
    return true;
  }
  
  return false;
}

/**
 * Get recording statistics
 */
export function getRecordingStats() {
  const recordings = getAllRecordings();
  const total = recordings.length;
  const passed = recordings.filter(r => r.status === 'pass').length;
  const failed = recordings.filter(r => r.status === 'fail').length;
  
  return {
    total,
    passed,
    failed,
    passRate: total > 0 ? ((passed / total) * 100).toFixed(2) : 0,
  };
}

/**
 * Get recordings for a specific module
 */
export function getRecordingsByModule(module) {
  const recordings = getAllRecordings();
  return recordings.filter(r => r.module === module);
}
