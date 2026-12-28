/**
 * 긴급 공지 휴대폰 알림(웹 푸시). 바깥 서비스에 가입하지 않고 서버가 직접 보내요.
 *
 * 알림을 켠 휴대폰은 '알림' 탭에 받을 주소만 남아요. 이름이나 전화번호는 받지 않아요.
 * 알림에는 내용을 싣지 않고 '새 공지가 있다'는 신호만 보내요. 휴대폰이 신호를 받으면 앱(sw.js)이 공지 제목을 가져와 보여 줘요.
 * 서명 열쇠(VAPID)는 처음 쓸 때 만들어 스크립트 속성에만 둬요. 지우면 모두 알림을 다시 켜야 해요.
 */
var PUSH_HOSTS = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\/[\x21-\x7e]{10,1000}$/;
var PUSH_MAX = 3000;

/* ---------- 서명 (P-256) ---------- */

function big_(h) { return BigInt('0x' + h); }
var EC_ = null;
function ec_() {
  if (!EC_) EC_ = {
    p: big_('ffffffff00000001000000000000000000000000ffffffffffffffffffffffff'), n: big_('ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
    g: [big_('6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), big_('4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5'), BigInt(1)]
  };
  return EC_;
}
function mod_(a, m) { var r = a % m; return r < BigInt(0) ? r + m : r; }
function inv_(a, m) {
  var x = BigInt(0), y = BigInt(1), r = m, s = mod_(a, m);
  while (s) { var q = r / s, t = r - q * s; r = s; s = t; t = x - q * y; x = y; y = t; }
  return mod_(x, m);
}
/** 점은 [X, Y, Z] 야코비 좌표. Z가 0이면 무한원점 */
function dbl_(P) {
  var p = ec_().p, X = P[0], Y = P[1], Z = P[2], two = BigInt(2), three = BigInt(3);
  if (!Z || !Y) return [BigInt(1), BigInt(1), BigInt(0)];
  var d = mod_(Z * Z, p), g = mod_(Y * Y, p), b = mod_(X * g, p), a = mod_(three * (X - d) * (X + d), p);
  var X3 = mod_(a * a - BigInt(8) * b, p);
  return [X3, mod_(a * (BigInt(4) * b - X3) - BigInt(8) * g * g, p), mod_(two * Y * Z, p)];
}
function add_(P, Q) {
  if (!P[2]) return Q;
  if (!Q[2]) return P;
  var p = ec_().p, z1 = mod_(P[2] * P[2], p), z2 = mod_(Q[2] * Q[2], p), u1 = mod_(P[0] * z2, p), u2 = mod_(Q[0] * z1, p);
  var s1 = mod_(P[1] * z2 * Q[2], p), s2 = mod_(Q[1] * z1 * P[2], p), h = mod_(u2 - u1, p), r = mod_(s2 - s1, p);
  if (!h) return r ? [BigInt(1), BigInt(1), BigInt(0)] : dbl_(P);
  var h2 = mod_(h * h, p), h3 = mod_(h2 * h, p), v = mod_(u1 * h2, p), X3 = mod_(r * r - h3 - BigInt(2) * v, p);
  return [X3, mod_(r * (v - X3) - s1 * h3, p), mod_(h * P[2] * Q[2], p)];
}
function mul_(k) {
  var R = [BigInt(1), BigInt(1), BigInt(0)], bits = k.toString(2), g = ec_().g;
  for (var i = 0; i < bits.length; i++) { R = dbl_(R); if (bits.charAt(i) === '1') R = add_(R, g); }
  var p = ec_().p, z = inv_(R[2], p), z2 = mod_(z * z, p);
  return [mod_(R[0] * z2, p), mod_(R[1] * z2 * z, p)];
}
function pad_(b) { return ('0'.repeat(64) + b.toString(16)).slice(-64); }
function b64_(hex) { return Utilities.base64EncodeWebSafe(hex.match(/../g).map(function (h) { var n = parseInt(h, 16); return n > 127 ? n - 256 : n; })).replace(/=+$/, ''); }
function text64_(s) { return Utilities.base64EncodeWebSafe(Utilities.newBlob(s).getBytes()).replace(/=+$/, ''); }
/** 1 이상 n 미만의 무작위 수 */
function secret256_(extra) {
  var h = sha_(Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid() + (extra || ''));
  return mod_(big_(h), ec_().n - BigInt(1)) + BigInt(1);
}
function vapid_() {
  var props = PropertiesService.getScriptProperties(), v = props.getProperty('VAPID');
  if (v) return JSON.parse(v);
  return locked_(function () {
    v = props.getProperty('VAPID');
    if (v) return JSON.parse(v);
    var d = secret256_(), q = mul_(d), o = { d: pad_(d), pub: b64_('04' + pad_(q[0]) + pad_(q[1])) };
    props.setProperty('VAPID', JSON.stringify(o));
    return o;
  });
}
function sign_(text, dHex) {
  var n = ec_().n, d = big_(dHex), e = big_(sha_(text)), r, s;
  do {
    var k = secret256_(dHex + text); // 열쇠와 내용을 함께 섞어서 같은 수가 두 번 나오지 않게 해요
    r = mod_(mul_(k)[0], n);
    s = mod_(inv_(k, n) * (e + r * d), n);
  } while (!r || !s);
  return b64_(pad_(r) + pad_(s));
}
function token_(origin, v) {
  var t = text64_('{"typ":"JWT","alg":"ES256"}') + '.' + text64_(JSON.stringify({ aud: origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://cncc1944.github.io/church/' }));
  return t + '.' + sign_(t, v.d);
}

/* ---------- 켜기, 끄기 ---------- */

function pushOn_(q) {
  var url = String(q.url || '');
  if (!PUSH_HOSTS.test(url)) fail_('bad_request');
  var cache = CacheService.getScriptCache(), n = Number(cache.get('PUSH_N') || 0);
  if (n >= 200) fail_('many');
  cache.put('PUSH_N', String(n + 1), 600);
  return locked_(function () {
    var rows = read_('알림');
    if (rows.some(function (r) { return r['주소'] === url; })) return { ok: true };
    if (rows.length >= PUSH_MAX) fail_('many');
    append_('알림', { '주소': url, '켠시각': now_() });
    return { ok: true };
  });
}
function pushOff_(q) {
  var url = String(q.url || '');
  return locked_(function () { if (url) dropRows_('알림', '주소', url); return { ok: true }; });
}

/** 알림 신호를 받은 휴대폰이 보여 줄 공지 */
function urgent_() {
  var n = home_().news.filter(function (x) { return x.type === '긴급'; })[0];
  return { ok: true, row: n ? { id: n.id, title: n.title, body: n.body.slice(0, 200) } : null };
}

/* ---------- 보내기 ---------- */

/** 알림을 켠 모든 휴대폰에 신호를 보내고, 앱을 지웠거나 알림을 끈 곳은 목록에서 빼요. */
function pushAll_() {
  var urls = read_('알림').map(function (r) { return r['주소']; }).filter(function (u) { return PUSH_HOSTS.test(u); });
  if (!urls.length) return { sent: 0 };
  var v = vapid_(), auth = {}, sent = 0, gone = {};
  for (var i = 0; i < urls.length; i += 100) {
    var part = urls.slice(i, i + 100), out;
    var req = part.map(function (u) {
      var o = /^https:\/\/[^\/]+/.exec(u)[0];
      auth[o] = auth[o] || 'vapid t=' + token_(o, v) + ', k=' + v.pub;
      return { url: u, method: 'post', headers: { Authorization: auth[o], TTL: '86400', Urgency: 'high' }, payload: '', contentType: 'application/octet-stream', muteHttpExceptions: true, followRedirects: false };
    });
    out = UrlFetchApp.fetchAll(req);
    out.forEach(function (r, j) {
      var c = r.getResponseCode();
      if (c >= 200 && c < 300) sent++;
      else if (c === 404 || c === 410) gone[part[j]] = true;
      else console.error('알림 ' + c + ' ' + String(r.getContentText()).slice(0, 200));
    });
  }
  var dead = Object.keys(gone);
  if (dead.length) locked_(function () { dead.forEach(function (u) { dropRows_('알림', '주소', u); }); });
  return { sent: sent };
}
/** 새 긴급 공지를 올렸을 때만 불러요. 알림이 실패해도 공지는 그대로 올라가요. */
function ring_(row) {
  if (row['구분'] !== '긴급' || !newsVisible_(row, now_().slice(0, 10))) return null;
  try { return pushAll_().sent; } catch (e) { console.error(e && e.stack || e); return -1; }
}
