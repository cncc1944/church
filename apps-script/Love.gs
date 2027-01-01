/**
 * 이웃사랑·나눔: 교회의 나눔을 전한 신문 기사 모음 ('나눔' 탭)
 * 누구나 앱에서 '기사 업데이트'를 누르면 그때 찾아요. 10분 안에 다시 누르면 찾지 않아요.
 * 기사 본문과 사진은 복사해 두지 않아요. 제목, 신문사, 날짜, 기사와 사진의 주소만 적고 누르면 신문사로 가요.
 */
var LOVE_WAIT = 10 * 60 * 1000;
var LOVE_KINDS = [['연탄 나눔', /연탄/], ['쌀 나눔', /쌀|백미/], ['겨울나기 나눔', /내복|내의|이불|전기매트|겨울나기/], ['표창', /표창/], ['성금 기탁', /성금|산불|코로나/]];
var LOVE_NAME = /창녕\s*중앙\s*교회/;
var LOVE_GIVE = /기탁|기부|성금|성품|나눔|나누|연탄|쌀|백미|이불|내복|내의|전기매트|이웃|봉사|산불|희생자/;
var LOVE_BAD = /확진|고발|고소|소송|논란|의혹|혐의|구속|사망|부고/;
var LOVE_SITES = ['https://www.newsgn.com', 'http://www.gnynews.co.kr', 'https://www.idomin.com', 'https://www.gukjenews.com', 'https://www.gnmaeil.com', 'https://www.gnnews.co.kr'];
var LOVE_PAPERS = { 'newsgn.com': '뉴스경남', 'gndomin.com': '경남도민신문', 'gnynews.co.kr': '경남연합일보', 'gnnews.co.kr': '경남일보', 'idomin.com': '경남도민일보',
  'gukjenews.com': '국제뉴스', 'dabanews.co.kr': '다바뉴스', 'gnmaeil.com': '경남매일', 'newspower.co.kr': '뉴스파워', 'kpinews.kr': 'KPI뉴스', 'ohmynews.com': '오마이뉴스',
  'christiandaily.co.kr': '기독일보', 'asiatoday.co.kr': '아시아투데이', 'fnnews.com': '파이낸셜뉴스', 'shinailbo.co.kr': '신아일보', 'knnews.co.kr': '경남신문',
  'kmib.co.kr': '국민일보', 'jeongpil.com': '정필', 'newssun.kr': '한국뉴스통신', 'geconomy.co.kr': '지이코노미', 'nate.com': '네이트뉴스', 'news.nate.com': '네이트뉴스' };

/** 앱이 읽어 가는 곳 */
function love_() {
  if (!dbId_()) return { ok: false, error: 'not_ready' };
  var c = CacheService.getScriptCache(), hit = c.get('LOVE');
  if (hit) return JSON.parse(hit);
  var rows = read_('나눔');
  if (!rows.length) { loveSeed_(); rows = read_('나눔'); }
  var out = { ok: true, at: PropertiesService.getScriptProperties().getProperty('LOVE_SEEN') || '', rows: loveGroups_(rows), more: rows.some(lovePicDue_) };
  try { c.put('LOVE', JSON.stringify(out), 60); } catch (ignore) {}
  return out;
}

function lovePicked_(r) {
  var k = loveKey_(r['주소']), v = LOVE_PICKS.hasOwnProperty(k) ? LOVE_PICKS[k] : r['사진'];
  return !/^https:\/\//.test(v) ? '' : loveWide_(v) ? v : loveBig_(v); // 너비를 잰 주소는 이미 가장 좋은 것이에요
}
/** 신문사가 목록에 쓰려고 줄여 둔 사진(너비 150) 대신 기사에 실린 큰 사진 */
function loveBig_(u) { return u.replace(/\/news\/thumbnail\/(.+)_v\d+(\.\w+)/, '/news/photo/$1$2'); }
function loveWide_(u) { return Number((/#w(\d+)$/.exec(u) || [0, 0])[1]); } // 주소 끝에 적어 둔 너비

/** 같은 나눔을 여러 신문이 쓴 것은 하나로 묶어요(종류가 같고 14일 안). */
function loveGroups_(rows) {
  var groups = [], day = function (d) { return Date.parse(d + 'T00:00:00Z') / 864e5; };
  rows.filter(function (r) { return shown_(r) && r['제목'] && /^https?:\/\//.test(r['주소']) && /^\d{4}-\d\d-\d\d$/.test(ymd_(r['날짜'])); })
    .map(function (r) { return { date: ymd_(r['날짜']), kind: r['종류'] || '이웃 나눔', title: r['제목'], big: r['큰제목'], paper: r['신문사'], url: r['주소'],
      pic: r['사진보이기'] !== '아니오' ? lovePicked_(r) : '', own: r['교회사진'] }; })
    .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; })
    .forEach(function (a) {
      var g = groups.filter(function (x) { return x.kind === a.kind && day(a.date) - day(x.date) <= 14; }).pop();
      if (!g) groups.push(g = { date: a.date, kind: a.kind, all: [] });
      g.all.push(a);
    });
  return groups.map(function (g) {
    var best = g.all.filter(function (a) { return a.big; })[0], seen = {};
    var named = g.all.filter(function (a) { return LOVE_NAME.test(a.title); })[0];
    var own = g.all.filter(function (a) { return a.own; })[0];
    return { own: own ? own.own : '', pics: own ? [] : g.all.filter(function (a) { return a.pic; }).sort(function (a, b) { return loveWide_(b.pic) - loveWide_(a.pic); }).map(function (a) { return { src: a.pic.replace(/#w\d+$/, ''), url: a.url, name: a.paper }; }),
      date: g.date, kind: g.kind, title: best ? best.big : (named || g.all[0]).title,
      links: g.all.filter(function (a) { var k = a.paper; if (seen[k]) return false; return seen[k] = true; }).map(function (a) { return { name: a.paper, url: a.url }; }) };
  }).reverse();
}

/* ---------- 대표 사진 ----------
   기사 속 우리 교회 사진의 주소만 적어요. 사진을 복사해 두지 않아요. '사진' 칸: 주소, 없음, 다시(한 번 실패) */
function lovePicDue_(r) { return shown_(r) && (!r['사진'] || r['사진'] === '다시') && /^https?:\/\//.test(r['주소']); }

function lovePics_() {
  if (!dbId_()) return { ok: false, error: 'not_ready' };
  var cache = CacheService.getScriptCache();
  if (cache.get('LOVE_PIC')) return love_();
  cache.put('LOVE_PIC', '1', 120); // 여러 분이 함께 열어도 한 번만 찾아요
  var from = Date.now(), put = function (id, v) {
    locked_(function () { var r = read_('나눔').filter(function (x) { return x['기사ID'] === id; })[0]; if (r) writeCells_('나눔', r._row, { '사진': v }); });
  };
  // 답이 없는 신문사 하나가 나머지를 막지 않게 한 곳씩, 한 번 실패한 곳은 맨 나중에 해요
  read_('나눔').filter(lovePicDue_).sort(function (a, b) { return (a['사진'] ? 1 : 0) - (b['사진'] ? 1 : 0); }).slice(0, 12).forEach(function (r) {
    if (Date.now() - from > 20000) return;
    put(r['기사ID'], r['사진'] ? '없음' : '다시');
    var t = '';
    try { var x = UrlFetchApp.fetch(r['주소'], { muteHttpExceptions: true, headers: { 'Accept-Language': 'ko' } }); if (x.getResponseCode() === 200) t = x.getContentText('UTF-8'); } catch (e) { console.error(r['주소'] + ' ' + e); }
    if (t) put(r['기사ID'], lovePic_(t, r['제목'], r['종류'], r['주소']) || '없음');
  });
  cache.remove('LOVE');
  cache.remove('LOVE_PIC');
  return love_();
}

/** 눈으로 보고 고른 사진. 끝의 #w는 사진 너비이고, 같은 나눔을 여러 신문이 실었으면 넓은 것이 먼저 나와요. 빈 글이면 그 기사의 사진은 쓰지 않아요. */
var LOVE_PICKS = {
  'kpinews.kr/newsView/1065576501629059': 'https://www.kpinews.kr/data/upi/image/2025/11/19/p1065576501629059_663_thum.jpg#w1079',
  'gukjenews.com/3252569': 'https://cdn.gukjenews.com/news/photo/202504/3252569_3363263_1438.jpg', // 신문에는 두 사진의 설명이 서로 바뀌어 있어요
  'kpinews.kr/newsView/1065595455904937': '',
  'newsgn.com/477609': '',
  'kpinews.kr/newsView/1065578537666889': '',
  'newsgn.com/591506': 'https://cdn.newsgn.com/news/photo/202612/591506_400433_4352.jpg#w640',
  'newsgn.com/454827': 'https://cdn.newsgn.com/news/photo/202412/454827_256981_19.jpg#w640',
  'christiandaily.co.kr/news/130636': 'https://images.christiandaily.co.kr/data/images/full/112091/image.jpg#w1024',
  'asiatoday.co.kr/kn/view.php?key=20211207010004363': 'https://img.asiatoday.co.kr/file/2021y/12m/07d/2021120701000769100043631.jpg#w658',
  'newsgn.com/107373': 'https://cdn.newsgn.com/news/photo/201511/107373_1.jpg#w600', // 한국뉴스통신 사진은 크기가 같지만 가운데에 신문사 표시가 있어요
  'newsgn.com/81254': 'https://cdn.newsgn.com/news/photo/201412/81254_1.jpg#w600'
};
var LOVE_OURS = /창녕\s*중앙\s*교회|임석민/;

/**
 * 기사에서 우리 교회 사진을 골라요. 사진 설명에 우리 교회가 있는 사진이 먼저이고, 여러 장이면 가장 크고 선명한 것을 써요.
 * 맞는 설명이 없으면 우리 교회만 다룬 기사일 때만 대표 사진을 써요. 여러 단체를 모은 기사는 사진 없이 둬요.
 */
function lovePic_(t, title, kind, page) {
  var og = function (k) { var tag = (t.match(/<meta[^>]+>/g) || []).filter(function (x) { return new RegExp('(property|name)=["\']og:' + k + '["\']').test(x); })[0] || ''; return (/content="([^"]*)"/.exec(tag) || /content='([^']*)'/.exec(tag) || ['', ''])[1]; };
  var list = loveShots_(t).map(function (x) { x.src = loveSrc_(x.src, page); return x; }).filter(function (x) { return x.src; });
  var top = Math.max.apply(null, [0].concat(list.map(function (x) { return x.score; }))), best = top ? list.filter(function (x) { return x.score === top; }) : [];
  if (best.length) return loveSharp_(best.map(function (x) { return x.src; }));
  var real = loveText_(og('title')), many = /^\s*\[[^\]]*(소식|단신|브리핑|종합)/;
  var only = LOVE_NAME.test(title) && (!real || LOVE_NAME.test(real)) && !many.test(title) && !many.test(real);
  return only || kind === '표창' ? loveSharp_([loveSrc_(og('image'), page)]) : '';
}

/** 기사 속 사진마다 설명을 읽고 점수를 매겨요. 0점은 우리 교회 사진이라고 볼 수 없는 것이에요. */
function loveShots_(t) {
  var a = t.search(/article-view-content-div|itemprop=["']articleBody["']/), re = /<img\b[^>]*>/gi, body = (a > 0 ? t.slice(a) : t).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' '), at = [], m;
  while ((m = re.exec(body))) at.push({ tag: m[0], end: m.index + m[0].length, from: m.index });
  return at.map(function (x, i) {
    var gap = body.slice(x.end, Math.min(at[i + 1] ? at[i + 1].from : body.length, x.end + 2500)), cap = /<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i.exec(gap), text = loveText_(gap), said = '';
    if (cap) said = loveText_(cap[1]);
    else if (/^\s*([▲△▶◀▼]|[\[(<]?\s*사진)/.test(text)) said = loveText_(gap.replace(/<\/(p|div|td|li|h\d)>|<br[^>]*>/gi, '\n').split('\n').filter(function (l) { return loveText_(l); })[0]);
    var ours = LOVE_OURS.test(said), score = !ours ? 0 : LOVE_GIVE.test(said) ? 3 : 2;
    if (!said && LOVE_OURS.test(text.slice(0, 120))) score = 1; // 설명 없이 바로 뒤에 우리 교회 이야기가 이어지는 사진
    return { src: (/\ssrc=["']([^"']+)["']/i.exec(x.tag) || ['', ''])[1], score: score };
  });
}

function loveSrc_(src, page) {
  src = loveText_(src);
  if (/^\/\//.test(src)) src = 'https:' + src;
  else if (/^\//.test(src)) src = /^https?:\/\/[^\/]+/.exec(page)[0] + src;
  src = src.replace(/^http:/, 'https:');
  return /^https:\/\/[^\s"'<>]+$/.test(src) && src.length < 400 && !/logo|default|no_?image|googleusercontent|gstatic/i.test(src) ? src : '';
}

/** 똑같이 잘 맞는 사진이 여러 장이면 가장 넓은 것. 너비를 주소 끝에 적어 둬요. 큰 사진이 없는 곳은 받은 주소를 그대로 써요. */
function loveSharp_(urls) {
  var best = '', wide = -1;
  urls.filter(Boolean).slice(0, 5).forEach(function (u) {
    [loveBig_(u), u].some(function (v) { var w = loveWidth_(v); if (w > wide) { wide = w; best = v; } return w; });
  });
  return wide > 0 ? best + '#w' + wide : best;
}

/** 사진 파일 앞부분에서 너비를 읽어요. 모르면 0 */
function loveWidth_(u) {
  try {
    var r = UrlFetchApp.fetch(u, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return 0;
    var b = r.getContent(), at = function (i) { return b[i] & 255; }, i = 2;
    if (at(0) === 137 && at(1) === 80) return at(18) * 256 + at(19);
    if (at(0) !== 255 || at(1) !== 216) return 0;
    while (i + 9 < b.length && at(i) === 255) {
      var m = at(i + 1);
      if (m >= 192 && m <= 207 && m !== 196 && m !== 200 && m !== 204) return at(i + 7) * 256 + at(i + 8);
      i += 2 + at(i + 2) * 256 + at(i + 3);
    }
  } catch (e) { console.error(u + ' ' + e); }
  return 0;
}

/** '기사 업데이트'를 눌렀을 때 */
function loveNow_() {
  if (!dbId_()) return { ok: false, error: 'not_ready' };
  var props = PropertiesService.getScriptProperties(), cache = CacheService.getScriptCache();
  var due = function () { return Date.now() - Number(props.getProperty('LOVE_AT') || 0) > LOVE_WAIT; };
  var same = function () { var o = love_(); o.soon = true; o.added = 0; return o; };
  if (!due()) return same();
  if (cache.get('LOVE_TRY')) return { ok: false, error: 'busy' };
  cache.put('LOVE_TRY', '1', 60); // 찾는 동안 다른 분이 눌러도 한 번만 찾아요
  love_(); // 처음이면 지금까지의 기사를 먼저 넣어요
  var found = loveFind_(read_('나눔'));
  if (!found) return { ok: false, error: 'news' };
  var added = locked_(function () {
    var old = read_('나눔'), have = {}, n = 0;
    old.forEach(function (r) { have[loveKey_(r['주소'])] = have[loveSame_(r['신문사'], r['제목'])] = true; });
    found.forEach(function (a) {
      if (have[loveKey_(a.url)] || have[loveSame_(a.paper, a.title)]) return;
      have[loveKey_(a.url)] = have[loveSame_(a.paper, a.title)] = true;
      append_('나눔', { '기사ID': loveId_(), '제목': str_(a.title, 120), '신문사': str_(a.paper, 30), '날짜': a.date, '주소': a.url, '종류': loveKind_(a), '표시': '예', '가져온시각': now_() });
      n++;
    });
    return n;
  });
  props.setProperty('LOVE_AT', String(Date.now())); props.setProperty('LOVE_SEEN', now_());
  cache.remove('LOVE'); cache.remove('LOVE_TRY');
  var out = love_(); out.added = added; out.hits = found.hits;
  return out;
}

function loveId_() { return 'L' + Utilities.getUuid().replace(/-/g, '').slice(0, 10); }
function loveSame_(paper, title) { return paper + '|' + String(title).replace(/[^0-9A-Za-z가-힣]/g, '').slice(0, 24); }
function loveHost_(u) { return (/^https?:\/\/([^\/?#]+)/.exec(u) || ['', ''])[1].toLowerCase().replace(/^(www|m|view)\./, ''); }
function loveKey_(u) { var m = /[?&]idxno=(\d+)/.exec(u); return loveHost_(u) + (m ? '/' + m[1] : u.replace(/^https?:\/\/[^\/]+/, '').replace(/#.*/, '')); }
function loveKind_(a) {
  var hit = null;
  [a.title, LOVE_NAME.test(a.title) ? '' : a.text].forEach(function (t) { LOVE_KINDS.forEach(function (k) { if (!hit && k[1].test(t || '')) hit = k[0]; }); });
  return hit || '이웃 나눔';
}
function loveText_(s) {
  var un = function (t) { return t.replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(n); }).replace(/&#x([0-9a-f]+);/gi, function (m, n) { return String.fromCharCode(parseInt(n, 16)); })
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&(?:apos|lsquo|rsquo);/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'); };
  return un(un(String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '')).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

/** 여러 주소를 한꺼번에 받아요. 못 받은 것은 빈 글로 돌려줘요. */
function loveGet_(urls) {
  var req = urls.map(function (u) { return { url: u, muteHttpExceptions: true, followRedirects: true, validateHttpsCertificates: true, headers: { 'Accept-Language': 'ko' } }; });
  var read = function (r) { return r.getResponseCode() === 200 ? r.getContentText('UTF-8') : ''; };
  try { return UrlFetchApp.fetchAll(req).map(read); }
  catch (e) { return req.map(function (q) { try { return read(UrlFetchApp.fetch(q.url, q)); } catch (x) { console.error(q.url + ' ' + x); return ''; } }); }
}

/** 우리 교회 기사를 한 건도 보지 못했으면 null */
function loveFind_(old) {
  var q = function (w) { return encodeURIComponent('"창녕중앙교회"' + w); }, known = {}, out = [], open = {}, got, hits;
  old.forEach(function (r) { known[loveKey_(r['주소'])] = true; });
  var feeds = ['', ' 기탁', ' 나눔', ' 성금'].map(function (w) { return 'https://www.bing.com/news/search?format=rss&setlang=ko&cc=KR&q=' + q(w); })
    .concat(['https://news.google.com/rss/search?hl=ko&gl=KR&ceid=KR:ko&q=' + q('')]);
  got = loveGet_(feeds.concat(LOVE_SITES.map(function (s) { return s + '/news/articleList.html?sc_area=A&view_type=sm&sc_word=' + encodeURIComponent('창녕중앙교회'); })));
  hits = got.map(function () { return 0; }); // 곳마다 우리 교회 기사가 몇 건 보였는지

  got.slice(0, feeds.length).forEach(function (t, k) {
    (t.match(/<item>[\s\S]*?<\/item>/g) || []).forEach(function (i) {
      var g = function (k) { return (new RegExp('<' + k + '[^>]*>([\\s\\S]*?)</' + k + '>').exec(i) || ['', ''])[1]; };
      var url = loveText_(g('link')), title = loveText_(g('title')), paper = loveText_(g('source') || g('News:Source')), text = loveText_(g('description'));
      var real = /[?&]url=([^&]+)/.exec(url); if (real && /bing\.com/.test(loveHost_(url))) url = decodeURIComponent(real[1]);
      if (paper && title.slice(-paper.length - 3) === ' - ' + paper) title = title.slice(0, -paper.length - 3);
      var t0 = new Date(loveText_(g('pubDate')));
      if (isNaN(t0) || !/^https?:\/\//.test(url)) return;
      var date = Utilities.formatDate(t0, 'Asia/Seoul', 'yyyy-MM-dd'), m = /\/(20\d\d)([01]\d)([0-3]\d)/.exec(url);
      if (m && m.slice(1).join('-') < date) date = m.slice(1).join('-'); // 다시 올린 기사는 늦은 날짜로 나와요
      if (!LOVE_NAME.test(title + ' ' + text)) return;
      hits[k]++;
      out.push({ url: url, title: title, paper: LOVE_PAPERS[loveHost_(url)] || paper || loveHost_(url), date: date, text: text });
    });
  });

  got.slice(feeds.length).forEach(function (t, i) { // 지역 신문은 처음 보는 기사만 열어서 교회 이름이 있는지 확인해요
    var re = /<a href="([^"]*articleView\.html\?idxno=\d+)[^"]*"[^>]*>([\s\S]*?)<\/a>/g, m, n = 0;
    while ((m = re.exec(t)) && n < 8) {
      if (LOVE_NAME.test(loveText_(m[2]))) hits[feeds.length + i]++;
      var title = loveText_(m[2]), url = /^https?:/.test(m[1]) ? m[1] : LOVE_SITES[i] + m[1];
      if (!(LOVE_NAME.test(title) || /창녕/.test(title) && LOVE_GIVE.test(title)) || known[loveKey_(url)] || open[url]) continue;
      open[url] = title; n++;
    }
  });
  console.log('나눔 기사 답: ' + hits.join(' '));
  if (!hits.some(Boolean)) return null; // 지난 기사도 안 보이면 답을 제대로 받지 못한 거예요
  var urls = Object.keys(open).slice(0, 24);
  if (urls.length) loveGet_(urls).forEach(function (t, i) {
    if (!t) return;
    var meta = function (k) { return loveText_((new RegExp('<meta[^>]+(?:property|name)="' + k + '"[^>]+content="([^"]*)"').exec(t) || ['', ''])[1]); };
    var a = t.indexOf('article-view-content-div'), body = loveText_((a > 0 ? t.slice(a, a + 60000) : t).replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')), at = body.search(LOVE_NAME), date = meta('article:published_time').slice(0, 10);
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || at < 0 && !LOVE_NAME.test(open[urls[i]])) return;
    out.push({ url: urls[i], title: meta('og:title') || open[urls[i]], paper: LOVE_PAPERS[loveHost_(urls[i])] || loveHost_(urls[i]), date: date, text: at < 0 ? '' : body.slice(Math.max(0, at - 30), at + 170) });
  });
  out = out.filter(function (a) { return LOVE_GIVE.test(a.title) && !LOVE_BAD.test(a.title.replace('희생자', '')); });
  out.hits = hits;
  return out;
}

function loveSeed_() {
  locked_(function () {
    if (read_('나눔').length) return;
    var sh = sheet_('나눔'), head = head_(sh, '나눔'), at = now_();
    var rows = LOVE_SEED.map(function (r) {
      var o = { '기사ID': loveId_(), '날짜': r[0], '종류': r[1], '신문사': r[2], '제목': r[3], '주소': r[4], '큰제목': r[5], '표시': '예', '가져온시각': at };
      return head.map(function (h) { return cell_(o[h]); });
    });
    sh.getRange(2, 1, rows.length, head.length).setNumberFormat('@').setValues(rows);
    PropertiesService.getScriptProperties().setProperty('LOVE_SEEN', at);
  });
}

/** 2027년 1월 1일까지 찾은 기사: 날짜, 종류, 신문사, 제목, 주소, 앱에 크게 보일 제목 */
var LOVE_SEED = [
  ["2026-12-13", "겨울나기 나눔", "경남도민신문", "창녕중앙교회 겨울나기 내의 30벌 기탁", "http://www.gndomin.com/news/articleView.html?idxno=500678", ""],
  ["2026-12-13", "겨울나기 나눔", "뉴스경남", "창녕중앙교회, 겨울나기 내의 30벌 기탁", "https://www.newsgn.com/news/articleView.html?idxno=591506", ""],
  ["2025-11-19", "겨울나기 나눔", "KPI뉴스", "창녕중앙교회, 추운 겨울 대비 내복 30벌 기탁", "https://www.kpinews.kr/newsView/1065576501629059", ""],
  ["2025-11-19", "겨울나기 나눔", "뉴스경남", "창녕중앙교회, 추운 겨울 대비 내복 30벌 기탁", "https://www.newsgn.com/news/articleView.html?idxno=517371", ""],
  ["2025-04-17", "성금 기탁", "KPI뉴스", "창녕군 영산면·대합면·창녕읍·도천면·대지면 '산불 희생자 돕기' 행렬", "https://www.kpinews.kr/newsView/1065595455904937", "창녕중앙교회, 산불진화대 희생자 돕기 성금 100만 원 기탁"],
  ["2025-04-17", "성금 기탁", "국제뉴스", "창녕군, 산청 대형 산불 산불진화대 희생자 지원 기부 동참 이어져", "https://www.gukjenews.com/news/articleView.html?idxno=3252569", ""],
  ["2025-04-17", "성금 기탁", "뉴스경남", "창녕군, 산불진화대 희생자 지원 기부 동참 이어져", "https://www.newsgn.com/news/articleView.html?idxno=477609", ""],
  ["2024-12-11", "겨울나기 나눔", "경남도민신문", "창녕중앙교회, 창녕읍에 따뜻한 겨울나기 전기매트 기탁", "http://www.gndomin.com/news/articleView.html?idxno=416655", ""],
  ["2024-12-11", "겨울나기 나눔", "뉴스경남", "창녕중앙교회, 창녕읍에 따뜻한 겨울나기 전기매트 기탁", "https://www.newsgn.com/news/articleView.html?idxno=454827", ""],
  ["2024-12-11", "겨울나기 나눔", "경남매일", "창녕중앙교회, 200만원 상당 전기매트 기탁", "https://news.google.com/rss/articles/CBMikgFBVV95cUxQS3pQcjJFSTl5TTVjMmFvOHFnR1ZOUVFPTHhNN25sMnVSV2kxTktNakpGRDN6Y0dGU244cU1Fc3RBb0swdXNvblowQTcwZzVPbjBMdEZ5SkdnYzAzc2tCb0hvYXkyZmNXZENxY2RCckhTUlJRWVgxeGdVY05jdjZyd3ZsN2d2a3hJcWZsd3lnTWlWZw?oc=5", ""],
  ["2023-12-05", "겨울나기 나눔", "기독일보", "창녕중앙교회, 창녕군 창녕읍에 200만원 겨울 이불 50채 기탁", "https://www.christiandaily.co.kr/news/130636", ""],
  ["2023-12-05", "겨울나기 나눔", "뉴스파워", "창녕중앙교회, 어려운 이웃을 위해 겨울 이불 50채 기탁", "http://www.newspower.co.kr/57305", ""],
  ["2023-12-05", "겨울나기 나눔", "파이낸셜뉴스", "창녕중앙교회, 어려운 이웃에 겨울 이불 50채 기탁…15년째 실천", "https://www.fnnews.com/news/202312051352564629", ""],
  ["2023-12-06", "겨울나기 나눔", "KPI뉴스", "[창녕군 소식] 자원봉사協 김장 나눔행사-창녕중앙교회 이불 50채 기탁", "https://www.kpinews.kr/newsView/1065578537666889", ""],
  ["2022-03-20", "표창", "뉴스경남", "창녕군, 이웃돕기 기부 참여 유공자 표창 수여", "https://www.newsgn.com/news/articleView.html?idxno=324436", "임석민 담임목사, 이웃돕기 기부 유공자 표창"],
  ["2021-12-07", "쌀 나눔", "네이트뉴스", "창녕중앙교회, 창녕군에 이웃돕기 백미 70포 기탁", "https://news.nate.com/view/20211207n30868", ""],
  ["2021-12-07", "쌀 나눔", "아시아뉴스통신", "창녕중앙교회, 창녕군에 사랑의 쌀 70포 기탁", "https://www.anewsa.com/detail.php?number=2538848", ""],
  ["2021-12-07", "쌀 나눔", "아시아투데이", "창녕중앙교회, 창녕군에 이웃돕기 백미 70포 기탁", "https://www.asiatoday.co.kr/kn/view.php?key=20211207010004363", ""],
  ["2020-03-06", "성금 기탁", "오마이뉴스", "'코로나19' 위기 함께 넘자, 경남 곳곳 기부 이어져", "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0002619686", "창녕중앙교회, 코로나19 극복 성금 100만 원 기탁"],
  ["2019-11-13", "이웃 나눔", "경남연합일보", "창녕중앙교회, 예수사랑나누기 행사 개최", "http://www.gnynews.co.kr/news/articleView.html?idxno=312237", ""],
  ["2019-11-13", "이웃 나눔", "정필", "창녕중앙교회, 예수사랑나누기 행사 가져", "https://www.jeongpil.com/174240", ""],
  ["2018-10-30", "연탄 나눔", "신아일보", "창녕중앙교회, 사랑의 연탄 나눔 행사 가져", "https://www.shinailbo.co.kr/news/articleView.html?idxno=1114723", ""],
  ["2016-11-22", "연탄 나눔", "뉴스경남", "창녕중앙교회, 사랑의 연탄 나누기 봉사 펼쳐", "https://www.newsgn.com/news/articleView.html?idxno=146067", ""],
  ["2015-11-22", "연탄 나눔", "한국뉴스통신", "창녕중앙교회, 어려운세대 연탄배달로 사랑나눔 실천", "https://www.newssun.kr/news/articleView.html?idxno=16517", ""],
  ["2015-11-23", "연탄 나눔", "경남일보", "창녕중앙교회, ‘사랑의 연탄 나누기’행사", "https://www.gnnews.co.kr/news/articleView.html?idxno=255614", ""],
  ["2015-11-23", "연탄 나눔", "뉴스경남", "창녕중앙교회, 어려운세대 연탄배달로 사랑나눔 실천", "https://www.newsgn.com/news/articleView.html?idxno=107373", ""],
  ["2015-05-26", "쌀 나눔", "뉴스경남", "창녕중앙교회, 저소득계층 사랑의 쌀 전달", "https://www.newsgn.com/news/articleView.html?idxno=93817", ""],
  ["2015-05-27", "쌀 나눔", "경남신문", "창녕중앙교회, 창녕읍에 쌀 100포대 기탁", "https://knnews.co.kr/news/articleView.php?idxno=1149050", ""],
  ["2014-11-30", "연탄 나눔", "경남일보", "창녕중앙교회, 어려운 이웃에 연탄 전달", "https://www.gnnews.co.kr/news/articleView.html?idxno=228305", ""],
  ["2014-12-01", "연탄 나눔", "뉴스경남", "창녕중앙교회, 연탄배달 사랑나눔 실천", "https://www.newsgn.com/news/articleView.html?idxno=81254", ""]
];
