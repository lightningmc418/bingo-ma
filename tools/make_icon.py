"""生成应用图标源图（CI 与本地共用）：暖纸底 + 刻字「宾」（无中文字体时回退 M&A）"""
from PIL import Image, ImageDraw, ImageFont
import os, glob

S = 1024
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
# 皮革棕外框
d.rounded_rectangle([40, 40, S - 40, S - 40], radius=200, fill=(139, 115, 85, 255))
# 内嵌暖纸面
d.rounded_rectangle([90, 90, S - 90, S - 90], radius=150, fill=(212, 196, 168, 255))
d.rounded_rectangle([110, 110, S - 110, S - 110], radius=130, outline=(247, 242, 233, 120), width=8)

FONT_CANDIDATES = [
    os.environ.get('ICON_FONT', ''),
    'C:/Windows/Fonts/msyhbd.ttc', 'C:/Windows/Fonts/msyh.ttc',       # Windows 微软雅黑
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',            # Ubuntu Noto CJK
    '/usr/share/fonts/truetype/wqy/wqy-microhei.ttc',                 # WenQuanYi
]
glyph, font = '宾', None
for path in FONT_CANDIDATES:
    if path and os.path.exists(path):
        try:
            font = ImageFont.truetype(path, 560)
            break
        except Exception:
            font = None
if font is None:
    cands = glob.glob('/usr/share/fonts/**/*.tt*', recursive=True)
    for p in cands:
        try:
            f = ImageFont.truetype(p, 560)
            if f.getbbox('宾') and f.getbbox('宾')[2] - f.getbbox('宾')[0] < 700:
                font = f
                break
        except Exception:
            continue
if font is None:
    glyph = 'M&A'
    font = ImageFont.truetype('DejaVuSans-Bold.ttf', 420) if os.path.exists('DejaVuSans-Bold.ttf') else ImageFont.load_default()

# 先白色下沿高光再深棕主字（刻字效果）
d.text((S // 2, S // 2 + 8), glyph, font=font, fill=(255, 255, 240, 90), anchor='mm')
d.text((S // 2, S // 2), glyph, font=font, fill=(97, 78, 54, 255), anchor='mm')

out = os.path.join(os.path.dirname(__file__), 'icon-src.png')
img.save(out)
print('icon-src.png generated:', out, '| glyph:', glyph)
