import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, '../public');
const modelsDir = path.join(publicDir, 'models');

if (!fs.existsSync(modelsDir)) fs.mkdirSync(modelsDir, { recursive: true });

async function scrapePolyPizza() {
  console.log('Starting puppeteer to scrape poly.pizza for a skeleton...');
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  
  try {
    await page.goto('https://poly.pizza/search/skeleton');
    await page.waitForSelector('a[href^="/m/"]');
    
    // Get the first model link
    const modelHref = await page.evaluate(() => {
      const a = document.querySelector('a[href^="/m/"]');
      return a ? a.href : null;
    });

    if (!modelHref) throw new Error('No model found');
    console.log(`Found model page: ${modelHref}`);

    await page.goto(modelHref);
    
    // Look for a download button or a raw .glb link in the page source
    // Poly pizza usually has a direct download link like href="... .glb" or we can intercept requests
    const glbUrl = await page.evaluate(() => {
      // Find a link that ends in .glb or contains download
      const links = Array.from(document.querySelectorAll('a'));
      const downloadLink = links.find(a => a.href.includes('.glb') || a.innerText.toLowerCase().includes('download'));
      return downloadLink ? downloadLink.href : null;
    });

    if (glbUrl) {
      console.log(`Found GLB download URL: ${glbUrl}`);
      const res = await fetch(glbUrl);
      if (res.ok) {
        const buffer = await res.arrayBuffer();
        fs.writeFileSync(path.join(modelsDir, 'skeleton.glb'), Buffer.from(buffer));
        console.log('Successfully downloaded skeleton.glb from Poly Pizza!');
        await browser.close();
        return;
      }
    }
    console.log('Could not find a direct GLB link on Poly Pizza.');
  } catch (e) {
    console.error('Scraping failed:', e);
  } finally {
    await browser.close();
  }
}

scrapePolyPizza();
