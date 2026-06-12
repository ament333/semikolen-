const { chromium } = require('playwright');
const fs = require('fs');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  const logs = [];
  page.on('console', msg => {
    logs.push(`[CONSOLE ${msg.type()}]: ${msg.text()}`);
  });
  
  page.on('pageerror', err => {
    logs.push(`[UNCAUGHT ERROR]: ${err.message}\nStack:\n${err.stack}`);
  });

  try {
    console.log("Navigating to http://127.0.0.1:3000...");
    await page.goto('http://127.0.0.1:3000', { waitUntil: 'load', timeout: 15000 });
    console.log("Page loaded. Waiting 5 seconds for WebGL/3D errors...");
    await page.waitForTimeout(5000);
  } catch (e) {
    logs.push(`[NAVIGATION ERROR]: ${e.message}`);
  }

  fs.writeFileSync('console_logs.txt', logs.join('\n'));
  console.log("Logs saved to console_logs.txt");
  await browser.close();
}

run();
