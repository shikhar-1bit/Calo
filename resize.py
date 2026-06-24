from PIL import Image

img = Image.open('./assets/icon.png')
w, h = img.size
new_w, new_h = int(w * 0.65), int(h * 0.65)
img = img.resize((new_w, new_h), Image.Resampling.LANCZOS)

canvas = Image.new('RGBA', (w, h), (0, 0, 0, 0))
canvas.paste(img, ((w - new_w) // 2, (h - new_h) // 2))

canvas.save('./assets/adaptive-icon.png')
