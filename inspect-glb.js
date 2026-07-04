import fs from 'fs';

const buf = fs.readFileSync('public/models/people.glb');
const jsonLen = buf.readUInt32LE(12);
const jsonStr = buf.slice(20, 20 + jsonLen).toString('utf8');
const json = JSON.parse(jsonStr);

console.log('=== SCENES ===');
(json.scenes||[]).forEach((s,i)=>console.log(i, s.name));

console.log('\n=== NODES ===');
(json.nodes||[]).slice(0,40).forEach((n,i)=>console.log(i, n.name, n.mesh!=null?`[mesh ${n.mesh}]`:'', n.children?`children:${n.children}`:''));

console.log('\n=== MESHES ===');
(json.meshes||[]).slice(0,20).forEach((m,i)=>console.log(i, m.name, `primitives:${m.primitives?.length}`));

console.log('\n=== ANIMATIONS ===');
(json.animations||[]).forEach((a,i)=>console.log(i, a.name));

console.log('\n=== MATERIALS ===');
(json.materials||[]).slice(0,20).forEach((m,i)=>console.log(i, m.name));
