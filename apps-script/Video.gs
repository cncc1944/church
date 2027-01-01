/**
 * 교회 유튜브 채널의 공개 영상을 '영상' 탭으로 가져와요.
 * 앱을 여는 분이 있으면 10분에 한 번 새 영상을, 하루에 한 번 전체를 확인해요(따로 예약하지 않아도 돼요).
 */
var CHANNEL_ID = 'UCjBQQ6sspZGtBxpdR6jC0yw';
var SYNC_NEW = 10 * 60 * 1000;
var SYNC_ALL = 24 * 3600 * 1000;
var VIDEO_PAGE = 20;

/* ---------- 앱이 읽어 가는 곳 ---------- */

/** w: 예배ID, 'all'(모든 예배와 방송한 영상), 'etc'(행사·기타) */
function videos_(p) {
  if (!dbId_()) return { ok: false, error: 'not_ready' };
  var ss = SpreadsheetApp.openById(dbId_());
  var rows = videoRows_(ss);
  var count = {};
  rows.forEach(function (r) { var k = r.wid || 'etc'; count[k] = (count[k] || 0) + 1; });
  var cats = rows_(ss, '예배').sort(byOrder_).filter(function (r) { return count[r['예배ID']]; })
    .map(function (r) { return { id: r['예배ID'], name: r['예배명'] }; });
  var w = String(p.w || 'all');
  var from = Math.max(0, Math.floor(Number(p.from) || 0));
  var hit = rows.filter(function (r) { return w === 'all' ? r.wid || r.aired : w === 'etc' ? !r.wid : r.wid === w; });
  return { ok: true, cats: cats, etc: !!count.etc, rows: hit.slice(from, from + VIDEO_PAGE), more: hit.length > from + VIDEO_PAGE };
}

function video_(id) {
  if (!dbId_()) return { ok: false, error: 'not_ready' };
  var r = videoRows_(SpreadsheetApp.openById(dbId_())).filter(function (x) { return x.id === id; })[0];
  if (!r) return { ok: false, error: 'not_found' };
  var s = sermonRows_().filter(function (x) { return x.video === id && readable_(x); })[0];
  r.sermon = s ? { id: s.id, title: s.title, verse: s.verse } : null;
  return { ok: true, row: r };
}

/** 예배 영상만. 쇼츠는 '중앙교회 스토리'와 '1분 설교'에 따로 보여요. */
function videoRows_(ss) { return clips_(ss).filter(function (r) { return !r.short; }); }

/** 쇼츠를 새것부터. where: '스토리'(기관별 커뮤니티), '설교'(설교 화면의 1분 설교). 제목의 #꼬리표와 '[1분 설교]'는 빼요. */
function stories_(ss, where) {
  return clips_(ss).filter(function (r) { return r.short === where; }).slice(0, 60).map(function (r) {
    return { id: r.id, title: r.title.replace(/\s*#[^\s#]+/g, '').replace(/^\s*\[?\s*1\s*분\s*설교\s*\]?\s*[:|,-]?\s*/, '').trim() || r.title, date: r.preach || r.date, up: r.date, service: r.preach ? r.service : '' };
  });
}

/** 제목에 '설교'가 있거나 설명에 #1분설교 같은 꼬리표가 있으면 1분 설교예요. */
function reelKind_(v) { return /설교/.test(v.snippet.title) || /#\S*설교/.test(v.snippet.description || '') ? '설교' : '스토리'; }

function clips_(ss) {
  var names = {};
  rows_(ss, '예배').forEach(function (r) { names[r['예배ID']] = r['예배명']; });
  return rows_(ss, '영상').filter(function (r) { return shown_(r) && r['방송'] !== '중' && /^[\w-]{11}$/.test(r['영상ID']); }).map(function (r) {
    var wid = names[r['예배ID']] ? r['예배ID'] : '';
    return { id: r['영상ID'], title: cleanTitle_(r['제목']), date: ymd_(r['예배일']), wid: wid, worship: names[wid] || '', aired: r['방송'] === '예', preach: ymd_(r['설교일']), service: String(r['설교예배'] || '').trim(), short: !r['쇼츠'] ? '' : { '중앙교회 스토리': '스토리', '1분 설교': '설교' }[r['쇼츠자리']] || r['쇼츠'] };
  });
}

/** 제목 앞의 날짜는 빼요. 날짜는 실제 방송일을 따로 보여 줘요. */
function cleanTitle_(t) {
  return t.replace(/^\s*\d{4}\s*\.\s*\d{1,2}\s*\.\s*\d{1,2}\s*\.?\s*/, '') || t;
}

/**
 * 지금 하고 있는 방송. 앱이 자주 물어도 유튜브에는 낮 45초, 밤 3분에 한 번만 물어요.
 * live: 방송 중, next: 예약해 둔 방송, done: 가장 최근에 끝난 방송, unknown: 유튜브에 물어보지 못함
 */
function onAir_() {
  if (!dbId_()) return { ok: false, error: 'not_ready' };
  var c = CacheService.getScriptCache(), hit = c.get('LIVE'), out;
  if (hit) return JSON.parse(hit);
  try { out = liveNow_(); ended_(out.done); } catch (e) { console.error(e); out = { ok: true, live: null, next: null, unknown: true }; }
  var h = Number(Utilities.formatDate(new Date(), 'Asia/Seoul', 'H'));
  c.put('LIVE', JSON.stringify(out), out.live || h >= 4 && h < 23 ? 45 : 180);
  return out;
}

/** 방송이 끝난 영상이 새로 보이면 10분을 기다리지 않고 바로 예배 다시보기에 올려요. */
function ended_(id) {
  var props = PropertiesService.getScriptProperties();
  if (!id || props.getProperty('ENDED') === id) return;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return; // 다른 분이 가져오는 중이면 다음에 확인해요
  lockDepth_++;
  try {
    pull_(false); SpreadsheetApp.flush();
    CacheService.getScriptCache().remove(CACHE_KEY);
    props.setProperty('ENDED', id);
  } finally { lockDepth_--; lock.releaseLock(); }
}

function liveNow_() {
  var ids = [], bad = 0;
  ['UULV', 'UU'].forEach(function (p) { // 실시간 목록과 전체 목록. 한쪽에 늦게 올라와도 찾아요
    try {
      (YouTube.PlaylistItems.list('contentDetails', { playlistId: p + CHANNEL_ID.slice(2), maxResults: 8 }).items || []).forEach(function (x) {
        if (ids.indexOf(x.contentDetails.videoId) < 0) ids.push(x.contentDetails.videoId);
      });
    } catch (e) { bad++; }
  });
  if (bad > 1) throw new Error('youtube');
  var out = { ok: true, live: null, next: null };
  if (!ids.length) return out;
  var list = (YouTube.Videos.list('snippet,status,liveStreamingDetails', { id: ids.join(','), maxResults: 50 }).items || []).filter(function (v) {
    return v.status.privacyStatus === 'public' && v.snippet.channelId === CHANNEL_ID;
  });
  var on = list.filter(function (v) { return v.snippet.liveBroadcastContent === 'live'; });
  if (on.length) { // 관리자가 숨긴 영상은 방송 중이어도 보여 주지 않아요
    var off = {}; read_('영상').forEach(function (r) { if (r['표시'] === '아니오') off[r['영상ID']] = 1; });
    on = on.filter(function (v) { return !off[v.id]; });
  }
  var at = function (v, k) { return String((v.liveStreamingDetails || {})[k] || ''); };
  on.sort(function (a, b) { return at(a, 'actualStartTime') < at(b, 'actualStartTime') ? 1 : -1; });
  if (on[0]) out.live = { id: on[0].id, title: cleanTitle_(on[0].snippet.title), embed: on[0].status.embeddable !== false };
  var from = new Date(Date.now() - 3600 * 1000).toISOString();
  var wait = list.filter(function (v) { return v.snippet.liveBroadcastContent === 'upcoming' && at(v, 'scheduledStartTime') > from; })
    .sort(function (a, b) { return at(a, 'scheduledStartTime') < at(b, 'scheduledStartTime') ? -1 : 1; })[0];
  var done = list.filter(function (v) { return v.snippet.liveBroadcastContent === 'none' && at(v, 'actualEndTime'); })
    .sort(function (a, b) { return at(a, 'actualEndTime') < at(b, 'actualEndTime') ? 1 : -1; })[0];
  if (done) out.done = done.id;
  if (wait) out.next = { title: cleanTitle_(wait.snippet.title), at: Utilities.formatDate(new Date(at(wait, 'scheduledStartTime')), 'Asia/Seoul', 'yyyy-MM-dd HH:mm') };
  return out;
}

/* ---------- 가져오기 ---------- */

/** 앱이 부르는 곳. 때가 되지 않았거나 다른 분이 가져오는 중이면 아무것도 하지 않아요. */
function sync_() {
  if (!dbId_()) return { ok: false, error: 'not_ready' };
  var props = PropertiesService.getScriptProperties();
  var due = function () { return Date.now() - Number(props.getProperty('SYNC_AT') || 0) > SYNC_NEW; };
  if (!due()) return { ok: true, changed: false };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(100)) return { ok: true, changed: false };
  lockDepth_++;
  try {
    if (!due()) return { ok: true, changed: false };
    props.setProperty('SYNC_AT', String(Date.now())); // 실패해도 10분은 쉬어요
    var full = Date.now() - Number(props.getProperty('SYNC_ALL_AT') || 0) > SYNC_ALL || props.getProperty('VIDEO_VER') !== '4'; // 칸이 바뀌면 한 번 전체를 다시 받아요
    var changed = pull_(full);
    if (full) { props.setProperty('SYNC_ALL_AT', String(Date.now())); props.setProperty('VIDEO_VER', '4'); }
    SpreadsheetApp.flush();
    return { ok: true, changed: changed };
  } finally { lockDepth_--; lock.releaseLock(); }
}

/** 관리자가 '유튜브에서 새로 가져오기'를 누를 때 */
function syncNow_(q, me) {
  if (!all_(me)) fail_('denied');
  return locked_(function () {
    var props = PropertiesService.getScriptProperties();
    var changed;
    try { changed = pull_(true); } catch (e) { console.error(e); fail_('youtube'); }
    props.setProperty('SYNC_AT', String(Date.now()));
    props.setProperty('SYNC_ALL_AT', String(Date.now()));
    return { ok: true, changed: changed };
  });
}

function pull_(full) {
  var ids = [], page = '';
  do {
    var r = YouTube.PlaylistItems.list('contentDetails', { playlistId: 'UU' + CHANNEL_ID.slice(2), maxResults: 50, pageToken: page });
    (r.items || []).forEach(function (x) { ids.push(x.contentDetails.videoId); });
    page = full ? r.nextPageToken : '';
  } while (page);
  if (!ids.length) return false; // 빈 답이 오면 있던 목록을 지우지 않아요

  var found = [];
  for (var i = 0; i < ids.length; i += 50) {
    var v = YouTube.Videos.list('snippet,status,contentDetails,liveStreamingDetails', { id: ids.slice(i, i + 50).join(','), maxResults: 50 });
    found = found.concat(v.items || []);
  }
  if (!found.length) return false;
  var when = function (v) { return String((v.liveStreamingDetails || {}).actualStartTime || v.snippet.publishedAt || ''); };
  found.sort(function (a, b) { return when(a) < when(b) ? 1 : when(a) > when(b) ? -1 : 0; }); // 같은 날 올린 영상도 나중에 공개한 것이 앞에 와요

  var worship = read_('예배').filter(function (r) { return r['예배ID'] && r['예배명']; });
  var reels = reels_(full);
  var old = read_('영상'), byId = {}, seen = {};
  old.forEach(function (r) { byId[r['영상ID']] = r; });
  ids.forEach(function (id) { seen[id] = true; });

  var rows = found.filter(function (v) {
    return v.status.privacyStatus === 'public' && v.snippet.channelId === CHANNEL_ID && v.snippet.liveBroadcastContent !== 'upcoming';
  }).map(function (v) {
    var was = byId[v.id], title = v.snippet.title;
    var same = was && was['제목'] === title.trim(), air = !v.liveStreamingDetails ? '' : v.snippet.liveBroadcastContent === 'live' ? '중' : '예';
    return {
      '영상ID': v.id, '제목': title, '예배일': videoDay_(v),
      '예배ID': same ? was['예배ID'] : kind_(title, worship), // 관리자가 바꾼 분류는 그대로 둬요
      '썸네일주소': 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg',
      '표시': was && (was['방송'] !== '중' || was['표시'] === '아니오') ? was['표시'] : cut_(v) ? '아니오' : '예',
      '가져온시각': was ? was['가져온시각'] : now_(), '방송': air,
      '쇼츠': reels[v.id] || !reels.sure && was && was['쇼츠'] ? reelKind_(v) : '',
      '쇼츠자리': was ? was['쇼츠자리'] : '', // 관리자가 고른 자리는 그대로 둬요
      '설교일': preachDay_(v), // 쇼츠 설명란 첫 날짜(설교한 날). 없으면 비워 두고 올린 날을 보여 줘요
      '설교예배': preachDay_(v) ? preachName_(v) : '' // 날짜 뒤에 적힌 예배 이름(주일 오전예배, 송구영신예배 등)
    };
  });
  if (!full) {
    var rest = old.filter(function (r) { return !seen[r['영상ID']]; }), gone = gone_(rest);
    rest.forEach(function (r) { if (!gone[r['영상ID']]) rows.push(r); });
  }
  rows.sort(function (a, b) { var x = ymd_(a['예배일']), y = ymd_(b['예배일']); return x < y ? 1 : x > y ? -1 : 0; });

  var head = TABS['영상'];
  var flat = function (list) { return list.map(function (r) { return head.map(function (h) { return String(r[h] || '').trim(); }); }); };
  var next = flat(rows);
  if (JSON.stringify(next) === JSON.stringify(flat(old))) return false;
  var sh = sheet_('영상'); head_(sh, '영상');
  var need = next.length + 1 - sh.getMaxRows();
  if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need + 50);
  if (next.length) sh.getRange(2, 1, next.length, head.length).setNumberFormat('@').setValues(next.map(function (r) { return r.map(cell_); }));
  var extra = sh.getLastRow() - 1 - next.length;
  if (extra > 0) sh.getRange(2 + next.length, 1, extra, head.length).clearContent();
  CacheService.getScriptCache().remove(CACHE_KEY);
  return true;
}

/** 유튜브에서 지웠거나 비공개로 바꾼 최근 영상. 하루 한 번의 전체 확인을 기다리지 않고 바로 빼요. 묻지 못하면 아무것도 빼지 않아요. */
function gone_(rest) {
  var out = {}, ids = rest.slice(0, 50).map(function (r) { return r['영상ID']; }).filter(String);
  if (!ids.length) return out;
  try {
    var items = YouTube.Videos.list('status', { id: ids.join(','), maxResults: 50 }).items || [], on = {};
    if (!items.length) return out;
    items.forEach(function (v) { if (v.status.privacyStatus === 'public') on[v.id] = true; });
    ids.forEach(function (id) { if (!on[id]) out[id] = true; });
  } catch (e) { console.error(e); }
  return out;
}

/** 유튜브가 쇼츠로 나눠 둔 영상들. 목록을 받지 못했으면 sure가 없고, 적혀 있던 구분을 그대로 둬요. */
function reels_(full) {
  var out = {}, page = '';
  try {
    do {
      var r = YouTube.PlaylistItems.list('contentDetails', { playlistId: 'UUSH' + CHANNEL_ID.slice(2), maxResults: 50, pageToken: page });
      (r.items || []).forEach(function (x) { out[x.contentDetails.videoId] = true; });
      page = full ? r.nextPageToken : '';
    } while (page);
    out.sure = full;
  } catch (e) { console.error(e); }
  return out;
}

/** 설명란에 적힌 첫 날짜(예: 2026. 12. 20. 창녕중앙교회 주일예배). 올린 날보다 뒤이거나 이상한 날짜는 쓰지 않아요. */
function preachDay_(v) {
  var m = /(20\d\d)\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/.exec(v.snippet.description || '');
  if (!m || +m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > 31) return '';
  var d = m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  return d <= videoDay_(v) ? d : '';
}

/** 설명란 날짜 바로 뒤, 같은 줄에 적힌 예배 이름. 교회 이름과 꾸밈표는 빼요. */
function preachName_(v) {
  var m = /20\d\d\s*[.\-\/년]\s*\d{1,2}\s*[.\-\/월]\s*\d{1,2}\s*[.일]?([^\n]*)/.exec(v.snippet.description || '');
  if (!m) return '';
  var t = m[1].replace(/\([^)]*\)/, '').replace(/창녕\s*중앙\s*교회/g, '').replace(/#\S+/g, '').split(/\s[|·/-]\s|[,:"“”'‘’「『<《]/)[0].replace(/^[\s.·|-]+|[\s.·|-]+$/g, '');
  return t.length > 24 ? '' : t;
}

/** 방송은 실제 시작한 날, 올린 영상은 올린 날 (한국 시간) */
function videoDay_(v) {
  var live = v.liveStreamingDetails && v.liveStreamingDetails.actualStartTime;
  return Utilities.formatDate(new Date(live || v.snippet.publishedAt), 'Asia/Seoul', 'yyyy-MM-dd');
}

function kind_(title, worship) {
  var t = title.replace(/\s/g, '');
  var w = worship.filter(function (r) { return t.indexOf(r['예배명'].replace(/\s/g, '')) >= 0; })[0];
  return w ? w['예배ID'] : '';
}

/** 5분이 안 되는 방송은 중간에 끊긴 것으로 보고 숨겨 둬요. 관리자 화면에서 다시 보이게 할 수 있어요. */
function cut_(v) {
  if (!v.liveStreamingDetails || v.snippet.liveBroadcastContent !== 'none') return false;
  var m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(v.contentDetails.duration || '');
  var sec = m ? (Number(m[1] || 0) * 24 + Number(m[2] || 0)) * 3600 + Number(m[3] || 0) * 60 + Number(m[4] || 0) : 0;
  return sec > 0 && sec < 300;
}
