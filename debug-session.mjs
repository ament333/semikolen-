/**
 * debug-session.mjs — Fixed Playwright debug session.
 * Key fixes:
 *   1. Uses page.mouse.wheel() for realistic scroll (triggers Lenis properly)
 *   2. Checks WebGL support explicitly
 *   3. Longer waits for R3F to render
 *   4. Reads scroll progress from the page directly
 */

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const OUT = 'C:\\semikolen\\debug-output';
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const log = (...args) => console.log('[debug-session]', ...args);
const save = (name, data) => fs.writeFileSync(path.join(OUT, name), typeof data === 'string' ? data : JSON.stringify(data, null, 2));

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function screenshot(page, name) {
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  log(`📸 Screenshot: ${name}.png`);
}

// Wheel scroll that triggers Lenis properly
async function wheelScroll(page, deltaY, steps = 1) {
  // Move mouse to center of page first
  await page.mouse.move(720, 450);
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, deltaY);
    await sleep(60);
  }
  await sleep(400); // let Lenis smooth scroll settle
}

// Read the actual scroll progress from scrollRef via window.__scrollProgress
async function getScrollProgress(page) {
  return page.evaluate(() => {
    // Try reading from GSAP ScrollTrigger's instances
    const triggers = window.gsap?.globalTimeline?.getChildren?.(true, false, true) || [];
    if (typeof window.__scrollProgress !== 'undefined') {
      return window.__scrollProgress;
    }
    // Fall back to native scroll ratio
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    return maxScroll > 0 ? window.scrollY / maxScroll : 0;
  });
}

// Read the debug overlay content — look for the specific debug div
async function readDebugOverlay(page) {
  return page.evaluate(() => {
    // R3F Html component creates a div inside a specific wrapper
    // Look for the div containing our debug panel
    const allDivs = Array.from(document.querySelectorAll('div'));
    for (const div of allDivs) {
      const text = div.innerText || '';
      if (text.includes('FPS:') && text.includes('Progress:') && text.includes('DrawCalls:') && text.length < 2000) {
        return text;
      }
    }
    return null;
  });
}

// Check WebGL status
async function checkWebGL(page) {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return { supported: false, reason: 'No WebGL context' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      supported: true,
      version: gl instanceof WebGL2RenderingContext ? 'WebGL2' : 'WebGL1',
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown',
      vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : 'unknown',
      maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
    };
  });
}

// Check if the canvas element is rendering
async function checkCanvasState(page) {
  return page.evaluate(() => {
    const canvases = Array.from(document.querySelectorAll('canvas'));
    return canvases.map(c => ({
      width: c.width,
      height: c.height,
      styleWidth: c.style.width,
      styleHeight: c.style.height,
      parentClass: c.parentElement?.className || '',
      hasContext: !!c.getContext('webgl2') || !!c.getContext('webgl'),
      pixelData: (() => {
        try {
          const gl = c.getContext('webgl2') || c.getContext('webgl');
          if (!gl) return 'no-gl';
          const pixels = new Uint8Array(4);
          gl.readPixels(c.width/2, c.height/2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          return `rgba(${pixels[0]},${pixels[1]},${pixels[2]},${pixels[3]})`;
        } catch(e) { return 'error: ' + e.message; }
      })(),
    }));
  });
}

// Read scroll ref value via a window debug hook
async function injectScrollDebugHook(page) {
  await page.evaluate(() => {
    // Watch for scrollY changes
    let lastY = -1;
    const checkScroll = () => {
      if (window.scrollY !== lastY) {
        lastY = window.scrollY;
        window.__lastScrollY = window.scrollY;
        window.__maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        window.__scrollRatio = window.__maxScroll > 0 ? window.scrollY / window.__maxScroll : 0;
      }
    };
    window.addEventListener('scroll', checkScroll);
    window.__scrollDebugInjected = true;
  });
}

// Read GSAP ScrollTrigger progress
async function getGSAPScrollProgress(page) {
  return page.evaluate(() => {
    try {
      if (typeof ScrollTrigger !== 'undefined') {
        const instances = ScrollTrigger.getAll();
        if (instances.length > 0) return instances[0].progress;
      }
      // Try gsap global
      if (window.gsap) {
        const triggers = window.ScrollTrigger?.getAll?.() || [];
        if (triggers.length > 0) return triggers[0].progress;
      }
      return null;
    } catch(e) { return null; }
  });
}

const consoleLogs = [];
const consoleErrors = [];
const anomalies = [];

async function main() {
  log('🚀 Launching Chromium (headed, WebGL enabled)...');
  const browser = await chromium.launch({
    headless: false,
    args: [
      '--enable-webgl',
      '--enable-webgl2',
      '--ignore-gpu-blocklist',
      '--enable-gpu-rasterization',
      '--enable-accelerated-2d-canvas',
      '--no-sandbox',
      '--disable-web-security',
      '--use-gl=angle',
      '--enable-features=VaapiVideoDecoder',
    ],
    slowMo: 0,
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });

  const page = await context.newPage();

  page.on('console', msg => {
    const type = msg.type();
    const text = msg.text();
    consoleLogs.push({ type, text, time: Date.now() });
    if (text.includes('SceneDebugger') || type === 'error') {
      log(`[Console ${type}]`, text.substring(0, 200));
    }
    if (text.includes('ANOMALY') || text.includes('⚠️')) {
      anomalies.push({ type, text, time: Date.now() });
    }
  });

  page.on('pageerror', err => {
    consoleErrors.push({ type: 'pageerror', text: err.message });
    log('[PageError]', err.message);
  });

  // ── LOAD PAGE ──────────────────────────────────────────────────────────────
  log('\n[1/8] Loading page...');
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await sleep(2000);
  await screenshot(page, '01_preloader');

  // Check WebGL immediately
  const webglInfo = await checkWebGL(page);
  log('WebGL check:', JSON.stringify(webglInfo));
  save('webgl-info.json', webglInfo);

  // ── SKIP INTRO ────────────────────────────────────────────────────────────
  log('\n[2/8] Skipping intro...');
  try {
    const skipBtn = await page.waitForSelector('button', { timeout: 5000 });
    await page.bringToFront();
    await page.mouse.move(720, 450);
    await skipBtn.click();
    log('Clicked skip button');
  } catch(e) {
    log('No skip button found, continuing...');
  }
  await sleep(1000);
  await screenshot(page, '02_skip_clicked');

  // ── WAIT FOR ENGINE ──────────────────────────────────────────────────────
  log('\n[3/8] Waiting for 3D engine mount (3.5s)...');
  await sleep(3500);

  await injectScrollDebugHook(page);

  // Check canvas state BEFORE scrolling
  const canvasState = await checkCanvasState(page);
  log('Canvas state:', JSON.stringify(canvasState, null, 2));
  save('canvas-state-initial.json', canvasState);

  const initialOverlay = await readDebugOverlay(page);
  log('Initial overlay:', initialOverlay?.split('\n').slice(0, 8).join(' | ') || 'NOT FOUND');
  save('overlay-initial.txt', initialOverlay || 'NOT FOUND');
  await screenshot(page, '03_engine_mounted');

  // ── SCROLL TESTS WITH WHEEL EVENTS ──────────────────────────────────────
  log('\n[4/8] Wheel-scrolling through scenes...');

  // Focus the page to ensure wheel events fire
  await page.bringToFront();
  await page.mouse.move(720, 450);
  await sleep(500);

  const sceneScrolls = [
    { label: 'Scene1 About (5%)', wheelPx: 400, shots: 1 },
    { label: 'Scene2 City (15%)', wheelPx: 800, shots: 1 },
    { label: 'Scene2 City mid (20%)', wheelPx: 400, shots: 1 },
    { label: 'Scene3 Neural (30%)', wheelPx: 800, shots: 1 },
    { label: 'Scene4 Education (42%)', wheelPx: 800, shots: 1 },
    { label: 'Scene5 Jenga (55%)', wheelPx: 1000, shots: 1 },
    { label: 'Scene6 Projects (70%)', wheelPx: 1200, shots: 1 },
    { label: 'Scene7 Celestial (83%)', wheelPx: 1000, shots: 1 },
    { label: 'Scene8 Portal (93%)', wheelPx: 800, shots: 1 },
  ];

  const scrollReport = [];
  let screenshotIdx = 4;

  for (const step of sceneScrolls) {
    log(`\n→ Scrolling: ${step.label}`);
    // Wheel in steps of 300px
    const steps = Math.max(1, Math.floor(step.wheelPx / 300));
    const perStep = step.wheelPx / steps;
    for (let i = 0; i < steps; i++) {
      await wheelScroll(page, perStep, 1);
      await sleep(150);
    }
    await sleep(700);

    const scrollY = await page.evaluate(() => window.scrollY);
    const maxScroll = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    const nativeRatio = maxScroll > 0 ? scrollY / maxScroll : 0;

    const gsapProgress = await getGSAPScrollProgress(page);
    const overlay = await readDebugOverlay(page);
    const canvases = await checkCanvasState(page);

    // Get pixel color from 3D canvas to check if anything renders
    const mainCanvas = canvases.find(c => c.width > 100);

    log(`  scrollY=${scrollY} | native=${(nativeRatio*100).toFixed(1)}% | GSAP=${gsapProgress?.toFixed(3) || 'N/A'}`);
    log(`  Canvas pixel: ${mainCanvas?.pixelData || 'none'}`);
    log(`  Overlay (first 3 lines):`, overlay?.split('\n').slice(0, 5).join(' | ') || 'NOT FOUND');

    scrollReport.push({
      label: step.label,
      scrollY,
      maxScroll,
      nativeRatio: nativeRatio.toFixed(3),
      gsapProgress,
      overlaySnippet: overlay?.split('\n').slice(0, 8).join('\n'),
      canvasPixelCenter: mainCanvas?.pixelData,
      canvasWidth: mainCanvas?.width,
      canvasHeight: mainCanvas?.height,
    });

    const name = `scene_${String(screenshotIdx++).padStart(2, '0')}_${step.label.replace(/[^a-z0-9]/gi, '_').toLowerCase()}`;
    await screenshot(page, name);
    save(`overlay_${name}.txt`, overlay || 'NOT FOUND');

    if (overlay?.includes('⚠️') || overlay?.includes('HIDDEN IN RANGE')) {
      log(`  ⚠️ ANOMALY IN OVERLAY!`);
      save(`ANOMALY_${name}.txt`, overlay);
    }
  }

  // ── CHECK GL.INFO AT EACH FRAME ─────────────────────────────────────────
  log('\n[5/8] Checking renderer stats mid-scene...');
  // Scroll to scene 5 (Jenga) and check renderer info multiple times
  const rendererStats = await page.evaluate(() => {
    // Try to access R3F's gl info via any exposed handle
    return {
      canvases: Array.from(document.querySelectorAll('canvas')).map(c => ({
        id: c.id,
        className: c.className,
        width: c.width,
        height: c.height,
        role: c.getAttribute('role'),
      })),
      divs: Array.from(document.querySelectorAll('[class*="backgroundCanvas"]')).map(d => ({
        class: d.className,
        computedVisibility: window.getComputedStyle(d).visibility,
        computedDisplay: window.getComputedStyle(d).display,
        computedOpacity: window.getComputedStyle(d).opacity,
        zIndex: window.getComputedStyle(d).zIndex,
        rect: d.getBoundingClientRect(),
      })),
    };
  });
  log('Renderer stats:', JSON.stringify(rendererStats, null, 2));
  save('renderer-stats.json', rendererStats);

  // ── RAPID SCROLL TEST ────────────────────────────────────────────────────
  log('\n[6/8] Rapid scroll test...');
  for (let i = 0; i < 3; i++) {
    await wheelScroll(page, -10000, 1);
    await sleep(300);
    await wheelScroll(page, 10000, 1);
    await sleep(300);
  }
  await sleep(1000);
  const rapidOverlay = await readDebugOverlay(page);
  log('After rapid scroll:', rapidOverlay?.split('\n').slice(0, 5).join(' | '));
  await screenshot(page, 'rapid_scroll');

  // ── TAB SWITCH TEST ──────────────────────────────────────────────────────
  log('\n[7/8] Tab switch test...');
  await wheelScroll(page, 2000);
  await sleep(500);
  const beforeSwitchOverlay = await readDebugOverlay(page);
  log('Before tab switch:', beforeSwitchOverlay?.split('\n').slice(0, 5).join(' | '));

  // Open new tab and switch away
  const page2 = await context.newPage();
  await page2.goto('about:blank');
  await sleep(5000); // 5 second hidden
  await page2.close();
  await page.bringToFront();
  await sleep(1500);

  const afterSwitchOverlay = await readDebugOverlay(page);
  log('After tab switch:', afterSwitchOverlay?.split('\n').slice(0, 5).join(' | '));
  await screenshot(page, 'after_tab_switch');

  // ── SAVE FULL REPORT ──────────────────────────────────────────────────────
  const report = {
    timestamp: new Date().toISOString(),
    webgl: webglInfo,
    canvasStateInitial: canvasState,
    scrollReport,
    rendererStats,
    anomalies: anomalies.map(a => a.text),
    errors: consoleErrors.map(e => e.text),
    consoleMessages: consoleLogs.filter(l => l.text.includes('SceneDebugger') || l.type === 'error').map(l => l.text),
    totalConsoleMessages: consoleLogs.length,
  };
  save('full-report.json', report);

  log('\n=== SUMMARY ===');
  log('WebGL:', webglInfo.supported ? `${webglInfo.version} — ${webglInfo.renderer}` : 'NOT SUPPORTED');
  log('Anomalies:', anomalies.length);
  log('Errors:', consoleErrors.length);
  log('Output dir:', OUT);

  await browser.close();
  log('\nDone.');
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
