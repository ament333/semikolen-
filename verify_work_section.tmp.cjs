const { chromium } = require("playwright");

const shotDir = "C:/Users/Lenovo/AppData/Local/Temp/claude/C--semikolen/2170783e-6ba0-41f3-a4b1-87d2fe777c66/scratchpad/shots";
require("fs").mkdirSync(shotDir, { recursive: true });

const shot = (page, name) =>
  page.screenshot({
    path: `${shotDir}/${name}.png`,
    animations: "disabled",
    timeout: 60000,
  });

const clickByText = (page, text) =>
  page.evaluate((needle) => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const btn = buttons.find((b) => b.textContent.includes(needle));
    if (!btn) return false;
    btn.click();
    return true;
  }, text);

const clickByLabel = (page, label) =>
  page.evaluate((l) => {
    const el = document.querySelector(`[aria-label="${l}"]`);
    if (!el) return false;
    el.click();
    return true;
  }, label);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(String(err)));

  await page.goto("http://localhost:3000", { waitUntil: "networkidle", timeout: 60000 });

  await page.keyboard.press("Space");
  await page.waitForTimeout(1500);

  await page.evaluate(() => {
    const el = document.querySelector("#work");
    const abs = el.getBoundingClientRect().top + window.scrollY;
    window.lenis.scrollTo(abs, { immediate: true, force: true });
  });
  await page.waitForTimeout(1500);

  await shot(page, "1_before");

  // Note: this headless/software-GPU environment runs GSAP timelines far
  // slower than real hardware-accelerated browsers (confirmed via
  // instrumented trace: ~20-25s here for a timeline authored at ~1.4s),
  // so waits are generous purely for verification purposes.
  const clickedGames = await clickByText(page, "GAMES");
  console.log("Clicked GAMES filter:", clickedGames);
  await page.waitForTimeout(1200); // blobs mid-cover
  await shot(page, "2_during_filter");
  await page.waitForTimeout(24000); // let the (slowed-down) transition fully settle
  await shot(page, "3_after_filter");

  const clickedNext = await clickByLabel(page, "Next project");
  console.log("Clicked Next project:", clickedNext);
  await page.waitForTimeout(1200);
  await shot(page, "4_during_next");
  await page.waitForTimeout(24000);
  await shot(page, "5_after_next");

  console.log("Console/page errors:", JSON.stringify(errors, null, 2));

  await browser.close();
})().catch((err) => {
  console.error("SCRIPT FAILED:", err);
  process.exit(1);
});
