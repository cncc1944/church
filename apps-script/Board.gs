/**
 * 기관별 게시판. 교인 코드를 넣은 분만 글과 댓글을 쓰고 교인용 글을 봐요.
 *
 * 교인 코드는 관리자 화면에서 만들고, 시트나 GitHub가 아니라 스크립트 속성에만 있어요.
 * 바깥에는 '모두에게 공개'한 글만 보이고, 쓴 사람 이름은 일부를 가리고, 댓글은 보이지 않아요.
 * 사진은 링크로 공개하지 않고 따로 만든 시트에 넣어 두었다가, 볼 수 있는 분에게만 서버가 보내요.
 */
var BOARD_PAGE = 20;
var PIC_CELL = 45000, PIC_CELLS = 12; // 한 장에 약 400KB까지
var PICS = 3;

/* ---------- 교인 코드 ---------- */

function memberKey_() {
  var code = PropertiesService.getScriptProperties().getProperty('MEMBER');
  return code ? derive_('member:' + code, code, 1) : ''; // 코드를 바꾸면 예전 열쇠는 모두 못 써요
}
function member_(q) { var k = memberKey_(); return !!k && q.key === k; }
function needMember_(q) { if (!memberKey_()) fail_('no_code'); if (!member_(q)) fail_('code_again'); }

function enter_(q) {
  var code = PropertiesService.getScriptProperties().getProperty('MEMBER');
  if (!code) fail_('no_code');
  var cache = CacheService.getScriptCache(), n = Number(cache.get('CODE_N') || 0);
  if (n >= 30) fail_('code_locked'); // 10분에 30번까지 틀릴 수 있어요
  if (str_(q.code, 20).replace(/\D/g, '') !== code) { cache.put('CODE_N', String(n + 1), 600); fail_('wrong_code'); }
  return { ok: true, key: memberKey_() };
}

/** 관리자 화면: 교인 코드 보기, 새로 만들기 */
function memberCode_(q, me) {
  if (!all_(me)) fail_('denied');
  var props = PropertiesService.getScriptProperties();
  if (q.make === true) {
    locked_(function () {
      var was = props.getProperty('MEMBER'), code;
      do { code = ('00000' + parseInt(sha_(Utilities.getUuid() + Utilities.getUuid()).slice(0, 12), 16) % 1000000).slice(-6); } while (code === was);
      props.setProperty('MEMBER', code);
      log_(me.id, was ? '교인 코드 바꿈' : '교인 코드 만듦', '설정', '교인 코드', '');
      CacheService.getScriptCache().remove(CACHE_KEY);
    });
  }
  return { ok: true, code: props.getProperty('MEMBER') || '' };
}

/* ---------- 읽기 ---------- */

/** 게시판을 쓰는 기관만 */
function boards_() {
  var o = {};
  read_('기관').forEach(function (r) { if (r['기관ID'] && shown_(r) && r['게시판'] !== '사용 안 함') o[r['기관ID']] = r['기관명']; });
  return o;
}
function seen_(r, mem, orgs) { return !!orgs[r['기관ID']] && r['상태'] === '게시' && (mem || r['공개범위'] === '전체'); }
function mask_(n) { n = String(n || ''); return n.length < 2 ? n : n.length === 2 ? n.charAt(0) + '○' : n.charAt(0) + '○'.repeat(n.length - 2) + n.slice(-1); }
function card_(r, mem, orgs, count) {
  return { id: r['글ID'], org: r['기관ID'], orgName: orgs[r['기관ID']], title: r['제목'], name: mem ? r['작성자이름'] : r['작성자ID'] ? '관리자' : mask_(r['작성자이름']),
    staff: !!r['작성자ID'], at: r['작성시각'], pin: r['상단고정'] === '예', only: r['공개범위'] !== '전체', pics: picIds_(r).length, replies: mem ? count[r['글ID']] || 0 : 0 };
}
function picIds_(r) { return String(r['사진파일ID'] || '').split(',').filter(Boolean); }
function counts_() { var n = {}; read_('댓글').forEach(function (r) { if (r['상태'] === '게시') n[r['글ID']] = (n[r['글ID']] || 0) + 1; }); return n; }
function newest_(a, b) { return a['작성시각'] < b['작성시각'] ? 1 : a['작성시각'] > b['작성시각'] ? -1 : 0; }

/** 기관 목록 화면에 보일 최근 글 */
function recent_(q) {
  var mem = member_(q), orgs = boards_(), count = mem ? counts_() : {};
  var rows = read_('게시글').filter(function (r) { return seen_(r, mem, orgs); }).sort(newest_), n = {};
  rows.forEach(function (r) { n[r['기관ID']] = (n[r['기관ID']] || 0) + 1; });
  var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  return { ok: true, open: !!memberKey_(), member: mem, count: n, rows: rows.slice(0, 5).map(function (r) { return card_(r, mem, orgs, count); }),
    news: mem ? read_('소식').filter(function (r) { return r['공개범위'] === '교인' && newsVisible_(Object.assign({}, r, { '공개범위': '전체' }), today); }).map(function (r) {
      return { id: r['소식ID'], type: r['구분'], title: r['제목'], body: r['본문'], photo: '', eventDate: ymd_(r['행사일']), date: ymd_(r['게시시작일']), pinned: r['상단고정'] === '예', only: true };
    }) : [] };
}

function board_(q) {
  var mem = member_(q), orgs = boards_(), org = str_(q.org, 60);
  if (!has_(orgs, org)) fail_('not_found');
  var count = mem ? counts_() : {}, from = Math.max(0, Math.floor(Number(q.from) || 0));
  var rows = read_('게시글').filter(function (r) { return r['기관ID'] === org && seen_(r, mem, orgs); }).sort(function (a, b) {
    var x = a['상단고정'] === '예', y = b['상단고정'] === '예';
    return x !== y ? (x ? -1 : 1) : newest_(a, b);
  });
  return { ok: true, open: !!memberKey_(), member: mem, rows: rows.slice(from, from + BOARD_PAGE).map(function (r) { return card_(r, mem, orgs, count); }), more: rows.length > from + BOARD_PAGE };
}

function findPost_(id, mem) {
  var orgs = boards_();
  var r = read_('게시글').filter(function (x) { return x['글ID'] && x['글ID'] === id; })[0];
  if (!r || !seen_(r, mem, orgs)) fail_('not_found');
  r._org = orgs;
  return r;
}

function post_(q) {
  var mem = member_(q), r = findPost_(str_(q.id, 60), mem);
  var o = card_(r, mem, r._org, {});
  o.body = r['본문'];
  var list = mem ? read_('댓글').filter(function (c) { return c['글ID'] === r['글ID'] && c['상태'] === '게시'; }).map(function (c) {
    return { id: c['댓글ID'], body: c['본문'], name: c['작성자이름'], at: c['작성시각'] };
  }) : [];
  return { ok: true, open: !!memberKey_(), member: mem, row: o, replies: list };
}

/* ---------- 쓰기 ---------- */

function slow_() {
  var cache = CacheService.getScriptCache(), n = Number(cache.get('WRITE_N') || 0);
  if (n >= 60) fail_('many'); // 10분에 글과 댓글을 합쳐 60개까지
  cache.put('WRITE_N', String(n + 1), 600);
}
function writerPw_(pw) { pw = String(pw || ''); if (pw.length < 4 || pw.length > 50) fail_('short_pw'); return hashPw_(pw); }

/** 글 비밀번호 확인. 다섯 번 틀리면 그 글만 10분 잠겨요. */
function mine_(r, idKey, pw) {
  var cache = CacheService.getScriptCache(), key = 'PW_' + r[idKey], n = Number(cache.get(key) || 0);
  if (n >= MAX_FAIL) fail_('locked');
  if (r['작성자ID'] || !checkPw_(String(pw || ''), r['글비밀번호해시'])) { cache.put(key, String(n + 1), LOCK_SEC); fail_('wrong_pw'); }
}

function write_(q) {
  needMember_(q);
  if (q.site) return { ok: true, id: '' };
  var orgs = boards_(), old = null;
  if (q.id) { old = findPost_(str_(q.id, 60), true); mine_(old, '글ID', q.pw); }
  else if (!has_(orgs, q.org)) fail_('not_found');
  var row = {
    '제목': clean_({ k: '제목', type: 'text', max: 80, req: true }, q.title),
    '본문': clean_({ k: '내용', type: 'long', max: 5000, req: true }, q.body),
    '공개범위': q.scope === '전체' ? '전체' : '교인'
  };
  var had = old ? picIds_(old) : [], keep = (Array.isArray(q.keep) ? q.keep : []).filter(function (n) { return had[n]; }).map(function (n) { return had[n]; });
  var add = Array.isArray(q.photos) ? q.photos : [];
  if (keep.length + add.length > PICS) fail_('many_pics');
  add.forEach(function (d) { if (typeof d !== 'string' || d.length > PIC_CELL * PIC_CELLS || !/^\/9j\/[A-Za-z0-9+\/]+={0,2}$/.test(d)) fail_('bad_file'); });
  if (!old) {
    row['작성자이름'] = clean_({ k: '이름', type: 'text', max: 20, req: true }, q.name);
    row['글비밀번호해시'] = writerPw_(q.pw);
  }
  slow_();
  return locked_(function () {
    row['사진파일ID'] = keep.concat(add.map(savePic_)).join(',');
    row['수정시각'] = now_();
    if (old) { writeCells_('게시글', old._row, row); return { ok: true, id: old['글ID'] }; }
    row['글ID'] = 'G' + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
    row['기관ID'] = q.org; row['상단고정'] = '아니오'; row['상태'] = '게시'; row['작성시각'] = row['수정시각'];
    append_('게시글', row);
    return { ok: true, id: row['글ID'] };
  });
}

function reply_(q) {
  needMember_(q);
  if (q.site) return { ok: true };
  var p = findPost_(str_(q.id, 60), true);
  var row = { '댓글ID': 'R' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), '글ID': p['글ID'],
    '본문': clean_({ k: '댓글', type: 'long', max: 1000, req: true }, q.body),
    '작성자이름': clean_({ k: '이름', type: 'text', max: 20, req: true }, q.name),
    '글비밀번호해시': writerPw_(q.pw), '상태': '게시', '작성시각': now_() };
  slow_();
  return locked_(function () { append_('댓글', row); return { ok: true }; });
}

/** 쓴 사람이 글이나 댓글을 내려요. 지우지 않고 숨겨서 관리자가 되돌릴 수 있어요. */
function erase_(q) {
  needMember_(q);
  var tab = q.kind === 'reply' ? '댓글' : '게시글', k = tab === '댓글' ? '댓글ID' : '글ID', id = str_(q.id, 60);
  var r = read_(tab).filter(function (x) { return x[k] && x[k] === id && x['상태'] === '게시'; })[0];
  if (!r) fail_('not_found');
  mine_(r, k, q.pw);
  return locked_(function () { writeCells_(tab, r._row, { '상태': '숨김' }); return { ok: true }; });
}

/* ---------- 사진 ---------- */

function picSheet_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('PIC_DB');
  if (id) return SpreadsheetApp.openById(id).getSheets()[0];
  return locked_(function () {
    var ss = SpreadsheetApp.create('창녕중앙교회 게시판 사진 (고치지 마세요)');
    props.setProperty('PIC_DB', ss.getId());
    return ss.getSheets()[0];
  });
}
function savePic_(d) {
  var sh = picSheet_(), id = 'C' + Utilities.getUuid().replace(/-/g, ''), row = [id, now_()];
  for (var i = 0; i < PIC_CELLS; i++) row.push(cell_(d.slice(i * PIC_CELL, (i + 1) * PIC_CELL)));
  var at = sh.getLastRow() + 1;
  if (at > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 100);
  sh.getRange(at, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  return id;
}
/** 글을 볼 수 있는 분에게만 그 글의 사진을 보내요. */
function pic_(q) {
  var id = picIds_(findPost_(str_(q.id, 60), member_(q)))[Math.floor(Number(q.n) || 0)];
  if (!id) fail_('not_found');
  var sh = picSheet_(), last = sh.getLastRow(), at = -1;
  if (last) sh.getRange(1, 1, last, 1).getDisplayValues().forEach(function (r, i) { if (r[0] === id) at = i + 1; });
  if (at < 0) fail_('not_found');
  return { ok: true, data: sh.getRange(at, 3, 1, PIC_CELLS).getDisplayValues()[0].join('').replace(/\s/g, '') };
}
