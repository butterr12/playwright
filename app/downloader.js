const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const DOWNLOAD_DIR = path.resolve(__dirname, '..', 'downloads');
if (!fs.existsSync(DOWNLOAD_DIR)) fs.mkdirSync(DOWNLOAD_DIR);

const AUTH_FILE = path.resolve(__dirname, '..', 'auth.json');

async function download(username, password) {
  const browser = await chromium.launch({ headless: true });

  const contextOptions = { acceptDownloads: true };
  if (fs.existsSync(AUTH_FILE)) {
    contextOptions.storageState = AUTH_FILE;
  }

  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();

  await page.goto('https://uvle.upd.edu.ph/login/index.php');

  const isLoggedIn = await page.locator('#username').count() === 0;
  if (!isLoggedIn) {
    await page.fill('#username', username);
    await page.fill('#password', password);
    await page.click('#loginbtn');
    await page.waitForLoadState('networkidle');
    await context.storageState({ path: AUTH_FILE });
  }

  await page.goto('https://uvle.upd.edu.ph/course/view.php?id=25875');
  await page.waitForLoadState('networkidle');

  await context.route('**', async (route) => {
    const response = await route.fetch();
    const contentType = response.headers()['content-type'] || '';
    if (contentType.includes('application/pdf')) {
      const headers = response.headers();
      const disposition = (headers['content-disposition'] || 'inline').replace('inline', 'attachment');
      await route.fulfill({ response, headers: { ...headers, 'content-disposition': disposition } });
    } else {
      await route.continue();
    }
  });

  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByText('Lecture 0').first().click(),
  ]);

  const filename = dl.suggestedFilename();
  const savePath = path.join(DOWNLOAD_DIR, filename);
  await dl.saveAs(savePath);
  await browser.close();

  return { filename, savePath };
}

module.exports = { download };
