/**
 * 묵상 노트 제출. 학생은 로그인 없이 이름만 적고 내요. 답은 잠가서(seal_) 시트에 적고,
 * 그 기관의 관리자와 전체관리자, 목회자만 관리 화면에서 봐요. 앱의 누구나 보는 화면에는 내보내지 않아요.
 */
var NOTE_FIELDS = 30, NOTE_MAX = 12000;

function noteSend_(q) {
  if (q.site) return { ok: true }; // 자동으로 채우는 프로그램
  var id = str_(q.id, 60), n = read_('기관소식').filter(function (r) { return r['기관소식ID'] && r['기관소식ID'] === id && r['구분'] === '묵상 노트' && r['상태'] === '게시'; })[0];
  if (!n || !deptOrg_(n['기관ID'])) fail_('not_found');
  var name = clean_({ k: '이름', type: 'text', max: 20, req: true }, q.name), a = {}, src = q.a && typeof q.a === 'object' ? q.a : {};
  for (var i = 1; i <= NOTE_FIELDS; i++) if (has_(src, String(i))) { var v = clean_({ k: '답', type: 'long', max: 2000 }, src[i]); if (v) a[i] = v; }
  var text = JSON.stringify(a);
  if (text === '{}') fail_('need', '답');
  if (text.length > NOTE_MAX) fail_('too_long', '답');
  if (!/^[0-9a-f]{32}$/.test(q.key || '')) fail_('bad_request');
  var key = sha_(q.key + id);
  return locked_(function () {
    var cache = CacheService.getScriptCache(), c = Number(cache.get('NOTE_N') || 0);
    if (c >= 150) fail_('many'); // 10분에 150건까지
    cache.put('NOTE_N', String(c + 1), 600);
    // 같은 휴대폰에서 같은 이름으로 다시 내면 고쳐 적어요. 다른 이름이면 따로 받아요.
    var old = read_('묵상제출').filter(function (r) { return r['기관소식ID'] === id && r['열쇠'] === key && r['상태'] === '제출' && unseal_(r['이름']) === name; })[0];
    if (old) writeCells_('묵상제출', old._row, { '내용': seal_(text), '제출시각': now_(), '확인': '' });
    else append_('묵상제출', { '제출ID': 'Q' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), '기관ID': n['기관ID'], '기관소식ID': id, '이름': seal_(name), '내용': seal_(text), '제출시각': now_(), '확인': '', '상태': '제출', '열쇠': key });
    return { ok: true, again: !!old };
  });
}

function noteOrg_(q, me) {
  var org = str_(q.org, 60);
  if (!all_(me) && (!me.org || me.org !== org)) fail_('denied');
  if (!deptOrg_(org)) fail_('not_found');
  return org;
}
function noteList_(q, me) {
  var org = noteOrg_(q, me);
  return { ok: true, names: scoreRows_(org).map(function (r) { return r.name; }),
    notes: read_('기관소식').filter(function (r) { return r['기관소식ID'] && r['기관ID'] === org && r['구분'] === '묵상 노트'; }).map(function (r) { return { id: r['기관소식ID'], title: r['제목'], date: ymd_(r['날짜']), body: r['본문'] }; })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }),
    rows: read_('묵상제출').filter(function (r) { return r['제출ID'] && r['기관ID'] === org && r['상태'] === '제출'; }).slice(-1500).reverse().map(function (r) {
      var a = {}; try { a = JSON.parse(unseal_(r['내용'])); } catch (e) { /* 읽을 수 없는 줄 */ }
      return { id: r['제출ID'], note: r['기관소식ID'], name: unseal_(r['이름']), a: a, at: r['제출시각'], seen: r['확인'] === '예' };
    }) };
}
/** 확인함·미확인 표시와 지우기 */
function noteMark_(q, me) {
  var org = noteOrg_(q, me);
  return locked_(function () {
    var r = read_('묵상제출').filter(function (x) { return x['제출ID'] && x['제출ID'] === q.id && x['기관ID'] === org; })[0];
    if (!r) fail_('not_found');
    if (q.drop) { drop1_('묵상제출', r._row); log_(me.id, '지우기', '묵상제출', q.id, null); }
    else writeCells_('묵상제출', r._row, { '확인': q.on ? '예' : '' });
    return { ok: true };
  });
}
function drop1_(tab, row) { var sh = sheet_(tab); if (sh.getMaxRows() <= 2) sh.insertRowsAfter(sh.getMaxRows(), 10); sh.deleteRow(row); }
