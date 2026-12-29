/**
 * 기관 페이지: 공지·온라인 주보와 달란트 점수판.
 *
 * 누구나 보는 것은 dept_(공지·주보)와 scores_(점수)예요. 점수는 앱이 몇 초마다 물어보니 되도록 시트를 열지 않고 답해요.
 * 점수를 고치는 것은 전체 관리자, 목회자, 그 기관의 관리자만 할 수 있어요.
 */
var DEPT_SEC = 120, SCORE_SEC = 600, SCORE_MAX = 99999, SCORE_ROWS = 120;

function deptOrg_(org) {
  org = str_(org, 60);
  return org && read_('기관').filter(function (r) { return r['기관ID'] === org && shown_(r); })[0] || null;
}
/** 달란트 규칙: 한 줄에 '이름 | 점수 | 설명' */
function rules_(t) {
  return String(t || '').split('\n').map(function (l) { var c = l.split(/\s*[|｜]\s*/); return { name: str_(c[0], 30), n: /^\d{1,3}$/.test(str_(c[1], 5)) ? Number(c[1]) : 0, note: str_(c[2], 60) }; }).filter(function (r) { return r.name; }).slice(0, 8);
}
function deptClear_(org) { if (org) CacheService.getScriptCache().remove('DEPT_' + org); }

/** 기관 페이지에 보일 공지와 온라인 주보, 점수판 이름과 그림 */
function dept_(org) {
  var cache = CacheService.getScriptCache(), hit = cache.get('DEPT_' + str_(org, 60));
  if (hit) return JSON.parse(hit);
  var o = deptOrg_(org);
  if (!o) return { ok: false, error: 'not_found' };
  var out = { ok: true, news: read_('기관소식').filter(function (r) { return r['기관ID'] === o['기관ID'] && r['상태'] === '게시' && r['제목']; }).map(function (r) {
    return { id: r['기관소식ID'], type: r['구분'], title: r['제목'], date: ymd_(r['날짜']), body: r['본문'], pics: String(r['자료사진'] || '').split(',').filter(Boolean), pin: r['상단고정'] === '예' };
  }).sort(function (a, b) { return a.pin !== b.pin ? (a.pin ? -1 : 1) : a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }).slice(0, 80),
    talent: o['점수판'] === '사용' ? { title: o['점수판제목'] || '달란트 점수판', pic: o['점수판그림'], rules: rules_(o['점수규칙']) } : null };
  try { cache.put('DEPT_' + o['기관ID'], JSON.stringify(out), DEPT_SEC); } catch (ignore) {} // 너무 길면 저장하지 않음
  return out;
}

function scoreRows_(org) {
  return read_('달란트').filter(function (r) { return r['점수ID'] && r['기관ID'] === org && r['상태'] === '게시'; })
    .map(function (r) { return { id: r['점수ID'], name: r['이름'], n: Number(r['점수']) || 0 }; });
}
function scoreKeep_(org, rows) { CacheService.getScriptCache().put('SCORE_' + org, JSON.stringify({ ok: true, rows: rows }), SCORE_SEC); return rows; }

function scores_(org) {
  org = str_(org, 60);
  var hit = CacheService.getScriptCache().get('SCORE_' + org);
  if (hit) return JSON.parse(hit);
  var o = deptOrg_(org);
  if (!o || o['점수판'] !== '사용') return { ok: false, error: 'not_found' };
  return { ok: true, rows: scoreKeep_(org, scoreRows_(org)) };
}

/** 점수 고치기. op: list, new(이름들), add(더하기·빼기), set(점수 정하기), name(이름 고치기), off(빼기), zero(모두 0점) */
function score_(q, me) {
  var org = str_(q.org, 60);
  if (!all_(me) && (!me.org || me.org !== org)) fail_('denied');
  if (!deptOrg_(org)) fail_('not_found');
  if (q.op === 'list') return { ok: true, rows: scoreRows_(org) };
  return locked_(function () {
    var all = read_('달란트').filter(function (r) { return r['점수ID'] && r['기관ID'] === org && r['상태'] === '게시'; }), at = now_(), what = '';
    var one = function () { var r = all.filter(function (x) { return x['점수ID'] === q.id; })[0]; if (!r) fail_('not_found'); return r; };
    var num = function (v, min) { v = Number(v); if (!isFinite(v) || Math.floor(v) !== v || v < min || v > SCORE_MAX) fail_('bad_value', '점수'); return v; };
    if (q.op === 'new') {
      var names = (Array.isArray(q.names) ? q.names : []).map(function (n) { return clean_({ k: '이름', type: 'text', max: 20 }, n); }).filter(Boolean);
      if (!names.length) fail_('need', '이름');
      if (all.length + names.length > SCORE_ROWS) fail_('too_long', '이름 (모두 ' + SCORE_ROWS + '명까지)');
      names.forEach(function (n) { append_('달란트', { '점수ID': 'T' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), '기관ID': org, '이름': n, '점수': '0', '상태': '게시', '수정시각': at }); });
      what = '점수판 이름 ' + names.length + '명 넣기';
    } else if (q.op === 'add') {
      var r = one(), by = num(q.n, -SCORE_MAX), to = Math.min(SCORE_MAX, Math.max(0, (Number(r['점수']) || 0) + by));
      writeCells_('달란트', r._row, { '점수': String(to), '수정시각': at });
      what = '점수 ' + (by > 0 ? '+' : '') + by;
    } else if (q.op === 'set') {
      writeCells_('달란트', one()._row, { '점수': String(num(q.n, 0)), '수정시각': at });
      what = '점수 정하기 ' + q.n;
    } else if (q.op === 'name') {
      writeCells_('달란트', one()._row, { '이름': clean_({ k: '이름', type: 'text', max: 20, req: true }, q.name), '수정시각': at });
      what = '점수판 이름 고치기';
    } else if (q.op === 'off') {
      writeCells_('달란트', one()._row, { '상태': '숨김', '수정시각': at });
      what = '점수판에서 빼기';
    } else if (q.op === 'zero') {
      all.forEach(function (x) { writeCells_('달란트', x._row, { '점수': '0', '수정시각': at }); });
      what = '점수 모두 0으로';
    } else fail_('bad_request');
    log_(me.id, what, '달란트', q.id || org, null);
    return { ok: true, rows: scoreKeep_(org, scoreRows_(org)) };
  });
}
