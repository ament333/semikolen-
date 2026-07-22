import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, '../public');
const modelsDir = path.join(publicDir, 'models');
if (!fs.existsSync(modelsDir)) fs.mkdirSync(modelsDir, { recursive: true });

async function downloadHF() {
  try {
    // We search huggingface spaces/datasets for 'skeleton' or 'anatomy'
    console.log("Searching Hugging Face...");
    // Just use a known HuggingFace model repo if possible, or try to search
    // Often 3D models are uploaded to the hub. Let's search for repos containing "skeleton" 
    const search = await fetch('https://huggingface.co/api/models?search=skeleton');
    const repos = await search.json();
    
    for (const repo of repos) {
      if (repo.id) {
        // Try to fetch the tree to find a .glb
        const treeUrl = `https://huggingface.co/api/models/${repo.id}/tree/main`;
        const treeRes = await fetch(treeUrl);
        if (!treeRes.ok) continue;
        const files = await treeRes.json();
        
        const glbFile = files.find(f => f.path.endsWith('.glb'));
        if (glbFile) {
          const downloadUrl = `https://huggingface.co/${repo.id}/resolve/main/${glbFile.path}`;
          console.log(`Found GLB: ${downloadUrl}`);
          const fileRes = await fetch(downloadUrl);
          const buffer = await fileRes.arrayBuffer();
          fs.writeFileSync(path.join(modelsDir, 'skeleton.glb'), Buffer.from(buffer));
          console.log("Successfully downloaded skeleton.glb from Hugging Face!");
          return;
        }
      }
    }
    console.log("No skeleton GLB found on HF API search.");
  } catch (e) {
    console.error(e);
  }
}

downloadHF();
