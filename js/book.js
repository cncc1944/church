/* 온라인 주보를 책처럼 넘겨 보는 틀.
   <div class="book" data-pages="주소\n주소" data-title="제목">을 화면에 넣으면 저절로 책이 돼요.
   좁은 화면은 한 쪽씩, 넓은 화면은 두 쪽을 펼쳐 보여 줘요. 종이는 세로로 잘게 나눈 조각을 굽혀 그려요. */
(function () {
  'use strict';
  var N = 14, SPEED = 900, seen = {}, peeked = {}, live = [], ac = null;
  var calm = window.matchMedia ? matchMedia('(prefers-reduced-motion:reduce)') : { matches: false };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 이번에만 씀 */ } }
  var mute = get('church_book_mute') === '1';
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  /* ---------- 종이 소리: 파일 없이 그때그때 만들어요 ---------- */
  function wake() {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) { ac = null; }
  }
  function rustle(sr, back) {
    var len = Math.floor(sr * 0.98), d = new Float32Array(len), low = 0, low2 = 0, hp = 0, grain = 0, aim = 0, i, t, s, k;
    // 스륵, 스륵, 스륵 (때, 길이, 세기)
    var W = back ? [[0.1, 0.05, 0.75], [0.27, 0.07, 1], [0.47, 0.08, 0.7]] : [[0.12, 0.055, 0.6], [0.31, 0.075, 0.85], [0.52, 0.085, 1]];
    for (i = 0; i < len; i++) {
      t = i / sr; s = 0.05 * Math.sin(Math.PI * Math.min(1, t / 0.75));
      for (k = 0; k < 3; k++) { var q = (t - W[k][0]) / W[k][1]; s += W[k][2] * Math.exp(-q * q); }
      if (i % 90 === 0) aim = Math.pow(Math.random(), 1.7) * 1.6; // 종이가 바스락거리는 결
      grain += (aim - grain) * 0.03;
      var pos = clamp(t / 0.7, 0, 1), cut = back ? 0.62 - 0.32 * pos : 0.3 + 0.32 * pos;
      low += ((Math.random() * 2 - 1) - low) * cut; low2 += (low - low2) * cut; hp += (low2 - hp) * 0.11;
      d[i] = (low2 - hp) * s * (0.25 + grain);
    }
    function tick(at, amp, tone) { // 찰칵: 종이 끝이 떨어지고 닿는 소리
      for (var j = 0; j < sr * 0.06; j++) { var n = Math.floor(at * sr) + j, x = j / sr; if (n < len) d[n] += amp * ((Math.random() * 2 - 1) * Math.exp(-x / 0.0035) + 0.7 * Math.sin(6.283 * tone * x) * Math.exp(-x / 0.013)); }
    }
    tick(0.012, 0.22, 900); tick(0.032, 0.13, 1500); tick(0.8, 0.34, 170); tick(0.822, 0.12, 700);
    for (i = 0; i < len; i++) d[i] = Math.tanh(d[i] * 5); // 작은 휴대폰 스피커에서도 스륵 소리가 들리게
    var top = 0; for (i = 0; i < len; i++) top = Math.max(top, Math.abs(d[i]));
    for (i = 0; i < len; i++) d[i] *= 0.6 / top * Math.min(1, (len - i) / (sr * 0.03));
    return d;
  }
  function play(back) {
    if (mute || !ac) return;
    try {
      var d = rustle(ac.sampleRate, back), b = ac.createBuffer(1, d.length, ac.sampleRate), s = ac.createBufferSource();
      b.getChannelData(0).set(d); s.buffer = b; s.connect(ac.destination); s.start();
    } catch (e) { /* 소리 없이 넘겨요 */ }
  }

  /* ---------- 책 ---------- */
  function mount(el) {
    el.dataset.on = '1';
    var urls = el.dataset.pages.split('\n'), title = el.dataset.title, key = el.dataset.pages, n = urls.length;
    var cur = Math.min(seen[key] || 0, n - 1), two = false, pw = 0, ph = 0, ratio = 1.44, leaf = null, drag = null, touched = false, zoom = false;
    el.innerHTML = '<div class="bstage" tabindex="0" role="group" aria-label="' + esc(title) + ', 책장을 밀거나 눌러서 넘겨 보세요"><div class="bbody">' +
      urls.map(function (u, i) { return '<div class="bpage"><img draggable="false" alt="' + esc(title) + ' ' + (i + 1) + '쪽" data-src="' + esc(u) + '"></div>'; }).join('') + '<i class="bshade l"></i><i class="bshade r"></i><i class="bspine"></i></div></div><div class="bzoom" hidden tabindex="0"></div>' +
      (n > 1 ? '<div class="turn"><button type="button" class="btn line" data-b="prev">이전</button><span aria-live="polite"></span><button type="button" class="btn" data-b="next">다음</button></div>' : '') +
      '<div class="btools"><button type="button" data-b="zoom">크게 읽기</button><button type="button" data-b="full">펼쳐 보기</button>' + (n > 1 ? '<button type="button" data-b="mute"></button>' : '') + '</div>';
    var stage = el.querySelector('.bstage'), body = el.querySelector('.bbody'), P = [].slice.call(el.querySelectorAll('.bpage')), I = P.map(function (p) { return p.firstChild; }),
      shL = el.querySelector('.bshade.l'), shR = el.querySelector('.bshade.r'), spine = el.querySelector('.bspine'), zbox = el.querySelector('.bzoom'), count = el.querySelector('.turn span');
    function btn(k) { return el.querySelector('[data-b="' + k + '"]'); }
    function views() { return two ? Math.floor(n / 2) + 1 : n; }
    function view() { return two ? Math.ceil(cur / 2) : cur; }
    function left(v) { return two && v > 0 && 2 * v - 1 < n ? 2 * v - 1 : -1; }
    function right(v) { return two ? (2 * v < n ? 2 * v : -1) : v < n ? v : -1; }
    function shift(v) { return !two ? 0 : left(v) < 0 ? -pw / 2 : right(v) < 0 ? pw / 2 : 0; }
    function load() { I.forEach(function (m, i) { if (Math.abs(i - cur) < 4 && !m.src) m.src = m.dataset.src; }); }
    function show(l, r) {
      P.forEach(function (p, i) { var on = i === l || i === r; p.classList.toggle('on', on); if (on) { p.style.left = (two && i === r ? pw : 0) + 'px'; p.classList.toggle('lt', i === l); } });
    }
    /** 넘기지 않을 때의 모습 */
    function rest() {
      var v = view(), l = left(v), r = right(v);
      show(l, r); shL.style.opacity = shR.style.opacity = 0; spine.style.display = two && l >= 0 && r >= 0 ? '' : 'none';
      body.style.transform = 'translateX(' + shift(v) + 'px)';
      P.forEach(function (p, i) { // 남은 장 수만큼 종이 두께가 보여요
        var more = Math.min(3, i === l ? v : views() - 1 - v), s = [], k; if (i !== l && i !== r) return;
        for (k = 1; k <= more; k++) s.push((i === l ? -k * 2 : k * 2) + 'px ' + k + 'px 0 ' + (k % 2 ? '#d9d6cc' : '#f6f4ec'));
        p.style.boxShadow = s.concat('0 14px 30px rgba(0,0,0,.35)').join(',');
      });
      if (count) {
        var t = (l >= 0 && r >= 0 ? (l + 1) + '–' + (r + 1) : (l >= 0 ? l : r) + 1) + ' / ' + n; if (count.textContent !== t) count.textContent = t;
        btn('prev').disabled = v === 0; btn('next').disabled = v === views() - 1;
      }
      seen[key] = cur; load();
      if (zoom) fillZoom();
    }
    function layout() {
      if (leaf) drop();
      var big = el.classList.contains('full'), w = stage.clientWidth - 16, tall = big ? window.innerHeight - (el.offsetHeight ? el.offsetHeight - stage.offsetHeight : 120) - 24 : Math.max(430, window.innerHeight - 190);
      if (w < 50) return;
      two = n > 1 && w >= 620 && (big ? window.innerWidth > window.innerHeight : true);
      if (two) cur = view() ? 2 * view() - 1 : 0;
      if (big) tall = Math.max(tall, 200);
      pw = Math.floor(Math.min(two ? w / 2 : w, tall / ratio)); ph = Math.floor(pw * ratio);
      body.style.width = pw * (two ? 2 : 1) + 'px'; body.style.height = ph + 'px';
      P.forEach(function (p) { p.style.width = pw + 'px'; p.style.height = ph + 'px'; });
      [shL, shR].forEach(function (s, i) { s.style.width = pw + 'px'; s.style.left = (two && i ? pw : 0) + 'px'; }); shL.style.display = two ? '' : 'none'; spine.style.left = pw + 'px';
      stage.style.perspective = Math.max(1400, pw * 4) + 'px';
      rest();
    }
    /** 넘어가는 종이 한 장을 세로 조각으로 만들어요. k번째 모습과 k+1번째 모습 사이의 종이예요 */
    function lift(k, p) {
      var w = pw / N, dpr = Math.min(window.devicePixelRatio || 1, 2.5), box = document.createElement('div'), S = [], front = right(k), back = two ? left(k + 1) : -1;
      box.className = 'bleaf'; box.style.left = (two ? pw : 0) + 'px'; box.style.height = ph + 'px';
      function face(img, x, cls) {
        var f = document.createElement('div'), c = document.createElement('canvas'), g = c.getContext('2d'), sh = document.createElement('i'), W = w + 0.7;
        f.className = 'bface ' + cls; c.width = Math.ceil(W * dpr); c.height = Math.ceil(ph * dpr); c.style.width = W + 'px'; c.style.height = ph + 'px';
        g.fillStyle = cls === 'bk' && !img ? '#f1efe8' : '#fff'; g.fillRect(0, 0, c.width, c.height);
        if (img && img.complete && img.naturalWidth) {
          var z = Math.min(pw / img.naturalWidth, ph / img.naturalHeight), dw = img.naturalWidth * z, dh = img.naturalHeight * z;
          g.imageSmoothingQuality = 'high'; g.drawImage(img, ((pw - dw) / 2 - x) * dpr, 0, dw * dpr, dh * dpr);
        }
        f.appendChild(c); f.appendChild(sh); return [f, sh];
      }
      for (var i = 0; i < N; i++) {
        var s = document.createElement('div'), a = face(I[front], i * w, 'fr'), b = face(back >= 0 ? I[back] : null, pw - (i + 1) * w - 0.35, 'bk');
        s.className = 'bstrip'; s.style.width = w + 0.7 + 'px'; s.style.height = ph + 'px'; s.appendChild(a[0]); s.appendChild(b[0]); box.appendChild(s); S.push([s, a[1], b[1]]);
      }
      leaf = { k: k, box: box, S: S, p: p, raf: 0 };
      body.appendChild(box); show(left(k), right(k + 1)); spine.style.display = 'none';
      P.forEach(function (x) { x.style.boxShadow = '0 14px 30px rgba(0,0,0,.35)'; });
      bend(p);
    }
    function bend(p) {
      var w = pw / N, x = 0, z = 0, wave = Math.sin(2 * Math.PI * p) * 78, k = leaf.k; leaf.p = p;
      leaf.S.forEach(function (s, i) {
        var u = (i + 0.5) / N, A = clamp(180 * p + wave * (u - 0.42), 0, 180), r = A * Math.PI / 180, lit = Math.sin(r);
        s[0].style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,' + (z + 0.6).toFixed(2) + 'px) rotateY(' + (-A).toFixed(2) + 'deg)';
        s[1].style.opacity = (0.1 * lit + 0.3 * lit * lit).toFixed(3); s[2].style.opacity = (0.06 * lit + 0.24 * lit * (1 - u * 0.5)).toFixed(3);
        x += w * Math.cos(r); z += w * lit;
      });
      var arch = Math.sin(Math.PI * p);
      shR.style.opacity = (0.75 * arch * (1 - p * 0.6)).toFixed(3); shL.style.opacity = (0.75 * arch * (0.4 + p * 0.6)).toFixed(3);
      body.style.transform = 'translateX(' + (shift(k) + (shift(k + 1) - shift(k)) * p).toFixed(1) + 'px)';
    }
    function drop() { if (!leaf) return; cancelAnimationFrame(leaf.raf); if (leaf.done) leaf.done(); var b = leaf.box; leaf = null; rest(); b.remove(); }
    function glide(to, ms, ease, done, then) {
      var from = leaf.p, t0 = 0, me = leaf; me.done = done;
      (function step(t) {
        if (leaf !== me) return;
        if (!el.isConnected) { leaf = null; return; }
        if (t && !t0) t0 = t;
        var q = t0 ? clamp((t - t0) / ms, 0, 1) : 0; bend(from + (to - from) * ease(q));
        if (q < 1) me.raf = requestAnimationFrame(step); else if (then) then(); else drop();
      })(0);
    }
    function inout(q) { return q < 0.5 ? 2 * q * q : 1 - Math.pow(2 - 2 * q, 2) / 2; }
    function out(q) { return 1 - Math.pow(1 - q, 2.4); }
    function goTo(v) { cur = two ? (v ? 2 * v - 1 : 0) : v; }
    function turn(dir) {
      touched = true; drop();
      var v = view(), to = v + dir; if (to < 0 || to >= views()) return;
      play(dir < 0);
      if (calm.matches || zoom) { goTo(to); return rest(); }
      lift(dir > 0 ? v : to, dir > 0 ? 0 : 1); glide(dir > 0 ? 1 : 0, SPEED, inout, function () { goTo(to); });
    }
    /* 손가락을 따라 종이가 들려요 */
    stage.addEventListener('pointerdown', function (e) {
      wake(); if (n < 2 || e.button) return;
      if (drag) { drag = null; drop(); return; } // 두 손가락은 확대
      if (!e.isPrimary) return;
      drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, dir: 0, id: e.pointerId };
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, v = view();
      if (!drag.dir) {
        if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
        var d = dx < 0 ? 1 : -1; touched = true; drop(); v = view();
        if (v + d < 0 || v + d >= views() || calm.matches) { drag.flat = d; return; }
        drag.dir = d; drag.v = v; lift(d > 0 ? v : v - 1, d > 0 ? 0 : 1);
        try { stage.setPointerCapture(e.pointerId); } catch (x) { /* 괜찮아요 */ }
      }
      var far = clamp(-dx * drag.dir / (pw * (two ? 1.7 : 0.95)), 0, 1), p = Math.acos(1 - 2 * far) / Math.PI;
      if (leaf) bend(drag.dir > 0 ? p : 1 - p);
    });
    function lost(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var g = drag, dx = e.clientX - g.x, dy = e.clientY - g.y, off = e.type === 'pointercancel'; drag = null; wake();
      if (g.dir && leaf) {
        var go = !off && (-dx * g.dir > pw * 0.28 || -dx * g.dir / Math.max(1, e.timeStamp - g.t) > 0.35), end = go === (g.dir > 0) ? 1 : 0, gone = Math.abs(end - leaf.p);
        if (go) play(g.dir < 0);
        glide(end, 160 + 620 * gone, out, function () { if (go) goTo(g.v + g.dir); });
      } else if (!off && g.flat && Math.abs(dx) > 40) turn(g.flat);
      else if (!off && Math.abs(dx) < 9 && Math.abs(dy) < 9 && e.timeStamp - g.t < 600) { // 오른쪽을 누르면 다음, 왼쪽을 누르면 이전
        var r = stage.getBoundingClientRect(); turn(e.clientX > r.left + r.width * 0.4 ? 1 : -1);
      }
    }
    stage.addEventListener('pointerup', lost); stage.addEventListener('pointercancel', lost);
    stage.addEventListener('keydown', function (e) { var d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); wake(); turn(d); } });

    function fillZoom() { var v = view(); zbox.innerHTML = [left(v), right(v)].filter(function (i) { return i >= 0; }).map(function (i) { return '<img alt="' + esc(title) + ' ' + (i + 1) + '쪽 크게" src="' + esc(urls[i]) + '">'; }).join(''); zbox.scrollTo(0, 0); }
    function setZoom(on) { drop(); zoom = on; zbox.hidden = !on; stage.hidden = on; if (on) { zbox.style.height = Math.max(320, Math.round(window.innerHeight * 0.68)) + 'px'; fillZoom(); } btn('zoom').textContent = on ? '책으로 보기' : '크게 읽기'; if (!on) layout(); }
    function sayMute() { var b = btn('mute'); if (b) { b.textContent = mute ? '소리 켜기' : '소리 끄기'; } }
    function full(on) {
      el.classList.toggle('full', on); document.documentElement.classList.toggle('bookfull', on); btn('full').textContent = on ? '닫기' : '펼쳐 보기'; if (zoom) setZoom(false); layout();
    }
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-b]'); if (!b) return; wake();
      var k = b.dataset.b;
      if (k === 'next') turn(1); else if (k === 'prev') turn(-1); else if (k === 'zoom') setZoom(!zoom);
      else if (k === 'mute') { mute = !mute; put('church_book_mute', mute ? '1' : '0'); sayMute(); if (!mute) play(false); }
      else if (el.classList.contains('full')) { if (fs()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else full(false); }
      else {
        full(true);
        var f = el.requestFullscreen || el.webkitRequestFullscreen, p;
        try { p = f && f.call(el); } catch (x) { p = null; }
        if (p && p.then) p.then(function () { if (n > 1 && screen.orientation && screen.orientation.lock) return screen.orientation.lock('landscape'); }).catch(function () {});
      }
    });
    function fs() { return document.fullscreenElement || document.webkitFullscreenElement; }
    I.forEach(function (m, i) {
      m.addEventListener('load', function () {
        if (i) return;
        ratio = clamp(m.naturalHeight / m.naturalWidth, 0.5, 1.8); layout();
        if (peeked[key] || n < 2 || cur || calm.matches) return;
        peeked[key] = 1; // 처음 열면 종이 끝을 살짝 들어 넘길 수 있다고 알려 줘요
        setTimeout(function () { if (touched || leaf || !el.isConnected || zoom) return; lift(0, 0); glide(0.2, 520, out, null, function () { glide(0, 560, inout, null); }); }, 700);
      });
    });
    live.push({ el: el, layout: function () { if (!zoom) layout(); }, fsEnd: function () { if (el.classList.contains('full') && !fs()) full(false); }, esc: function () { if (el.classList.contains('full') && !fs()) full(false); } });
    sayMute(); layout();
  }
  function scan() {
    live = live.filter(function (x) { return x.el.isConnected; });
    document.querySelectorAll('.book[data-pages]:not([data-on])').forEach(mount);
    if (!live.some(function (x) { return x.el.classList.contains('full'); })) document.documentElement.classList.remove('bookfull');
  }
  var late = 0;
  window.addEventListener('resize', function () { clearTimeout(late); late = setTimeout(function () { live.forEach(function (x) { if (x.el.isConnected) x.layout(); }); }, 120); });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (k) { document.addEventListener(k, function () { live.forEach(function (x) { x.fsEnd(); x.layout(); }); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') live.forEach(function (x) { x.esc(); }); });
  new MutationObserver(scan).observe(document.getElementById('app') || document.body, { childList: true, subtree: true });
  window.churchBookSound = rustle; scan();
})();
