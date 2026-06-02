import { chromium } from 'playwright';

/** @type {import('playwright').Browser|null} */
let browser = null;

async function getBrowser() {
  if (!browser) {
    browser = await chromium.launch({ headless: true });
  }
  return browser;
}

/**
 * Navigates to a URL and returns the page's visible text content.
 * @param {string} url - The URL to navigate to.
 * @returns {Promise<string>} The extracted text.
 */
export async function extractText(url) {
  const b = await getBrowser();
  const page = await b.newPage();
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    const text = await page.evaluate(() => document.body.innerText);
    return text.trim().slice(0, 10_000); // cap at 10k chars
  } finally {
    await page.close();
  }
}

/**
 * Navigates to a URL and takes a screenshot.
 * @param {string} url
 * @returns {Promise<Buffer>} PNG screenshot as a buffer.
 */
export async function screenshot(url) {
  const b = await getBrowser();
  const page = await b.newPage();
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    return page.screenshot({ type: 'png' });
  } finally {
    await page.close();
  }
}

/**
 * Shuts down the shared browser instance.
 */
export async function closeBrowser() {
  if (browser) {
    await browser.close();
    browser = null;
  }
}
