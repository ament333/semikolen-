import { chromium } from "playwright";

const OUT_DIR = "C:\\Users\\Lenovo\\AppData\\Local\\Temp\\claude\\C--semikolen\\9cfd7302-9cc4-4908-80a2-205723d1de8e\\scratchpad";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });

const consoleErrors = [];
page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text());
});
page.on("pageerror", (err) => consoleErrors.push(String(err)));

await page.goto("http://localhost:3001/", { waitUntil: "domcontentloaded", timeout: 30000 });

try {
  const skipBtn = await page.waitForSelector("text=SKIP INTRO", { timeout: 8000 });
  await skipBtn.click();
} catch {}
await page.waitForTimeout(3000);

const pinInfo = await page.evaluate(() => {
  const el = document.querySelector("#showcase-gallery");
  const spacer = el ? el.closest(".pin-spacer") : null;
  return spacer ? { offsetTop: spacer.offsetTop, offsetHeight: spacer.offsetHeight } : null;
});
console.log("pinInfo:", pinInfo);
if (!pinInfo) throw new Error("no pin-spacer found");

const pinTop = pinInfo.offsetTop;
const pinScrollRange = pinInfo.offsetHeight - 900; // subtract one viewport height (the actual scrub distance)

async function jumpTo(y) {
  return page.evaluate((yy) => {
    window.lenis.scrollTo(yy, { immediate: true });
    return window.lenis.scroll;
  }, y);
}

async function shoot(path) {
  await page.screenshot({ path, timeout: 60000 });
}

// Land solidly inside the pin (a bit past the very start) and step
// through the climb at several points.
const offsets = [50, 800, 1600, 2400, 3200, 4000, 4800, 5600, 6400, 7200, 7900];
for (let i = 0; i < offsets.length; i++) {
  const y = pinTop + offsets[i];
  console.log(`jump to pinTop+${offsets[i]} = ${y}, scroll now:`, await jumpTo(y));
  await page.waitForTimeout(1500);
  await shoot(`${OUT_DIR}/g8_${String(i).padStart(2, "0")}.png`);
}

console.log("CONSOLE_ERRORS_START");
console.log(JSON.stringify(consoleErrors, null, 2));
console.log("CONSOLE_ERRORS_END");
await browser.close();
