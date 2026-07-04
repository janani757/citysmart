import fs from 'fs';

const buf = fs.readFileSync('public/models/low_detail_animated_crowd.glb');
const jsonLen = buf.readUInt32LE(12);
const jsonStr = buf.slice(20, 20 + jsonLen).toString('utf8');
const json = JSON.parse(jsonStr);

console.log('Nodes:');
(json.nodes||[]).slice(0, 10).forEach(n => console.log(n.name, n.scale, n.translation));
