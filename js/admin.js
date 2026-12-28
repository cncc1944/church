/* 관리자 화면. 권한은 모두 서버(Apps Script)가 확인해요. 여기서 숨긴 버튼은 편의를 위한 것이에요. */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var NAMES = { '소식': '소식·광고', '주보': '주보', '일정': '일정', '묵상': '한 줄 묵상', '부탁': '기도·심방 부탁', '설교칼럼': '설교·칼럼', '영상': '예배 영상', '소개': '교회 소개', '예배': '예배 시간', '기관': '기관 소개·연결 사이트', '게시글': '기관 게시판 글', '댓글': '게시판 댓글', '설정': '기본 정보' };
  var SAY = {
    bad_login: '아이디나 비밀번호가 맞지 않습니다.', locked: '여러 번 틀려 잠시 잠겼습니다. 10분 뒤에 다시 해 주세요.',
    bad_code: '초대 코드가 맞지 않거나 기한이 지났습니다. 여러 번 틀리면 코드가 취소되니, 그때는 새 코드를 받아 주세요.', bad_id: '아이디는 영문 소문자와 숫자로 4~20자여야 합니다.', taken: '이미 있는 아이디입니다.',
    weak_pw: '비밀번호는 8자 이상이어야 합니다.', login_again: '로그인 시간이 지났습니다. 다시 로그인해 주세요.', denied: '이 작업을 할 권한이 없습니다.',
    need: '꼭 적어야 합니다', too_long: '글이 너무 깁니다', bad_value: '적은 내용을 확인해 주세요', bad_url: '주소는 https://로 시작해야 합니다',
    bad_period: '게시 종료일이 시작일보다 빠릅니다.', not_found: '글을 찾지 못했습니다. 목록을 다시 열어 주세요.', busy: '다른 분이 저장하고 있습니다. 잠시 뒤 다시 눌러 주세요.',
    bad_file: '올릴 수 없는 파일입니다. 사진이나 PDF를 골라 주세요.', big_file: '파일이 너무 큽니다. 15MB보다 작아야 합니다.', self: '자기 계정은 중지할 수 없습니다.',
    youtube: '유튜브에서 가져오지 못했습니다. 유튜브 권한이 허용되어 있는지 확인해 주세요.', not_ready: '구글 시트가 아직 준비되지 않았습니다.', net: '서버에 연결하지 못했습니다. 인터넷을 확인하고 다시 해 주세요.',
    bad_link: "한 줄에 '이름 | https://주소'처럼 적어 주세요",
    care_only: '목양 담당 관리자만 할 수 있습니다.',
    share_failed: '저장은 되었지만 파일을 공개하지 못했습니다. 다시 저장해 주세요.', unshare_failed: '저장은 되었지만 예전 파일을 비공개로 바꾸지 못했습니다. 구글 드라이브에서 확인해 주세요.'
  };
  var S = { token: get('church_admin'), me: null, forms: {}, worship: [], orgs: [], videos: [] };
  var ROLE = { '전체': '전체 관리자', '기관': '기관 관리자', '목양': '목양 담당 관리자' };
  var rows = {}, flash = '', dirty = false, seq = 0, hidden = false, limit = 40;

  /* ---------- 도우미 ---------- */
  function get(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function put(k, v) { try { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch (e) { /* 새로고침하면 다시 로그인 */ } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(q) { return app.querySelector(q); }
  function today() { var d = new Date(Date.now() + 9 * 3600e3); return d.toISOString().slice(0, 10); }
  function say(e) { var m = SAY[e.code] || '문제가 생겼습니다. 다시 해 주세요.'; return e.detail ? e.detail + ': ' + m : m; }

  function api(action, body) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 90000);
    return fetch(window.CHURCH_API, { method: 'POST', signal: ctl.signal, body: JSON.stringify(Object.assign({ action: action, token: S.token }, body)) })
      .then(function (r) { return r.json(); })
      .catch(function () { throw { code: 'net' }; })
      .then(function (d) {
        if (d.ok) return d;
        if (d.error === 'login_again') { out(); }
        throw { code: d.error, detail: d.detail };
      })
      .finally(function () { clearTimeout(t); });
  }
  function enter(d) {
    if (d.token) { S.token = d.token; put('church_admin', d.token); }
    S.me = d.me; S.forms = d.forms; S.worship = d.worship; S.orgs = d.orgs; S.videos = d.videos; S.fresh = d.fresh || 0;
  }
  function out() { S.token = ''; S.me = null; rows = {}; dirty = false; put('church_admin', ''); }
  function go(h) { dirty = false; if (location.hash === h) render(); else location.hash = h; }

  function page(title, html, back) {
    var f = flash; flash = '';
    return '<div class="wrap page"><h1>' + esc(title) + '</h1>' + (f ? '<p class="done" role="status">' + esc(f) + '</p>' : '') +
      '<div id="err" role="alert"></div>' + html + (back ? '<a class="btn line" href="' + back[0] + '">' + esc(back[1]) + '</a>' : '') + '</div>';
  }
  function show(title, html, back) { app.innerHTML = page(title, html, back); document.title = title + ' - 창녕중앙교회 관리자'; }
  function err(e) { var b = $('#err'); if (b) { b.innerHTML = '<p class="error">' + esc(say(e)) + '</p>'; b.scrollIntoView({ block: 'center' }); } }
  function busy(form, on, text) {
    form.querySelectorAll('button').forEach(function (b) { b.disabled = on; });
    var s = form.querySelector('[type=submit]');
    if (s) { if (on) { s.dataset.t = s.textContent; s.textContent = text || '잠시만 기다려 주세요'; } else if (s.dataset.t) s.textContent = s.dataset.t; }
  }
  function input(id, label, type, extra, help) {
    return '<div class="field"><label for="' + id + '">' + esc(label) + '</label><input id="' + id + '" name="' + id + '" type="' + type + '" ' + (extra || '') +
      (help ? ' aria-describedby="' + id + '-h"' : '') + '>' + (help ? '<small id="' + id + '-h" class="meta">' + esc(help) + '</small>' : '') + '</div>';
  }

  /* ---------- 로그인 ---------- */
  function login() {
    show('관리자 로그인', '<form class="stack" id="f">' + input('id', '아이디', 'text', 'autocomplete="username" autocapitalize="none" required') +
      input('pw', '비밀번호', 'password', 'autocomplete="current-password" required') + '<button class="btn" type="submit">로그인</button></form>' +
      '<a class="btn line" href="#/join">초대 코드로 시작하기</a><p class="meta">비밀번호를 잊으셨으면 전체 관리자에게 초대 코드를 새로 받아 주세요.</p>');
    submit(function (v) { return api('login', { id: v.id, pw: v.pw }).then(function (d) { enter(d); go('#/'); }); });
  }
  function join() {
    show('초대 코드로 시작하기', '<form class="stack" id="f">' + input('code', '초대 코드', 'text', 'autocomplete="one-time-code" inputmode="numeric" maxlength="6" required', '숫자 여섯 자리') +
      input('name', '이름', 'text', 'autocomplete="name" maxlength="20"') +
      input('id', '사용할 아이디', 'text', 'autocomplete="username" autocapitalize="none" maxlength="20"', '영문 소문자와 숫자로 4~20자') +
      input('pw', '새 비밀번호', 'password', 'autocomplete="new-password" minlength="8" required', '8자 이상. 다른 곳에서 쓰지 않는 비밀번호로 정해 주세요.') +
      input('pw2', '새 비밀번호 한 번 더', 'password', 'autocomplete="new-password" required') +
      '<button class="btn" type="submit">시작하기</button></form><p class="meta">비밀번호를 다시 정하는 코드라면 이름과 아이디는 비워 두셔도 됩니다.</p>', ['#/', '로그인 화면으로']);
    submit(function (v) {
      if (v.pw !== v.pw2) return differ();
      return api('join', { code: v.code, name: v.name, id: v.id, pw: v.pw }).then(function (d) { enter(d); flash = '환영합니다. 관리자로 등록되었습니다.'; go('#/'); });
    });
  }
  function differ() { $('#err').innerHTML = '<p class="error">비밀번호 두 개가 서로 다릅니다.</p>'; $('#pw2').focus(); return Promise.resolve(); }
  function submit(fn) {
    var form = $('#f');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = {}; new FormData(form).forEach(function (x, k) { v[k] = x; });
      $('#err').innerHTML = ''; busy(form, true);
      Promise.resolve(fn(v)).catch(function (x) { if (!S.token && x.code === 'login_again') { login(); } err(x); }).then(function () { if (form.isConnected) busy(form, false); });
    });
  }

  /* ---------- 처음, 목록 ---------- */
  function home() {
    show('무엇을 하시겠어요?', '<p>' + esc(S.me.name) + '님, ' + ROLE[S.me.role] + '입니다.</p><div class="stack">' +
      Object.keys(S.forms).map(function (t) { return '<a class="btn" href="#/list/' + encodeURIComponent(t) + '">' + esc(NAMES[t]) + (t === '부탁' && S.fresh ? ' (새 부탁 ' + S.fresh + ')' : '') + '</a>'; }).join('') + '</div><div class="stack">' +
      (S.me.role !== '기관' ? '<a class="btn line" href="#/member">교인 코드</a><a class="btn line" href="#/admins">관리자 초대·관리</a>' : '') +
      '<a class="btn line" href="#/password">비밀번호 바꾸기</a><button class="btn line" type="button" id="bye">로그아웃</button></div>');
    $('#bye').onclick = function () { var t = S.token; api('logout', { token: t }).catch(function () {}); out(); flash = '로그아웃했습니다.'; go('#/'); };
  }
  function list(tab) {
    var f = S.forms[tab], my = ++seq;
    if (!f) return go('#/');
    var note = flash; flash = ''; limit = 40;
    show(NAMES[tab], '<p class="empty">불러오고 있습니다.</p>', ['#/', '관리자 처음으로']);
    api('list', { tab: tab }).then(function (d) { if (my !== seq) return; rows[tab] = d.rows; flash = note; draw(tab); }).catch(function (e) { if (my === seq) { if (!S.token) login(); err(e); } });
  }
  function draw(tab) {
    var f = S.forms[tab], off = f.state && rows[tab].some(function (r) { return r[f.state] !== f.on; });
    if (!off) hidden = false;
    var view = rows[tab].filter(function (r) { return !f.state || (r[f.state] === f.on) === !hidden; }), all = view.length;
    view = view.slice(0, limit);
    show(NAMES[tab], (f.fixed || tab === '댓글' ? '' : f.noNew ? '<button class="btn" type="button" id="pull">유튜브에서 새로 가져오기</button>' : '<a class="btn" href="#/edit/' + encodeURIComponent(tab) + '">새로 쓰기</a>') +
      (off && !f.fixed ? '<div class="two"><button class="btn line" type="button" data-v="0" aria-pressed="' + !hidden + '">보이는 글</button><button class="btn line" type="button" data-v="1" aria-pressed="' + hidden + '">숨긴 글</button></div>' : '') +
      (view.length ? '<ul class="list">' + view.map(function (r) {
        var id = esc(encodeURIComponent(r[f.id]));
        return '<li class="item"><div><strong>' + esc(r[f.title]) + '</strong><br><small class="meta">' + esc(f.sub.map(function (k) { return r[k]; }).filter(Boolean).join(', ')) + '</small></div><div class="' + (f.fixed ? '' : 'two') + '">' +
          (f.noEdit ? '' : '<a class="btn line" href="#/edit/' + encodeURIComponent(tab) + '/' + id + '" aria-label="' + esc(r[f.title]) + (tab === '부탁' ? ' 열어 보기' : ' 고치기') + '">' + (tab === '부탁' ? '열어 보기' : '고치기') + '</a>') +
          (f.fixed ? '' : '<button class="btn ' + (hidden ? 'line' : 'danger') + '" type="button" data-id="' + esc(r[f.id]) + '" aria-label="' + esc(r[f.title]) + (hidden ? ' 다시 보이기' : ' 숨기기') + '">' + (hidden ? '다시 보이기' : '숨기기') + '</button>') + '</div></li>';
      }).join('') + '</ul>' + (all > limit ? '<button class="btn line" type="button" id="more">더 보기 (' + (all - limit) + '개 남음)</button>' : '') : '<p class="empty">아직 없습니다.</p>'), ['#/', '관리자 처음으로']);
    if ($('#more')) $('#more').onclick = function () { var y = window.scrollY; limit += 40; draw(tab); window.scrollTo(0, y); };
    if ($('#pull')) $('#pull').onclick = function () {
      this.disabled = true; this.textContent = '가져오고 있습니다. 1분쯤 걸릴 수 있습니다.';
      api('syncNow').then(function (d) { flash = d.changed ? '새로 가져왔습니다.' : '새로 바뀐 영상이 없습니다.'; list(tab); }).catch(function (e) { if (!S.token) login(); else draw(tab); err(e); });
    };
    app.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { hidden = b.dataset.v === '1'; limit = 40; draw(tab); }; });
    app.querySelectorAll('[data-id]').forEach(function (b) {
      b.onclick = function () {
        var on = hidden; b.disabled = true; b.textContent = '바꾸는 중';
        api('state', { tab: tab, id: b.dataset.id, on: on }).then(function (d) {
          rows[tab].forEach(function (r) { if (r[f.id] === b.dataset.id) r[f.state] = on ? f.on : f.off; });
          flash = d.warn ? SAY[d.warn] : on ? '다시 보이게 했습니다.' : "숨겼습니다. '숨긴 글'에서 되돌릴 수 있습니다."; draw(tab); window.scrollTo(0, 0);
        }).catch(function (e) { if (!S.token) login(); else draw(tab); err(e); });
      };
    });
  }

  /* ---------- 쓰기, 고치기 ---------- */
  function edit(tab, id) {
    var f = S.forms[tab], my = ++seq;
    if (!f || (!id && (f.fixed || f.noNew))) return go('#/');
    if (id && !rows[tab]) {
      show(NAMES[tab], '<p class="empty">불러오고 있습니다.</p>');
      return api('list', { tab: tab }).then(function (d) { if (my !== seq) return; rows[tab] = d.rows; edit(tab, id); }).catch(function (e) { if (my === seq) { if (!S.token) login(); err(e); } });
    }
    var r = id ? rows[tab].filter(function (x) { return x[f.id] === id; })[0] : {};
    if (!r) return go('#/list/' + encodeURIComponent(tab));
    var title = id ? (f.fixed ? r[f.title] : '고치기') : '새로 쓰기';
    show(title, '<form class="stack" id="f" novalidate>' + f.fields.map(function (x, i) { return field(x.mine && id && !r['작성자ID'] ? { k: x.k, label: x.label, type: 'show' } : x, 'x' + i, x.mine && x.type === 'org' && id && !r['작성자ID'] ? orgName(r[x.k]) : id ? r[x.k] || (x.type === 'choice' ? x.opts[0] : '') : x.today ? today() : x.type === 'choice' ? x.opts[0] : x.copy ? before(x) : ''); }).join('') +
      '<button class="btn" type="submit">저장하기</button></form>', ['#/list/' + encodeURIComponent(tab), '저장하지 않고 목록으로']);
    var form = $('#f');
    form.addEventListener('input', function () { dirty = true; });
    f.fields.forEach(function (x, i) { if (x.type === 'photo' || x.type === 'pdf') filePart(form, x, 'x' + i); if (x.type === 'photos') picsPart(form, x, 'x' + i); });
    submit(function (v) {
      var row = {}; f.fields.forEach(function (x, i) { row[x.k] = v['x' + i] || ''; });
      var risky = (tab === '주보' || tab === '소식' || tab === '게시글' && row['공개범위'] === '전체') && CAREFUL.exec(Object.keys(row).map(function (k) { return row[k]; }).join('\n'));
      if (risky && !window.confirm("'" + risky[0] + "'이(가) 들어 있습니다. 누구나 보는 글이니 헌금하신 분 명단, 환자 소식, 전화번호가 없는지 확인해 주세요. 그대로 저장할까요?")) return;
      return api('save', { tab: tab, id: id || '', row: row }).then(function (d) {
        flash = d.warn ? SAY[d.warn] : '저장했습니다.'; hidden = false; go('#/list/' + encodeURIComponent(tab));
      });
    });
  }
  function orgName(id) { return (S.orgs.filter(function (o) { return o.id === id; })[0] || {}).name || ''; }
  /* 주보는 지난주 순서를 그대로 가져와 고쳐 쓰게 해요. */
  function before(x) { var r = (rows['주보'] || [])[0]; return (r && r[x.k]) || x.def || ''; }
  var CAREFUL = /01\d[- .]?\d{3,4}[- .]?\d{4}|십일조|감사헌금|일천번제|입원|퇴원|수술|투병/;
  function field(x, n, v) {
    if (x.type === 'show') return v ? '<div class="field"><strong>' + esc(x.label || x.k) + '</strong><p class="card body">' + (x.k === '연락처' ? '<a href="tel:' + esc(v.replace(/[^0-9+]/g, '')) + '">' + esc(v) + '</a>' : esc(v)) + '</p></div>' : '';
    var label = x.label || x.k, req = x.req ? ' (꼭 적기)' : '', h = x.help ? '<small id="' + n + '-h" class="meta">' + esc(x.help) + '</small>' : '', d = x.help ? ' aria-describedby="' + n + '-h"' : '';
    var a = 'id="' + n + '" name="' + n + '"' + d + (x.max && x.type !== 'links' ? ' maxlength="' + x.max + '"' : '');
    if (x.type === 'choice') return '<fieldset class="field"><legend>' + esc(label) + '</legend><div class="radios">' + x.opts.map(function (o) {
      return '<label><input type="radio" name="' + n + '" value="' + esc(o) + '"' + (o === v ? ' checked' : '') + '>' + esc(o) + '</label>'; }).join('') + '</div>' + h + '</fieldset>';
    if (x.type === 'photo' || x.type === 'pdf') return '<div class="field"><label for="' + n + '-f">' + esc(label) + '</label><input type="hidden" name="' + n + '" value="' + esc(v) + '"><p class="meta" id="' + n + '-s" role="status">' +
      (v ? '올린 파일이 있습니다.' : '올린 파일이 없습니다.') + '</p><input id="' + n + '-f" type="file" accept="' + (x.type === 'pdf' ? 'application/pdf' : 'image/*') + '"><button class="btn danger" type="button" id="' + n + '-d"' + (v ? '' : ' hidden') + '>파일 빼기</button></div>';
    if (x.type === 'photos') return '<div class="field"><label for="' + n + '-f">' + esc(label) + '</label><input type="hidden" name="' + n + '" value="' + esc(v) + '"><p class="meta" id="' + n + '-s" role="status"></p><ol class="pics" id="' + n + '-l"></ol><input id="' + n + '-f" type="file" multiple accept="image/*"' + d + '>' + h + '</div>';
    var box = x.type === 'long' || x.type === 'links' ? '<textarea ' + a + '>' + esc(v) + '</textarea>' :
      x.type === 'org' ? '<select ' + a + '>' + S.orgs.map(function (o) { return '<option value="' + esc(o.id) + '"' + (o.id === v ? ' selected' : '') + '>' + esc(o.name) + '</option>'; }).join('') + '</select>' :
      x.type === 'worship' ? '<select ' + a + '><option value="">고르지 않음</option>' + S.worship.map(function (w) { return '<option value="' + esc(w.id) + '"' + (w.id === v ? ' selected' : '') + '>' + esc(w.name) + '</option>'; }).join('') + '</select>' :
      x.type === 'video' ? '<select ' + a + '><option value="">자동으로 연결</option>' + (v && !S.videos.some(function (w) { return w.id === v; }) ? '<option value="' + esc(v) + '" selected>지금 연결된 영상</option>' : '') + S.videos.map(function (w) { return '<option value="' + esc(w.id) + '"' + (w.id === v ? ' selected' : '') + '>' + esc(w.name) + '</option>'; }).join('') + '</select>' :
      '<input ' + a + ' type="' + ({ date: 'date', url: 'url', num: 'text' }[x.type] || 'text') + '"' + (x.type === 'num' ? ' inputmode="numeric"' : '') + ' value="' + esc(v) + '">';
    return '<div class="field"><label for="' + n + '">' + esc(label + req) + '</label>' + box + h + '</div>';
  }
  function filePart(form, x, n) {
    var pick = $('#' + n + '-f'), stat = $('#' + n + '-s'), del = $('#' + n + '-d'), hid = form.elements[n];
    del.onclick = function () { hid.value = ''; pick.value = ''; del.hidden = true; stat.textContent = "'저장하기'를 누르면 파일이 빠집니다."; dirty = true; };
    pick.onchange = function () {
      var file = pick.files[0]; if (!file) return;
      busy(form, true, '파일을 올리고 있습니다'); stat.textContent = '파일을 올리고 있습니다.'; dirty = true;
      (x.type === 'photo' ? shrink(file) : Promise.resolve(file)).then(function (b) {
        if (b.size > 15 * 1024 * 1024) throw { code: 'big_file' };
        return base64(b);
      }).then(function (data) { return api('upload', { kind: x.type, name: file.name, data: data }); })
        .then(function (d) { hid.value = d.id; del.hidden = false; stat.textContent = d.name + " 파일을 올렸습니다. '저장하기'를 눌러야 앱에 나타납니다."; })
        .catch(function (e) { pick.value = ''; stat.textContent = '파일을 올리지 못했습니다.'; if (!S.token) login(); err(e); })
        .then(function () { if (form.isConnected) busy(form, false); });
    };
  }
  /* 여러 장: 파일 이름 순서대로 한 장씩 올려요 */
  function picsPart(form, x, n) {
    var pick = $('#' + n + '-f'), stat = $('#' + n + '-s'), box = $('#' + n + '-l'), hid = form.elements[n];
    var ids = function () { return hid.value.split(',').filter(Boolean); };
    function draw(msg) {
      var a = ids();
      box.innerHTML = a.map(function (id, i) { return '<li>' + (i + 1) + '번째 <button class="btn danger" type="button" data-i="' + i + '">' + (i + 1) + '번째 사진 빼기</button></li>'; }).join('');
      stat.textContent = msg || (a.length ? a.length + '장이 올라가 있습니다.' : '올린 사진이 없습니다.');
    }
    box.onclick = function (e) { var b = e.target.closest('[data-i]'); if (!b) return; var a = ids(); a.splice(+b.dataset.i, 1); hid.value = a.join(','); dirty = true; draw("'저장하기'를 누르면 사진이 빠집니다."); };
    pick.onchange = function () {
      var list = Array.prototype.slice.call(pick.files).sort(function (a, b) { return a.name.localeCompare(b.name, 'ko', { numeric: true }); }), k = 0;
      if (!list.length) return;
      if (ids().length + list.length > x.max) { pick.value = ''; return draw(x.max + '장까지 올릴 수 있습니다.'); }
      busy(form, true, '사진을 올리고 있습니다'); dirty = true;
      (function next() {
        if (k === list.length) return Promise.resolve();
        stat.textContent = list.length + '장 가운데 ' + (k + 1) + '번째를 올리고 있습니다.';
        return shrink(list[k]).then(base64).then(function (data) { return api('upload', { kind: 'photo', name: list[k].name, data: data }); })
          .then(function (d) { hid.value = ids().concat(d.id).join(','); k++; return next(); });
      })().then(function () { draw(k + "장을 올렸습니다. '저장하기'를 눌러야 앱에 나타납니다."); })
        .catch(function (e) { draw(k + '장까지 올리고 멈췄습니다. 나머지를 다시 골라 주세요.'); if (!S.token) login(); err(e); })
        .then(function () { pick.value = ''; if (form.isConnected) busy(form, false); });
    };
    draw();
  }
  /* 사진은 1600px로 줄여요. 이 과정에서 촬영 위치 정보도 지워져요. */
  function shrink(file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(u); no({ code: 'bad_file' }); };
      im.onload = function () {
        var k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u); c.toBlob(function (b) { if (b) ok(b); else no({ code: 'bad_file' }); }, 'image/jpeg', .85);
      };
      im.src = u;
    });
  }
  function base64(b) {
    return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result.split(',')[1]); }; r.onerror = function () { no({ code: 'bad_file' }); }; r.readAsDataURL(b); });
  }

  /* ---------- 관리자, 비밀번호 ---------- */
  function admins() {
    var my = ++seq;
    if (S.me.role === '기관') return go('#/');
    var note = flash; flash = '';
    show('관리자 초대·관리', '<p class="empty">불러오고 있습니다.</p>', ['#/', '관리자 처음으로']);
    api('admins').then(function (d) {
      if (my !== seq) return;
      flash = note;
      var org = {}; S.orgs.forEach(function (o) { org[o.id] = o.name; });
      show('관리자 초대·관리', '<div id="newcode"></div><section><h2>새 관리자 초대</h2><form class="stack" id="f"><fieldset class="field"><legend>권한</legend><div class="radios"><label><input type="radio" name="role" value="기관" checked>기관 관리자</label><label><input type="radio" name="role" value="전체">전체 관리자</label><label><input type="radio" name="role" value="목양">목양 담당</label></div></fieldset>' +
        '<div class="field"><label for="org">맡을 기관</label><select id="org" name="org">' + S.orgs.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.name) + '</option>'; }).join('') + '</select><small class="meta">기관 관리자만 고릅니다.</small></div><p class="meta">목양 담당은 전체 관리자가 하는 일에 더해 기도·심방 부탁을 읽을 수 있습니다. 목사님께 드리는 권한입니다. 목양 담당이 등록되면 앱에서 부탁을 받기 시작합니다.</p><button class="btn" type="submit">초대 코드 만들기</button></form></section>' +
        '<section><h2>지금 관리자</h2><ul class="list">' + d.rows.map(function (a) {
          return '<li class="item"><div><strong>' + esc(a.name) + '</strong> (' + esc(a.id) + ')<br><small class="meta">' + esc([a.role === '기관' ? (org[a.org] || '기관') + ' 관리자' : ROLE[a.role], a.on ? '' : '사용 중지됨', a.last ? '마지막 로그인 ' + a.last : ''].filter(Boolean).join(', ')) + '</small></div>' +
            (a.id === S.me.id ? '' : '<div class="two"><button class="btn line" type="button" data-reset="' + esc(a.id) + '">비밀번호 다시 정하기</button><button class="btn ' + (a.on ? 'danger' : 'line') + '" type="button" data-on="' + (a.on ? '' : '1') + '" data-who="' + esc(a.id) + '">' + (a.on ? '사용 중지' : '다시 사용') + '</button></div>') + '</li>';
        }).join('') + '</ul></section>', ['#/', '관리자 처음으로']);
      submit(function (v) { return api('invite', { role: v.role, org: v.org }).then(code); });
      app.querySelectorAll('[data-reset]').forEach(function (b) { b.onclick = function () { b.disabled = true; api('invite', { reset: b.dataset.reset }).then(code).catch(err).then(function () { b.disabled = false; }); }; });
      app.querySelectorAll('[data-who]').forEach(function (b) { b.onclick = function () { b.disabled = true; api('adminState', { id: b.dataset.who, on: !!b.dataset.on }).then(function () { flash = '바꾸었습니다.'; admins(); window.scrollTo(0, 0); }).catch(function (e) { b.disabled = false; err(e); }); }; });
    }).catch(function (e) { if (my === seq) { if (!S.token) login(); err(e); } });
  }
  function code(d) {
    $('#newcode').innerHTML = '<div class="card stack" role="status"><p>초대 코드</p><p class="code">' + esc(d.code) + "</p><p class=\"meta\">받을 분께만 직접 전해 주세요. 24시간 안에 한 번만 쓸 수 있습니다. 관리자 로그인 화면의 '초대 코드로 시작하기'에 넣으면 됩니다.</p></div>";
    $('#newcode').scrollIntoView({ block: 'center' });
  }
  /* 기관 게시판을 여는 교인 코드 */
  function member(made) {
    var my = ++seq;
    if (S.me.role === '기관') return go('#/');
    show('교인 코드', '<p class="empty">불러오고 있습니다.</p>', ['#/', '관리자 처음으로']);
    api('memberCode', { make: made === true }).then(function (d) {
      if (my !== seq) return;
      show('교인 코드', '<p>이 숫자를 넣은 분만 기관 게시판에 글을 쓰고 교인용 글을 볼 수 있습니다. 휴대폰마다 한 번만 넣으면 됩니다.</p>' +
        (d.code ? '<div class="card stack"><p>지금 교인 코드</p><p class="code">' + esc(d.code) + '</p><p class="meta">예배 광고나 주보처럼 교인만 보는 곳으로 알려 주세요. 인터넷에 올라가는 주보와 이 앱의 소식에는 적지 말아 주세요.</p></div><button class="btn danger" type="button" id="make">새 코드로 바꾸기</button><p class="meta">바꾸면 모든 분이 새 코드를 다시 넣어야 합니다. 코드가 밖으로 알려졌을 때 바꿔 주세요.</p>' :
          '<p class="card">아직 교인 코드가 없어 게시판에 글을 쓸 수 없습니다.</p><button class="btn" type="button" id="make">교인 코드 만들고 게시판 열기</button>'), ['#/', '관리자 처음으로']);
      $('#make').onclick = function () { if (!d.code || window.confirm('새 코드로 바꿀까요? 지금 코드는 바로 쓸 수 없게 됩니다.')) member(true); };
    }).catch(function (e) { if (my === seq) { if (!S.token) login(); err(e); } });
  }
  function password() {
    show('비밀번호 바꾸기', '<form class="stack" id="f"><input type="text" name="u" autocomplete="username" value="' + esc(S.me.id) + '" hidden>' + input('old', '지금 비밀번호', 'password', 'autocomplete="current-password" required') +
      input('pw', '새 비밀번호', 'password', 'autocomplete="new-password" minlength="8" required', '8자 이상') + input('pw2', '새 비밀번호 한 번 더', 'password', 'autocomplete="new-password" required') + '<button class="btn" type="submit">바꾸기</button></form>', ['#/', '관리자 처음으로']);
    submit(function (v) { if (v.pw !== v.pw2) return differ(); return api('password', { old: v.old, pw: v.pw }).then(function (d) { enter(d); flash = '비밀번호를 바꾸었습니다.'; go('#/'); }); });
  }

  /* ---------- 이동 ---------- */
  function render() {
    var p = location.hash.replace(/^#\/?/, '').split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return ''; } });
    seq++;
    if (!S.token) return p[0] === 'join' ? join() : login();
    if (!S.me) {
      show('관리자', '<p class="empty">확인하고 있습니다.</p>');
      return api('me').then(function (d) { enter(d); render(); }).catch(function (e) { if (!S.token) login(); err(e); });
    }
    if (p[0] === 'list') return list(p[1]);
    if (p[0] === 'edit') return edit(p[1], p[2]);
    if (p[0] === 'admins') return admins();
    if (p[0] === 'password') return password();
    if (p[0] === 'member') return member();
    home();
  }
  var last = location.hash;
  window.addEventListener('hashchange', function () {
    if (location.hash === last) return;
    if (dirty && !window.confirm('저장하지 않은 내용이 사라집니다. 나갈까요?')) { history.replaceState(null, '', last || '#/'); return; }
    dirty = false; last = location.hash; render(); window.scrollTo(0, 0); app.focus({ preventScroll: true });
  });
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  if (!window.CHURCH_API) { show('관리자', '<p class="empty">서버 주소가 아직 없습니다.</p>'); return; }
  render();
})();
