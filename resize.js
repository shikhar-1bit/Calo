const Jimp = require('jimp');
async function run() {
  const image = await Jimp.read('./assets/icon.png');
  const width = image.bitmap.width;
  const height = image.bitmap.height;
  const canvas = new Jimp(width, height, 0x00000000);
  image.resize(width * 0.65, height * 0.65);
  const x = (width - image.bitmap.width) / 2;
  const y = (height - image.bitmap.height) / 2;
  canvas.composite(image, x, y);
  await canvas.writeAsync('./assets/adaptive-icon.png');
}
run();
