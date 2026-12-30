/**
 * 기관별 게시판. 로그인 없이 누구나 이름과 글 비밀번호를 적고 글과 댓글을 써요.
 *
 * 일반글: 누구나 봐요. 쓴 사람 이름은 일부를 가려요(김○호).
 * 비밀글: 글 비밀번호를 아는 분과 관리자·목회자만 봐요. 목록에는 제목 대신 '비밀글입니다'만 보내요.
 * 관리자와 목회자는 모든 글을 보고, 고치고, 숨기고, 지워요. 기관 관리자는 자기 기관 글만요.
 * 사진은 링크로 공개하지 않고 따로 만든 시트에 넣어 두었다가, 그 글을 볼 수 있을 때만 서버가 보내요.
 */
var BOARD_PAGE = 20;
var PIC_CELL = 45000, PIC_CELLS = 12; // 한 장에 약 400KB까지
var PICS = 3;
var WRITES = 40; // 10분에 글과 댓글을 합쳐 40개까지

/* ---------- 읽기 ---------- */

/** 게시판을 쓰는 기관만 */
function boards_() {
  var o = {};
  read_('기관').forEach(function (r) { if (r['기관ID'] && shown_(r) && r['게시판'] !== '사용 안 함') o[r['기관ID']] = r['기관명']; });
  return o;
}
function secret_(r) { return r['비밀글'] === '예'; }
function mask_(n) { n = String(n || ''); return n.length < 2 ? n : n.length === 2 ? n.charAt(0) + '○' : n.charAt(0) + '○'.repeat(n.length - 2) + n.slice(-1); }
function nameOf_(r) { return r['작성자ID'] ? staffBy_(r['작성자ID'], r['작성자이름']) : mask_(r['작성자이름']); }
function picIds_(r) { return String(r['사진파일ID'] || '').split(',').filter(Boolean); }
function counts_() { var n = {}; read_('댓글').forEach(function (r) { if (r['상태'] === '게시') n[r['글ID']] = (n[r['글ID']] || 0) + 1; }); return n; }
function newest_(a, b) { return a['작성시각'] < b['작성시각'] ? 1 : a['작성시각'] > b['작성시각'] ? -1 : b._row - a._row; }
function card_(r, orgs, count, open) {
  var hide = secret_(r) && !open;
  return { id: r['글ID'], org: r['기관ID'], orgName: orgs[r['기관ID']], room: r['나눔'] === 'QT' ? 'qt' : '', secret: secret_(r), title: hide ? '비밀글입니다' : r['제목'], name: nameOf_(r), staff: !!r['작성자ID'],
    at: r['작성시각'], pin: r['상단고정'] === '예', pics: hide ? 0 : picIds_(r).length, replies: count[r['글ID']] || 0 };
}
function live_(orgs) { return read_('게시글').filter(function (r) { return r['글ID'] && r['상태'] === '게시' && has_(orgs, r['기관ID']); }); }

/** 기관 목록 화면에 보일 최근 글과 글 수. 비밀글은 빼요. */
function recent_() {
  var orgs = boards_(), rows = live_(orgs), n = {};
  rows.forEach(function (r) { n[r['기관ID']] = (n[r['기관ID']] || 0) + 1; });
  var count = counts_();
  return { ok: true, count: n, rows: rows.filter(function (r) { return !secret_(r); }).sort(newest_).slice(0, 5).map(function (r) { return card_(r, orgs, count); }) };
}

/** 청년부에는 게시판과 따로 'QT나눔' 칸이 있어요. 같은 시트에 적고 '나눔' 칸으로 나눠요 */
function qtOrg_(name) { return name === '청년부'; }
function board_(q) {
  var orgs = boards_(), org = str_(q.org, 60);
  if (!has_(orgs, org)) fail_('not_found');
  var count = counts_(), from = Math.max(0, Math.floor(Number(q.from) || 0));
  var qt = q.room === 'qt';
  if (qt && !qtOrg_(orgs[org])) fail_('not_found');
  var rows = live_(orgs).filter(function (r) { return r['기관ID'] === org && (r['나눔'] === 'QT') === qt; }).sort(function (a, b) {
    var x = a['상단고정'] === '예', y = b['상단고정'] === '예';
    return x !== y ? (x ? -1 : 1) : newest_(a, b);
  });
  return { ok: true, rows: rows.slice(from, from + BOARD_PAGE).map(function (r) { return card_(r, orgs, count); }), more: rows.length > from + BOARD_PAGE };
}

function findPost_(id, orgs) {
  id = str_(id, 60);
  var r = live_(orgs).filter(function (x) { return x['글ID'] === id; })[0];
  if (!r) fail_('not_found');
  return r;
}
/** 비밀글이면 글 비밀번호가 맞아야 넘어가요 */
function unlock_(r, pw) { if (secret_(r)) mine_(r, '글ID', pw); }
function replies_(id, full) {
  return read_('댓글').filter(function (c) { return c['글ID'] === id && c['상태'] === '게시'; }).map(function (c) {
    return { id: c['댓글ID'], body: c['본문'], name: full ? staffBy_(c['작성자ID'], c['작성자이름']) : nameOf_(c), staff: !!c['작성자ID'], at: c['작성시각'] };
  });
}

function post_(q) {
  var orgs = boards_(), r = findPost_(q.id, orgs);
  if (secret_(r) && !q.pw) return { ok: true, locked: true, row: card_(r, orgs, {}) };
  unlock_(r, q.pw);
  var o = card_(r, orgs, {}, true);
  o.body = r['본문'];
  return { ok: true, row: o, replies: replies_(r['글ID']) };
}

/* ---------- 쓰기 ---------- */

function slow_() {
  var cache = CacheService.getScriptCache(), n = Number(cache.get('WRITE_N') || 0);
  if (n >= WRITES) fail_('many');
  cache.put('WRITE_N', String(n + 1), 600);
}
function writerPw_(pw) { pw = String(pw || ''); if (pw.length < 4 || pw.length > 50) fail_('short_pw'); return hashPw_(pw); }
/** 광고 글 막기: 주소는 두 개까지 */
function noAds_(t) { if ((t.match(/https?:\/\/|www\./gi) || []).length > 2) fail_('many_links'); return t; }

/** 글 비밀번호 확인. 다섯 번 틀리면 그 글만 10분 잠겨요. */
function mine_(r, idKey, pw) {
  var cache = CacheService.getScriptCache(), key = 'PW_' + r[idKey], n = Number(cache.get(key) || 0);
  if (n >= MAX_FAIL) fail_('locked');
  if (!r['글비밀번호해시'] || !checkPw_(String(pw || ''), r['글비밀번호해시'])) { cache.put(key, String(n + 1), LOCK_SEC); fail_('wrong_pw'); }
}

function write_(q) {
  if (q.site) return { ok: true, id: '' };
  var orgs = boards_(), old = null;
  if (q.id) { old = findPost_(q.id, orgs); mine_(old, '글ID', q.pw); }
  else if (!has_(orgs, q.org) || q.room === 'qt' && !qtOrg_(orgs[q.org])) fail_('not_found');
  var row = {
    '제목': clean_({ k: '제목', type: 'text', max: 80, req: true }, q.title),
    '본문': noAds_(clean_({ k: '내용', type: 'long', max: 5000, req: true }, q.body)),
    '비밀글': q.secret === true ? '예' : '아니오'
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
  if (old) row['목회자확인'] = ''; // 고친 비밀글은 목회자가 다시 확인해요
  var out = locked_(function () {
    row['사진파일ID'] = keep.concat(add.map(savePic_)).join(',');
    row['수정시각'] = now_();
    if (old) {
      writeCells_('게시글', old._row, row);
      dropPics_(had.filter(function (id) { return keep.indexOf(id) < 0; }));
      return { ok: true, id: old['글ID'] };
    }
    row['글ID'] = 'G' + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
    row['기관ID'] = q.org; row['나눔'] = q.room === 'qt' ? 'QT' : ''; row['공개범위'] = '전체'; row['상단고정'] = '아니오'; row['상태'] = '게시'; row['작성시각'] = row['수정시각'];
    append_('게시글', row);
    return { ok: true, id: row['글ID'] };
  });
  if (secret_(row) && !(old && secret_(old))) ringCare_('2');
  return out;
}

function reply_(q) {
  if (q.site) return { ok: true };
  var p = findPost_(q.id, boards_());
  unlock_(p, q.open);
  var row = { '글ID': p['글ID'], '본문': noAds_(clean_({ k: '댓글', type: 'long', max: 1000, req: true }, q.body)),
    '작성자이름': clean_({ k: '이름', type: 'text', max: 20, req: true }, q.name), '글비밀번호해시': writerPw_(q.pw) };
  slow_();
  return addReply_(row);
}
function addReply_(row) {
  row['댓글ID'] = 'R' + Utilities.getUuid().replace(/-/g, '').slice(0, 10); row['상태'] = '게시'; row['작성시각'] = now_();
  return locked_(function () { append_('댓글', row); return { ok: true }; });
}

/** 쓴 사람이 자기 글이나 댓글을 지워요. */
function erase_(q) {
  var tab = q.kind === 'reply' ? '댓글' : '게시글', k = tab === '댓글' ? '댓글ID' : '글ID', id = str_(q.id, 60);
  var r = read_(tab).filter(function (x) { return x[k] && x[k] === id && x['상태'] === '게시'; })[0];
  if (!r) fail_('not_found');
  mine_(r, k, q.pw);
  drop_(tab, id);
  return { ok: true };
}

/* ---------- 관리자와 목회자 ---------- */

function manage_(q, me, tab) {
  var k = FORMS[tab].id, r = read_(tab).filter(function (x) { return x[k] && x[k] === q.id; })[0];
  if (!r) fail_('not_found');
  if (!own_(tab, r, me)) fail_('denied');
  return r;
}
/** 비밀글과 숨긴 글도 비밀번호 없이, 이름도 가리지 않고 봐요. */
function postView_(q, me) {
  var r = manage_(q, me, '게시글'), names = {};
  read_('기관').forEach(function (o) { names[o['기관ID']] = o['기관명']; });
  return { ok: true, row: { id: r['글ID'], title: r['제목'], body: r['본문'], name: staffBy_(r['작성자ID'], r['작성자이름']), orgName: names[r['기관ID']] || '', at: r['작성시각'], secret: secret_(r), checked: r['목회자확인'] === '예', staff: !!r['작성자ID'], on: r['상태'] === '게시', pics: picIds_(r).length }, replies: replies_(r['글ID'], true) };
}
/** 목회자가 비밀글을 확인함·미확인으로 표시해요 */
function careMark_(q, me) {
  if (me.role !== CARE) fail_('care_only');
  return locked_(function () {
    var r = manage_(q, me, '게시글');
    if (!secret_(r)) fail_('bad_request');
    writeCells_('게시글', r._row, { '목회자확인': q.on ? '예' : '' });
    return { ok: true };
  });
}
function postPic_(q, me) { return onePic_(manage_(q, me, '게시글'), q.n); }
function staffReply_(q, me) {
  var p = manage_(q, me, '게시글');
  return addReply_({ '글ID': p['글ID'], '본문': clean_({ k: '답글', type: 'long', max: 1000, req: true }, q.body), '작성자이름': staffName_(me), '작성자ID': me.id });
}
/** 화면 어디서나 똑같이 '이름 목사님', '이름 선생님', '이름 관리자'로 불러요 */
function titled_(name, role, orgName) {
  var t = role === CARE ? '목사님' : role === ORG && /^(유치부|어린이부|청소년부)$/.test(orgName || '') ? '선생님' : '관리자';
  var n = String(name || '').trim().replace(/\s*(담임)?\s*(목사|목회자|교사|선생|관리자)님?$/, '').trim(); // 이름에 이미 붙여 적은 호칭은 한 번만
  return n ? n + ' ' + t : t;
}
function staffName_(me) {
  var o = me.role === ORG ? read_('기관').filter(function (r) { return r['기관ID'] === me.org; })[0] : null;
  return titled_(me.name, me.role, o ? o['기관명'] : '');
}
var staffNames_ = null;
/** 전에 올린 글과 답글, 달란트 일지도 지금 부르는 이름으로 보여 줘요. 명단에 없으면 그때 적은 이름 그대로 */
function staffBy_(id, was) {
  if (!id) return was;
  if (!staffNames_) {
    var orgs = {}; staffNames_ = {};
    read_('기관').forEach(function (o) { orgs[o['기관ID']] = o['기관명']; });
    adminRows_().forEach(function (r) { staffNames_[r['관리자ID']] = titled_(r['이름'], r['권한'], orgs[r['기관ID']]); });
  }
  return has_(staffNames_, id) ? staffNames_[id] : was;
}
/** 완전히 지워요. 되돌릴 수 없어서 화면에서 한 번 더 물어봐요. 내용은 기록에도 남기지 않아요. */
function remove_(q, me) {
  if (q.tab !== '게시글' && q.tab !== '댓글') fail_('bad_request');
  manage_(q, me, q.tab);
  drop_(q.tab, q.id);
  log_(me.id, '지우기', q.tab, q.id, null);
  return { ok: true };
}
function drop_(tab, id) {
  locked_(function () {
    var k = tab === '댓글' ? '댓글ID' : '글ID';
    var pics = [];
    if (tab === '게시글') {
      read_('게시글').forEach(function (r) { if (r[k] === id) pics = picIds_(r); });
      dropRows_('댓글', '글ID', id);
    }
    dropRows_(tab, k, id);
    dropPics_(pics);
  });
}
function dropRows_(tab, k, id) {
  var sh = sheet_(tab);
  read_(tab).filter(function (r) { return r[k] === id; }).map(function (r) { return r._row; }).sort(function (a, b) { return b - a; }).forEach(function (n) {
    if (sh.getMaxRows() <= 2) sh.insertRowsAfter(sh.getMaxRows(), 10); // 머리글만 남기고는 지울 수 없어서
    sh.deleteRow(n);
  });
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
function picRow_(sh, id) {
  var last = sh.getLastRow(), at = 0;
  if (last) sh.getRange(1, 1, last, 1).getDisplayValues().forEach(function (r, i) { if (r[0] === id) at = i + 1; });
  return at;
}
function dropPics_(ids) {
  if (!ids.length) return;
  var sh = picSheet_();
  ids.forEach(function (id) { var at = picRow_(sh, id); if (at) sh.getRange(at, 1, 1, PIC_CELLS + 2).clearContent(); });
}
function pic_(q) {
  var r = findPost_(q.id, boards_());
  unlock_(r, q.pw);
  return onePic_(r, q.n);
}
function onePic_(r, n) {
  var id = picIds_(r)[Math.floor(Number(n) || 0)], sh = id && picSheet_(), at = id && picRow_(sh, id);
  if (!at) fail_('not_found');
  return { ok: true, data: sh.getRange(at, 3, 1, PIC_CELLS).getDisplayValues()[0].join('').replace(/\s/g, '') };
}
