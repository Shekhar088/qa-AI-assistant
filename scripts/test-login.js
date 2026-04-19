import dotenv from 'dotenv';
dotenv.config();

import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const context = await browser.createContext();
  const page = await context.createPage();

  try {
    // Navigate to login page
    await page.goto('http://localhost:3000/public/dashboard.html');
    
    console.log('✓ Successfully navigated to login page');
    
    // Check if login form exists
    const loginForm = await page.$('form');
    if (loginForm) {
      console.log('✓ Login form found on page');
    } else {
      console.log('✗ Login form not found');
    }

    // Get page title
    const title = await page.title();
    console.log(`Page title: ${title}`);

  } catch (err) {
    console.error('✗ Error during login test:', err.message);
  } finally {
    await browser.close();
  }
})();
