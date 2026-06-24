const { Jimp } = require('jimp');
async function run() {
  const image = await Jimp.read('assets/adaptive-icon.png');
  const size = image.bitmap.width;
  const newSize = Math.floor(size * 0.66); // Safe zone
  const resized = await image.resize({ w: newSize, h: newSize });
  
  const bg = new Jimp({ width: size, height: size, color: 0x00000000 });
  const offset = Math.floor((size - newSize) / 2);
  bg.composite(resized, offset, offset);
  
  await bg.write('assets/adaptive-icon.png');
  console.log('Icon resized and padded successfully!');
}
run().catch(console.error);
