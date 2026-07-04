import fs from 'fs';
import https from 'https';
import path from 'path';

const urls = {
  car: 'https://raw.githubusercontent.com/BabylonJS/Assets/master/meshes/car.glb',
  ferrari: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/ferrari.glb',
};

const dir = path.join(process.cwd(), 'public', 'models');
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

for (const [name, url] of Object.entries(urls)) {
  const dest = path.join(dir, `${name}.glb`);
  https.get(url, (res) => {
    if (res.statusCode === 200) {
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on('finish', () => {
        file.close();
        console.log(`Downloaded ${name}.glb`);
      });
    } else {
      console.error(`Failed ${name}: ${res.statusCode}`);
    }
  }).on('error', err => console.error(err));
}
