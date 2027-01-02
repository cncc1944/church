/**
 * 달력의 미니 사진첩. 그날 찍은 사진을 목사님과 전체관리자가 올려요.
 * 사진은 링크로 공개하지 않고 해마다 따로 만든 시트에 넣어 두었다가, 볼 수 있는 분에게만 서버가 보내요.
 * 누구나 보는 홈 자료에는 '어느 날 몇 장'만 나가요.
 */
var ALBUM_VIEW = 'pw'; // pw: 사진 비밀번호를 아는 분, all: 누구나, staff: 목사님과 전체관리자만
var ALBUM_DAY = 30; // 하루에 30장까지

function albumRows_() { return read_('사진첩').filter(function (r) { return r['사진ID'] && r['상태'] === '게시'; }); }
/** 홈 자료에 넣는 날짜별 장수 */
function albumDays_(ss) {
  var o = {};
  rows_(ss, '사진첩').forEach(function (r) { var d = ymd_(r['날짜']); if (r['상태'] === '게시' && d) o[d] = (o[d] || 0) + 1; });
  return o;
}

/* ---------- 볼 수 있는지 ---------- */

function albumHash_() { return PropertiesService.getScriptProperties().getProperty('ALBUM_PW') || ''; }
/** 비밀번호를 바꾸면 전에 받은 열쇠는 모두 못 써요 */
function albumKey_(hash) { return sha_('album|' + hash); }
function albumOpen_(q) {
  var hash = albumHash_(), cache = CacheService.getScriptCache(), n = Number(cache.get('ALBUM_F') || 0);
  if (!hash) fail_('no_album_pw');
  if (n >= 30) fail_('locked');
  if (!checkPw_(String(q.pw || ''), hash)) { cache.put('ALBUM_F', String(n + 1), LOCK_SEC); fail_('wrong_album_pw'); }
  return { ok: true, key: albumKey_(hash) };
}
function albumSee_(q) {
  if (ALBUM_VIEW === 'all') return;
  if (q.token) { var me = null; try { me = auth_(q.token); } catch (e) { if (!e.say) throw e; } if (me && all_(me)) return; }
  var hash = albumHash_();
  if (ALBUM_VIEW === 'pw' && hash && q.key === albumKey_(hash)) return;
  fail_('album_locked');
}

/* ---------- 보기 ---------- */

/** when: '2027-01-10' 하루 또는 '2027-01' 한 달. 작은 사진을 함께 보내요 */
function albumList_(q) {
  var when = str_(q.when, 10);
  if (!/^\d{4}-\d\d(-\d\d)?$/.test(when)) fail_('bad_request');
  albumSee_(q);
  var rows = albumRows_().filter(function (r) { return ymd_(r['날짜']).indexOf(when) === 0; });
  if (!rows.length) return { ok: true, rows: [] };
  var sh = albumSheet_(when.slice(0, 4)), last = sh.getLastRow(), small = {};
  if (last) sh.getRange(1, 1, last, 3).getDisplayValues().forEach(function (v) { if (v[0]) small[v[0]] = v[2]; });
  return { ok: true, rows: rows.map(function (r) { return { id: r['사진ID'], date: ymd_(r['날짜']), memo: r['설명'], small: small[r['사진ID']] || '' }; }) };
}
function albumPic_(q) {
  albumSee_(q);
  var r = albumFind_(q.id), sh = albumSheet_(ymd_(r['날짜']).slice(0, 4)), at = picRow_(sh, r['사진ID']);
  if (!at) fail_('not_found');
  return { ok: true, data: sh.getRange(at, 4, 1, PIC_CELLS).getDisplayValues()[0].join('').replace(/\s/g, '') };
}
function albumFind_(id) {
  id = str_(id, 60);
  var r = albumRows_().filter(function (x) { return x['사진ID'] === id; })[0];
  if (!r) fail_('not_found');
  return r;
}

/* ---------- 올리기와 지우기 (목사님과 전체관리자) ---------- */

/** 한 번에 한 장씩 받아요. 여러 장은 화면에서 차례로 보내요 */
function albumAdd_(q, me) {
  if (!all_(me)) fail_('denied');
  var date = str_(q.date, 10), jpg = /^\/9j\/[A-Za-z0-9+\/]+={0,2}$/;
  if (!/^20\d\d-\d\d-\d\d$/.test(date) || isNaN(Date.parse(date + 'T00:00:00Z')) || new Date(date + 'T00:00:00Z').toISOString().slice(0, 10) !== date) fail_('bad_request');
  if (date > now_().slice(0, 10)) fail_('future');
  if (typeof q.photo !== 'string' || q.photo.length > PIC_CELL * PIC_CELLS || !jpg.test(q.photo) || typeof q.small !== 'string' || q.small.length > PIC_CELL || !jpg.test(q.small)) fail_('bad_file');
  var memo = clean_({ k: '설명', type: 'text', max: 60 }, q.memo);
  return locked_(function () {
    if (albumRows_().filter(function (r) { return ymd_(r['날짜']) === date; }).length >= ALBUM_DAY) fail_('many_day');
    var id = 'F' + Utilities.getUuid().replace(/-/g, ''), sh = albumSheet_(date.slice(0, 4)), row = [id, now_(), cell_(q.small)];
    for (var i = 0; i < PIC_CELLS; i++) row.push(cell_(q.photo.slice(i * PIC_CELL, (i + 1) * PIC_CELL)));
    var at = sh.getLastRow() + 1;
    if (at > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 100);
    sh.getRange(at, 1, 1, row.length).setNumberFormat('@').setValues([row]);
    append_('사진첩', { '사진ID': id, '날짜': date, '설명': memo, '작성자ID': me.id, '상태': '게시', '올린시각': now_() });
    log_(me.id, '사진 올리기', '사진첩', id, '');
    CacheService.getScriptCache().remove(CACHE_KEY);
    return { ok: true, id: id };
  });
}
/** 완전히 지워요. 화면에서 한 번 더 물어봐요 */
function albumDrop_(q, me) {
  if (!all_(me)) fail_('denied');
  return locked_(function () {
    var r = albumFind_(q.id), sh = albumSheet_(ymd_(r['날짜']).slice(0, 4)), at = picRow_(sh, r['사진ID']);
    if (at) sh.getRange(at, 1, 1, PIC_CELLS + 3).clearContent();
    dropRows_('사진첩', '사진ID', r['사진ID']);
    log_(me.id, '사진 지우기', '사진첩', r['사진ID'], '');
    CacheService.getScriptCache().remove(CACHE_KEY);
    return { ok: true };
  });
}
function albumPw_(q, me) {
  if (!all_(me)) fail_('denied');
  var hash = writerPw_(q.pw);
  PropertiesService.getScriptProperties().setProperty('ALBUM_PW', hash);
  CacheService.getScriptCache().remove('ALBUM_F');
  log_(me.id, '사진 비밀번호 바꾸기', '사진첩', '', '');
  return { ok: true, key: albumKey_(hash) };
}

/** 사진은 해마다 다른 시트에 넣어요. 한 시트가 너무 커지지 않게 */
function albumSheet_(year) {
  var props = PropertiesService.getScriptProperties(), k = 'ALBUM_DB_' + year, id = props.getProperty(k);
  if (id) return SpreadsheetApp.openById(id).getSheets()[0];
  return locked_(function () {
    id = props.getProperty(k);
    if (id) return SpreadsheetApp.openById(id).getSheets()[0];
    var ss = SpreadsheetApp.create('창녕중앙교회 달력 사진 ' + year + ' (고치지 마세요)');
    props.setProperty(k, ss.getId());
    return ss.getSheets()[0];
  });
}
