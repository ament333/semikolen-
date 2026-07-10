const https = require('https');
const fs = require('fs');
const path = require('path');

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function downloadBinary(url, dest) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return downloadBinary(res.headers.location, dest).then(resolve).catch(reject);
      }
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on('finish', () => resolve());
    }).on('error', reject);
  });
}

async function scrape() {
  try {
    const html = await fetchUrl('https://poly.pizza/search/skeleton');
    const match = html.match(/href="(\/m\/[^"]+)"/);
    if (!match) {
      console.log('No model found');
      return;
    }
    const modelUrl = 'https://poly.pizza' + match[1];
    console.log('Model page:', modelUrl);
    
    const modelHtml = await fetchUrl(modelUrl);
    // Find href that ends with .glb
    const glbMatch = modelHtml.match(/href="([^"]+\.glb)"/);
    if (!glbMatch) {
      console.log('No GLB link found');
      return;
    }
    let glbUrl = glbMatch[1];
    if (glbUrl.startsWith('/')) glbUrl = 'https://poly.pizza' + glbUrl;
    
    console.log('GLB URL:', glbUrl);
    await downloadBinary(glbUrl, path.join(__dirname, '../public/models/skeleton.glb'));
    console.log('Successfully saved to public/models/skeleton.glb');
  } catch (e) {
    console.error(e);
  }
}
scrape();
