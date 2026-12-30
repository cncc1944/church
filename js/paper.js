/* 부서 주보 자동 정리: 사진을 펴고 쪽으로 나누는 일, 읽은 글을 공지·묵상 노트·예배위원으로 나누는 일.
   화면은 admin.js가 그리고, 글자는 서버(Paper.gs)가 읽어요. */
(function () {
  'use strict';
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function ctx(c) { return c.getContext('2d', { willReadFrequently: true }); }
  function load(file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(u); no({ code: 'bad_file' }); };
      im.onload = function () {
        var k = Math.min(1, 3000 / Math.max(im.naturalWidth, im.naturalHeight)), c = canvas(im.naturalWidth * k, im.naturalHeight * k), g = ctx(c);
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c);
      };
      im.src = u;
    });
  }
  function turn(c) { var o = canvas(c.height, c.width), g = ctx(o); g.translate(o.width, 0); g.rotate(Math.PI / 2); g.drawImage(c, 0, 0); return o; }
  function gray(c) { var d = ctx(c).getImageData(0, 0, c.width, c.height).data, G = new Uint8Array(c.width * c.height); for (var i = 0, j = 0; i < G.length; i++, j += 4) G[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8; return G; }

  /** 책상 위에서 찍은 사진이면 종이의 네 모서리(0~1)를 찾아요. 스캔한 것이면 전체를 써요 */
  function corners(c) {
    var full = [[0, 0], [1, 0], [1, 1], [0, 1]], k = 360 / Math.max(c.width, c.height), s = canvas(c.width * k, c.height * k), w = s.width, h = s.height;
    ctx(s).drawImage(c, 0, 0, w, h);
    var G = gray(s), H = new Array(256).fill(0), i, sum = 0, n = G.length;
    for (i = 0; i < n; i++) { H[G[i]]++; sum += G[i]; }
    for (var t = 0, wb = 0, sb = 0, best = -1, T = 128; t < 256; t++) { wb += H[t]; if (!wb || wb === n) continue; sb += t * H[t]; var m = sb / wb - (sum - sb) / (n - wb), v = wb * (n - wb) * m * m; if (v > best) { best = v; T = t; } }
    var rim = [], x, y, b = 3;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (x < b || y < b || x >= w - b || y >= h - b) rim.push(G[y * w + x]);
    rim.sort(function (a, b) { return a - b; });
    var edge = rim[rim.length >> 1]; if (edge > 225) return full;
    // 테두리(책상)보다 밝은 곳을 가장자리에서부터 이어 보며, 책상이 아닌 덩어리를 종이로 봐요
    // 종이의 색 있는 머리띠까지 책상으로 보지 않게, 책상과 색이 많이 다르면 종이로 쳐요
    var lim = Math.max(edge + 14, T), out = new Uint8Array(n), st = [], D = ctx(s).getImageData(0, 0, w, h).data, cr = [], cb = [], mid = function (a) { a.sort(function (p, q) { return p - q; }); return a[a.length >> 1]; };
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (x < b || y < b || x >= w - b || y >= h - b) { i = y * w + x; cr.push(D[i * 4] - G[i]); cb.push(D[i * 4 + 2] - G[i]); }
    var mr = mid(cr), mb = mid(cb); for (i = 0; i < n; i++) if (Math.abs(D[i * 4] - G[i] - mr) + Math.abs(D[i * 4 + 2] - G[i] - mb) > 30) G[i] = 255;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if ((x < 1 || y < 1 || x >= w - 1 || y >= h - 1) && G[y * w + x] < lim) { out[y * w + x] = 1; st.push(y * w + x); }
    while (st.length) { i = st.pop(); x = i % w; [i - 1, i + 1, i - w, i + w].forEach(function (j, q) { if (j < 0 || j >= n || q === 0 && !x || q === 1 && x === w - 1 || out[j] || G[j] >= lim) return; out[j] = 1; st.push(j); }); }
    var row = [], col = new Array(w).fill(0), P = [[1e9], [-1e9], [-1e9], [1e9]], area = 0;
    for (y = 0; y < h; y++) { row[y] = 0; for (x = 0; x < w; x++) if (!out[y * w + x]) { row[y]++; col[x]++; } }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (out[y * w + x] || row[y] < w * .12 || col[x] < h * .12) continue; area++;
      var a = x + y, d = x - y; if (a < P[0][0]) P[0] = [a, x, y]; if (d > P[1][0]) P[1] = [d, x, y]; if (a > P[2][0]) P[2] = [a, x, y]; if (d < P[3][0]) P[3] = [d, x, y];
    }
    if (area < n * .2) return full;
    return P.map(function (p) { return [p[1] / (w - 1), p[2] / (h - 1)]; });
  }
  function solve(src, W, H) { // 결과의 네 모서리 -> 사진의 네 모서리
    var M = [], V = [], i, r, to = [[0, 0], [W, 0], [W, H], [0, H]];
    to.forEach(function (p, k) { var x = p[0], y = p[1], u = src[k][0], v = src[k][1]; M.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]); V.push(u, v); });
    for (i = 0; i < 8; i++) {
      var p = i; for (r = i; r < 8; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
      var a = M[i]; M[i] = M[p]; M[p] = a; a = V[i]; V[i] = V[p]; V[p] = a;
      for (r = 0; r < 8; r++) if (r !== i) { var f = M[r][i] / M[i][i]; for (var q = 0; q < 8; q++) M[r][q] -= f * M[i][q]; V[r] -= f * V[i]; }
    }
    return V.map(function (v, k) { return v / M[k][k]; });
  }
  function dist(a, b) { return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2)); }
  /** 네 모서리 안쪽을 반듯한 종이로 펴요 */
  function flat(c, quad, two) {
    var Q = quad.map(function (p) { return [p[0] * c.width, p[1] * c.height]; }), w = Math.max(dist(Q[0], Q[1]), dist(Q[3], Q[2])), h = Math.max(dist(Q[0], Q[3]), dist(Q[1], Q[2]));
    var W = two ? 3000 : 1600, H = Math.round(W * h / w), o = canvas(W, H), g = ctx(o);
    if (quad.every(function (p, i) { return p[0] === [0, 1, 1, 0][i] && p[1] === [0, 0, 1, 1][i]; })) { g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, W, H); return o; }
    var m = solve(Q, W, H), S = ctx(c).getImageData(0, 0, c.width, c.height).data, O = g.createImageData(W, H), D = O.data, sw = c.width, sh = c.height, i = 0;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++, i += 4) {
      var z = m[6] * x + m[7] * y + 1, u = Math.min(sw - 1.01, Math.max(0, (m[0] * x + m[1] * y + m[2]) / z)), v = Math.min(sh - 1.01, Math.max(0, (m[3] * x + m[4] * y + m[5]) / z));
      var x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0, p = (y0 * sw + x0) * 4, a = (1 - fx) * (1 - fy), b = fx * (1 - fy), d = (1 - fx) * fy, e = fx * fy;
      for (var k = 0; k < 3; k++) D[i + k] = S[p + k] * a + S[p + 4 + k] * b + S[p + sw * 4 + k] * d + S[p + sw * 4 + 4 + k] * e;
      D[i + 3] = 255;
    }
    g.putImageData(O, 0, 0); return o;
  }
  /** 가운데 접는 곳의 빈 자리를 찾아 두 쪽으로 나눠요 */
  function halves(c) {
    var G = gray(c), w = c.width, h = c.height, a = Math.round(w * .46), b = Math.round(w * .54), best = [0, w / 2], from = a;
    for (var x = a; x <= b; x++) {
      var n = 0; for (var y = 0; y < h; y += 2) if (Math.abs(G[y * w + x] - G[y * w + x + 3]) > 26) n++;
      if (n > h * .008) { if (x - from > best[0]) best = [x - from, (x + from) / 2]; from = x + 1; }
    }
    if (b - from > best[0]) best = [b - from, (b + from) / 2];
    var m = Math.round(best[0] > 6 ? best[1] : w / 2);
    return [[0, m], [m, w - m]].map(function (p) { var W = 1600, H = Math.round(W * h / p[1]), o = canvas(W, H), g = ctx(o); g.imageSmoothingQuality = 'high'; g.drawImage(c, p[0], 0, p[1], h, 0, 0, W, H); return o; });
  }
  /** 글자 읽기용 그림: 줄마다 넓은 빈 자리를 좁혀, 표와 빈칸이 한 줄로 이어 읽히게 해요 */
  function lines(c) {
    var w = c.width, h = c.height, G = gray(c), E = new Uint8Array(w * h), x, y, i, k;
    for (y = 0; y < h; y++) for (x = 1; x < w - 3; x++) if (Math.abs(G[y * w + x] - G[y * w + x + 2]) > 30) E[y * w + x] = 1;
    for (x = 0; x < w; x++) for (y = 0; y < h; y++) if (E[y * w + x]) { // 세로줄은 글자가 아니에요
      for (k = y; k < h && (E[k * w + x] || k + 2 < h && E[(k + 2) * w + x]); k++); if (k - y > 90) for (i = y; i < k; i++) for (var q = Math.max(0, x - 2); q <= Math.min(w - 1, x + 2); q++) E[i * w + q] = 0; y = k;
    }
    // 왼쪽의 짙은 칸(이름표)은 옆줄과 섞이지 않게 따로 떼어 맨 아래에 붙여요
    var B = 20, bw = Math.floor(w / B), bh = Math.floor(h / B), dark = new Uint8Array(bw * bh), side = [];
    for (y = 0; y < bh; y++) for (x = 0; x < bw; x++) { k = 0; for (i = 0; i < 100; i++) if (G[(y * B + (i % 10) * 2) * w + x * B + (i / 10 | 0) * 2] < 150) k++; dark[y * bw + x] = k > 55 ? 1 : 0; }
    for (i = 0; i < dark.length; i++) if (dark[i] === 1) {
      var st = [i], x0 = bw, x1 = 0, y0 = bh, y1 = 0; dark[i] = 2;
      while (st.length) { var j = st.pop(), a = j % bw, b = j / bw | 0; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); if (a && dark[j - 1] === 1) { dark[j - 1] = 2; st.push(j - 1); } if (a < bw - 1 && dark[j + 1] === 1) { dark[j + 1] = 2; st.push(j + 1); } if (b && dark[j - bw] === 1) { dark[j - bw] = 2; st.push(j - bw); } if (b < bh - 1 && dark[j + bw] === 1) { dark[j + bw] = 2; st.push(j + bw); } }
      side.push([x0 * B, y0 * B, (x1 + 1) * B, (y1 + 1) * B]);
    }
    side = side.map(function (s) { // 표의 머리줄이 이어 붙어 있으면 왼쪽 기둥만 남겨요
      if (s[2] - s[0] > w * .45) { var e = s[0], yy = Math.round(s[1] + (s[3] - s[1]) * .6); while (e < s[2] && dark[(yy / B | 0) * bw + (e / B | 0)]) e += B; s = [s[0], s[1], e, s[3]]; }
      return [Math.max(0, s[0] - B), s[1] - B < 0 ? 0 : s[1] - B, Math.min(w, s[2] + 8), Math.min(h, s[3] + B)];
    }).filter(function (s) { return s[3] - s[1] > 230 && s[3] - s[1] > (s[2] - s[0]) * .7 && s[2] - s[0] > 90 && s[2] - s[0] < w * .42 && s[0] < w * .3; });
    side.forEach(function (s) { for (y = s[1]; y < s[3]; y++) for (x = s[0]; x < s[2]; x++) E[y * w + x] = 0; });
    var out = [], from = -1, gap = 0;
    for (y = 0; y <= h; y++) {
      var n = 0; if (y < h) for (x = 0; x < w; x++) n += E[y * w + x];
      if (n >= 4) { if (from < 0) from = y; gap = 0; } else if (from >= 0 && (++gap > 3 || y >= h)) { if (y - gap - from >= 9) out.push([from, y - gap + 1]); from = -1; gap = 0; }
    }
    var parts = [], W = 0, tall = 0, last = 0;
    out.forEach(function (r) {
      var T = Math.min(60, Math.max(26, (r[1] - r[0]) * 1.1)), segs = [], at = -1, end = -1, big = r[1] - r[0] > 170;
      for (x = 0; x < w; x++) { var on = 0; for (y = r[0]; y < r[1] && !on; y++) on = E[y * w + x]; if (on) { if (at < 0) at = x; else if (x - end > T && !big) { segs.push([at, end]); at = x; } end = x; } }
      if (at < 0) return; segs.push([at, end]);
      var p = 8, y0 = Math.max(0, r[0] - 5), y1 = Math.min(h, r[1] + 5), len = 0; segs = segs.map(function (s) { var a = Math.max(0, s[0] - p), z = Math.min(w, s[1] + p + 4), o = { a: a, w: z - a, at: len }; len += z - a + T - 14; return o; });
      tall += Math.min(46, Math.max(12, r[0] - last)); last = r[1]; parts.push({ y: tall, a: y0, h: y1 - y0, segs: segs }); tall += y1 - y0; W = Math.max(W, len);
    });
    side.forEach(function (s) { tall += 60; parts.push({ y: tall, a: s[1], h: s[3] - s[1], segs: [{ a: s[0], w: s[2] - s[0], at: 0 }] }); tall += s[3] - s[1]; W = Math.max(W, s[2] - s[0]); });
    var o = canvas(Math.max(700, W + 80), tall + 60), g = ctx(o); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height);
    parts.forEach(function (p) { p.segs.forEach(function (s) { g.drawImage(c, s.a, p.a, s.w, p.h, 40 + s.at, p.y + 20, s.w, p.h); }); });
    return o;
  }
  function jpeg(c, q) { return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no({ code: 'bad_file' }); }, 'image/jpeg', q || .86); }); }
  window.CHURCH_PAPER = { load: load, turn: turn, corners: corners, flat: flat, halves: halves, lines: lines, jpeg: jpeg };
})();
