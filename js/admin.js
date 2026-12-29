/* 관리자 화면. 권한은 모두 서버(Apps Script)가 확인해요. 여기서 숨긴 버튼은 편의를 위한 것이에요. */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var NAMES = { '소식': '소식·광고', '주보': '주보', '일정': '일정', '묵상': '한 줄 묵상', '부탁': '기도·심방 부탁', '설교칼럼': '설교·칼럼', '영상': '예배 영상', '소개': '교회 소개', '예배': '예배 시간', '기관': '기관 소개·연결 사이트', '돕는곳': '돕는 교회·기관', '기관소식': '기관 공지·온라인 주보', '게시글': '기관 게시판 글', '댓글': '게시판 댓글', '설정': '기본 정보' };
  var SAY = {
    bad_login: '아이디나 비밀번호가 맞지 않습니다.', locked: '여러 번 틀려 잠시 잠겼습니다. 10분 뒤에 다시 해 주세요.',
    bad_code: '초대 코드가 맞지 않거나 기한이 지났습니다. 여러 번 틀리면 코드가 취소되니, 그때는 새 코드를 받아 주세요.', bad_id: '아이디는 영문 소문자와 숫자로 4~20자여야 합니다.', taken: '이미 있는 아이디입니다.',
    weak_pw: '비밀번호는 8자 이상이어야 합니다.', login_again: '로그인 시간이 지났습니다. 다시 로그인해 주세요.', denied: '이 작업을 할 권한이 없습니다.',
    need: '꼭 적어야 합니다', too_long: '글이 너무 깁니다', bad_value: '적은 내용을 확인해 주세요', bad_url: '주소는 https://로 시작해야 합니다',
    bad_period: '게시 종료일이 시작일보다 빠릅니다.', not_found: '글을 찾지 못했습니다. 목록을 다시 열어 주세요.', busy: '다른 분이 저장하고 있습니다. 잠시 뒤 다시 눌러 주세요.',
    bad_file: '올릴 수 없는 파일입니다. 사진이나 PDF를 골라 주세요.', big_file: '파일이 너무 큽니다. 15MB보다 작아야 합니다.', self: '자기 계정은 중지할 수 없습니다.',
    youtube: '유튜브에서 가져오지 못했습니다. 유튜브 권한이 허용되어 있는지 확인해 주세요.', not_ready: '구글 시트가 아직 준비되지 않았습니다.', net: '서버에 연결하지 못했습니다. 인터넷을 확인하고 다시 해 주세요.',
    bad_link: "한 줄에 '이름 | https://주소'처럼 적어 주세요",
    many: '사진을 너무 많이 올렸습니다. 10분 뒤에 다시 해 주세요.',
    care_only: '목회자만 할 수 있습니다.', boss_only: '관리자 계정은 전체관리자만 관리할 수 있습니다.',
    share_failed: '저장은 되었지만 파일을 공개하지 못했습니다. 다시 저장해 주세요.', unshare_failed: '저장은 되었지만 예전 파일을 비공개로 바꾸지 못했습니다. 구글 드라이브에서 확인해 주세요.'
  };
  var S = { token: get('church_admin'), me: null, forms: {}, worship: [], orgs: [], videos: [] };
  var ROLE = { '전체': '전체관리자', '기관': '기관관리자', '목양': '목회자' };
  var rows = {}, flash = '', dirty = false, seq = 0, hidden = false, limit = 40;

  /* ---------- 도우미 ---------- */
  function get(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function put(k, v) { try { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch (e) { /* 새로고침하면 다시 로그인 */ } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(q) { return app.querySelector(q); }
  function today(n) { var d = new Date(Date.now() + 9 * 3600e3 + (n || 0) * 864e5); return d.toISOString().slice(0, 10); }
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
    S.me = d.me; S.forms = d.forms; S.worship = d.worship; S.orgs = d.orgs; S.videos = d.videos; S.fresh = d.fresh || 0; S.secrets = d.secrets || 0; S.phones = d.phones || 0; S.push = d.push || ''; S.waiting = d.waiting || 0;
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
    var at = location.hash === '#/pastor' ? 'pastor' : location.hash === '#/org' ? 'org' : '';
    show({ pastor: '목회자 로그인', org: '기관관리자 로그인', '': '전체관리자 로그인' }[at], '<nav class="doors" aria-label="로그인 고르기">' + [['', '전체관리자'], ['org', '기관관리자'], ['pastor', '목회자']].map(function (d) { return '<a class="btn ' + (d[0] === at ? '' : 'line') + '" href="#/' + d[0] + '"' + (d[0] === at ? ' aria-current="page"' : '') + '>' + d[1] + '</a>'; }).join('') + '</nav>' +
      '<p>' + { pastor: '기도·심방 부탁과 비밀글을 읽고, 교회 소식과 일정, 게시판을 관리하실 수 있습니다.', org: '맡은 기관의 공지, 온라인 주보, 게시판과 달란트 점수판을 관리합니다.', '': '교회 앱의 모든 내용과 관리자를 관리합니다.' }[at] + '</p>' + '<form class="stack" id="f">' + input('id', '아이디', 'text', 'autocomplete="username" autocapitalize="none" required') +
      input('pw', '비밀번호', 'password', 'autocomplete="current-password" required') + '<button class="btn" type="submit">로그인</button></form>' +
      '<a class="btn line" href="#/join">초대 코드로 시작하기</a><p class="meta">처음이시거나 비밀번호를 잊으셨으면 전체관리자에게 초대 코드를 받아 주세요.</p>');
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
  /* 자주 쓰는 글은 꼭 필요한 칸만 보여 줘요 */
  var QUICK = {
    urgent: { tab: '소식', title: '긴급 공지 올리기', show: ['제목', '본문', '게시종료일'], fix: { '구분': '긴급', '상단고정': '예', '게시시작일': '' }, note: "앱을 여는 모든 분의 첫 화면 맨 위에 빨간색으로 나오고, 알림을 켠 휴대폰에는 바로 알림이 울립니다. 아래 날짜가 지나면 저절로 내려갑니다." },
    plan: { tab: '일정', title: '목사님 일정 올리기', show: ['제목', '날짜', '시간', '장소', '내용'], fix: { '구분': '목회 일정' }, note: "교회력의 '목사님 일정'에 나옵니다. 누구나 보니 댁을 비우시는 일이나 심방받는 분 이름은 적지 말아 주세요." }
  };
  /* 목회자 휴대폰 알림: 새 부탁이 오면 이 휴대폰을 울려요. 알림에는 이름이나 내용이 나오지 않아요 */
  var bellOk = false, bellBusy = false;
  function kept(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ''; if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* 저장 못 하는 휴대폰 */ } return ''; }
  function belled() { return !!(kept('church_push') && kept('church_push_care') && 'Notification' in window && Notification.permission === 'granted'); }
  function bytes(s) { var b = atob(s.replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function careBell(on) {
    return navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (s) {
        var k = s && s.options && s.options.applicationServerKey, want = bytes(S.push), same = !k || new Uint8Array(k).join() === want.join();
        return s && !same ? s.unsubscribe().then(function () { return null; }) : s;
      }).then(function (s) { return s || (on ? reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(S.push) }) : null); }).then(function (s) {
        if (!s) { kept('church_push_care', ''); return reg; }
        return api('careBell', { url: s.endpoint, on: on, care: kept('church_push_care') }).then(function (d) {
          if (on) { kept('church_push', s.endpoint); kept('church_push_at', String(Date.now())); }
          kept('church_push_care', on ? d.care : ''); return reg;
        });
      });
    });
  }
  function drawBell(note) {
    var b = document.getElementById('bell'); if (!b) return;
    var can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, no = can && Notification.permission === 'denied', on = can && belled();
    if (!can) note = /iPhone|iPad|iPod/.test(navigator.userAgent) ? "아이폰은 사파리 공유 버튼에서 '홈 화면에 추가'를 누른 뒤, 홈 화면의 아이콘으로 열어야 켤 수 있습니다." : '지금 보시는 창에서는 켤 수 없습니다. 크롬으로 열어 주세요.';
    else if (no) note = '이 휴대폰에서 알림이 막혀 있습니다. 휴대폰 설정의 앱 알림에서 창녕중앙교회(또는 크롬)를 허용해 주세요.';
    b.innerHTML = '<button type="button" class="card swrow" role="switch" aria-checked="' + on + '"' + (!can || no || bellBusy ? ' disabled' : '') + '><span class="txt"><strong>새 부탁·비밀글 알림</strong><small>새로 오면 이 휴대폰을 울립니다</small></span><span class="sw" aria-hidden="true"><b>' + (bellBusy ? '잠시만요' : on ? '켜짐' : '꺼짐') + '</b><i></i></span></button><div role="status">' + (note ? '<p class="meta">' + esc(note) + '</p>' : '') + '</div>';
    b.querySelector('button').onclick = function () {
      var turn = !on; bellBusy = true;
      var ask = turn ? Promise.resolve(Notification.requestPermission()) : Promise.resolve('granted');
      drawBell('');
      ask.then(function (p) {
        if (p !== 'granted') throw { code: 'no' };
        return careBell(turn).then(function (reg) {
          bellBusy = false; bellOk = true; drawBell(turn ? '알림을 켰습니다. 긴급 공지 알림도 함께 켜졌습니다.' : '부탁·비밀글 알림을 껐습니다.');
          if (turn) reg.showNotification('부탁 알림을 켰습니다', { body: '새 기도·심방 부탁이나 비밀글이 오면 이렇게 알려 드립니다.', icon: 'icons/icon-192.png?v=cross1', badge: 'icons/badge.png', tag: 'hello', data: 'pastor' });
        });
      }).catch(function (e) { bellBusy = false; drawBell(e.code === 'no' ? '알림을 허용하셔야 받을 수 있습니다.' : '바꾸지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); });
    };
  }
  function pastorHome() {
    var a = function (h, t, cls) { return '<a class="btn ' + (cls || '') + '" href="' + h + '">' + t + '</a>'; }, L = function (t) { return '#/list/' + encodeURIComponent(t); };
    show('무엇을 하시겠어요?', '<p>' + esc(S.me.name) + '님, 목회자로 로그인하셨습니다.</p>' +
      '<section><h2>기도·심방 부탁</h2><p>' + (S.fresh ? '<strong>아직 확인하지 않은 부탁이 ' + S.fresh + '건 있습니다.</strong>' : '새로 온 부탁이 없습니다.') + '</p>' + a(L('부탁'), '부탁 읽기' + (S.fresh ? ' (' + S.fresh + ')' : '')) + '</section>' +
      '<section><h2>게시판 비밀글</h2><p>' + (S.secrets ? '<strong>아직 확인하지 않은 비밀글이 ' + S.secrets + '건 있습니다.</strong>' : '새로 온 비밀글이 없습니다.') + '</p>' + a('#/secret', '비밀글 읽기' + (S.secrets ? ' (' + S.secrets + ')' : '')) + '</section>' +
      '<section><h2>알림</h2><div id="bell"></div></section>' +
      '<section><h2>목사님 일정</h2>' + a('#/quick/plan', '일정 올리기') + a(L('일정'), '올린 일정 보기·고치기', 'line') + '</section>' +
      '<section><h2>교회 소식</h2>' + a('#/quick/urgent', '긴급 공지 올리기', 'danger') + a('#/edit/' + encodeURIComponent('소식'), '소식·광고 올리기') + a(L('소식'), '올린 소식 보기·고치기', 'line') + '</section>' +
      '<section><h2>기관 게시판</h2>' + a(L('게시글'), '게시판 글 보기·관리', 'line') + '</section>' +
      '<div class="stack">' + a('#/more', '모든 관리 메뉴 보기', 'line') + a('#/admins', '관리자 리스트 보기', 'line') + '</div>');
    drawBell('');
    if (belled() && !bellOk) { bellOk = true; careBell(true).catch(function () {}); } // 서버 목록에서 빠졌으면 다시 넣어요
  }
  function orgHome() {
    var o = S.orgs[0] || { name: '기관' }, a = function (h, t, cls) { return '<a class="btn ' + (cls || '') + '" href="' + h + '">' + t + '</a>'; }, L = function (t, k) { return '#/' + (k || 'list') + '/' + encodeURIComponent(t); };
    show(o.name + ' 관리', '<p>' + esc(S.me.name) + '님, ' + esc(o.name) + ' 관리자로 로그인하셨습니다.</p>' +
      (o.score ? '<section><h2>달란트 점수판</h2>' + a('#/score/' + encodeURIComponent(o.id), '점수 올리기') + '</section>' : '') +
      '<section><h2>공지사항과 온라인 주보</h2>' + a(L('기관소식', 'edit'), '새로 올리기') + a(L('기관소식'), '올린 글 보기·고치기', 'line') + '</section>' +
      '<section><h2>게시판</h2>' + a(L('게시글'), '게시판 글 관리', 'line') + a(L('댓글'), '댓글 관리', 'line') + '</section>' +
      '<section><h2>기관 화면</h2>' + (o.id ? a(L('기관', 'edit') + '/' + encodeURIComponent(o.id), '소개, 연결 사이트, 점수판 그림 고치기', 'line') + a('./#/community/' + encodeURIComponent(o.id), '앱에서 보기', 'line') : '') + '</section>' +
      '<div class="stack"><a class="btn line" href="#/admins">관리자 리스트 보기</a><a class="btn line" href="#/password">비밀번호 바꾸기</a><button class="btn line" type="button" id="bye">로그아웃</button></div>');
    $('#bye').onclick = bye;
  }
  function bye() { var t = S.token; api('logout', { token: t }).catch(function () {}); out(); flash = '로그아웃했습니다.'; go('#/'); }

  /* 달란트 점수판: 여러 번 눌러도 차례대로 보내고, 화면에는 바로 보여 줘요 */
  function score(org) {
    var my = ++seq, o = S.orgs.filter(function (x) { return x.id === org; })[0], wait = Promise.resolve(), left = 0, list = [], tool = '';
    if (!o) return go('#/');
    var keys = (o.rules || []).filter(function (x) { return x.n; }).map(function (x) { return { n: x.n, t: x.name.replace(/\s*\(.*?\)/g, '').replace(/^오늘의 |^빈칸 /, '') }; });
    keys = keys.length ? keys.concat([{ n: 1 }, { n: -1 }]) : [-1, 1, 5, 10, 50].map(function (n) { return { n: n }; });
    show(o.name + ' 달란트 점수판', '<p class="empty">불러오고 있습니다.</p>', ['#/', '관리자 처음으로']);
    var ask = function (b) { return api('score', Object.assign({ org: org }, b)); };
    var bad = function (e) { if (my !== seq) return; if (!S.token) login(); err(e); };
    function send(b, id, ok) {
      left++; mark();
      wait = wait.then(function () { return ask(b); }).then(function (d) { left--; if (my !== seq) return; if (!left) { list = d.rows; if (b.op !== 'add') draw(ok); else sync(); } mark(); })
        .catch(function (e) { left--; if (my !== seq) return; return ask({ op: 'list' }).then(function (d) { list = d.rows; draw(); bad(e); }).catch(function () { bad(e); }); });
    }
    function mark() { var m = $('#sending'); if (m) m.textContent = left ? '저장하고 있습니다.' : '모두 저장했습니다. 앱 점수판에는 몇 초 안에 나타납니다.'; }
    function sync() { list.forEach(function (r) { var e = app.querySelector('[data-r="' + r.id + '"] output'); if (e) e.textContent = r.n; }); }
    function draw(say) {
      flash = say || '';
      show(o.name + ' 달란트 점수판', '<p class="meta" id="sending" role="status"></p>' + (list.length ? '<ul class="list">' + list.map(function (r) {
        return '<li class="sc" data-r="' + esc(r.id) + '"><div class="who"><strong>' + esc(r.name) + '</strong><output>' + r.n + '</output></div><div class="keys" style="grid-template-columns:repeat(' + (keys.length > 5 ? 3 : 5) + ',minmax(0,1fr))">' + keys.map(function (k) { return '<button type="button" class="btn ' + (k.n < 0 ? 'line' : '') + '" data-add="' + k.n + '" aria-label="' + esc(r.name + ' ' + (k.t || '') + ' ' + Math.abs(k.n) + (k.n < 0 ? '점 빼기' : '점 더하기')) + '">' + (k.t ? '<small>' + esc(k.t) + '</small>' : '') + (k.n > 0 ? '+' : '') + k.n + '</button>'; }).join('') +
          '</div>' + (tool === r.id ? '<div class="more"><button type="button" class="btn line" data-set>점수 직접 적기</button><button type="button" class="btn line" data-name>이름 고치기</button><button type="button" class="btn danger" data-off>빼기</button></div>' : '<button type="button" class="btn line" data-tool style="min-height:48px;font-size:.95rem">점수·이름 고치기</button>') + '</li>';
      }).join('') + '</ul>' : '<p class="empty">아직 이름이 없습니다. 아래에 이름을 넣어 주세요.</p>') +
        '<section><h2>이름 넣기</h2><form class="stack" id="f"><div class="field"><label for="names">한 줄에 한 명씩</label><textarea id="names" name="names" maxlength="2400" aria-describedby="nh"></textarea><small class="meta" id="nh">점수판은 인터넷에서 누구나 봅니다. 이름 전체보다 이름만(예: 하은)이나 별명, 조 이름을 권합니다.</small></div><button class="btn" type="submit">점수판에 넣기</button></form></section>' +
        (list.length ? '<button class="btn danger" type="button" id="zero">새로 시작하기 (모두 0점)</button>' : '') + '<a class="btn line" href="./#/community/' + encodeURIComponent(org) + '/talent">앱에서 점수판 보기</a>', ['#/', '관리자 처음으로']);
      mark();
      submit(function (v) { var n = v.names.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); if (!n.length) return Promise.reject({ code: 'need', detail: '이름' }); return wait.then(function () { return ask({ op: 'new', names: n }); }).then(function (d) { list = d.rows; draw(n.length + '명을 넣었습니다.'); window.scrollTo(0, 0); }); });
      if ($('#zero')) $('#zero').onclick = function () { if (window.confirm('모든 점수를 0으로 바꿀까요? 되돌릴 수 없습니다.')) send({ op: 'zero' }, '', '모두 0점으로 바꾸었습니다.'); };
    }
    app.onclick = function (e) {
      var li = my === seq && e.target.closest('[data-r]'), b = e.target.closest('button'); if (!li || !b) return;
      var id = li.dataset.r, r = list.filter(function (x) { return x.id === id; })[0], y = window.scrollY, v;
      if (b.dataset.add) { r.n = Math.max(0, r.n + +b.dataset.add); li.querySelector('output').textContent = r.n; return send({ op: 'add', id: id, n: +b.dataset.add }); }
      if ('tool' in b.dataset) { tool = id; draw(); return window.scrollTo(0, y); }
      if ('set' in b.dataset) { v = window.prompt(r.name + '의 점수를 적어 주세요.', r.n); if (v === null) return; if (!/^\d{1,5}$/.test(v.trim())) return err({ code: 'bad_value', detail: '점수' }); tool = ''; send({ op: 'set', id: id, n: +v }, id, '점수를 바꾸었습니다.'); }
      if ('name' in b.dataset) { v = window.prompt('이름을 고쳐 주세요.', r.name); if (!v || !v.trim()) return; tool = ''; send({ op: 'name', id: id, name: v }, id, '이름을 고쳤습니다.'); }
      if ('off' in b.dataset && window.confirm(r.name + '을(를) 점수판에서 뺄까요?')) { tool = ''; send({ op: 'off', id: id }, id, '점수판에서 뺐습니다.'); }
    };
    ask({ op: 'list' }).then(function (d) { if (my !== seq) return; list = d.rows; draw(); }).catch(bad);
  }
  function home(more) {
    if (S.me.role === '기관') return orgHome();
    if (S.me.role === '목양' && more !== true) return pastorHome();
    var boards = S.orgs.filter(function (o) { return o.score; }).map(function (o) { return '<a class="btn" href="#/score/' + encodeURIComponent(o.id) + '">' + esc(o.name) + ' 달란트 점수판</a>'; }).join('');
    show('무엇을 하시겠어요?', '<p>' + esc(S.me.name) + '님, ' + ROLE[S.me.role] + '입니다.</p>' + (S.waiting ? '<p class="card"><strong>기도·심방 부탁이 ' + S.waiting + '건 와 있습니다.</strong><br>목회자가 아직 등록되지 않아 아무도 읽지 못했습니다. 관리자 리스트·권한 관리에서 목회자를 초대해 주세요.</p>' : '') + '<div class="stack">' +
      (S.me.role !== '기관' ? '<a class="btn danger" href="#/quick/urgent">긴급 공지 올리기</a><a class="btn" href="#/quick/plan">목사님 일정 올리기</a>' : '') + Object.keys(S.forms).map(function (t) { return '<a class="btn" href="#/list/' + encodeURIComponent(t) + '">' + esc(NAMES[t]) + (t === '부탁' && S.fresh ? ' (새 부탁 ' + S.fresh + ')' : '') + '</a>'; }).join('') + boards + '</div><div class="stack">' +
      '<a class="btn line" href="#/admins">' + (S.me.role === '전체' ? '관리자 리스트·권한 관리' : '관리자 리스트 보기') + '</a>' +
      '<a class="btn line" href="#/password">비밀번호 바꾸기</a><button class="btn line" type="button" id="bye">로그아웃</button></div>');
    $('#bye').onclick = bye;
  }
  var only = false; // 비밀글만 모아 보기
  function nameOf(tab) { return only ? '게시판 비밀글' : NAMES[tab]; }
  function list(tab, secret) {
    only = !!secret; if (only) hidden = false;
    var f = S.forms[tab], my = ++seq;
    if (!f) return go('#/');
    var note = flash; flash = ''; limit = 40;
    show(nameOf(tab), '<p class="empty">불러오고 있습니다.</p>', ['#/', '관리자 처음으로']);
    api('list', { tab: tab }).then(function (d) { if (my !== seq) return; rows[tab] = d.rows; flash = note; draw(tab); }).catch(function (e) { if (my === seq) { if (!S.token) login(); err(e); } });
  }
  /* 목회자가 부탁과 비밀글을 확인함·미확인으로 표시해요 */
  function mark(tab, id, on) { return tab === '부탁' ? api('save', { tab: tab, id: id, row: { '처리': on ? '확인함' : '새 부탁' } }) : api('careMark', { id: id, on: on }); }
  function recount() { api('me').then(function (m) { S.fresh = m.fresh || 0; S.secrets = m.secrets || 0; }).catch(function () {}); }
  function draw(tab) {
    var care = S.me.role === '목양' && (only || tab === '부탁'), f = only ? Object.assign({}, S.forms[tab], { fixed: true, state: '', sub: ['처리', '기관이름', '작성자이름', '작성시각'] }) : S.forms[tab], off = f.state && rows[tab].some(function (r) { return r[f.state] !== f.on; });
    if (!off) hidden = false;
    var view = rows[tab].filter(function (r) { return only ? r['비밀글'] === '예' && r['상태'] === '게시' : !f.state || (r[f.state] === f.on) === !hidden; }), all = view.length;
    view = view.slice(0, limit);
    show(nameOf(tab), (f.fixed || tab === '댓글' ? '' : f.noNew ? '<button class="btn" type="button" id="pull">유튜브에서 새로 가져오기</button>' : '<a class="btn" href="#/edit/' + encodeURIComponent(tab) + '">새로 쓰기</a>') +
      (off && !f.fixed ? '<div class="two"><button class="btn line" type="button" data-v="0" aria-pressed="' + !hidden + '">보이는 글</button><button class="btn line" type="button" data-v="1" aria-pressed="' + hidden + '">숨긴 글</button></div>' : '') +
      (view.length ? '<ul class="list">' + view.map(function (r) {
        var id = esc(encodeURIComponent(r[f.id]));
        return '<li class="item"><div><strong>' + esc(r[f.title]) + '</strong><br><small class="meta">' + esc(f.sub.map(function (k) { return r[k]; }).filter(Boolean).join(', ')) + '</small></div><div class="' + (f.fixed && !(care && r['처리'] && r['처리'] !== '마침') ? '' : 'two') + '">' +
          (care && r['처리'] && r['처리'] !== '마침' ? '<button class="btn ' + (r['처리'] === '확인함' ? 'line' : '') + '" type="button" data-mark="' + esc(r[f.id]) + '">' + (r['처리'] === '확인함' ? '미확인으로' : '확인함으로') + '</button>' : '') +
          (f.noEdit ? '' : '<a class="btn line" href="#/' + (tab === '게시글' ? 'view' : 'edit/' + encodeURIComponent(tab)) + '/' + id + '" aria-label="' + esc(r[f.title]) + (tab === '부탁' || tab === '게시글' ? ' 열어 보기' : ' 고치기') + '">' + (tab === '부탁' || tab === '게시글' ? '열어 보기' : '고치기') + '</a>') +
          (f.fixed ? '' : '<button class="btn ' + (hidden ? 'line' : 'danger') + '" type="button" data-id="' + esc(r[f.id]) + '" aria-label="' + esc(r[f.title]) + (hidden ? ' 다시 보이기' : ' 숨기기') + '">' + (hidden ? '다시 보이기' : '숨기기') + '</button>') + '</div></li>';
      }).join('') + '</ul>' + (all > limit ? '<button class="btn line" type="button" id="more">더 보기 (' + (all - limit) + '개 남음)</button>' : '') : '<p class="empty">아직 없습니다.</p>'), ['#/', '관리자 처음으로']);
    if ($('#more')) $('#more').onclick = function () { var y = window.scrollY; limit += 40; draw(tab); window.scrollTo(0, y); };
    if ($('#pull')) $('#pull').onclick = function () {
      this.disabled = true; this.textContent = '가져오고 있습니다. 1분쯤 걸릴 수 있습니다.';
      api('syncNow').then(function (d) { flash = d.changed ? '새로 가져왔습니다.' : '새로 바뀐 영상이 없습니다.'; list(tab); }).catch(function (e) { if (!S.token) login(); else draw(tab); err(e); });
    };
    app.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { hidden = b.dataset.v === '1'; limit = 40; draw(tab); }; });
    app.querySelectorAll('[data-mark]').forEach(function (b) {
      b.onclick = function () {
        var r = rows[tab].filter(function (x) { return x[f.id] === b.dataset.mark; })[0], on = r['처리'] !== '확인함', y = window.scrollY; b.disabled = true;
        mark(tab, b.dataset.mark, on).then(function () { r['처리'] = on ? '확인함' : tab === '부탁' ? '새 부탁' : '미확인'; recount(); flash = on ? '확인함으로 표시했습니다.' : '미확인으로 되돌렸습니다.'; draw(tab); window.scrollTo(0, y); }).catch(function (e) { if (!S.token) login(); else draw(tab); err(e); });
      };
    });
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
  function edit(tab, id, quick) {
    var f = S.forms[tab], my = ++seq, Q = quick || null;
    if (!f || (!id && (f.fixed || f.noNew))) return go('#/');
    if (id && !rows[tab]) {
      show(nameOf(tab), '<p class="empty">불러오고 있습니다.</p>');
      return api('list', { tab: tab }).then(function (d) { if (my !== seq) return; rows[tab] = d.rows; edit(tab, id); }).catch(function (e) { if (my === seq) { if (!S.token) login(); err(e); } });
    }
    var r = id ? rows[tab].filter(function (x) { return x[f.id] === id; })[0] : {};
    if (!r) return go('#/list/' + encodeURIComponent(tab));
    var title = Q ? Q.title : id ? (f.fixed ? r[f.title] : '고치기') : '새로 쓰기';
    show(title, (Q ? '<p class="card">' + esc(Q.note) + '</p>' : '') + '<form class="stack" id="f" novalidate>' + f.fields.map(function (x, i) {
      if (Q && Q.show.indexOf(x.k) < 0) return '<input type="hidden" name="x' + i + '" value="' + esc(Q.fix[x.k] || (x.today ? today() : '')) + '">';
      if (Q && x.k === '게시종료일') return field({ k: x.k, label: '언제까지 보일까요?', type: 'date', req: true }, 'x' + i, today(2));
      return field(x, 'x' + i, id ? r[x.k] || (x.type === 'choice' ? x.opts[0] : '') : x.today ? today() : x.type === 'choice' ? x.opts[0] : x.copy ? before(x) : ''); }).join('') +
      '<button class="btn" type="submit">' + (Q ? '올리기' : '저장하기') + '</button></form>', Q ? ['#/', '올리지 않고 처음으로'] : ['#/list/' + encodeURIComponent(tab), '저장하지 않고 목록으로']);
    var form = $('#f');
    form.addEventListener('input', function () { dirty = true; });
    f.fields.forEach(function (x, i) { if (Q) return; if (x.type === 'photo' || x.type === 'pdf') filePart(form, x, 'x' + i); if (x.type === 'photos') picsPart(form, x, 'x' + i); });
    submit(function (v) {
      var row = {}; f.fields.forEach(function (x, i) { row[x.k] = v['x' + i] || ''; });
      if (Q === QUICK.urgent && !row['게시종료일']) return Promise.reject({ code: 'need', detail: '언제까지 보일지' });
      var risky = (tab === '주보' || tab === '소식' || tab === '게시글' && row['비밀글'] !== '예') && CAREFUL.exec(Object.keys(row).map(function (k) { return row[k]; }).join('\n'));
      if (risky && !window.confirm("'" + risky[0] + "'이(가) 들어 있습니다. 누구나 보는 글이니 헌금하신 분 명단, 환자 소식, 전화번호가 없는지 확인해 주세요. 그대로 저장할까요?")) return;
      if (tab === '게시글' && id) return api('save', { tab: tab, id: id, row: row }).then(function () { flash = '저장했습니다.'; go('#/view/' + encodeURIComponent(id)); });
      if (tab === '소식' && !id && row['구분'] === '긴급' && !window.confirm('긴급 공지를 올릴까요? ' + (S.phones ? '알림을 켠 휴대폰 ' + S.phones + '대에 바로 알림이 울립니다.' : '아직 알림을 켠 휴대폰은 없습니다.'))) return;
      return api('save', { tab: tab, id: id || '', row: row }).then(function (d) {
        var rang = d.rang > 0 ? ' 휴대폰 ' + d.rang + '대에 알림을 보냈습니다.' : d.rang === -1 ? ' 그런데 휴대폰 알림은 보내지 못했습니다.' : '';
        flash = d.warn ? SAY[d.warn] : (Q ? '올렸습니다.' : '저장했습니다.') + rang; if (tab === '부탁') recount(); hidden = false; go('#/list/' + encodeURIComponent(tab));
      });
    });
  }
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
    var my = ++seq, boss = S.me.role === '전체', title = boss ? '관리자 리스트·권한 관리' : '관리자 리스트';
    var note = flash; flash = '';
    show(title, '<p class="empty">불러오고 있습니다.</p>', ['#/', '관리자 처음으로']);
    api('admins').then(function (d) {
      if (my !== seq) return;
      flash = note;
      var what = { '전체': '교회 앱 전체와 관리자 계정을 관리합니다. 기도·심방 부탁은 보지 못합니다.', '목양': '기도·심방 부탁을 읽고, 교회 앱 전체를 관리합니다. 관리자 계정은 다루지 않습니다.', '기관': '맡은 기관의 소개, 공지, 게시판, 점수판을 관리합니다.' };
      var picks = function (name, a) { return ['전체', '목양', '기관'].map(function (r) { return '<label><input type="radio" name="' + name + '" value="' + r + '"' + ((a ? a.role : '기관') === r ? ' checked' : '') + '>' + ROLE[r] + '</label>'; }).join(''); };
      var orgs = function (id, a) { return '<div class="field" data-org' + ((a ? a.role : '기관') === '기관' ? '' : ' hidden') + '><label for="' + id + '">맡을 기관</label><select id="' + id + '" name="org">' + S.orgs.map(function (o) { return '<option value="' + esc(o.id) + '"' + (a && a.org === o.id ? ' selected' : '') + '>' + esc(o.name) + '</option>'; }).join('') + '</select></div>'; };
      var row = function (a, i) {
        var me = boss && a.id === S.me.id;
        return '<li class="item"><div><strong>' + esc(a.name) + '</strong>' + (me ? ' (나)' : '') + '<br><span class="tag">' + esc(a.role === '기관' ? (a.orgName || '기관') + ' 관리자' : ROLE[a.role]) + '</span>' + (a.on ? '' : ' <span class="tag">권한 회수됨</span>') +
          (boss ? '<br><small class="meta">' + esc(['아이디 ' + a.id, a.last ? '마지막 로그인 ' + a.last : ''].filter(Boolean).join(', ')) + '</small>' : '') + '</div>' +
          (!boss || me ? '' : '<details class="stack" data-a="' + i + '"><summary>권한 관리</summary><form class="stack" data-role="' + esc(a.id) + '"><fieldset class="field"><legend>권한 바꾸기</legend><div class="radios">' + picks('r' + i, a) + '</div></fieldset>' + orgs('o' + i, a) + '<button class="btn" type="submit">이 권한으로 바꾸기</button></form>' +
            '<div class="two"><button class="btn line" type="button" data-reset="' + esc(a.id) + '">비밀번호 재설정</button><button class="btn ' + (a.on ? 'danger' : 'line') + '" type="button" data-on="' + (a.on ? '' : '1') + '" data-who="' + esc(a.id) + '" data-name="' + esc(a.name) + '">' + (a.on ? '권한 회수' : '권한 다시 주기') + '</button></div></details>') + '</li>';
      };
      show(title, '<div id="newcode"></div>' + ['전체', '목양', '기관'].map(function (r) {
        var L = d.rows.map(function (a, i) { return a.role === r ? row(a, i) : ''; }).filter(Boolean);
        return '<section><h2>' + ROLE[r] + ' ' + L.length + '명</h2><p class="meta">' + what[r] + '</p>' + (L.length ? '<ul class="list">' + L.join('') + '</ul>' : '<p class="empty">아직 없습니다.</p>') + '</section>';
      }).join('') + (boss ? '<section><h2>새 관리자 초대</h2><form class="stack" id="f"><fieldset class="field"><legend>줄 권한</legend><div class="radios">' + picks('role') + '</div></fieldset>' + orgs('org') + '<button class="btn" type="submit">초대 코드 만들기</button></form></section>' : ''), ['#/', '관리자 처음으로']);
      if (!boss) return;
      var bad = function (e) { if (!S.token) login(); err(e); window.scrollTo(0, 0); };
      app.querySelectorAll('form').forEach(function (f) { f.addEventListener('change', function (e) { if (e.target.type === 'radio') f.querySelector('[data-org]').hidden = e.target.value !== '기관'; }); });
      submit(function (v) { return api('invite', { role: v.role, org: v.org }).then(code); });
      app.querySelectorAll('form[data-role]').forEach(function (f) { f.addEventListener('submit', function (e) {
        e.preventDefault();
        var b = f.querySelector('[type=submit]'), r = f.querySelector('input:checked').value; b.disabled = true;
        api('adminRole', { id: f.dataset.role, role: r, org: f.querySelector('select').value }).then(function () { flash = '권한을 바꾸었습니다.'; admins(); window.scrollTo(0, 0); }).catch(function (x) { b.disabled = false; bad(x); });
      }); });
      app.querySelectorAll('[data-reset]').forEach(function (b) { b.onclick = function () { b.disabled = true; api('invite', { reset: b.dataset.reset }).then(code).catch(bad).then(function () { b.disabled = false; }); }; });
      app.querySelectorAll('[data-who]').forEach(function (b) { b.onclick = function () {
        var on = !!b.dataset.on; if (!on && !window.confirm(b.dataset.name + '님의 권한을 회수할까요? 바로 로그인할 수 없게 됩니다. 나중에 다시 드릴 수 있습니다.')) return;
        b.disabled = true; api('adminState', { id: b.dataset.who, on: on }).then(function () { flash = on ? '권한을 다시 드렸습니다.' : '권한을 회수했습니다.'; admins(); window.scrollTo(0, 0); }).catch(function (e) { b.disabled = false; bad(e); });
      }; });
    }).catch(function (e) { if (my === seq) { if (!S.token) login(); err(e); } });
  }
  function code(d) {
    $('#newcode').innerHTML = '<div class="card stack" role="status"><p>초대 코드</p><p class="code">' + esc(d.code) + "</p><p class=\"meta\">받을 분께만 직접 전해 주세요. 24시간 안에 한 번만 쓸 수 있습니다. 로그인 화면의 '초대 코드로 시작하기'에 넣으면 됩니다.</p></div>";
    $('#newcode').scrollIntoView({ block: 'center' });
  }
  /* 게시판 글 보기: 비밀글도 열리고, 답글을 달고, 숨기거나 지워요 */
  function view(id) {
    var fromSecret = only;
    var my = ++seq, note = flash; flash = '';
    var care = false, back = fromSecret ? ['#/secret', '비밀글 목록으로'] : ['#/list/' + encodeURIComponent('게시글'), '게시판 글 목록으로'];
    show('게시판 글', '<p class="empty">불러오고 있습니다.</p>', back);
    api('postView', { id: id }).then(function (d) {
      if (my !== seq) return;
      var p = d.row, pics = ''; care = S.me.role === '목양' && p.secret && !p.staff;
      for (var i = 0; i < p.pics; i++) pics += '<div data-shot="' + i + '"><p class="meta">사진을 불러오고 있습니다.</p></div>';
      flash = note;
      show(p.title, '<p class="meta">' + esc([p.secret ? '비밀글' : '일반글', care ? (p.checked ? '확인함' : '미확인') : '', p.on ? '' : '숨긴 글', p.orgName, p.name, p.at].filter(Boolean).join(', ')) + '</p><div class="card"><p class="body">' + esc(p.body) + '</p>' + pics + '</div>' +
        (care ? '<button class="btn ' + (p.checked ? 'line' : '') + '" type="button" id="seen">' + (p.checked ? '미확인으로 되돌리기' : '확인함으로 표시') + '</button>' : '') + ('<div class="two"><a class="btn line" href="#/edit/' + encodeURIComponent('게시글') + '/' + encodeURIComponent(id) + '">고치기</a><button class="btn line" type="button" id="hide">' + (p.on ? '숨기기' : '다시 보이기') + '</button></div><button class="btn danger" type="button" id="kill">이 글 지우기</button>') +
        '<section><h2>댓글 ' + (d.replies.length || '') + '</h2>' + (d.replies.length ? '<ul class="list">' + d.replies.map(function (c) { return '<li class="item"><div><strong>' + esc(c.name) + '</strong> <small class="meta">' + esc(c.at) + '</small><p class="body">' + esc(c.body) + '</p></div>' + '<button class="btn danger" type="button" data-cut="' + esc(c.id) + '">댓글 지우기</button>' + '</li>'; }).join('') + '</ul>' : '<p class="empty">댓글이 없습니다.</p>') + '</section>' +
        '<form class="stack" id="f" novalidate><div class="field"><label for="body">답글 쓰기</label><textarea id="body" name="body" maxlength="1000"></textarea><small class="meta">' + (p.secret ? '비밀글이라 쓴 분과 관리자, 목회자만 봅니다.' : '누구나 봅니다.') + ' 이름은 ' + (S.me.role === '목양' ? "'목회자'" : "'관리자'") + '로 나옵니다.</small></div><button class="btn" type="submit">답글 올리기</button></form>', back);
      var again = function (m) { return function () { flash = m; view(id); window.scrollTo(0, 0); }; }, bad = function (e) { if (!S.token) login(); err(e); };
      if (care) $('#seen').onclick = function () { mark('게시글', id, !p.checked).then(function () { recount(); again(p.checked ? '미확인으로 되돌렸습니다.' : '확인함으로 표시했습니다.')(); }).catch(bad); };
      $('#hide').onclick = function () { api('state', { tab: '게시글', id: id, on: !p.on }).then(again(p.on ? '숨겼습니다.' : '다시 보이게 했습니다.')).catch(bad); };
      $('#kill').onclick = function () { if (window.confirm('이 글과 댓글, 사진을 모두 지울까요? 지우면 되돌릴 수 없습니다.')) api('remove', { tab: '게시글', id: id }).then(function () { flash = '지웠습니다.'; go(back[0]); }).catch(bad); };
      app.querySelectorAll('[data-cut]').forEach(function (b) { b.onclick = function () { if (window.confirm('이 댓글을 지울까요? 지우면 되돌릴 수 없습니다.')) api('remove', { tab: '댓글', id: b.dataset.cut }).then(again('댓글을 지웠습니다.')).catch(bad); }; });
      submit(function (v) { return api('staffReply', { id: id, body: v.body }).then(again('답글을 올렸습니다.')); });
      $('#f').addEventListener('input', function () { dirty = true; });
      app.querySelectorAll('[data-shot]').forEach(function (x) { api('postPic', { id: id, n: +x.dataset.shot }).then(function (r) { if (x.isConnected) x.innerHTML = '<img class="photo" alt="글에 붙은 사진" src="data:image/jpeg;base64,' + r.data + '">'; }).catch(function () { x.innerHTML = '<p class="meta">사진을 불러오지 못했습니다.</p>'; }); });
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
    if (p[0] === 'more') return home(true);
    if (p[0] === 'secret' && S.me.role === '목양') return list('게시글', true);
    if (p[0] === 'list') return list(p[1]);
    if (p[0] === 'edit') return edit(p[1], p[2]);
    if (p[0] === 'quick' && Object.prototype.hasOwnProperty.call(QUICK, p[1])) return edit(QUICK[p[1]].tab, '', QUICK[p[1]]);
    if (p[0] === 'pastor' || p[0] === 'org') return go('#/');
    if (p[0] === 'score') return score(p[1]);
    if (p[0] === 'admins') return admins();
    if (p[0] === 'password') return password();
    if (p[0] === 'view') return view(p[1]);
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
