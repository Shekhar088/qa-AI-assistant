import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RECORDINGS_DIR = path.join(__dirname, '..', 'recordings');

/**
 * Helper: Smart Click
 * Tries the primary selector, then falls back to text or roles 
 * if the primary selector fails.
 */
async function smartClick(page, step) {
  try {
    // Primary attempt
    await page.click(step.selector, { timeout: 3000 });
    return 'primary';
  } catch {
    // Fallback 1: Try by visible text
    if (step.label || step.value) {
      try {
        const textToFind = step.label || step.value;
        await page.getByText(textToFind, { exact: false }).click({ timeout: 2000 });
        return 'text-fallback';
      } catch {}
    }
    // Fallback 2: Try by role (Button, Link, etc.)
    try {
      await page.locator(`role=button[name="${step.selector}"]`).click({ timeout: 2000 });
      return 'role-fallback';
    } catch {}
    
    throw new Error(`Selector not found or not clickable: ${step.selector}`);
  }
}

/**
 * Main Execution Engine
 */
export async function runSteps(steps, { browser, baseUrl, onStep, onLog, recordingOptions = null }) {
  let internalBrowser = browser;
  let ownsBrowser = false;

  // 1. HYBRID CHECK: If no browser provided, launch one locally
  if (!internalBrowser) {
    if (onLog) onLog('Executor: No browser provided, launching internal instance...', 'info');
    internalBrowser = await chromium.launch({ headless: false });
    ownsBrowser = true;
  }

  // 2. Setup Context & Page with optional video recording
  const contextOptions = {
    viewport: { width: 1280, height: 720 },
    userAgent: 'QA-Agent-Bot/1.0'
  };

  // Add video recording if options provided
  if (recordingOptions && recordingOptions.enabled) {
    if (!global._recordingsDirCreated) {
      if (!fs.existsSync(RECORDINGS_DIR)) {
        fs.mkdirSync(RECORDINGS_DIR, { recursive: true });
      }
      global._recordingsDirCreated = true;
    }
    
    // Playwright will auto-generate the filename, we'll rename it after
    contextOptions.recordVideo = { dir: RECORDINGS_DIR };
  }
  
  const context = await internalBrowser.newContext(contextOptions);
  
  const page = await context.newPage();
  page.setDefaultTimeout(10000); 

  const results = [];
  let status = 'success';
  let error = null;
  let recordingFile = null;
  const startTime = Date.now();


  try {
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      
      if (onStep) onStep(i, step, 'running');
      if (onLog) onLog(`Step ${i + 1}: ${step.action} ${step.selector || step.value || ''}`, 'info');

      try {
        switch (step.action.toLowerCase()) {
          case 'navigate':
          case 'goto':
            const targetUrl = step.value.startsWith('http') ? step.value : `${baseUrl}${step.value}`;
            await page.goto(targetUrl, { waitUntil: 'networkidle' });
            break;

          case 'click':
            // Using the smartClick helper for better reliability
            const clickType = await smartClick(page, step);
            if (clickType !== 'primary' && onLog) {
              onLog(`Used ${clickType} for: ${step.selector}`, 'warn');
            }
            break;

          case 'type':
          case 'fill':
            await page.waitForSelector(step.selector, { state: 'visible' });
            await page.fill(step.selector, step.value);
            console.log("Hey");
            break;

          case 'press':
            await page.press(step.selector, step.value);
            break;

          case 'wait':
            if (!isNaN(step.value)) {
              await page.waitForTimeout(parseInt(step.value));
            } else {
              await page.waitForSelector(step.value);
            }
            break;

          case 'expecturl':
          case 'verifyurl':
            const expected = step.value.startsWith('http') ? step.value : `${baseUrl}${step.value}`;
            await page.waitForURL(url => {
                const current = url.toString().toLowerCase();
                const target = expected.toLowerCase();
                return current.includes(target) || target.includes(current);
            }, { timeout: 7000 });
            break;

          case 'verify':
          case 'assert':
          case 'expect':
            if (step.value) {
              // Wait for text to appear in the element
              await page.waitForSelector(`${step.selector}:has-text("${step.value}")`, { state: 'visible' });
            } else {
              await page.waitForSelector(step.selector, { state: 'visible' });
            }
            break;

          case 'waitfornavigation':
            await page.waitForLoadState('networkidle', { timeout: 10000 });
            break;

          case 'asserttext':
            await page.waitForSelector(step.selector, { state: 'visible' });
            const content = await page.textContent(step.selector);
            if (!content.includes(step.value)) {
              throw new Error(`Text validation failed. Expected "${step.value}" but found "${content}"`);
            }
            break;

          default:
            throw new Error(`Unknown action: ${step.action}`);
        }

        results.push({ index: i, step, status: 'success' });
        if (onStep) onStep(i, step, 'success');

      } catch (stepError) {
        status = 'failed';
        error = stepError.message;
        const failureDetail = `Step ${i} (${step.action}) failed: ${stepError.message}`;
        
        results.push({ index: i, step, status: 'failed', error: failureDetail });
        if (onStep) onStep(i, step, 'failed');
        if (onLog) onLog(failureDetail, 'error');
        break; 
      }
    }
  } finally {
    // Keep visible for a moment for the user
    await page.waitForTimeout(1500);
    
    // Finalize video recording BEFORE closing anything
    if (recordingOptions && recordingOptions.enabled) {
      try {
        const video = page.video();
        if (video) {
          // Get the video path BEFORE closing the page
          const autoGeneratedPath = await video.path();
          
          // Now close the page to finalize the video stream
          try {
            await page.close();
          } catch (e) {
            // Page close might have errors, but video might still be saved
            if (onLog) onLog(`Warning closing page: ${e.message}`, 'warn');
          }
          
          // Wait for the video file to be fully written
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Check if auto-generated file exists
          if (autoGeneratedPath && fs.existsSync(autoGeneratedPath)) {
            // Rename the auto-generated file to our desired filename
            const targetPath = path.join(RECORDINGS_DIR, recordingOptions.filename);
            try {
              fs.renameSync(autoGeneratedPath, targetPath);
              recordingFile = recordingOptions.filename;
              if (onLog) onLog(`Video recording saved: ${recordingFile}`, 'info');
            } catch (renameErr) {
              if (onLog) onLog(`Failed to rename video file: ${renameErr.message}`, 'warn');
              // Even if rename fails, mark recording as saved with auto-generated name
              recordingFile = path.basename(autoGeneratedPath);
            }
          } else if (autoGeneratedPath) {
            if (onLog) onLog(`Video file not found at: ${autoGeneratedPath}`, 'warn');
          }
        }
      } catch (err) {
        if (onLog) onLog(`Failed to finalize recording: ${err.message}`, 'warn');
      }
    } else {
      // Close page normally if no recording
      try {
        await page.close();
      } catch (e) {
        // Page might already be closed
      }
    }
    
    // Close the context
    try {
      await context.close();
    } catch (e) {
      // Context might already be closed
    }
    
    // 3. ONLY close the browser if we launched it here
    if (ownsBrowser) {
      try {
        await internalBrowser.close();
      } catch (e) {
        // Browser might already be closing
      }
    }
  }

  const duration = Date.now() - startTime;
  return { status, results, error, recordingFile, duration };
}