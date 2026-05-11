const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const DOWNLOAD_DIR = path.resolve(__dirname, 'downloads');
if (!fs.existsSync(DOWNLOAD_DIR)) fs.mkdirSync(DOWNLOAD_DIR);

const AUTH_FILE = path.resolve(__dirname, 'auth.json');

(async () => {
  const browser = await chromium.launch({ headless: false });

  // Reuse saved session if available, otherwise log in fresh
  const contextOptions = { acceptDownloads: true };
  if (fs.existsSync(AUTH_FILE)) {
    contextOptions.storageState = AUTH_FILE;
  }

  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();

  // --- LOGIN ---
  await page.goto('https://uvle.upd.edu.ph/login/index.php');

  // Only fill login form if not already logged in
  const isLoggedIn = await page.locator('#username').count() === 0;
  if (!isLoggedIn) {
    await page.fill('#username', process.env.UVLE_USERNAME);
    await page.fill('#password', process.env.UVLE_PASSWORD);
    await page.click('#loginbtn');
    await page.waitForLoadState('networkidle');

    // Save session so future runs skip login
    await context.storageState({ path: AUTH_FILE });
    console.log('Logged in and session saved.');
  } else {
    console.log('Reusing saved session.');
  }

  // --- NAVIGATE TO CS 145 ---
  await page.goto('https://uvle.upd.edu.ph/course/view.php?id=25875');
  await page.waitForLoadState('networkidle');
  console.log('Navigated to CS 145.');

  // --- DOWNLOAD LECTURE 0 ---
  // Intercept PDF responses and force them to download instead of opening inline
  await context.route('**', async (route, request) => {
    const response = await route.fetch();
    const contentType = response.headers()['content-type'] || '';
    if (contentType.includes('application/pdf')) {
      await route.fulfill({
        response,
        headers: {
          ...response.headers(),
          'content-disposition': 'attachment',
        },
      });
    } else {
      await route.continue();
    }
  });

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByText('Lecture 1').first().click(),
  ]);

  const savePath = path.join(DOWNLOAD_DIR, download.suggestedFilename());
  await download.saveAs(savePath);
  console.log('Downloaded');

  await browser.close();
})();
