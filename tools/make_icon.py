"""生成应用图标源图（CI 与本地共用）：暖纸底 + 刻字「宾」"""
from PIL import Image, ImageDraw, ImageFont
import os

S = 1024
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
# 皮革棕外框
d.rounded_rectangle([40, 40, S - 40, S - 40], radius=200, fill=(139, 115, 85, 255))
# 内嵌暖纸面
d.rounded_rectangle([90, 90, S - 90, S - 90], radius=150, fill=(212, 196, 168, 255))
d.rounded_rectangle([110, 110, S - 110, S - 110], radius=130, outline=(247, 242, 233, 120), width=8)
# 中央刻字（先白色下沿高光再深棕主字）
font = ImageFont.truetype(os.environ.get('ICON_FONT', 'C:/Windows/Fonts/msyhbd.ttc'), 560)
d.text((S // 2, S // 2 + 8), '宾', font=font, fill=(255, 255, 240, 90), anchor='mm')
d.text((S // 2, S // 2), '宾', font=font, fill=(97, 78, 54, 255), anchor='mm')

out = os.path.join(os.path.dirname(__file__), 'icon-src.png')
img.save(out)
print('icon-src.png generated:', out)
