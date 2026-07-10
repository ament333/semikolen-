const https = require('https');
const fs = require('fs');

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

async function run() {
  const t = await fetchUrl('https://poly.pizza/m/dGkc5Kjh7EK');
  const match = t.match(/<script id="__NEXT_DATA__" type="application\/json">(.+?)<\/script>/);
  if (match) {
    const data = JSON.parse(match[1]);
    const dl = data.props.pageProps.model.Download;
    console.log('Downloading from:', dl);
    await downloadBinary(dl, 'public/models/skeleton.glb');
    console.log('Done downloading GLB!');
  } else {
    console.log('Could not parse NEXT_DATA');
  }
}
run();
