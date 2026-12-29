"""주보 사진에서 한 쪽을 반듯하게 펴서 img/dept에 넣어요.

python3 youth/pages.py 사진.jpg 2027-01-03 1 "왼위x,왼위y 오른위x,오른위y 오른아래x,오른아래y 왼아래x,왼아래y" [--cut 0.82] [--hide "x1,y1,x2,y2" ...]

- 쪽 번호: 1 표지, 2 예배순서, 3 묵상노트, 4 광고
- 평소에는 --cut, --hide 없이 원본 그대로 써요. 선생님이 부탁하실 때만 씁니다.
- --cut  : 이 비율 아래를 잘라요
- --hide : 편 뒤의 비율(0~1)로 적은 네모를 종이 색으로 덮어요
"""
import argparse, pathlib
import numpy as np
from PIL import Image, ImageOps, ImageFilter, ImageDraw

a = argparse.ArgumentParser()
a.add_argument('photo'); a.add_argument('date'); a.add_argument('page', type=int, choices=range(1, 13)); a.add_argument('corners')
a.add_argument('--cut', type=float, default=1); a.add_argument('--hide', nargs='*', default=[])
a = a.parse_args()

im = ImageOps.exif_transpose(Image.open(a.photo)).convert('RGB')
q = [tuple(float(v) for v in p.split(',')) for p in a.corners.split()]
assert len(q) == 4 and all(len(p) == 2 for p in q), '모서리 네 곳을 왼쪽 위부터 시계 방향으로 적어 주세요.'
dist = lambda m, n: ((m[0] - n[0]) ** 2 + (m[1] - n[1]) ** 2) ** .5
wide, tall = max(dist(q[0], q[1]), dist(q[3], q[2])), max(dist(q[0], q[3]), dist(q[1], q[2]))
W = 1600; H = round(W * tall / wide)

def coeffs(src):  # 결과의 네 모서리 -> 사진의 네 모서리
    M, V = [], []
    for (x, y), (u, v) in zip([(0, 0), (W, 0), (W, H), (0, H)], src):
        M += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; V += [u, v]
    for i in range(8):
        p = max(range(i, 8), key=lambda r: abs(M[r][i])); M[i], M[p] = M[p], M[i]; V[i], V[p] = V[p], V[i]
        for r in range(8):
            if r != i:
                f = M[r][i] / M[i][i]; M[r] = [m - f * n for m, n in zip(M[r], M[i])]; V[r] -= f * V[i]
    return [V[i] / M[i][i] for i in range(8)]

out = im.transform((W, H), Image.Transform.PERSPECTIVE, coeffs(q), Image.Resampling.BICUBIC)
# 조명 얼룩을 지워 종이를 희게: 넓게 번진 밝은 색으로 나눠요
small = out.resize((W // 8, H // 8)).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(14)).resize((W, H))
o, b = np.asarray(out, float), np.asarray(small, float)
lum = b.mean(axis=2, keepdims=True)
gain = np.where(lum > 110, 250 / np.maximum(b, 1), 250 / max(lum.max(), 1))  # 짙은 그림 자리는 건드리지 않아요
flat = Image.fromarray(np.clip(o * gain, 0, 255).astype('uint8'))
out = ImageOps.autocontrast(flat, cutoff=(0.5, 0.5), preserve_tone=True).filter(ImageFilter.UnsharpMask(1.6, 70, 2))
g = ImageDraw.Draw(out)
for h in a.hide:
    x1, y1, x2, y2 = (float(v) for v in h.split(',')); g.rectangle((x1 * W, y1 * H, x2 * W, y2 * H), fill='white')
if a.cut < 1: out = out.crop((0, 0, W, round(H * a.cut)))
name = 'youth-' + a.date.replace('-', '') + '-p%d' % a.page
path = pathlib.Path(__file__).resolve().parent.parent / 'img/dept' / (name + '.jpg')
out.save(path, quality=86, optimize=True, progressive=True)
print(name, out.size, path.stat().st_size // 1024, 'KB')
