import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { JSDOM } from 'jsdom';

// Polyfills for GLTFExporter in Node
const { window } = new JSDOM();
global.window = window;
global.document = window.document;
global.Blob = window.Blob;
global.FileReader = window.FileReader;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  console.log("Loading STL...");
  const stlData = fs.readFileSync(path.join(__dirname, '../public/models/Human_skeleton.stl'));
  
  // Convert buffer to ArrayBuffer
  const arrayBuffer = stlData.buffer.slice(stlData.byteOffset, stlData.byteOffset + stlData.byteLength);
  
  const loader = new STLLoader();
  const geometry = loader.parse(arrayBuffer);
  
  console.log("Normalizing geometry...");
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const maxDim = Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z);
  const scale = 4 / maxDim;
  geometry.scale(scale, scale, scale);
  geometry.center();
  geometry.rotateX(-Math.PI / 2);

  // Now we crop the geometry to isolate the spine mathematically!
  console.log("Isolating spine...");
  const posAttribute = geometry.getAttribute('position');
  const newPositions = [];
  const newNormals = [];
  const normalAttribute = geometry.getAttribute('normal');
  
  for (let i = 0; i < posAttribute.count; i += 3) {
    // Check all 3 vertices of the triangle
    let keep = true;
    for (let j = 0; j < 3; j++) {
      const idx = i + j;
      const x = posAttribute.getX(idx);
      const y = posAttribute.getY(idx);
      const z = posAttribute.getZ(idx);
      
      // Bounding box for spine
      if (y > 1.2) keep = false; // Skull
      if (y < -0.1) keep = false; // Pelvis/Legs
      if (Math.abs(x) > 0.25) keep = false; // Arms/lateral ribs
      if (z > 0.0) keep = false; // Front ribs
    }
    
    if (keep) {
      for (let j = 0; j < 3; j++) {
        const idx = i + j;
        newPositions.push(posAttribute.getX(idx), posAttribute.getY(idx), posAttribute.getZ(idx));
        if (normalAttribute) {
          newNormals.push(normalAttribute.getX(idx), normalAttribute.getY(idx), normalAttribute.getZ(idx));
        }
      }
    }
  }

  const spineGeometry = new THREE.BufferGeometry();
  spineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(newPositions, 3));
  if (normalAttribute) {
    spineGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(newNormals, 3));
  }
  
  const material = new THREE.MeshStandardMaterial({ color: 0xe0e0e0, roughness: 0.3, metalness: 0.5 });
  const mesh = new THREE.Mesh(spineGeometry, material);
  mesh.name = "Spine";

  const scene = new THREE.Scene();
  scene.add(mesh);

  console.log("Exporting to GLB...");
  const exporter = new GLTFExporter();
  exporter.parse(
    scene,
    (glb) => {
      fs.writeFileSync(path.join(__dirname, '../public/models/spine.glb'), Buffer.from(glb));
      console.log("Successfully created public/models/spine.glb!");
    },
    (error) => {
      console.error("Export failed:", error);
    },
    { binary: true }
  );
}

run();
