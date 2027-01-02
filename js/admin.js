/* 관리자 화면. 권한은 모두 서버(Apps Script)가 확인해요. 여기서 숨긴 버튼은 편의를 위한 것이에요. */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var NAMES = { '소식': '교회 소식·광고', '주보': '교회 주보', '일정': '교회 일정', '묵상': '한 줄 묵상', '부탁': '기도·심방 부탁', '설교칼럼': '설교·칼럼', '영상': '예배 영상', '소개': '교회 소개', '예배': '예배 시간', '기관': '기관 소개·연결 사이트', '돕는곳': '돕는 교회·기관', '나눔': '이웃사랑·나눔 기사', '기관소식': '기관 공지·온라인 주보', '묵상노트': '성도 묵상 노트', '게시글': '기관 게시판 글', '댓글': '게시판 댓글', '설정': '기본 정보' };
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
    care_only: '목사님만 할 수 있습니다.', boss_only: '관리자 계정은 전체관리자만 관리할 수 있습니다.',
    share_failed: '저장은 되었지만 파일을 공개하지 못했습니다. 다시 저장해 주세요.', unshare_failed: '저장은 되었지만 예전 파일을 비공개로 바꾸지 못했습니다. 구글 드라이브에서 확인해 주세요.'
  };
  var S = { token: get('church_admin'), me: null, forms: {}, worship: [], orgs: [], videos: [] };
  var ROLE = { '전체': '전체관리자', '기관': '기관관리자', '목양': '목사님' };
  /* 유치부, 어린이부, 청소년부는 기관관리자를 '선생님'이라고 불러요 */
  var SCHOOL = { O01: '유치부', O02: '어린이부', O03: '청소년부' };
  function called(name) { return /^(유치부|어린이부|청소년부)$/.test(name || '') ? '선생님' : '관리자'; }
  function teacher() { return !!(S.me && S.me.role === '기관' && S.orgs[0] && called(S.orgs[0].name) === '선생님'); }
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
  function out() { S.token = ''; S.me = null; rows = {}; dirty = false; put('church_admin', ''); put('church_admin_at', ''); S.dept = ''; }
  /* 현황판 안에 띄운 달란트 관리(?in=기관ID). 달란트 말고는 열지 않고, 뒤로 가기 기록도 남기지 않아요 */
  var IN = (/^\?in=([\w-]+)/.exec(location.search) || [])[1] || '';
  var INP = IN === 'CAL' ? 'plan' : /^#\/notes/.test(location.hash) ? 'notes' : 'score', INH = INP === 'plan' ? location.hash : INP === 'notes' ? '#/notes/' + IN : '#/score/' + IN + '/give';
  if (IN) document.documentElement.classList.add('inbox');
  function go(h) { dirty = false; if (IN && h === '#/') h = INH; if (location.hash === h) render(); else if (IN) location.replace(h); else location.hash = h; }
  if (IN) app.addEventListener('click', function (e) { var a = e.target.closest('a[href^="#/"]'); if (a) { e.preventDefault(); go(a.getAttribute('href')); } });

  /* 앱에서 보던 화면과 관리 화면을 바로 오가요. 보던 자리는 이 창에서만 기억해요 (앱 쪽은 app.js의 hop) */
  function mem(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } }
  var FROM = IN ? {} : mem('church_from'), prev = document.getElementById('prev');
  S.dept = IN ? '' : (mem('church_admin_at').org || '');
  if (prev && /^#\//.test(FROM.h || '')) {
    prev.hidden = false; prev.href = './' + FROM.h; prev.setAttribute('aria-label', '이전 화면' + (FROM.name ? ', ' + FROM.name : '') + '으로 돌아가기');
    prev.addEventListener('click', function () { put('church_back', '1'); });
  }
  /** 전체관리자와 목사님이 한 기관의 일을 보는 동안, 목록과 새 글도 그 기관 것으로 맞춰요 */
  function dept() { return S.me && S.me.role !== '기관' ? S.orgs.filter(function (o) { return o.id === S.dept; })[0] : null; }
  function noteAt() {
    if (!S.me || IN && IN !== 'CAL') return;
    if (IN) { if (S.me.role === '기관' || mem('church_admin_at').all) return; return put('church_admin_at', JSON.stringify({ h: '', org: '', all: true, who: S.me.role === '목양' ? '목사님' : '관리자' })); }
    var o = S.me.role === '기관' ? S.orgs[0] : dept();
    put('church_admin_at', JSON.stringify({ h: /^#\/(edit|quick|password)/.test(location.hash) ? '' : location.hash, org: o ? o.id : '', all: S.me.role !== '기관', who: S.me.role === '목양' ? '목사님' : called(S.me.role === '기관' && o ? o.name : '') }));
  }
  function page(title, html, back) {
    var f = flash; flash = '';
    return '<div class="wrap page"><h1>' + esc(title) + '</h1>' + (f ? '<p class="done" role="status">' + esc(f) + '</p>' : '') +
      '<div id="err" role="alert"></div>' + html + (back && !(IN && S.me) ? '<a class="btn line" href="' + back[0] + '">' + esc(back[1]) + '</a>' : '') + (IN && S.me ? '<button type="button" class="btn line" id="swap">로그아웃 (' + esc(S.me.title) + ')</button>' : '') + '</div>';
  }
  function show(title, html, back) {
    var who = document.querySelector('.top .brand strong'), t = teacher() || (!S.me && /^#\/org\/O0[123]$/.test(location.hash)); if (who) who.textContent = t ? '선생님' : '관리자';
    if (t && back && back[1] === '관리자 처음으로') back = [back[0], '처음으로'];
    var side = S.me && S.me.role !== '기관' && !IN, orgs = side && orgSide();
    if (back && back[0] === '#/' && orgs) back = dept() ? ['#/org/' + encodeURIComponent(S.dept), dept().name + ' 관리로'] : ['#/orgs', '기관 고르기로'];
    document.body.classList.toggle('orgside', !!orgs);
    app.innerHTML = (side ? '<nav class="sides wrap" aria-label="관리 메뉴"><a href="#/"' + (orgs ? '' : ' aria-current="true"') + '>교회 전체</a><a href="#/orgs"' + (orgs ? ' aria-current="true"' : '') + '>기관별</a></nav>' : '') + page(title, html, back); if ($('#swap')) $('#swap').onclick = bye; document.title = title + ' - 창녕중앙교회 관리자'; }
  /** 지금 화면이 한 기관의 일인지(기관별), 교회 전체의 일인지 */
  function orgSide() {
    var p = location.hash.slice(2).split('/').map(decodeURIComponent), f = S.forms[p[1]];
    return p[0] === 'org' || p[0] === 'orgs' || p[0] === 'paper' || p[0] === 'score' || p[0] === 'view' && !only || p[0] === 'notes' && p[1] !== 'CH' || (p[0] === 'list' || p[0] === 'edit') && (p[1] === '기관' || !!f && !!f.board);
  }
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
    if (IN) {
      show((IN === 'CH' || IN === 'CAL' ? '목사님이나 전체관리자' : SCHOOL[IN] ? SCHOOL[IN] + ' 선생님' : '기관관리자') + (SCHOOL[IN] ? '으로' : '로') + ' 로그인해 주세요', '<p>' + (INP === 'plan' ? '달력의 일정은' : INP === 'notes' ? '제출한 묵상 노트는' : '달란트는') + ' ' + (IN === 'CH' || IN === 'CAL' ? '목사님과 전체관리자가 ' : (SCHOOL[IN] ? SCHOOL[IN] + ' 선생님' : '이 기관의 관리자') + (SCHOOL[IN] ? '과' : '와') + ' 목사님, 전체관리자가 ') + (INP === 'notes' ? '봅니다' : '관리합니다') + '.</p><form class="stack" id="f">' + input('id', '아이디', 'text', 'autocomplete="username" autocapitalize="none" required') + input('pw', '비밀번호', 'password', 'autocomplete="current-password" required') + '<button class="btn" type="submit">로그인</button></form><a class="btn line" href="#/join">초대 코드로 시작하기</a>');
      return submit(function (v) { return api('login', { id: v.id, pw: v.pw }).then(function (d) { enter(d); go('#/'); }); });
    }
    var at = location.hash === '#/pastor' ? 'pastor' : /^#\/(org|paper)(\/|$)/.test(location.hash) ? 'org' : '', oid = at === 'org' ? decodeURIComponent(location.hash.split('/')[2] || '') : '', part = SCHOOL[oid], other = oid && !part && FROM.org === oid ? FROM.name : '';
    show({ pastor: (SCHOOL[FROM.org] ? '목사님' : '목회자') + ' 로그인', org: part ? part + ' 선생님 로그인' : (other ? other + ' 관리자' : '기관관리자') + ' 로그인', '': '전체관리자 로그인' }[at], '<nav class="doors" aria-label="로그인 고르기">' + [['', part ? '관리자' : '전체관리자'], ['org', part ? '선생님' : '기관관리자'], ['pastor', part || SCHOOL[FROM.org] ? '목사님' : '목회자']].map(function (d) { return '<a class="btn ' + (d[0] === at ? '' : 'line') + '" href="#/' + d[0] + '"' + (d[0] === at ? ' aria-current="page"' : '') + '>' + d[1] + '</a>'; }).join('') + '</nav>' +
      '<p>' + { pastor: '기도·심방 부탁과 비밀글을 읽고, 교회 소식과 일정, 게시판을 관리하실 수 있습니다.', org: part ? part + ' 선생님이 공지, 온라인 주보, 게시판과 달란트를 관리하는 곳입니다.' : '맡은 기관의 공지, 온라인 주보, 게시판과 달란트 점수판을 관리합니다. 유치부, 어린이부, 청소년부 선생님도 여기에서 로그인합니다.', '': '교회 앱의 모든 내용과 관리자를 관리합니다.' }[at] + '</p>' + '<form class="stack" id="f">' + input('id', '아이디', 'text', 'autocomplete="username" autocapitalize="none" required') +
      input('pw', '비밀번호', 'password', 'autocomplete="current-password" required') + '<button class="btn" type="submit">로그인</button></form>' +
      '<a class="btn line" href="#/join">초대 코드로 시작하기</a><p class="meta">처음이시거나 비밀번호를 잊으셨으면 전체관리자에게 초대 코드를 받아 주세요.</p>');
    submit(function (v) { return api('login', { id: v.id, pw: v.pw }).then(function (d) { enter(d); go(oid ? (/^#\/paper/.test(location.hash) ? '#/paper/' : '#/org/') + encodeURIComponent(oid) : '#/'); }); });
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
      return api('join', { code: v.code, name: v.name, id: v.id, pw: v.pw }).then(function (d) { enter(d); flash = S.me.title + ', 환영합니다. 등록되었습니다.'; go('#/'); });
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
    show('무엇을 하시겠어요?', '<p>' + esc(S.me.title) + ', 환영합니다.</p>' + toOrg() +
      '<section><h2>기도·심방 부탁</h2><p>' + (S.fresh ? '<strong>아직 확인하지 않은 부탁이 ' + S.fresh + '건 있습니다.</strong>' : '새로 온 부탁이 없습니다.') + '</p>' + a(L('부탁'), '부탁 읽기' + (S.fresh ? ' (' + S.fresh + ')' : '')) + '</section>' +
      '<section><h2>게시판 비밀글</h2><p>' + (S.secrets ? '<strong>아직 확인하지 않은 비밀글이 ' + S.secrets + '건 있습니다.</strong>' : '새로 온 비밀글이 없습니다.') + '</p>' + a('#/secret', '비밀글 읽기' + (S.secrets ? ' (' + S.secrets + ')' : '')) + '</section>' +
      '<section><h2>알림</h2><div id="bell"></div></section>' +
      '<section><h2>목사님 일정</h2>' + a('./#/calendar', '달력에서 날짜 눌러 올리기') + a('#/quick/plan', '바로 올리기', 'line') + a(L('일정'), '올린 일정 보기·고치기', 'line') + '</section>' +
      '<section><h2>교회 소식</h2>' + a('#/quick/urgent', '긴급 공지 올리기', 'danger') + a('#/edit/' + encodeURIComponent('소식'), '소식·광고 올리기') + a(L('소식'), '올린 소식 보기·고치기', 'line') + '</section>' +
      '<section><h2>성도 묵상 노트</h2>' + a('#/edit/' + encodeURIComponent('묵상노트'), '새 묵상 노트 올리기') + a('#/notes/CH', '제출한 노트 보기', 'line') + a(L('묵상노트'), '올린 노트 보기·고치기', 'line') + '</section>' +
      '<div class="stack">' + a('#/more', '교회 전체 메뉴 모두 보기', 'line') + '</div>');
    drawBell('');
    if (belled() && !bellOk) { bellOk = true; careBell(true).catch(function () {}); } // 서버 목록에서 빠졌으면 다시 넣어요
  }
  function orgHome(id) {
    var boss = S.me.role !== '기관'; if (boss) S.dept = id;
    var o = (boss ? dept() : S.orgs[0]) || { name: '기관' }, a = function (h, t, cls) { return '<a class="btn ' + (cls || '') + '" href="' + h + '">' + t + '</a>'; }, L = function (t, k) { return '#/' + (k || 'list') + '/' + encodeURIComponent(t); };
    show(o.name + ' 관리', '<p>' + esc(S.me.title) + ', 환영합니다.</p>' +
      (o.score ? '<section><h2>' + esc(o.name) + ' 달란트 점수판</h2>' + a('#/score/' + encodeURIComponent(o.id), '달란트 주기') + a('#/score/' + encodeURIComponent(o.id) + '/log', '부여 일지', 'line') + a('#/score/' + encodeURIComponent(o.id) + '/sum', '집계 보기', 'line') + a('./#/community/' + encodeURIComponent(o.id) + '/talent', '누구나 보는 현황판', 'line') + '</section>' : '') +
      (o.note ? '<section><h2>' + esc(o.name) + ' 묵상 노트</h2>' + a('#/notes/' + encodeURIComponent(o.id), '제출한 노트 보기') + '</section>' : '') +
      '<section><h2>' + esc(o.name) + ' ' + news(o) + '</h2>' + (paper(o) ? a('#/paper/' + encodeURIComponent(o.id), '주보 사진으로 한 번에 올리기') + '<p class="meta">사진만 고르면 온라인 주보, 공지, 묵상 노트, 예배위원으로 나눠 줍니다.</p>' : '') + a(L('기관소식', 'edit'), paper(o) ? '하나씩 직접 쓰기' : '새로 올리기', paper(o) ? 'line' : '') + a(L('기관소식'), '올린 글 보기·고치기', 'line') + '</section>' +
      '<section><h2>' + esc(o.name) + ' 게시판</h2>' + a(L('게시글'), '게시판 글 관리', 'line') + a(L('댓글'), '댓글 관리', 'line') + '</section>' +
      '<section><h2>' + esc(o.name) + ' 화면</h2>' + (o.id ? a(L('기관', 'edit') + '/' + encodeURIComponent(o.id), '소개, 연결 사이트, 점수판 그림 고치기', 'line') + a('./#/community/' + encodeURIComponent(o.id), '앱에서 보기', 'line') : '') + '</section>' +
      '<div class="stack">' + (boss ? '<a class="btn line" href="#/orgs">다른 기관 고르기</a>' : '<a class="btn line" href="#/password">비밀번호 바꾸기</a>') + '<button class="btn line" type="button" id="bye">로그아웃</button></div>');
    $('#bye').onclick = bye;
  }
  /** 앱에서 기관 화면을 보다가 왔으면 그 기관으로 바로 들어가는 단추를 맨 위에 둬요 */
  function toOrg() { var o = S.orgs.filter(function (x) { return x.id === FROM.org; })[0]; return o ? '<a class="btn" href="#/org/' + encodeURIComponent(o.id) + '">' + esc(o.name) + ' 관리</a>' : ''; }
  function bye() { var t = S.token; api('logout', { token: t }).catch(function () {}); out(); flash = '로그아웃했습니다.'; go('#/'); }

  /* 묵상 노트 제출: 날짜별, 학생별로 봐요 */
  function notes(org, tab) {
    var my = ++seq, all = org === 'CH', o = all ? (S.me.role === '기관' ? null : { id: 'CH', name: '성도' }) : S.orgs.filter(function (x) { return x.id === org; })[0], D = null, pick = '', who = '';
    if (!o && IN) return show('묵상 노트', '<p class="card">' + esc(S.me.title) + (/님$/.test(S.me.title) ? '은' : '는') + (all ? ' 성도님들의' : ' 이 기관의') + ' 묵상 노트를 볼 수 없습니다. ' + (all ? '목사님이나 전체관리자' : SCHOOL[IN] ? SCHOOL[IN] + ' 선생님' : '이 기관의 관리자') + ' 아이디로 다시 로그인해 주세요.</p>');
    if (!o) return go('#/');
    tab = tab === 'who' ? 'who' : 'day';
    var url = '#/notes/' + encodeURIComponent(org) + '/';
    show(o.name + ' 묵상 노트', '<nav class="tgtabs two2" aria-label="보는 방법"><a href="' + url + 'day"' + (tab === 'day' ? ' aria-current="page"' : '') + '>날짜별로 보기</a><a href="' + url + 'who"' + (tab === 'who' ? ' aria-current="page"' : '') + '>' + (all ? '이름별로' : '학생별로') + ' 보기</a></nav><div id="nt" class="tg"><p class="empty">불러오고 있습니다.</p></div>', ['#/', '관리자 처음으로']);
    var bad = function (e) { if (my !== seq) return; if (!S.token) login(); err(e); };
    function md(d) { d = d.split('-'); return +d[1] + '월 ' + +d[2] + '일'; }
    function at(t) { var c = t.slice(11).split(':'), h = +c[0]; return md(t.slice(0, 10)) + ' ' + (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + c[1]; }
    /** 묵상 노트 글에 학생이 적은 답을 끼워 보여 줘요 */
    function filled(n, a) {
      var k = 0, no = '<span class="none">안 적음</span>';
      return '<div class="nview">' + n.body.split('\n').map(function (l) {
        if (!l.trim()) return '';
        if (/^\[\s*적기\s*\]$/.test(l.trim())) { k++; return '<blockquote>' + (a[k] ? esc(a[k]) : no) + '</blockquote>'; }
        var t = esc(l).replace(/\[\s*\]/g, function () { k++; return a[k] ? '<mark>' + esc(a[k]) + '</mark>' : no; });
        return /^\d+\.\s/.test(l) ? '<h4>' + t + '</h4>' : '<p>' + t + '</p>';
      }).join('') + '</div>';
    }
    function item(r, n, label) {
      return '<details class="nsub" data-q="' + esc(r.id) + '"><summary><span><strong>' + esc(label) + '</strong><small>' + esc(at(r.at)) + ' 제출</small></span><span class="tag' + (r.seen ? '' : ' new') + '">' + (r.seen ? '확인함' : '새 제출') + '</span></summary>' + filled(n, r.a) +
        '<div class="two"><button type="button" class="btn ' + (r.seen ? 'line' : '') + '" data-seen>' + (r.seen ? '미확인으로' : '확인함으로') + '</button><button type="button" class="btn danger" data-drop>지우기</button></div></details>';
    }
    function draw(open) {
      var box = document.getElementById('nt'), h = '';
      var tail = all && D.link !== null ? '<section class="card stack nlink"><h2>문제 가져오기</h2><p>' + (D.link ? '지금은 <strong>청소년부 주보의 묵상 노트 문제</strong>를 함께 보여 줍니다. 답은 따로 모으므로 청소년부 답과 섞이지 않습니다. 같은 날짜에 새 노트를 올리면 새 노트만 보입니다.' : '지금은 <strong>따로 올린 노트만</strong> 보여 줍니다.') + '</p>' + (IN ? '' : '<a class="btn" href="#/edit/' + encodeURIComponent('묵상노트') + '">성도용 노트 새로 올리기</a>') + '<button type="button" class="btn line" data-link="' + (D.link ? '' : '1') + '">' + (D.link ? '청소년부 문제 그만 가져오기' : '청소년부 문제 가져오기') + '</button></section>' : '';
      if (!D.notes.length) { box.innerHTML = '<p class="empty">올린 묵상 노트가 없습니다.</p>' + tail; return; }
      if (tab === 'day') {
        var n = D.notes.filter(function (x) { return x.id === pick; })[0] || D.notes[0], L = D.rows.filter(function (r) { return r.note === n.id; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'ko'); }), got = {};
        pick = n.id; L.forEach(function (r) { got[r.name] = 1; });
        var miss = D.names.filter(function (x) { return !got[x] && !L.some(function (r) { return r.name.length > x.length && r.name.slice(-x.length) === x; }); });
        h = '<div class="field"><label for="nd">날짜</label><select id="nd">' + D.notes.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === pick ? ' selected' : '') + '>' + md(x.date) + ' ' + esc(x.title) + ' (' + D.rows.filter(function (r) { return r.note === x.id; }).length + '명)</option>'; }).join('') + '</select></div>' +
          '<p class="meta">' + L.length + '명이 제출했습니다. 이름을 누르면 답이 펼쳐집니다.</p>' + (L.length ? '<div class="nlist">' + L.map(function (r) { return item(r, n, r.name); }).join('') + '</div>' : '<p class="empty">아직 제출한 사람이 없습니다.</p>') +
          (miss.length && D.names.length ? '<section><h2>아직 안 낸 친구</h2><p class="card">' + esc(miss.join(', ')) + '</p><p class="meta">달란트 명단과 견주어 본 것입니다.</p></section>' : '');
      } else {
        var names = {}; D.rows.forEach(function (r) { names[r.name] = (names[r.name] || 0) + 1; });
        var K = Object.keys(names).sort(function (a, b) { return a.localeCompare(b, 'ko'); }); if (K.indexOf(who) < 0) who = K[0] || '';
        h = K.length ? '<div class="tgchips" role="group" aria-label="이름">' + K.map(function (x) { return '<button type="button" data-who="' + esc(x) + '" aria-pressed="' + (x === who) + '">' + esc(x) + ' ' + names[x] + '</button>'; }).join('') + '</div><div class="nlist">' + D.notes.map(function (n) { return D.rows.filter(function (r) { return r.note === n.id && r.name === who; }).map(function (r) { return item(r, n, md(n.date) + ' ' + n.title); }).join(''); }).join('') + '</div>' : '<p class="empty">아직 제출한 사람이 없습니다.</p>';
      }
      box.innerHTML = h + tail;
      if (open) { var d = box.querySelector('[data-q="' + open + '"]'); if (d) d.open = true; }
      if ($('#nd')) $('#nd').onchange = function () { pick = this.value; draw(); };
    }
    app.onclick = function (e) {
      if (my !== seq) return;
      var b = e.target.closest('#nt button'); if (!b) return;
      if (b.dataset.who) { who = b.dataset.who; return draw(); }
      if ('link' in b.dataset) { b.disabled = true; return api('noteLink', { on: !!b.dataset.link }).then(function () { return api('noteList', { org: org }); }).then(function (d) { if (my !== seq) return; D = d; draw(); }).catch(function (x) { b.disabled = false; bad(x); }); }
      var id = b.closest('[data-q]').dataset.q, r = D.rows.filter(function (x) { return x.id === id; })[0], y = window.scrollY;
      if ('drop' in b.dataset && !window.confirm(r.name + '님이 낸 노트를 지울까요? 지우면 되돌릴 수 없습니다.')) return;
      b.disabled = true;
      api('noteMark', 'drop' in b.dataset ? { org: org, id: id, drop: true } : { org: org, id: id, on: !r.seen }).then(function () {
        if (my !== seq) return;
        if ('drop' in b.dataset) D.rows = D.rows.filter(function (x) { return x !== r; }); else r.seen = !r.seen;
        draw(id); window.scrollTo(0, y);
      }).catch(function (x) { b.disabled = false; bad(x); });
    };
    api('noteList', { org: org }).then(function (d) { if (my !== seq) return; D = d; draw(); }).catch(bad);
  }

  /* 달란트: 주기, 부여 일지, 집계, 명단. 준 것은 모두 서버의 '달란트기록'에 남아요 */
  function score(org, tab) {
    var my = ++seq, o = S.orgs.filter(function (x) { return x.id === org; })[0];
    if (!o && IN) return show('달란트 관리', '<p class="card">' + esc(S.me.title) + (/님$/.test(S.me.title) ? '은' : '는') + ' 이 기관의 달란트를 관리할 수 없습니다. ' + (SCHOOL[IN] ? SCHOOL[IN] + ' 선생님' : '이 기관의 관리자') + ' 아이디로 다시 로그인해 주세요.</p>');
    if (!o) return go('#/');
    var TABS = [['give', '달란트 주기'], ['log', '부여 일지'], ['sum', '집계'], ['names', '명단']], D = null, busyNow = false, tool = '';
    tab = TABS.some(function (t) { return t[0] === tab; }) ? tab : 'give';
    var pick = 0, own = { item: '', n: '' }, on = {}, day = '', last = null, F = { by: '', who: '', item: '' }, month = '', span = 'month';
    var url = function (t) { return '#/score/' + encodeURIComponent(org) + '/' + t; };
    show(o.name + ' 달란트', '<nav class="tgtabs" aria-label="달란트 메뉴">' + TABS.map(function (t) { return '<a href="' + url(t[0]) + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[1] + '</a>'; }).join('') + '</nav><div id="tg" class="tg"><p class="empty">불러오고 있습니다.</p></div>', ['#/', '관리자 처음으로']);
    var ask = function (b) { return api('score', Object.assign({ org: org }, b)); }, box = function () { return document.getElementById('tg'); };
    var bad = function (e) { if (my !== seq) return; if (!S.token) login(); err(e); };
    function today() { return D.today; } // 휴대폰 시계가 틀려도 되게 서버의 날짜를 써요
    function md(d) { d = d.split('-'); return +d[1] + '월 ' + +d[2] + '일'; }
    function wk(d) { return '일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()]; }
    function hm(at) { var t = at.slice(11).split(':'), h = +t[0]; return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + t[1]; }
    function sign(n) { return (n > 0 ? '+' : '') + n; }
    function icon(n) { return 'img/talent/rule' + (/출석|주보/.test(n) ? 1 : /퀴즈/.test(n) ? 2 : /M\.?O\.?M|오늘의/i.test(n) ? 3 : /새 ?친구|전도/.test(n) ? 4 : 5) + '.webp?v=2'; }
    function still() { return window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches; }
    function load(m) { return ask({ op: 'log', month: m || '' }).then(function (d) { if (my !== seq) return; D = d; month = d.month; day = day || d.today; }); }
    function items() { return (D.rules || []).filter(function (r) { return r.n; }); }
    function chosen() { var r = items()[pick]; return r ? { item: r.name, n: r.n } : { item: own.item.trim(), n: Math.round(+own.n) || 0 }; }
    function picked() { return D.rows.filter(function (r) { return on[r.id]; }); }
    function fix(d) { D.rows = d.rows; }

    /* ---- 주기 ---- */
    function lineOf(x, undo) {
      return '<li' + (x.off ? ' class="off"' : '') + ' data-l="' + esc(x.id) + '"><img alt="" src="' + icon(x.item) + '"><span class="t"><strong>' + esc(x.name) + '</strong> <span>' + esc(x.item) + '</span><small>' + esc(x.by) + ', ' + (x.at.slice(0, 10) === x.day ? '' : md(x.at.slice(0, 10)) + ' ') + hm(x.at) + (x.at.slice(0, 10) === x.day ? '' : '에 적음') + (x.off ? ' · ' + esc(x.off) + ' 님이 취소함' : '') + '</small></span><b class="' + (x.n < 0 ? 'minus' : '') + '">' + sign(x.n) + '</b>' +
        (undo && !x.off ? '<button type="button" class="undo" data-undo="' + esc(x.id) + '" aria-label="' + esc(x.name + ' ' + x.item + ' 취소') + '">취소</button>' : '') + '</li>';
    }
    function give() {
      var R = items(), c = chosen();
      box().innerHTML = '<div class="tghead"><span class="tgby">부여자 <strong>' + esc(S.me.title) + '</strong></span><label class="tgday"><span>준 날</span><input type="date" id="day" value="' + day + '" max="' + today() + '"></label></div>' +
        '<section><h2><i>1</i>무엇으로 줄까요?</h2><div class="tgitems">' + R.map(function (r, k) { return '<button type="button" data-item="' + k + '" aria-pressed="' + (pick === k) + '"><img alt="" src="' + icon(r.name) + '"><strong>' + esc(r.name) + '</strong><em>★ ' + r.n + '</em></button>'; }).join('') +
        '<button type="button" data-item="' + R.length + '" aria-pressed="' + (pick >= R.length) + '"><img alt="" src="img/talent/rule5.webp?v=2"><strong>직접 적기</strong><em>★ ?</em></button></div>' +
        (pick >= R.length ? '<div class="tgown"><div class="field"><label for="oi">이름</label><input id="oi" maxlength="30" placeholder="예: 성경 암송" value="' + esc(own.item) + '"></div><div class="field"><label for="on">달란트</label><input id="on" type="number" inputmode="numeric" min="-999" max="999" value="' + esc(own.n) + '"></div></div><p class="meta">숫자 앞에 -를 붙이면 뺍니다.</p>' : '') + '</section>' +
        '<section><h2><i>2</i>누구에게 줄까요?</h2>' + (D.rows.length ? '<div class="tgall"><button type="button" class="btn line" data-every="1">모두 고르기</button><button type="button" class="btn line" data-every="">다시 고르기</button></div><div class="tgkids">' + D.rows.map(function (r) {
          return '<button type="button" data-kid="' + esc(r.id) + '" aria-pressed="' + !!on[r.id] + '"><span class="ck" aria-hidden="true"></span><strong>' + esc(r.name) + '</strong><b>★ <output>' + r.n + '</output></b></button>';
        }).join('') + '</div>' : '<p class="empty">아직 이름이 없습니다.</p><a class="btn" href="' + url('names') + '">이름 넣기</a>') + '</section>' +
        '<section><h2>방금 준 달란트</h2><div id="recent"></div><a class="btn line" href="' + url('log') + '">부여 일지 모두 보기</a></section>' +
        (D.rows.length ? '<div class="tgbar"><p id="done" role="status"></p><button type="button" class="btn" id="go"></button></div>' : '');
      recent(); bar();
      box().querySelector('#day').onchange = function () { if (this.value && this.value <= today()) day = this.value; else this.value = day; bar(); };
      ['oi', 'on'].forEach(function (k) { var e = document.getElementById(k); if (e) e.oninput = function () { own[k === 'oi' ? 'item' : 'n'] = e.value; bar(); }; });
      if ($('#go')) $('#go').onclick = send;
    }
    function recent() { var e = document.getElementById('recent'), L = D.log.filter(function (x) { return !x.off; }).slice(0, 5); if (e) e.innerHTML = L.length ? '<ul class="tglog">' + L.map(function (x) { return lineOf(x); }).join('') + '</ul>' : '<p class="empty">이번 달에 준 달란트가 아직 없습니다.</p>'; }
    function bar() {
      var g = $('#go'), c = chosen(), n = picked().length; if (!g) return;
      g.disabled = busyNow || !n || !c.item || !c.n;
      g.textContent = busyNow ? '주고 있습니다.' : !c.item || !c.n ? '무엇으로 줄지 적어 주세요' : !n ? '받을 사람을 골라 주세요' : (n === 1 ? picked()[0].name : n + '명') + '에게 ' + c.item + ' ' + sign(c.n) + (day === today() ? '' : ' (' + md(day) + ')') + (c.n > 0 ? ' 주기' : ' 하기');
    }
    /** 별이 단추에서 아이들 이름표로 날아가요 */
    function fly(ids, n) {
      var from = $('#go').getBoundingClientRect();
      ids.forEach(function (id, k) {
        var kid = box().querySelector('[data-kid="' + id + '"]'); if (!kid) return;
        var land = function () {
          if (!kid.isConnected) return;
          var out = kid.querySelector('output'), r = D.rows.filter(function (x) { return x.id === id; })[0], tip = document.createElement('span');
          if (r) out.textContent = r.n; tip.className = 'pop'; tip.textContent = sign(n); kid.appendChild(tip); kid.classList.add('got');
          setTimeout(function () { tip.remove(); kid.classList.remove('got'); }, 1700);
        };
        var to = kid.getBoundingClientRect();
        if (still() || !kid.animate || to.bottom < 0 || to.top > innerHeight) return setTimeout(land, k * 60);
        var s = document.createElement('img'); s.src = 'img/talent/star.webp'; s.alt = ''; s.className = 'flystar'; document.body.appendChild(s);
        var x0 = from.left + from.width / 2 - 24, y0 = from.top, x1 = to.left + to.width / 2 - 24, y1 = to.top + to.height / 2 - 24;
        s.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.4) rotate(0)', opacity: 0 }, { transform: 'translate(' + (x0 + x1) / 2 + 'px,' + (Math.min(y0, y1) - 60) + 'px) scale(1.5) rotate(200deg)', opacity: 1, offset: .55 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.8) rotate(360deg)', opacity: 1 }], { duration: 750, delay: k * 90, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' }).onfinish = function () { s.remove(); land(); };
      });
    }
    function send() {
      var c = chosen(), who = picked().map(function (r) { return r.id; }), names = picked().map(function (r) { return r.name; });
      if (busyNow || !who.length || !c.item || !c.n) return;
      busyNow = true; bar(); $('#err').innerHTML = '';
      ask({ op: 'give', ids: who, item: c.item, n: c.n, day: day === today() ? '' : day }).then(function (d) {
        busyNow = false; if (my !== seq) return;
        fix(d); on = {}; last = d.ids;
        box().querySelectorAll('[data-kid]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        bar(); fly(who, c.n);
        $('#done').innerHTML = '<span>' + esc((names.length > 3 ? names.slice(0, 2).join(', ') + ' 등 ' + names.length + '명' : names.join(', ')) + '에게 ' + c.item + ' ' + sign(c.n)) + '</span>' + (last.length ? '<button type="button" class="undo" data-back>되돌리기</button>' : '');
        return load().then(recent);
      }).catch(function (e) { busyNow = false; if (my !== seq) return; bar(); bad(e); });
    }
    function undo(ids, b) {
      if (b) { b.disabled = true; b.textContent = '취소 중'; }
      return ask({ op: 'undo', ids: ids }).then(function (d) { if (my !== seq) return; fix(d); return load(month); }).then(function () { if (my === seq) draw(); }).catch(function (e) { if (b) { b.disabled = false; b.textContent = '취소'; } bad(e); });
    }

    /* ---- 부여 일지 ---- */
    function monthPick() { return '<div class="field"><label for="mon">달</label><select id="mon">' + D.months.map(function (m) { return '<option value="' + m + '"' + (m === month ? ' selected' : '') + '>' + m.slice(0, 4) + '년 ' + +m.slice(5) + '월</option>'; }).join('') + '</select></div>'; }
    function uniq(k) { var h = {}; return D.log.map(function (x) { return x[k]; }).filter(function (v) { return v && !h[v] && (h[v] = 1); }); }
    function log() {
      var givers = uniq('by'); if (F.by && givers.indexOf(F.by) < 0) F.by = '';
      var L = D.log.filter(function (x) { return (!F.by || x.by === F.by) && (!F.who || x.who === F.who) && (!F.item || x.item === F.item); }).sort(function (a, b) { return a.day < b.day ? 1 : a.day > b.day ? -1 : 0; });
      var names = {}; D.log.forEach(function (x) { names[x.who] = x.name; }); D.rows.forEach(function (r) { names[r.id] = r.name; });
      var sel = function (id, label, list, now) { return '<div class="field"><label for="' + id + '">' + label + '</label><select id="' + id + '"><option value="">전체</option>' + list.map(function (v) { return '<option value="' + esc(v[0]) + '"' + (v[0] === now ? ' selected' : '') + '>' + esc(v[1]) + '</option>'; }).join('') + '</select></div>'; };
      var h = '', at = '', sum = L.reduce(function (a, x) { return a + (x.off ? 0 : x.n); }, 0);
      L.slice(0, 400).forEach(function (x) { if (x.day !== at) { h += (at ? '</ul>' : '') + '<h3 class="tgd">' + md(x.day) + ' (' + wk(x.day) + ')</h3><ul class="tglog">'; at = x.day; } h += lineOf(x, true); });
      box().innerHTML = '<div class="tgchips" role="group" aria-label="부여자">' + [''].concat(givers).map(function (g) { return '<button type="button" data-by="' + esc(g) + '" aria-pressed="' + (F.by === g) + '">' + (g ? esc(g) : '부여자 모두') + '</button>'; }).join('') + '</div>' +
        '<div class="tgsel">' + monthPick() + sel('fw', '받은 사람', Object.keys(names).map(function (k) { return [k, names[k]]; }), F.who) + sel('fi', '항목', uniq('item').map(function (v) { return [v, v]; }), F.item) + '</div>' +
        '<p class="meta">' + L.length + '건, 모두 ' + sum + '달란트</p>' + (h ? h + '</ul>' : '<p class="empty">해당하는 기록이 없습니다.</p>') + '<p class="meta">잘못 준 것은 취소를 누르면 점수가 되돌아가고, 취소한 기록도 남습니다.</p>';
      $('#mon').onchange = function () { reload(this.value); };
      $('#fw').onchange = function () { F.who = this.value; log(); }; $('#fi').onchange = function () { F.item = this.value; log(); };
    }
    function reload(m) { box().style.opacity = '.5'; load(m).then(function () { if (my !== seq) return; box().style.opacity = ''; draw(); }).catch(function (e) { box().style.opacity = ''; bad(e); }); }

    /* ---- 집계 ---- */
    function sumUp() {
      var who = {}, by = {}, src = [];
      if (span === 'all') src = D.all; else D.log.forEach(function (x) { if (!x.off && x.item !== '점수 바로잡기' && x.item !== '새로 시작') src.push({ who: x.who, item: x.item, c: 1, n: x.n }); });
      src.forEach(function (x) { var a = who[x.who] = who[x.who] || { n: 0, i: {} }, b = by[x.item] = by[x.item] || { n: 0, c: 0 }; a.n += x.n; a.i[x.item] = (a.i[x.item] || 0) + x.c; b.n += x.n; b.c += x.c; });
      var rows = D.rows.map(function (r) { var a = who[r.id] || { n: 0, i: {} }; return { name: r.name, now: r.n, n: a.n, i: a.i }; }).sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name, 'ko'); }), max = Math.max.apply(null, [1].concat(rows.map(function (r) { return r.n; })));
      var its = Object.keys(by).sort(function (a, b) { return by[b].n - by[a].n; }), tot = its.reduce(function (a, k) { return a + by[k].n; }, 0);
      box().innerHTML = '<div class="tgchips" role="group" aria-label="기간"><button type="button" data-span="month" aria-pressed="' + (span === 'month') + '">한 달</button><button type="button" data-span="all" aria-pressed="' + (span === 'all') + '">처음부터 모두</button></div>' + (span === 'month' ? monthPick() : '') +
        '<div class="tgtotal"><span>' + (span === 'all' ? '지금까지' : month.slice(0, 4) + '년 ' + +month.slice(5) + '월') + ' 준 달란트</span><strong>★ ' + tot + '</strong></div>' +
        '<section><h2>무엇으로 주었나</h2>' + (its.length ? '<ul class="tgsum">' + its.map(function (k) { return '<li><img alt="" src="' + icon(k) + '"><span>' + esc(k) + '<small>' + by[k].c + '번</small></span><b>★ ' + by[k].n + '</b></li>'; }).join('') + '</ul>' : '<p class="empty">아직 준 달란트가 없습니다.</p>') + '</section>' +
        '<section><h2>누가 얼마나 모았나</h2>' + (rows.length ? '<ol class="tgrank">' + rows.map(function (r) { return '<li><div><strong>' + esc(r.name) + '</strong><b>★ ' + r.n + '</b></div><i style="--w:' + Math.max(0, r.n) / max * 100 + '%"></i><small>' + (Object.keys(r.i).map(function (k) { return esc(k) + ' ' + r.i[k] + '번'; }).join(', ') || '받은 기록 없음') + '</small><small class="now">지금 점수 ' + r.now + '</small></li>'; }).join('') + '</ol>' : '<p class="empty">아직 이름이 없습니다.</p>') + '</section>';
      if ($('#mon')) $('#mon').onchange = function () { reload(this.value); };
    }

    /* ---- 명단 ---- */
    function names() {
      box().innerHTML = '<p class="meta">' + D.rows.length + '명</p>' + (D.rows.length ? '<ul class="list">' + D.rows.map(function (r) {
        return '<li class="sc" data-r="' + esc(r.id) + '"><div class="who"><strong>' + esc(r.name) + '</strong><output>' + r.n + '</output></div>' + (tool === r.id ? '<div class="more"><button type="button" class="btn line" data-set>점수 바로잡기</button><button type="button" class="btn line" data-name>이름 고치기</button><button type="button" class="btn danger" data-off>빼기</button></div>' : '<button type="button" class="btn line" data-tool style="min-height:48px;font-size:.95rem">고치기</button>') + '</li>';
      }).join('') + '</ul>' : '<p class="empty">아직 이름이 없습니다. 아래에 이름을 넣어 주세요.</p>') +
        '<section><h2>이름 넣기</h2><form class="stack" id="f"><div class="field"><label for="names">한 줄에 한 명씩</label><textarea id="names" name="names" maxlength="2400" aria-describedby="nh"></textarea><small class="meta" id="nh">현황판은 인터넷에서 누구나 봅니다. 성을 뺀 이름만(예: 하은)이나 별명을 권합니다.</small></div><button class="btn" type="submit">명단에 넣기</button></form></section>' +
        (D.rows.length ? '<button class="btn danger" type="button" id="zero">새로 시작하기 (모두 0점)</button>' : '');
      submit(function (v) { var n = v.names.split(/[\n,]/).map(function (x) { return x.trim(); }).filter(Boolean); if (!n.length) return Promise.reject({ code: 'need', detail: '이름' }); return ask({ op: 'new', names: n }).then(function (d) { if (my !== seq) return; fix(d); names(); say2(n.length + '명을 넣었습니다.'); }); });
      if ($('#zero')) $('#zero').onclick = function () { if (window.confirm('모든 점수를 0으로 바꿀까요? 부여 일지는 그대로 남습니다.')) edit1({ op: 'zero' }, '모두 0점으로 바꾸었습니다.'); };
    }
    function say2(t) { $('#err').innerHTML = '<p class="done" role="status">' + esc(t) + '</p>'; window.scrollTo(0, 0); }
    function edit1(b, ok) { $('#err').innerHTML = ''; ask(b).then(function (d) { if (my !== seq) return; fix(d); tool = ''; names(); say2(ok); }).catch(bad); }

    function draw() { ({ give: give, log: log, sum: sumUp, names: names })[tab](); }
    app.onclick = function (e) {
      if (my !== seq) return;
      var b = e.target.closest('#tg button'); if (!b) return; var d = b.dataset, y = window.scrollY;
      if (d.item) { pick = +d.item; give(); window.scrollTo(0, y); if (pick >= items().length) $('#oi').focus({ preventScroll: true }); return; }
      if (d.kid) { if (on[d.kid]) delete on[d.kid]; else on[d.kid] = 1; b.setAttribute('aria-pressed', String(!!on[d.kid])); return bar(); }
      if ('every' in d) { on = {}; if (d.every) D.rows.forEach(function (r) { on[r.id] = 1; }); box().querySelectorAll('[data-kid]').forEach(function (k) { k.setAttribute('aria-pressed', String(!!d.every)); }); return bar(); }
      if ('back' in d && last) { undo(last, b); last = null; return; }
      if (d.undo) { var x = D.log.filter(function (z) { return z.id === d.undo; })[0]; if (x && window.confirm(x.name + '의 ' + x.item + ' ' + sign(x.n) + '을(를) 취소할까요?')) undo([d.undo], b); return; }
      if ('by' in d) { F.by = d.by; return log(); }
      if (d.span) { span = d.span; return sumUp(); }
      var li = b.closest('[data-r]'); if (!li) return;
      var id = li.dataset.r, r = D.rows.filter(function (z) { return z.id === id; })[0], v;
      if ('tool' in d) { tool = id; names(); return window.scrollTo(0, y); }
      if ('set' in d) { v = window.prompt(r.name + '의 점수를 적어 주세요.', r.n); if (v === null) return; if (!/^\d{1,5}$/.test(v.trim())) return err({ code: 'bad_value', detail: '점수' }); edit1({ op: 'set', id: id, n: +v }, '점수를 바로잡았습니다. 일지에도 남았습니다.'); }
      if ('name' in d) { v = window.prompt('이름을 고쳐 주세요.', r.name); if (!v || !v.trim()) return; edit1({ op: 'name', id: id, name: v }, '이름을 고쳤습니다.'); }
      if ('off' in d && window.confirm(r.name + '을(를) 명단에서 뺄까요?')) edit1({ op: 'off', id: id }, '명단에서 뺐습니다.');
    };
    load().then(function () { if (my === seq) draw(); }).catch(bad);
    /* 다른 선생님이 준 것도 보이게, 켜 두면 가끔 새로 받아요 */
    (function tick() {
      setTimeout(function () {
        if (my !== seq) return;
        if (document.hidden || busyNow || !D || tab === 'names' || tab === 'sum') return tick();
        var was = D.log[0] && D.log[0].id, m = month;
        ask({ op: 'log', month: tab === 'log' ? m : '' }).then(function (d) {
          if (my !== seq || busyNow || m !== month || (d.log[0] && d.log[0].id) === was) return;
          D = d; if (tab === 'log') { if (!/^(SELECT)$/.test((document.activeElement || {}).tagName)) log(); return; }
          d.rows.forEach(function (r) { var k = box().querySelector('[data-kid="' + r.id + '"] output'); if (k) k.textContent = r.n; }); recent();
        }).catch(function () {}).then(tick);
      }, 12000);
    })();
  }
  function home(more) {
    if (S.me.role === '기관') return orgHome();
    S.dept = '';
    if (S.me.role === '목양' && more !== true) return pastorHome();
    var a = function (h, t, cls) { return '<a class="btn ' + (cls || 'line') + '" href="' + h + '">' + t + '</a>'; };
    var part = function (name, tabs, extra) { var b = tabs.filter(function (t) { return S.forms[t]; }).map(function (t) { return a('#/list/' + encodeURIComponent(t), esc(NAMES[t]) + (t === '부탁' && S.fresh ? ' (새 부탁 ' + S.fresh + ')' : '')); }).join('') + (extra || ''); return b ? '<section><h2>' + name + '</h2><div class="hubg">' + b + '</div></section>' : ''; };
    show('교회 전체 관리', '<p>' + esc(S.me.title) + ', 환영합니다. 온 교회가 함께 보는 내용을 다룹니다.</p>' + toOrg() + (S.waiting ? '<p class="card"><strong>기도·심방 부탁이 ' + S.waiting + '건 와 있습니다.</strong><br>목사님이 아직 등록되지 않아 아무도 읽지 못했습니다. 관리자 리스트·권한 관리에서 목사님을 초대해 주세요.</p>' : '') +
      '<section><h2>바로 올리기</h2><div class="hubg">' + a('#/quick/urgent', '긴급 공지 올리기', 'danger') + a('./#/calendar', '달력에서 일정 올리기', ' ') + a('#/quick/plan', '목사님 일정 올리기') + '</div></section>' +
      part('소식과 주보', ['소식', '주보', '일정']) + part('기도와 심방', ['부탁']) + part('예배와 말씀', ['영상', '설교칼럼', '묵상']) +
      part('성도 묵상 노트', [], a('#/list/' + encodeURIComponent('묵상노트'), '노트 올리기·고치기') + a('#/notes/CH', '제출 확인')) +
      part('교회 안내', ['소개', '예배', '돕는곳', '나눔', '설정']) +
      part('내 계정과 관리자', [], (S.me.role === '전체' ? a('#/admins', '관리자 리스트·권한 관리') : '') + a('#/password', '비밀번호 바꾸기') + '<button class="btn line" type="button" id="bye">로그아웃</button>'));
    $('#bye').onclick = bye;
  }
  /** 기관별 관리의 첫 화면: 기관을 고르면 그 기관 것만 나와요 */
  function orgsHome() {
    S.dept = '';
    var kinds = []; S.orgs.forEach(function (o) { if (kinds.indexOf(o.group || '기관') < 0) kinds.push(o.group || '기관'); });
    show('기관별 관리', '<p>기관을 고르면 그 기관의 공지, 게시판 같은 일만 모아 보여 드립니다.</p>' + kinds.map(function (k) {
      return '<section><h2>' + esc(k) + '</h2><div class="hubg o3">' + S.orgs.filter(function (o) { return (o.group || '기관') === k; }).map(function (o) { return '<a class="btn" href="#/org/' + encodeURIComponent(o.id) + '">' + esc(o.name) + '</a>'; }).join('') + '</div></section>'; }).join('') +
      '<section><h2>모든 기관 한꺼번에 보기</h2><div class="hubg">' + ['기관소식', '게시글', '댓글', '기관'].filter(function (t) { return S.forms[t]; }).map(function (t) { return '<a class="btn line" href="#/list/' + encodeURIComponent(t) + '/all">' + esc(nameOf(t).replace('모든 ', '')) + '</a>'; }).join('') + '</div></section>');
  }
  var only = false; // 비밀글만 모아 보기
  function nameOf(tab, o) { return only ? '게시판 비밀글' : o ? o.name + ' ' + (tab === '기관소식' ? news(o) : tab === '댓글' ? '게시판 댓글' : '게시판 글') : S.forms[tab] && S.forms[tab].board && S.me.role !== '기관' ? '모든 ' + (tab === '댓글' ? '기관 ' : '') + NAMES[tab] : NAMES[tab]; }
  /** 주보를 내는 기관만 '공지·온라인 주보'라고 불러요 */
  function paper(o) { return o.id === 'O02' || o.id === 'O03'; }
  function news(o) { return paper(o) ? '공지·온라인 주보' : '공지'; }
  /** 지금 다루는 기관: 고른 기관, 기관관리자는 자기 기관 */
  function mine() { return S.me.role === '기관' ? S.orgs[0] : dept(); }
  function list(tab, secret) {
    only = !!secret; if (only) hidden = false;
    var f = S.forms[tab], my = ++seq;
    if (!f) return go('#/');
    var note = flash; flash = ''; limit = 40;
    show(nameOf(tab, f.board && !only ? mine() : null), '<p class="empty">불러오고 있습니다.</p>', ['#/', '관리자 처음으로']);
    api('list', { tab: tab }).then(function (d) { if (my !== seq) return; rows[tab] = d.rows; flash = note; draw(tab); }).catch(function (e) { if (my === seq) { if (!S.token) login(); err(e); } });
  }
  /* 목회자가 부탁과 비밀글을 확인함·미확인으로 표시해요 */
  function mark(tab, id, on) { return tab === '부탁' ? api('save', { tab: tab, id: id, row: { '처리': on ? '확인함' : '새 부탁' } }) : api('careMark', { id: id, on: on }); }
  function recount() { api('me').then(function (m) { S.fresh = m.fresh || 0; S.secrets = m.secrets || 0; }).catch(function () {}); }
  function draw(tab) {
    var care = S.me.role === '목양' && (only || tab === '부탁'), f = only ? Object.assign({}, S.forms[tab], { fixed: true, state: '', sub: ['처리', '기관이름', '작성자이름', '작성시각'] }) : S.forms[tab], off = f.state && rows[tab].some(function (r) { return r[f.state] !== f.on; });
    if (!off) hidden = false;
    var here = f.board && !only ? mine() : null, pick = f.board && !only && S.me.role !== '기관', mineOf = rows[tab].filter(function (r) { return !here || r['기관이름'] === here.name; });
    var view = mineOf.filter(function (r) { return only ? r['비밀글'] === '예' && r['상태'] === '게시' : !f.state || (r[f.state] === f.on) === !hidden; }), all = view.length;
    view = view.slice(0, limit);
    show(nameOf(tab, here), (pick ? '<div class="field"><label for="which">어느 기관을 볼까요?</label><select id="which"><option value="all">모든 기관</option>' + S.orgs.map(function (o) { return '<option value="' + esc(o.id) + '"' + (here === o ? ' selected' : '') + '>' + esc(o.name) + '</option>'; }).join('') + '</select></div>' : '') + (f.fixed || tab === '댓글' ? '' : f.noNew ? '<button class="btn" type="button" id="pull">유튜브에서 새로 가져오기</button>' : '<a class="btn" href="#/edit/' + encodeURIComponent(tab) + '">새로 쓰기</a>') +
      (off && !f.fixed ? '<div class="two"><button class="btn line" type="button" data-v="0" aria-pressed="' + !hidden + '">보이는 글</button><button class="btn line" type="button" data-v="1" aria-pressed="' + hidden + '">숨긴 글</button></div>' : '') +
      (view.length ? '<ul class="list">' + view.map(function (r) {
        var id = esc(encodeURIComponent(r[f.id]));
        return '<li class="item"><div>' + (r['기관이름'] ? '<span class="tag">' + esc(r['기관이름'] + (tab === '기관소식' ? ' ' + r['구분'] : '')) + '</span><br>' : '') + '<strong>' + esc(r[f.title]) + '</strong><br><small class="meta">' + esc(f.sub.filter(function (k) { return !r['기관이름'] || k !== '기관이름' && (tab !== '기관소식' || k !== '구분'); }).map(function (k) { return r[k]; }).filter(Boolean).join(', ')) + '</small></div><div class="' + (f.fixed && !(care && r['처리'] && r['처리'] !== '마침') ? '' : 'two') + '">' +
          (care && r['처리'] && r['처리'] !== '마침' ? '<button class="btn ' + (r['처리'] === '확인함' ? 'line' : '') + '" type="button" data-mark="' + esc(r[f.id]) + '">' + (r['처리'] === '확인함' ? '미확인으로' : '확인함으로') + '</button>' : '') +
          (f.noEdit ? '' : '<a class="btn line" href="#/' + (tab === '게시글' ? 'view' : 'edit/' + encodeURIComponent(tab)) + '/' + id + '" aria-label="' + esc(r[f.title]) + (tab === '부탁' || tab === '게시글' ? ' 열어 보기' : ' 고치기') + '">' + (tab === '부탁' || tab === '게시글' ? '열어 보기' : '고치기') + '</a>') +
          (f.fixed ? '' : '<button class="btn ' + (hidden ? 'line' : 'danger') + '" type="button" data-id="' + esc(r[f.id]) + '" aria-label="' + esc(r[f.title]) + (hidden ? ' 다시 보이기' : ' 숨기기') + '">' + (hidden ? '다시 보이기' : '숨기기') + '</button>') + '</div></li>';
      }).join('') + '</ul>' + (all > limit ? '<button class="btn line" type="button" id="more">더 보기 (' + (all - limit) + '개 남음)</button>' : '') : '<p class="empty">아직 없습니다.</p>'), ['#/', '관리자 처음으로']);
    if ($('#which')) $('#which').onchange = function () { go('#/list/' + encodeURIComponent(tab) + '/' + encodeURIComponent(this.value)); };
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
    var title = Q ? Q.title : id ? (f.fixed || tab === '기관' ? r[f.title] + (tab === '기관' ? ' 소개·연결 사이트 고치기' : '') : NAMES[tab] + ' 고치기') : NAMES[tab] + ' 새로 쓰기';
    if (tab === '기관소식') title = newsTitle(id ? S.orgs.filter(function (o) { return o.id === r['기관ID']; })[0] || mine() : mine() || S.orgs[0], id ? r['구분'] : '공지', id);
    show(title, (Q ? '<p class="card">' + esc(Q.note) + '</p>' : '') + '<form class="stack" id="f" novalidate>' + f.fields.map(function (x, i) {
      if (Q && Q.show.indexOf(x.k) < 0) return '<input type="hidden" name="x' + i + '" value="' + esc(Q.fix[x.k] || (x.today ? today() : '')) + '">';
      if (Q && x.k === '게시종료일') return field({ k: x.k, label: '언제까지 보일까요?', type: 'date', req: true }, 'x' + i, today(2));
      return field(x, 'x' + i, id ? r[x.k] || (x.type === 'choice' ? x.opts[0] : '') : x.today ? today() : x.type === 'choice' ? x.opts[0] : x.type === 'org' && dept() ? S.dept : x.copy ? before(x) : ''); }).join('') +
      '<button class="btn" type="submit">' + (Q ? '올리기' : '저장하기') + '</button></form>', Q ? ['#/', '올리지 않고 처음으로'] : ['#/list/' + encodeURIComponent(tab), '저장하지 않고 목록으로']);
    var form = $('#f');
    form.addEventListener('input', function () { dirty = true; });
    if (tab === '기관소식') form.addEventListener('change', function () { // 고른 기관과 종류가 제목에 바로 보여요
      var at = function (k) { var i = f.fields.map(function (x) { return x.k; }).indexOf(k), e = form.elements['x' + i]; return e ? e.value : ''; };
      var t = newsTitle(S.orgs.filter(function (o) { return o.id === at('기관ID'); })[0] || mine(), at('구분'), id), h = app.querySelector('h1');
      if (h.textContent !== t) h.textContent = t;
    });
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
  /** 앱 달력에서 연 일정 창: 누른 날짜에 새 일정을 넣거나, 있던 일정을 고치고 내려요 */
  function plan(date, id) {
    var f = S.forms['일정'], my = seq, K = f && f.fields.map(function (x) { return x.k; });
    if (S.me.role === '기관' || !f) return show('일정', '<p class="card">' + esc(S.me.title) + (/님$/.test(S.me.title) ? '은' : '는') + ' 교회 달력의 일정을 올릴 수 없습니다. 목사님이나 전체관리자 아이디로 로그인해 주세요.</p>');
    if (!/^\d{4}-\d\d-\d\d$/.test(date)) date = today();
    var bad = function (e) { if (my !== seq) return; if (!S.token) login(); err(e); }, tell = function (d, t) { dirty = false; window.parent.postMessage({ churchPlan: { date: d, say: t } }, location.origin); };
    if (id && !rows['일정']) { show('일정 고치기', '<p class="empty">불러오고 있습니다.</p>'); return api('list', { tab: '일정' }).then(function (d) { if (my !== seq) return; rows['일정'] = d.rows; plan(date, id); }).catch(bad); }
    var r = id ? rows['일정'].filter(function (x) { return x[f.id] === id; })[0] : null, w = new Date(date + 'T00:00:00Z');
    if (id && !r) return show('일정 고치기', '<p class="card">이 일정을 찾지 못했습니다. 창을 닫고 달력을 다시 열어 주세요.</p>');
    var val = function (k) { return r ? r[k] : k === '날짜' ? date : k === '구분' ? (S.me.role === '목양' ? '목회 일정' : '행사') : ''; };
    var help = { '구분': "'목회 일정'은 목사님 일정으로 따로 보입니다. '예배'는 첫 화면 다음 예배에도 나옵니다.", '시간': '예: 오후 7:30' };
    show(id ? '일정 고치기' : w.getUTCMonth() + 1 + '월 ' + w.getUTCDate() + '일(' + '일월화수목금토'[w.getUTCDay()] + ') 일정 추가', '<form class="stack" id="f" novalidate>' + ['제목', '구분', '예배ID', '날짜', '시간', '장소', '내용'].map(function (k) {
      var i = K.indexOf(k), x = Object.assign({}, f.fields[i], { help: help[k] || (k === '제목' ? '예: 구역장 모임' : '') });
      return '<div data-f="' + k + '">' + field(x, 'x' + i, val(k)) + '</div>'; }).join('') +
      '<p class="card">달력은 누구나 봅니다. 댁을 비우시는 일이나 심방받는 분 이름은 적지 말아 주세요.</p><button class="btn" type="submit">' + (id ? '고친 내용 저장하기' : '달력에 올리기') + '</button>' + (id ? '<button class="btn danger" type="button" id="off">달력에서 내리기</button>' : '') + '</form>');
    var form = $('#f'), kind = 'x' + K.indexOf('구분'), rest = function () { form.querySelector('[data-f="예배ID"]').hidden = form.elements[kind].value !== '예배 쉼'; };
    rest(); form.addEventListener('change', rest);
    if (!id) $('#x' + K.indexOf('제목')).focus({ preventScroll: true });
    submit(function (v) {
      var row = {}; K.forEach(function (k, i) { row[k] = v['x' + i] || ''; });
      var risky = CAREFUL.exec([row['제목'], row['장소'], row['내용']].join('\n'));
      if (risky && !window.confirm("'" + risky[0] + "'이(가) 들어 있습니다. 누구나 보는 달력이니 그대로 올려도 되는지 확인해 주세요. 그대로 올릴까요?")) return;
      return api('save', { tab: '일정', id: id, row: row }).then(function () { tell(row['날짜'], id ? '일정을 고쳤습니다.' : '일정을 올렸습니다.'); });
    });
    if ($('#off')) $('#off').onclick = function () {
      if (!window.confirm("'" + r['제목'] + "' 일정을 달력에서 내릴까요? 관리 화면의 '숨긴 글'에서 되돌릴 수 있습니다.")) return;
      busy(form, true); api('state', { tab: '일정', id: id, on: false }).then(function () { tell(r['날짜'], '일정을 내렸습니다.'); }).catch(function (e) { busy(form, false); bad(e); });
    };
  }
  function newsTitle(o, kind, id) { return (o ? o.name + ' ' : '') + (kind || '공지') + (id ? ' 고치기' : ' 새로 쓰기'); }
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

  /* ---------- 주보 사진으로 한 번에 올리기 (어린이부, 청소년부) ---------- */
  function paperUp(org) {
    var o = S.orgs.filter(function (x) { return x.id === org; })[0], K = window.CHURCH_PAPER, my = ++seq, pics = [], tab = '기관소식';
    if (!o || !paper(o)) return go('#/');
    var back = ['#/org/' + encodeURIComponent(org), '올리지 않고 돌아가기'], alive = function () { return my === seq && $('#pp'); };
    var bad = function (e) { if (my !== seq) return; if (!S.token) login(); err(e && e.code ? e : { code: '' }); };
    if (S.me.role === '기관') back[0] = '#/';
    show(o.name + ' 주보 한 번에 올리기', '<div id="pp" class="stack"></div>', back);
    pick();

    function pick() {
      $('#pp').innerHTML = '<p>주보 앞면과 안쪽 면 사진을 고르면 글을 읽어 온라인 주보, 공지, 묵상 노트, 예배위원으로 나눠 드립니다. 올리기 전에 한 번 확인하실 수 있습니다.</p>' +
        '<div class="field"><label for="ph">주보 사진 고르기 (두 장, 많으면 네 장까지)</label><input id="ph" type="file" accept="image/*" multiple><small class="meta">종이 네 모서리가 다 나오게 바로 위에서 찍거나 스캔해 주세요. 사진은 실제 주보 그대로 올라갑니다.</small></div><div id="shots" class="stack"></div>' +
        (pics.length ? '<button type="button" class="btn" id="read">글 읽고 정리하기</button>' : '');
      pics.forEach(shot);
      $('#ph').onchange = function () {
        var F = Array.prototype.slice.call(this.files).sort(function (a, b) { return a.name.localeCompare(b.name, 'ko', { numeric: true }); }); if (!F.length) return;
        if (F.length + pics.length > 4) return err({ code: 'bad_value', detail: '사진은 네 장까지입니다' });
        this.disabled = true; dirty = true; $('#err').innerHTML = '';
        F.reduce(function (p, f) { return p.then(function () { return K.load(f); }).then(function (c) { pics.push({ c: c, q: K.corners(c), two: c.width > c.height * 1.1 }); }); }, Promise.resolve()).then(function () { if (alive()) pick(); }).catch(function (e) { if (alive()) pick(); bad(e); });
      };
      if ($('#read')) $('#read').onclick = read;
    }
    /** 사진 한 장: 모서리를 끌어 맞추고, 돌리고, 뺄 수 있어요 */
    function shot(p, i) {
      var d = document.createElement('section'), full = p.q.every(function (z, k) { return z[0] === [0, 1, 1, 0][k] && z[1] === [0, 0, 1, 1][k]; });
      d.className = 'card stack shot'; d.innerHTML = '<h2>' + (i + 1) + '번째 사진</h2><div class="quad"><canvas></canvas><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon></polygon></svg>' + [0, 1, 2, 3].map(function (k) { return '<button type="button" data-k="' + k + '" aria-label="' + ['왼쪽 위', '오른쪽 위', '오른쪽 아래', '왼쪽 아래'][k] + ' 모서리"></button>'; }).join('') + '</div><p class="meta">' + (full ? '사진 전체를 주보로 씁니다. 둘레에 책상이 보이면 동그라미를 종이 모서리로 끌어 주세요.' : '노란 선이 종이 가장자리와 맞는지 보고, 다르면 동그라미를 끌어 맞춰 주세요.') + '</p>' +
        '<div class="radios"><label><input type="radio" name="two' + i + '" value="1"' + (p.two ? ' checked' : '') + '>두 쪽이 나온 사진</label><label><input type="radio" name="two' + i + '" value=""' + (p.two ? '' : ' checked') + '>한 쪽만 나온 사진</label></div><div class="two"><button type="button" class="btn line" data-turn>옆으로 돌리기</button><button type="button" class="btn danger" data-out>이 사진 빼기</button></div>';
      $('#shots').appendChild(d);
      var c = d.querySelector('canvas'), z = Math.min(1, 900 / Math.max(p.c.width, p.c.height)), box = d.querySelector('.quad'), dots = d.querySelectorAll('[data-k]');
      c.width = p.c.width * z; c.height = p.c.height * z; c.getContext('2d').drawImage(p.c, 0, 0, c.width, c.height);
      var paint = function () { d.querySelector('polygon').setAttribute('points', p.q.map(function (a) { return a[0] * 100 + ',' + a[1] * 100; }).join(' ')); dots.forEach(function (b, k) { b.style.left = p.q[k][0] * 100 + '%'; b.style.top = p.q[k][1] * 100 + '%'; }); };
      paint();
      var set = function (k, x, y) { p.q[k] = [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))]; paint(); };
      dots.forEach(function (b, k) {
        b.onpointerdown = function (e) { e.preventDefault(); b.setPointerCapture(e.pointerId); b.onpointermove = function (v) { var r = box.getBoundingClientRect(); set(k, (v.clientX - r.left) / r.width, (v.clientY - r.top) / r.height); }; };
        b.onpointerup = b.onpointercancel = function () { b.onpointermove = null; };
        b.onkeydown = function (e) { var m = { ArrowLeft: [-.005, 0], ArrowRight: [.005, 0], ArrowUp: [0, -.005], ArrowDown: [0, .005] }[e.key]; if (m) { e.preventDefault(); set(k, p.q[k][0] + m[0], p.q[k][1] + m[1]); } };
      });
      d.querySelectorAll('input').forEach(function (r) { r.onchange = function () { p.two = !!r.value; }; });
      d.querySelector('[data-turn]').onclick = function () { p.c = K.turn(p.c); p.q = K.corners(p.c); p.two = p.c.width > p.c.height * 1.1; pick(); };
      d.querySelector('[data-out]').onclick = function () { pics.splice(i, 1); pick(); };
    }
    function wait(t) { var e = $('#pp'); if (e) e.innerHTML = '<p class="card" role="status"><strong>' + esc(t) + '</strong><br>1분쯤 걸릴 수 있습니다. 화면을 닫지 말아 주세요.</p>'; }
    function pause() { return new Promise(function (ok) { setTimeout(ok, 40); }); }
    function read() {
      var pages = [], text = [], old = []; $('#err').innerHTML = ''; wait('사진을 펴고 있습니다.'); window.scrollTo(0, 0);
      pics.reduce(function (p, x) { return p.then(pause).then(function () { var f = K.flat(x.c, x.q, x.two); pages = pages.concat(x.two ? K.halves(f) : [f]); }); }, Promise.resolve())
        .then(function () { return api('list', { tab: tab }); }).then(function (d) { old = d.rows.filter(function (r) { return r['기관ID'] === org && r['상태'] === '게시'; }); })
        .then(function () {
          return pages.reduce(function (p, c, i) {
            return p.then(function () { if (!alive()) throw { code: 'gone' }; wait(pages.length + '쪽 가운데 ' + (i + 1) + '번째 쪽을 읽고 있습니다.'); return pause(); })
              .then(function () { return K.jpeg(K.lines(c)); }).then(base64).then(function (b) { return api('paperRead', { org: org, data: b }); }).then(function (d) { text.push(d.lines); });
          }, Promise.resolve());
        }).then(function () { if (alive()) check(pages, K.sort(text, o.name, today()), old); }).catch(function (e) { if (e.code === 'gone' || my !== seq) return; if (alive()) pick(); bad(e); });
    }
    function same(a, b) { var f = function (t) { return String(t || '').replace(/[^가-힣a-z0-9]/gi, ''); }; return f(a) === f(b); }
    /** 나눈 글을 보여 드리고, 고친 뒤 올려요 */
    function check(pages, D, old) {
      var P = D.pages.slice(), items = [], find = function (kind, f) { return old.filter(function (r) { return r['구분'] === kind && f(r); })[0]; };
      var was = find('온라인 주보', function (r) { return r['날짜'] === D.date; }), n0 = D.note && find('묵상 노트', function (r) { return r['날짜'] === D.date; }), d0 = D.duty && find('예배위원', function (r) { return same(r['제목'], D.duty.title); });
      if (D.note) items.push({ kind: '묵상 노트', title: D.note.title, body: D.note.body, on: !n0, say: n0 ? '이 날짜의 묵상 노트가 이미 있습니다. 학생들이 낸 답이 어긋나지 않게 빼 두었습니다.' : '[ ] 는 빈칸, [적기] 는 길게 쓰는 칸이 됩니다.' });
      if (D.duty) items.push({ kind: '예배위원', title: D.duty.title, body: D.duty.body, on: !(d0 && same(d0['본문'], D.duty.body)), id: d0 && d0['기관소식ID'], say: !d0 ? '한 줄에 한 주씩, 칸은 | 로 나눕니다.' : same(d0['본문'], D.duty.body) ? '이미 올라가 있는 표와 같아 빼 두었습니다.' : '이미 올린 표를 이 내용으로 바꿉니다.' });
      D.news.forEach(function (n) { var key = function (t) { return String(t || '').replace(/[^가-힣a-z0-9]/gi, ''); }, had = find('공지', function (r) { var a = key(r['제목']), b = key(n.title); return a === b || Math.min(a.length, b.length) > 5 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0); }); items.push({ kind: '공지', title: n.title, body: n.body, on: !had && !n.hello, say: had ? '이미 올린 공지와 같아 보여 빼 두었습니다.' : n.hello ? '환영 인사라 빼 두었습니다.' : '' }); });
      $('#pp').innerHTML = '<form class="stack" id="f" novalidate><p class="card"><strong>다 읽었습니다.</strong><br>기계가 읽은 글이라 틀린 글자가 있을 수 있습니다. 이름과 날짜를 꼭 확인해 주세요.</p>' + (was ? '<p class="card">이 날짜의 온라인 주보가 이미 있어, 올리면 새 주보로 바뀝니다.</p>' : '') +
        '<section><h2>온라인 주보</h2><p class="meta">앱에서는 이 순서대로 책장을 넘겨 봅니다.</p><ol class="ppages" id="pg"></ol>' +
        input('pd', '주보 날짜', 'date', 'required value="' + D.date + '"', D.found ? '' : '주보에서 날짜를 찾지 못해 다가오는 주일로 적었습니다.') + input('pt', '제목', 'text', 'maxlength="80" required value="' + esc(D.title) + '"') +
        '<div class="field"><label for="po">예배 순서</label><textarea id="po" name="po" maxlength="5000">' + esc(D.order) + '</textarea></div></section>' +
        items.map(function (x, i) { return '<section class="card stack pitem"><label class="pon"><input type="checkbox" name="on' + i + '"' + (x.on ? ' checked' : '') + '><strong>' + x.kind + ' 올리기</strong></label>' + (x.say ? '<p class="meta">' + esc(x.say) + '</p>' : '') + '<div class="field"><label for="it' + i + '">제목</label><input id="it' + i + '" name="it' + i + '" maxlength="80" value="' + esc(x.title) + '"></div><div class="field"><label for="ib' + i + '">내용</label><textarea id="ib' + i + '" name="ib' + i + '" maxlength="5000" rows="' + Math.min(14, Math.max(3, Math.ceil(x.body.length / 24) + x.body.split('\n').length / 2 | 0)) + '">' + esc(x.body) + '</textarea></div>' + (x.kind === '공지' ? '<label class="pon"><input type="checkbox" name="ip' + i + '">맨 위에 고정하기</label>' : '') + '</section>'; }).join('') +
        (D.news.length ? '' : '<p class="meta">공지로 나눌 글을 찾지 못했습니다. 필요하면 나중에 하나씩 직접 쓰기로 올려 주세요.</p>') +
        '<p class="card">앱은 누구나 봅니다. 주보 그림에 전화번호, 아픈 분 이야기, 헌금하신 분 이름이 있으면 올리기 전에 빼고 다시 찍어 주세요.</p><button class="btn" type="submit">앱에 올리기</button><button class="btn line" type="button" id="again">사진 다시 고르기</button></form>';
      window.scrollTo(0, 0);
      var small = pages.map(function (c) { var t = document.createElement('canvas'); t.width = 360; t.height = Math.round(360 * c.height / c.width); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); return t.toDataURL('image/jpeg', .8); });
      var drawP = function () { $('#pg').innerHTML = P.map(function (p, i) { return '<li><img alt="' + (i + 1) + '번째 쪽" src="' + small[p.i] + '"><strong>' + (i + 1) + '쪽' + (p.kind ? ' ' + p.kind : '') + '</strong><span><button type="button" data-mv="' + i + ',-1" aria-label="' + (i + 1) + '번째 쪽을 앞으로"' + (i ? '' : ' disabled') + '>앞으로</button><button type="button" data-mv="' + i + ',1" aria-label="' + (i + 1) + '번째 쪽을 뒤로"' + (i < P.length - 1 ? '' : ' disabled') + '>뒤로</button></span></li>'; }).join(''); };
      drawP(); $('#pg').onclick = function (e) { var b = e.target.closest('[data-mv]'); if (!b) return; var m = b.dataset.mv.split(','), i = +m[0], j = i + +m[1], t = P[i]; P[i] = P[j]; P[j] = t; drawP(); };
      $('#again').onclick = function () { pick(); window.scrollTo(0, 0); };
      var ids = [], done = {};
      submit(function (v) {
        if (!v.pd || !v.pt.trim()) return Promise.reject({ code: 'need', detail: '날짜와 제목' });
        var L = items.map(function (x, i) { return { x: x, i: i, title: (v['it' + i] || '').trim(), body: (v['ib' + i] || '').trim(), pin: !!v['ip' + i], on: !!v['on' + i] }; }).filter(function (x) { return x.on; });
        L.forEach(function (x) { if (x.x.kind === '묵상 노트') x.body = K.answers(x.body); }); // 문제마다 답 칸이 있게, 봉헌 찬양은 빠지게
        var no = L.filter(function (x) { return !x.title; })[0]; if (no) return Promise.reject({ code: 'need', detail: no.x.kind + ' 제목' });
        var risky = CAREFUL.exec([v.po].concat(L.map(function (x) { return x.title + '\n' + x.body; })).join('\n'));
        if (risky && !window.confirm("'" + risky[0] + "'이(가) 들어 있습니다. 누구나 보는 글이니 그대로 올려도 되는지 확인해 주세요. 그대로 올릴까요?")) return;
        var btn = $('#f [type=submit]'), tell = function (t) { if (btn.isConnected) btn.textContent = t; };
        var row = function (kind, t, b, pic, pin) { return { '기관ID': org, '구분': kind, '제목': t, '날짜': v.pd, '본문': b, '자료사진': pic || '', '상단고정': pin ? '예' : '아니오' }; };
        var put1 = function (key, id, r) { return done[key] ? Promise.resolve() : api('save', { tab: tab, id: id || '', row: r }).then(function () { done[key] = 1; }); };
        var now = old.filter(function (r) { return r['구분'] === '온라인 주보' && r['날짜'] === v.pd; })[0];
        // 중간에 끊기면 다시 눌러 남은 것만 이어서 올려요
        return P.reduce(function (q, p, k) { return q.then(function () { if (ids[p.i]) return; tell('주보 그림을 올리고 있습니다 (' + (k + 1) + '/' + P.length + ')'); return K.jpeg(pages[p.i]).then(base64).then(function (b) { return api('upload', { kind: 'photo', name: 'bulletin-' + v.pd + '-' + (k + 1) + '.jpg', data: b }); }).then(function (d) { ids[p.i] = d.id; }); }); }, Promise.resolve())
          .then(function () { tell('글을 올리고 있습니다'); return L.filter(function (x) { return x.x.kind === '예배위원'; }).reduce(function (q, x) { return q.then(function () { return put1(x.i, x.x.id, row('예배위원', x.title, x.body)); }); }, Promise.resolve()); })
          .then(function () { return put1('paper', now && now['기관소식ID'], row('온라인 주보', v.pt.trim(), v.po.trim(), P.map(function (p) { return ids[p.i]; }).join(','))); })
          .then(function () { return L.filter(function (x) { return x.x.kind !== '예배위원'; }).reduce(function (q, x, k, all) { return q.then(function () { tell('글을 올리고 있습니다 (' + (k + 1) + '/' + all.length + ')'); return put1(x.i, '', row(x.x.kind, x.title, x.body, '', x.pin)); }); }, Promise.resolve()); })
          .then(function () {
            var n = L.filter(function (x) { return x.x.kind === '공지'; }).length, more = L.filter(function (x) { return x.x.kind !== '공지'; }).map(function (x) { return x.x.kind; });
            flash = '올렸습니다: ' + o.name + ' 주보 ' + P.length + '쪽' + more.map(function (t) { return ', ' + t; }).join('') + (n ? ', 공지 ' + n + '개' : '') + '. 앱에는 1~2분 안에 나타납니다.'; delete rows[tab]; hidden = false; go('#/list/' + encodeURIComponent(tab));
          });
      });
    }
  }

  /* ---------- 관리자, 비밀번호 ---------- */
  function admins() {
    if (S.me.role !== '전체') return go('#/');
    var my = ++seq, title = '관리자 리스트·권한 관리';
    var note = flash; flash = '';
    show(title, '<p class="empty">불러오고 있습니다.</p>', ['#/', '관리자 처음으로']);
    api('admins').then(function (d) {
      if (my !== seq) return;
      flash = note;
      var what = { '전체': '교회 앱 전체와 관리자 계정을 관리합니다. 기도·심방 부탁은 보지 못합니다.', '목양': '기도·심방 부탁을 읽고, 교회 앱 전체를 관리합니다. 관리자 계정은 다루지 않습니다.', '기관': '맡은 기관의 소개, 공지, 게시판, 점수판을 관리합니다.' };
      var picks = function (name, a) { return ['전체', '목양', '기관'].map(function (r) { return '<label><input type="radio" name="' + name + '" value="' + r + '"' + ((a ? a.role : '기관') === r ? ' checked' : '') + '>' + ROLE[r] + (r === '기관' ? '·선생님' : '') + '</label>'; }).join(''); };
      var orgs = function (id, a) { return '<div class="field" data-org' + ((a ? a.role : '기관') === '기관' ? '' : ' hidden') + '><label for="' + id + '">맡을 기관</label><select id="' + id + '" name="org">' + S.orgs.map(function (o) { return '<option value="' + esc(o.id) + '"' + (a && a.org === o.id ? ' selected' : '') + '>' + esc(o.name) + (called(o.name) === '선생님' ? ' (선생님)' : '') + '</option>'; }).join('') + '</select></div>'; };
      var row = function (a, i) {
        var me = a.id === S.me.id;
        return '<li class="item"><div><strong>' + esc(a.title) + '</strong>' + (me ? ' (나)' : '') + '<br><span class="tag">' + esc(a.role === '기관' ? (a.orgName || '기관') + ' ' + called(a.orgName) : ROLE[a.role]) + '</span>' + (a.on ? '' : ' <span class="tag">권한 회수됨</span>') +
          '<br><small class="meta">' + esc(['아이디 ' + a.id, a.last ? '마지막 로그인 ' + a.last : ''].filter(Boolean).join(', ')) + '</small></div>' +
          (me ? '' : '<details class="stack" data-a="' + i + '"><summary>권한 관리</summary><form class="stack" data-role="' + esc(a.id) + '"><fieldset class="field"><legend>권한 바꾸기</legend><div class="radios">' + picks('r' + i, a) + '</div></fieldset>' + orgs('o' + i, a) + '<button class="btn" type="submit">이 권한으로 바꾸기</button></form>' +
            '<div class="two"><button class="btn line" type="button" data-reset="' + esc(a.id) + '">비밀번호 재설정</button><button class="btn ' + (a.on ? 'danger' : 'line') + '" type="button" data-on="' + (a.on ? '' : '1') + '" data-who="' + esc(a.id) + '" data-name="' + esc(a.title) + '">' + (a.on ? '권한 회수' : '권한 다시 주기') + '</button></div></details>') + '</li>';
      };
      show(title, '<div id="newcode"></div>' + ['전체', '목양', '기관'].map(function (r) {
        var L = d.rows.map(function (a, i) { return a.role === r ? row(a, i) : ''; }).filter(Boolean);
        return '<section><h2>' + ROLE[r] + (r === '기관' ? '·선생님' : '') + ' ' + L.length + '명</h2><p class="meta">' + what[r] + '</p>' + (L.length ? '<ul class="list">' + L.join('') + '</ul>' : '<p class="empty">아직 없습니다.</p>') + '</section>';
      }).join('') + '<section><h2>새 관리자 초대</h2><form class="stack" id="f"><fieldset class="field"><legend>줄 권한</legend><div class="radios">' + picks('role') + '</div></fieldset>' + orgs('org') + '<button class="btn" type="submit">초대 코드 만들기</button></form></section>', ['#/', '관리자 처음으로']);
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
        var on = !!b.dataset.on; if (!on && !window.confirm(b.dataset.name + '의 권한을 회수할까요? 바로 로그인할 수 없게 됩니다. 나중에 다시 드릴 수 있습니다.')) return;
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
        '<form class="stack" id="f" novalidate><div class="field"><label for="body">답글 쓰기</label><textarea id="body" name="body" maxlength="1000"></textarea><small class="meta">' + (p.secret ? '비밀글이라 쓴 분과 관리자, 목사님만 봅니다.' : '누구나 봅니다.') + ' 이름은 \'' + esc(S.me.title) + '\'' + (/님$/.test(S.me.title) ? '으로' : '로') + ' 나옵니다.</small></div><button class="btn" type="submit">답글 올리기</button></form>', back);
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
  function render() { route(); noteAt(); }
  function route() {
    var p = location.hash.replace(/^#\/?/, '').split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return ''; } });
    seq++;
    if (!S.token) return p[0] === 'join' ? join() : login();
    if (!S.me) {
      show('관리자', '<p class="empty">확인하고 있습니다.</p>');
      return api('me').then(function (d) { enter(d); render(); }).catch(function (e) { if (!S.token) login(); err(e); });
    }
    if (INP === 'plan') return plan(p[1] || '', p[2] || '');
    if (IN) return INP === 'notes' ? notes(IN, p[0] === 'notes' ? p[2] : '') : score(IN, p[0] === 'score' ? p[2] : '');
    if ((p[0] === 'notes' || p[0] === 'score' || p[0] === 'paper') && S.me.role !== '기관' && S.orgs.some(function (o) { return o.id === p[1]; })) S.dept = p[1];
    if (p[0] === 'notes') return notes(p[1], p[2]);
    if (p[0] === 'more') return home(true);
    if (p[0] === 'orgs' && S.me.role !== '기관') return orgsHome();
    if (p[0] === 'secret' && S.me.role === '목양') return list('게시글', true);
    if (p[0] === 'list') { if (p[2] && S.me.role !== '기관') S.dept = S.orgs.some(function (o) { return o.id === p[2]; }) ? p[2] : ''; return list(p[1]); }
    if (p[0] === 'edit') return edit(p[1], p[2]);
    if (p[0] === 'quick' && Object.prototype.hasOwnProperty.call(QUICK, p[1])) return edit(QUICK[p[1]].tab, '', QUICK[p[1]]);
    if (p[0] === 'org' && p[1] && S.orgs.some(function (o) { return o.id === p[1]; })) return orgHome(p[1]);
    if (p[0] === 'pastor' || p[0] === 'org' || p[0] === 'orgs') return go('#/');
    if (p[0] === 'paper') return paperUp(p[1]);
    if (p[0] === 'score') return score(p[1], p[2]);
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
