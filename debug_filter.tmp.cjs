const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("console", (msg) => errors.push(`[${msg.type()}] ${msg.text()}`));
  page.on("pageerror", (err) => errors.push(`[pageerror] ${err}`));

  await page.goto("http://localhost:3000", { waitUntil: "networkidle", timeout: 60000 });
  await page.keyboard.press("Space");
  await page.waitForTimeout(1500);

  await page.evaluate(() => {
    const el = document.querySelector("#work");
    const abs = el.getBoundingClientRect().top + window.scrollY;
    window.lenis.scrollTo(abs, { immediate: true, force: true });
  });
  await page.waitForTimeout(1000);

  const before = await page.evaluate(() => ({
    title: document.querySelector("#work h3")?.textContent,
    tag: document.querySelector("#work")?.querySelector('[class*="activeCardTag"]')?.textContent,
  }));
  console.log("BEFORE:", JSON.stringify(before));

  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const btn = buttons.find((b) => b.textContent.includes("GAMES"));
    btn.click();
  });

  const checkpoints = [500, 1500, 3000, 5000, 8000, 12000, 18000, 25000];
  let elapsed = 0;
  for (const target of checkpoints) {
    await page.waitForTimeout(target - elapsed);
    elapsed = target;
    const state = await page.evaluate(() => ({
      title: document.querySelector("#work h3")?.textContent,
      tag: document.querySelector("#work")?.querySelector('[class*="activeCardTag"]')?.textContent,
      activeFilter: document.querySelector('[class*="filterItemActive"]')?.textContent,
      blobOpacity: [...document.querySelectorAll('[class*="splashBlob"]')].map(
        (b) => getComputedStyle(b).opacity
      ),
    }));
    console.log(`t=${target}ms:`, JSON.stringify(state));
  }

  console.log("Console/page messages:", JSON.stringify(errors, null, 2));
  await browser.close();
})().catch((err) => {
  console.error("SCRIPT FAILED:", err);
  process.exit(1);
});
