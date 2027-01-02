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
function deptClear_(org) { if (org) CacheService.getScriptCache().removeAll(['DEPT_' + org, 'DEPT_' + CHURCH]); }

/** 기관 페이지에 보일 공지와 온라인 주보, 점수판 이름과 그림 */
function dept_(org) {
  var cache = CacheService.getScriptCache(), hit = cache.get('DEPT_' + str_(org, 60));
  if (hit) return JSON.parse(hit);
  if (org === CHURCH) { // 기관이 아니라 성도님들이 쓰는 묵상 노트
    var all = { ok: true, talent: null, news: churchNotes_().filter(function (n) { return n.on && n.title; }).slice(0, 80).map(function (n) { return { id: n.id, type: '묵상 노트', title: n.title, date: n.date, body: n.body, pics: n.pics, pin: false }; }) };
    try { cache.put('DEPT_' + CHURCH, JSON.stringify(all), DEPT_SEC); } catch (ignore) {}
    return all;
  }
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
function talentLog_(org) { return read_('달란트기록').filter(function (r) { return r['기록ID'] && r['기관ID'] === org; }); }

/** 누구나 보는 현황: 점수, 이번 달에 모은 달란트(m), 방금 준 달란트(feed). 누가 주었는지는 내보내지 않아요. */
function scoreKeep_(org, rows) {
  var month = now_().slice(0, 7), log = talentLog_(org).filter(function (r) { return r['취소'] !== '예'; }), sum = {}, name = {};
  log.forEach(function (r) { if (r['준날'].slice(0, 7) === month && MOVES.indexOf(r['항목']) < 0) sum[r['점수ID']] = (sum[r['점수ID']] || 0) + Number(r['점수']); });
  var got = {};
  log.forEach(function (r) { (got[r['점수ID']] = got[r['점수ID']] || []).push(r); });
  rows.forEach(function (r) { r.m = Math.max(0, sum[r.id] || 0); r.c = colors_(got[r.id] || [], r.n); r.s = tally_(got[r.id] || []); name[r.id] = r.name; });
  var feed = log.filter(function (r) { return name[r['점수ID']] && Number(r['점수']) > 0 && MOVES.indexOf(r['항목']) < 0; }).slice(-8).reverse()
    .map(function (r) { return { id: r['기록ID'], name: name[r['점수ID']], item: r['항목'], n: Number(r['점수']), at: r['적은시각'] }; });
  var out = { ok: true, rows: rows, feed: feed };
  CacheService.getScriptCache().put('SCORE3_' + org, JSON.stringify(out), SCORE_SEC);
  return out;
}
/** 한 사람이 무엇으로 몇 번, 몇 달란트를 받았는지. '새로 시작'을 하면 그 뒤부터 세요. */
function tally_(log) {
  var by = {}, order = [];
  log.forEach(function (r) {
    if (r['항목'] === MOVES[1]) { by = {}; order = []; return; }
    if (r['항목'] === MOVES[0]) return;
    var v = Number(r['점수']) || 0, a = by[r['항목']];
    if (!a) { a = by[r['항목']] = [r['항목'], 0, 0]; order.push(a); }
    if (v > 0) a[1]++;
    a[2] += v;
  });
  return order;
}
/** 지금 채우는 판(서른 칸)의 스티커 색. 무엇으로 받았는지 규칙 그림 번호(1~5)로, 받은 차례대로 적어요. */
var LAP = 30;
function talentColor_(t) { return /출석|주보/.test(t) ? '1' : /퀴즈/.test(t) ? '2' : /M\.?O\.?M|오늘의/i.test(t) ? '3' : /새 ?친구|전도/.test(t) ? '4' : '5'; }
function colors_(log, n) {
  if (!n) return '';
  var runs = [], len = 0; // [색, 개수]
  var pop = function (k) { while (k > 0 && runs.length) { var a = runs[runs.length - 1], d = Math.min(k, a[1]); a[1] -= d; len -= d; k -= d; if (!a[1]) runs.pop(); } };
  log.forEach(function (r) { var v = Number(r['점수']) || 0; if (v > 0) { runs.push([talentColor_(r['항목']), v]); len += v; } else pop(-v); });
  if (len > n) pop(len - n);
  if (len < n) runs.unshift(['5', n - len]); // 기록이 생기기 전에 받은 것
  var from = Math.floor((n - 1) / LAP) * LAP, at = 0, out = '';
  runs.forEach(function (a) { var s = Math.max(0, from - at); if (s < a[1]) out += new Array(a[1] - s + 1).join(a[0]); at += a[1]; });
  return out;
}
var MOVES = ['점수 바로잡기', '새로 시작']; // 상으로 준 것이 아니라 숫자를 맞춘 기록

function scores_(org) {
  org = str_(org, 60);
  var hit = CacheService.getScriptCache().get('SCORE3_' + org);
  if (hit) return JSON.parse(hit);
  var o = deptOrg_(org);
  if (!o || o['점수판'] !== '사용') return { ok: false, error: 'not_found' };
  return scoreKeep_(org, scoreRows_(org));
}

/** 한 번에 여러 줄 적기 */
function appendAll_(tab, rows) {
  if (!rows.length) return;
  var sh = sheet_(tab), head = head_(sh, tab), row = sh.getLastRow() + 1, over = row + rows.length - 1 - sh.getMaxRows();
  if (over > 0) sh.insertRowsAfter(sh.getMaxRows(), over + 50);
  sh.getRange(row, 1, rows.length, head.length).setNumberFormat('@').setValues(rows.map(function (o) { return head.map(function (h) { return cell_(o[h]); }); }));
}

/** 부여 일지 한 달 치와, 처음부터 모두 더한 집계 */
function journal_(org, month) {
  var now = now_().slice(0, 7), log = talentLog_(org), months = {}, all = {};
  if (!/^\d{4}-\d{2}$/.test(month || '')) month = now;
  months[now] = months[month] = true;
  log.forEach(function (r) {
    months[r['준날'].slice(0, 7)] = true;
    if (r['취소'] === '예' || MOVES.indexOf(r['항목']) >= 0) return;
    var k = r['점수ID'] + '\n' + r['항목'], a = all[k] = all[k] || { who: r['점수ID'], item: r['항목'], c: 0, n: 0 };
    a.c++; a.n += Number(r['점수']);
  });
  return { today: now_().slice(0, 10), month: month, months: Object.keys(months).sort().reverse(), all: Object.keys(all).map(function (k) { return all[k]; }),
    log: log.filter(function (r) { return r['준날'].slice(0, 7) === month; }).reverse().map(function (r) {
      return { id: r['기록ID'], who: r['점수ID'], name: r['이름'], item: r['항목'], n: Number(r['점수']), day: r['준날'], by: staffBy_(r['부여자ID'], r['부여자']), at: r['적은시각'], off: r['취소'] === '예' ? r['취소한사람'] || '관리자' : '' };
    }) };
}

/**
 * 달란트 주기와 명단. 전체 관리자, 목회자, 그 기관의 관리자만 써요. 점수가 바뀌면 모두 '달란트기록'에 남아요.
 * op: list, log(일지·집계), give(여러 명에게 주기), undo(준 것 취소), new(이름들), add, set(점수 정하기), name(이름 고치기), off(빼기), zero(모두 0점)
 */
function score_(q, me) {
  var org = str_(q.org, 60);
  if (!all_(me) && (!me.org || me.org !== org)) fail_('denied');
  var o = deptOrg_(org);
  if (!o) fail_('not_found');
  if (q.op === 'list') return { ok: true, rows: scoreRows_(org), rules: rules_(o['점수규칙']) };
  if (q.op === 'log') return Object.assign({ ok: true, rows: scoreRows_(org), rules: rules_(o['점수규칙']) }, journal_(org, q.month));
  return locked_(function () {
    var all = read_('달란트').filter(function (r) { return r['점수ID'] && r['기관ID'] === org && r['상태'] === '게시'; }), at = now_(), what = '', ids = [];
    var one = function (id) { var r = all.filter(function (x) { return x['점수ID'] === (id || q.id); })[0]; if (!r) fail_('not_found'); return r; };
    var num = function (v, min) { v = Number(v); if (!isFinite(v) || Math.floor(v) !== v || v < min || v > SCORE_MAX) fail_('bad_value', '점수'); return v; };
    /** 점수를 옮기고 일지에 적어요. list: [{ r: 명단 줄, to: 새 점수 }] */
    var move = function (list, item, day) {
      var sh = sheet_('달란트'), head = head_(sh, '달란트'), a = head.indexOf('점수') + 1, b = head.indexOf('수정시각') + 1, logs = [];
      list.forEach(function (x) {
        var was = Number(x.r['점수']) || 0, to = Math.min(SCORE_MAX, Math.max(0, x.to));
        if (to === was) return;
        sh.getRange(x.r._row, a).setNumberFormat('@').setValue(String(to));
        sh.getRange(x.r._row, b).setNumberFormat('@').setValue(at);
        var id = 'L' + Utilities.getUuid().replace(/-/g, '').slice(0, 10); ids.push(id);
        logs.push({ '기록ID': id, '기관ID': org, '점수ID': x.r['점수ID'], '이름': x.r['이름'], '항목': item, '점수': String(to - was), '준날': day || at.slice(0, 10), '부여자': me.name, '부여자ID': me.id, '적은시각': at });
      });
      appendAll_('달란트기록', logs);
    };
    if (q.op === 'new') {
      var names = (Array.isArray(q.names) ? q.names : []).map(function (n) { return clean_({ k: '이름', type: 'text', max: 20 }, n); }).filter(Boolean);
      if (!names.length) fail_('need', '이름');
      if (all.length + names.length > SCORE_ROWS) fail_('too_long', '이름 (모두 ' + SCORE_ROWS + '명까지)');
      appendAll_('달란트', names.map(function (n) { return { '점수ID': 'T' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), '기관ID': org, '이름': n, '점수': '0', '상태': '게시', '수정시각': at }; }));
      what = '점수판 이름 ' + names.length + '명 넣기';
    } else if (q.op === 'give') {
      var who = (Array.isArray(q.ids) ? q.ids : []).filter(function (v, i, l) { return l.indexOf(v) === i; }).slice(0, SCORE_ROWS), by = num(q.n, -999), day = q.day ? ymd_(q.day) : at.slice(0, 10);
      var item = clean_({ k: '항목', label: '무엇으로', type: 'text', max: 30, req: true }, q.item);
      if (!who.length) fail_('need', '받을 사람');
      if (!by || by > 999 || MOVES.indexOf(item) >= 0) fail_('bad_value', '점수');
      if (!day || day > at.slice(0, 10)) fail_('bad_value', '준 날');
      move(who.map(function (id) { var r = one(id); return { r: r, to: (Number(r['점수']) || 0) + by }; }), item, day);
      what = '달란트 주기 ' + who.length + '명';
    } else if (q.op === 'undo') {
      var want = Array.isArray(q.ids) ? q.ids : [], hits = talentLog_(org).filter(function (r) { return want.indexOf(r['기록ID']) >= 0 && r['취소'] !== '예'; });
      if (!hits.length) fail_('not_found');
      hits.forEach(function (h) {
        var r = all.filter(function (x) { return x['점수ID'] === h['점수ID']; })[0];
        writeCells_('달란트기록', h._row, { '취소': '예', '취소한사람': staffName_(me), '취소시각': at });
        if (!r) return; // 명단에서 뺀 사람은 기록만 취소해요
        r['점수'] = String(Math.min(SCORE_MAX, Math.max(0, (Number(r['점수']) || 0) - Number(h['점수']))));
        writeCells_('달란트', r._row, { '점수': r['점수'], '수정시각': at });
      });
      what = '달란트 취소 ' + hits.length + '건';
    } else if (q.op === 'add') { // 예전 화면이 열려 있는 휴대폰
      var one1 = one(); move([{ r: one1, to: (Number(one1['점수']) || 0) + num(q.n, -SCORE_MAX) }], '직접 주기');
      what = '점수 더하기·빼기';
    } else if (q.op === 'set') {
      move([{ r: one(), to: num(q.n, 0) }], MOVES[0]);
      what = '점수 정하기 ' + q.n;
    } else if (q.op === 'name') {
      writeCells_('달란트', one()._row, { '이름': clean_({ k: '이름', type: 'text', max: 20, req: true }, q.name), '수정시각': at });
      what = '점수판 이름 고치기';
    } else if (q.op === 'off') {
      writeCells_('달란트', one()._row, { '상태': '숨김', '수정시각': at });
      what = '점수판에서 빼기';
    } else if (q.op === 'zero') {
      move(all.map(function (x) { return { r: x, to: 0 }; }), MOVES[1]);
      what = '점수 모두 0으로';
    } else fail_('bad_request');
    log_(me.id, what, '달란트', q.id || org, null);
    return { ok: true, rows: scoreKeep_(org, scoreRows_(org)).rows, ids: ids };
  });
}

/**
 * 선생님이 주신 달란트 합계표를 점수판에 한 번만 옮겨요. 서버가 올라간 뒤 앱이 처음 열릴 때 applyPost_()가 불러요.
 * rows: 점수ID → 항목마다 받은 횟수(items 차례). 이미 받은 횟수는 빼고 모자란 만큼만 더하니 겹치지 않아요.
 * 학생 이름은 여기에 적지 않아요(공개 저장소). 다른 표를 옮길 때는 통째로 바꾸고 key를 새로 적어요.
 */
var TALENT_SET = {
  key: '2026-total-1', org: 'O03', day: '2026-12-27', by: '2026 합계표',
  items: [['출석 (주보)', 1], ['빈칸 퀴즈', 2], ['오늘의 M.O.M', 1], ['새친구', 5], ['성탄행사', 5]],
  rows: {
    T4df4fe3e79: [9, 8, 0, 0, 1],
    Tcbdea69a72: [9, 6, 0, 0, 1],
    T5573ab9de6: [7, 6, 0, 0, 1],
    Te20e88ea05: [2, 1, 0, 0, 1],
    T391840c369: [4, 3, 0, 0, 0],
    T02fa65103a: [11, 6, 0, 0, 0],
    T7e2bc059e7: [0, 0, 0, 0, 1],
    Tbdbd963e12: [9, 9, 0, 4, 1],
    T864cce7c9b: [1, 1, 0, 0, 1],
    T173c2b89a1: [11, 9, 0, 0, 1]
  }
};
function applyTalent_() {
  var S = TALENT_SET, props = PropertiesService.getScriptProperties();
  if (!S || props.getProperty('TALENT_DONE') === S.key) return;
  try {
    locked_(function () {
      if (props.getProperty('TALENT_DONE') === S.key) return;
      var at = now_(), logs = [], put = [], got = {};
      talentLog_(S.org).forEach(function (r) { if (r['취소'] !== '예') (got[r['점수ID']] = got[r['점수ID']] || []).push(r); });
      read_('달란트').forEach(function (r) {
        var want = S.rows[r['점수ID']], have = {}, sum = 0;
        if (!want || r['기관ID'] !== S.org || r['상태'] !== '게시') return;
        tally_(got[r['점수ID']] || []).forEach(function (a) { have[a[0]] = a[1]; });
        S.items.forEach(function (it, k) {
          for (var i = have[it[0]] || 0; i < want[k]; i++) {
            sum += it[1];
            logs.push({ '기록ID': 'L' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), '기관ID': S.org, '점수ID': r['점수ID'], '이름': r['이름'], '항목': it[0], '점수': String(it[1]), '준날': S.day, '부여자': S.by, '부여자ID': '', '적은시각': at });
          }
        });
        if (sum) put.push({ row: r._row, n: String((Number(r['점수']) || 0) + sum) });
      });
      props.setProperty('TALENT_DONE', S.key); // 중간에 멈춰도 두 번 더하지 않게 먼저 적어요
      appendAll_('달란트기록', logs);
      put.forEach(function (x) { writeCells_('달란트', x.row, { '점수': x.n, '수정시각': at }); });
      log_('합계표', '달란트 합계표 옮기기 ' + put.length + '명', '달란트', S.org, null);
      CacheService.getScriptCache().remove('SCORE3_' + S.org);
    });
  } catch (e) { console.error(e && e.stack || e); } // 못 적어도 앱은 그대로 보여요
}
