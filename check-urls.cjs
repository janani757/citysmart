const https = require('https');

const urls = [
  'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/car/model.gltf',
  'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/suv/model.gltf',
  'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/garbage-truck/model.gltf',
  'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/motorcycle/model.gltf',
  'https://raw.githubusercontent.com/BabylonJS/Assets/master/meshes/car.glb'
];

urls.forEach(url => {
  https.get(url, (res) => {
    console.log(`${res.statusCode} : ${url}`);
  }).on('error', (e) => {
    console.error(e);
  });
});
