import https from 'https';

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

async function run() {
  const html = await fetchUrl('https://github.com/search?q=path%3A*.glb+human+spine&type=code');
  const regex = /href="([^"]+\.glb)"/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    console.log('https://github.com' + match[1]);
  }
}
run();
