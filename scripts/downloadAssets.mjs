import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, '../public');
const modelsDir = path.join(publicDir, 'models');
const texturesDir = path.join(publicDir, 'textures');

if (!fs.existsSync(modelsDir)) fs.mkdirSync(modelsDir, { recursive: true });
if (!fs.existsSync(texturesDir)) fs.mkdirSync(texturesDir, { recursive: true });

async function downloadFile(url, dest) {
  console.log(`Downloading ${url} to ${dest}...`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.statusText}`);
  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  fs.writeFileSync(dest, buffer);
  console.log(`Successfully saved ${dest}`);
}

async function run() {
  try {
    await downloadFile(
      'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_09_1k.hdr',
      path.join(texturesDir, 'studio_small_09_1k.hdr')
    );
  } catch (e) {
    console.error('Failed to download HDRI:', e);
  }

  // Try multiple sources for a skeleton/spine
  const urls = [
    // Pmndrs skeleton
    'https://vazxmixizkinqawne.supabase.co/storage/v1/object/public/models/skeleton/model.gltf',
    // Another pmndrs asset URL
    'https://raw.githubusercontent.com/pmndrs/market-assets/main/models/skeleton/model.gltf',
    // Fallback to a known threejs example GLB if the above fail
    'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/RiggedFigure/glTF-Binary/RiggedFigure.glb'
  ];

  for (const url of urls) {
    try {
      const ext = url.endsWith('.glb') ? '.glb' : '.gltf';
      await downloadFile(url, path.join(modelsDir, `skeleton${ext}`));
      console.log('Successfully downloaded a skeleton model!');
      return;
    } catch (e) {
      console.error(`Attempt failed for ${url}`);
    }
  }
}

run();
