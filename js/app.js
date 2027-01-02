/* 창녕중앙교회 웹앱 화면. 내용은 구글 시트에서 오고, 연결이 안 되면 아래 기본값이나 지난번 내용을 보여 줘요. */
(function () {
  'use strict';

  var BASE = {
    settings: {
      '교회이름': '창녕중앙교회', '교단': '한국기독교장로회',
      '비전': '말씀과 기도로 든든히 서 가는 교회', '비전성구': '여호수아 1:8',
      '표어': '믿음의 씨앗을 뿌리고 기쁨으로 거두는 교회 · 강권하여 내 집을 채우라', '창립일': '1944년 5월 10일',
      '주소': '경남 창녕군 창녕읍 술정동탑길 6', '우편번호': '50325',
      '전화_사무실': '055-533-0691', '전화_목양실': '055-533-2439',
      '유튜브': 'https://www.youtube.com/@cncc1944',
      '콘티메이커': 'https://sinchangclaude-blip.github.io/conti/',
      '예배안내': '주일오전예배는 15분 전부터 찬양이 시작됩니다. 월요일 새벽은 자율기도입니다.'
    },
    intro: [{ type: '섬기는 분', title: '담임목사', body: '임석민' }],
    worship: [
      { name: '주일오전예배', day: '주일', time: '오전 11:00', place: '본당' },
      { name: '주일오후예배', day: '주일', time: '오후 2:00', place: '본당' },
      { name: '수요저녁예배', day: '수요일', time: '오후 7:30', place: '' },
      { name: '새벽기도회', day: '매일', time: '새벽 5:00', place: '' },
      { name: '유치부·어린이부', day: '주일', time: '오전 9:20', place: '교육관' },
      { name: '청소년부·청년부', day: '주일', time: '오전 9:20', place: '본당' }
    ],
    news: [],
    orgs: [['교육부서', '유치부,어린이부,청소년부,청년부'], ['여신도회', '마리아회,마르다회,한나회'],
      ['남신도회', '바울회,여호수아회,아브라함회'], ['찬양 기관', '셀라찬양단,할렐루야 성가대'],
      ['특별부서', '예배부,관리부,재정부,봉사부,오병이어전도대']].reduce(function (all, g) {
      return all.concat(g[1].split(',').map(function (n) { return { id: n, group: g[0], name: n, intro: '', url: '' }; }));
    }, [])
  };

  var KEY = 'church_data';
  var app = document.getElementById('app');
  var data = load() || BASE;
  var state = 'loading'; // loading | ok | offline

  /* ---------- 도우미 ---------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 저장을 못 해도 화면은 그대로 */ } }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function web(u) { return /^https:\/\//i.test(u || '') ? u : ''; }
  function set(k) { var v = data.settings && data.settings[k]; return v || BASE.settings[k] || ''; }
  function tel(n) { return 'tel:' + String(n).replace(/[^0-9+]/g, ''); }
  function mapUrl() { return 'https://map.naver.com/p/search/' + encodeURIComponent(set('주소')); }
  function photo(id, alt) {
    return /^[\w-]{10,80}$/.test(id || '') ? '<img class="photo" loading="lazy" src="https://drive.google.com/thumbnail?id=' + id + '&sz=w1200" alt="' + esc(alt) + '">' : '';
  }
  function day(d, year) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || '');
    if (!m) return '';
    var w = '일월화수목금토'[new Date(+m[1], m[2] - 1, +m[3]).getDay()];
    return (year ? m[1] + '년 ' : '') + +m[2] + '월 ' + (+m[3]) + '일(' + (w === '일' ? '주일' : w) + ')';
  }
  function out(url, label, cls, ic) {
    return '<a class="btn ' + (cls || '') + '" href="' + esc(url) + '" target="_blank" rel="noopener">' + (ic ? icon(ic) : '') + esc(label) + '</a>';
  }
  function icon(p) {
    return '<svg aria-hidden="true" viewBox="0 0 42 42" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  }

  /* ---------- 조각 ---------- */
  var MENU = [
    ['#/intro', '교회 소개', '<path d="M21 3V13M16.500 7H25.500M9 38V23L21 13 33 23V38ZM17 38V29H25V38"/>'],
    ['#/video', '예배 다시보기', '<rect x="3" y="8" width="36" height="26" rx="5"/><path d="M17 15 27 21 17 27Z" fill="currentColor"/>'],
    ['#/sermon', '설교·칼럼', '<path d="M21 11C16 7 9 7 4 9V34C9 32 16 32 21 36 26 32 33 32 38 34V9C33 7 26 7 21 11ZM21 11V36"/>'],
    ['#/praise', '찬양·악보', '<path d="M15 32V9L35 5V28"/><circle cx="10" cy="32" r="5" fill="currentColor"/><circle cx="30" cy="28" r="5" fill="currentColor"/>'],
    ['#/news', '소식·광고', '<path d="M5 16V26H12L31 35V7L12 16ZM12 26 15 37H20L18 29M36 17V25"/>'],
    ['#/community', '기관별 커뮤니티', '<circle cx="15" cy="13" r="7"/><path d="M3 36C3 27 8 24 15 24S27 27 27 36M27 7A6.500 6.500 0 0 1 27 19M32 25C37 27 39 30 39 36"/>']
  ];

  // 첫 화면의 '온라인예배'와 방송 화면에서 써요
  var LIVE = ['#/live', '실시간 예배 보기', '<circle cx="21" cy="21" r="5" fill="currentColor"/><path d="M12.500 12.500A12 12 0 0 0 12.500 29.500M29.500 12.500A12 12 0 0 1 29.500 29.500M7 7A20 20 0 0 0 7 35M35 7A20 20 0 0 1 35 35"/>'];
  var MORE = [
    ['#/word', '오늘의 말씀', '<path d="M21 4V11M9 9 13 14M33 9 29 14M4 27H38M10 27A11 11 0 0 1 32 27M12 34H30"/>'],
    ['#/calendar', '교회력', '<rect x="4" y="8" width="34" height="30" rx="4"/><path d="M4 17H38M13 4V11M29 4V11"/>'],
    ['#/ask', '기도·심방 부탁', '<path d="M21 36C8 27 4 21 4 15A8.500 8.500 0 0 1 21 12 8.500 8.500 0 0 1 38 15C38 21 34 27 21 36Z"/>'],
    ['#/help', '돕는 교회·기관', '<path d="M5 24H11L18 28H25C28 28 28 33 25 33H18M25 31 34 25C37 23 39 26 37 28L27 37H11L5 34ZM22 19C16 15 13 12 13 9A4.500 4.500 0 0 1 22 8 4.500 4.500 0 0 1 31 9C31 12 28 15 22 19Z"/>'],
    ['#/welcome', '처음 오셨나요? <small>예배 시간 안내</small>', '<path d="M8 38V6H28V38M4 38H38M28 12H33V38M22 21V24"/>'],
    ['#/love', '이웃사랑·나눔', '<path d="M4 20 21 6 38 20M8 18V37H34V18M21 32C15 28 13 26 13 23A4 4 0 0 1 21 22 4 4 0 0 1 29 23C29 26 27 28 21 32Z"/>']
  ];
  var NOTE = ['#/note', '묵상 노트', '<path d="M33 20V8A3 3 0 0 0 30 5H10A3 3 0 0 0 7 8V34A3 3 0 0 0 10 37H20M13 13H27M13 20H24M13 27H19M24 37 25.500 31 35 21.500 39 25.500 29.500 35Z"/>'];
  var PAPER = '<path d="M8 6H28A2 2 0 0 1 30 8V36A2 2 0 0 1 28 38H8ZM30 10 36 7.500V33.500L30 37M19 12V26M14 16.500H24M14 32H24"/>'; // 십자가 표지의 접힌 주보
  var PAPERS = ['#/bulletins', '주보', PAPER];
  // 넓은 화면의 왼쪽 메뉴에만 더 보이는 것
  var WIDE = [['news', '#/news', '소식', MENU[4][2]], ['word', '#/word', '말씀', MORE[0][2]], ['calendar', '#/calendar', '교회력', MORE[1][2]], ['bulletins', '#/bulletins', '주보', PAPER], ['ask', '#/ask', '기도·심방', MORE[2][2]]];
  var NAV = [['home', '#/', '처음', MENU[0][2]], ['video', '#/video', '예배', MENU[1][2]], ['sermon', '#/sermon', '설교', MENU[2][2]], ['praise', '#/praise', '찬양', MENU[3][2]], ['community', '#/community', '커뮤니티', MENU[5][2]], ['all', '#/all', '전체', '<path d="M6 11H36M6 21H36M6 31H36"/>']];

  /* ---------- 날짜와 다음 예배 (항상 한국 시간) ---------- */
  function korea(add) { return new Date(Date.now() + 9 * 3600e3 + (add || 0) * 864e5); }
  function iso(d) { return d.toISOString().slice(0, 10); }
  /** '오후 7:30', '새벽 5시', '밤 11:30' → 그날 0시부터 몇 분인지. 모르면 null */
  function clock(t) {
    var m = /(\d{1,2})\s*(?::|시)\s*(\d{1,2})?/.exec(t || '');
    if (!m) return null;
    var h = +m[1];
    if (/오후|저녁|밤|낮/.test(t) && h < 12 && !(/낮/.test(t) && h > 9)) h += 12;
    if (/오전|새벽|아침/.test(t) && h === 12) h = 0;
    return h * 60 + (+m[2] || 0);
  }
  function onDay(w, k) { // k: 0 주일 ~ 6 토요일
    if (/매일/.test(w)) return true;
    return String(w || '').replace(/주일/g, '일').replace(/요일/g, '').indexOf('일월화수목금토'[k]) >= 0;
  }
  function daily(w) { return /매일/.test(w.day); }
  /** 며칠 뒤(n)의 예배와 일정을 시간 순서로 */
  function dayPlan(n) {
    var d = korea(n), key = iso(d);
    var ev = (data.events || []).filter(function (e) { return e.date === key; });
    var off = ev.filter(function (e) { return e.type === '예배 쉼'; }).map(function (e) { return e.wid; });
    var list = (data.worship || []).filter(function (w) { return onDay(w.day, d.getUTCDay()) && !(w.id && off.indexOf(w.id) >= 0); })
      .map(function (w) { return { title: w.name, time: w.time, place: w.place, daily: daily(w), worship: /예배/.test(w.name) }; });
    ev.forEach(function (e) { if (e.type !== '절기') list.push({ id: e.id, title: e.title, time: e.time, place: e.place, body: e.body, special: true, pastor: e.type === '목회 일정', worship: e.type === '예배' }); });
    (data.news || []).forEach(function (x) { if (x.eventDate === key) list.push({ title: x.title, href: '#/news/' + encodeURIComponent(x.id), special: true }); });
    list.forEach(function (x) { x.at = clock(x.time); });
    list.sort(function (a, b) { return (a.at === null ? 9999 : a.at) - (b.at === null ? 9999 : b.at); });
    return { n: n, date: key, list: list };
  }
  function nextWorship(isDaily) {
    var now = korea().getUTCHours() * 60 + korea().getUTCMinutes();
    for (var n = 0; n < 15; n++) {
      var p = dayPlan(n), hit = p.list.filter(function (x) { return (isDaily ? x.daily : x.worship && !x.daily) && (n || x.at === null || x.at + 60 > now); })[0];
      if (hit) return { x: hit, n: n, date: p.date, live: !n && hit.at !== null && hit.at <= now };
    }
    return null;
  }
  function when(n, date) { return (['오늘 ', '내일 ', '모레 '][n] || '') + day(date); }
  function nextHtml() {
    var w = nextWorship(false), e = nextWorship(true);
    return (w ? '<p>' + (w.live ? '지금 예배 시간입니다' : '다음 예배') + '</p><strong>' + esc(w.x.title) + '</strong><p>' + esc(when(w.n, w.date)) + '<br>' + esc([w.x.time, w.x.place].filter(Boolean).join(', ')) + '</p>' : '') +
      (e ? '<p class="dawn">' + esc(e.x.title + ' ' + (['오늘', '내일', '모레'][e.n] || day(e.date)) + ' ' + e.x.time) + '</p>' : '');
  }
  function planHtml(days, plain) {
    return '<ol class="plan">' + days.map(function (p) {
      var d = new Date(p.date + 'T00:00:00Z'), k = d.getUTCDay();
      return '<li' + (p.n === 0 ? ' class="today"' : '') + '><div class="date"><b>' + d.getUTCDate() + '</b><span>' + (k ? '일월화수목금토'[k] + '요일' : '주일') + '</span></div><ul>' + (plain ? [] : feasts(p.date)).map(function (f) { return '<li>' + feastTag(f) + '</li>'; }).join('') + p.list.map(function (x) {
        var t = '<strong>' + esc(x.title) + '</strong><small>' + esc([x.time, x.place].filter(Boolean).join(', ')) + '</small>' + (x.body ? '<small class="body">' + esc(x.body) + '</small>' : '');
        t = (x.pastor ? tag('목사님') : '') + t;
        return '<li>' + (x.href ? '<a href="' + x.href + '">' + t + '<small>자세히 보기</small></a>' : t) + '</li>';
      }).join('') + '</ul></li>';
    }).join('') + '</ol>';
  }
  /* ---------- 교회력 ---------- */
  /** 그날의 절기. 관리자가 같은 이름의 절기를 올린 해에는 올린 날짜를 따라요. */
  function feasts(date) {
    var Y = window.CHURCH_YEAR; if (!Y) return [];
    var mine = (data.events || []).filter(function (e) { return e.type === '절기' && e.date.slice(0, 4) === date.slice(0, 4); });
    return Y.year(+date.slice(0, 4)).filter(function (f) { return f.date === date && !mine.some(function (e) { return e.title === f.name; }); })
      .concat(mine.filter(function (e) { return e.date === date; }).map(function (e) { return { date: date, name: e.title, short: e.title.replace(/\s|주일$/g, '').slice(0, 4), color: Y.gold, say: e.body }; }))
      .concat(birthday(date));
  }
  function birthday(date) {
    var m = /(\d{4})년\s*(\d+)월\s*(\d+)일/.exec(set('창립일'));
    return m && date.slice(5) === ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) && date.slice(0, 4) > m[1] ? [{ date: date, name: '교회 창립 ' + (date.slice(0, 4) - m[1]) + '주년', short: '창립', color: '#1D4F9C', say: m[1] + '년에 교회가 세워진 날입니다.' }] : [];
  }
  function feastTag(f) { return '<span class="feast" style="--f:' + f.color + '">' + esc(f.name) + '</span>'; }
  function gap(date) { return Math.round((Date.parse(date + 'T00:00:00Z') - Date.parse(iso(korea()) + 'T00:00:00Z')) / 864e5); }
  var CAM = '<path d="M5 13h8l3-5h10l3 5h8v21H5z"/><circle cx="21" cy="23" r="6.500"/>';
  var calM = '', calD = '', calSay = '';
  /** 이 창에서 목사님이나 전체관리자로 로그인해 두었는지. 단추를 보여 줄지만 정하고, 권한은 서버가 다시 확인해요 */
  function planner() { try { return !!sessionStorage.getItem('church_admin') && !!(JSON.parse(sessionStorage.getItem('church_admin_at') || '{}') || {}).all; } catch (e) { return false; } }
  function monthDays(ym) {
    var y = +ym.slice(0, 4), m = +ym.slice(5), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), out = [];
    for (var d = 1; d <= n; d++) out.push(ym + '-' + ('0' + d).slice(-2));
    return out;
  }
  function specials(date) { var p = dayPlan(gap(date)); p.list = p.list.filter(function (x) { return x.special; }); return p; }
  function calHtml(full) {
    var today = iso(korea());
    if (!calM) { calM = today.slice(0, 7); calD = today; }
    var days = monthDays(calM), first = new Date(days[0] + 'T00:00:00Z').getUTCDay(), Y = window.CHURCH_YEAR;
    var s = Y ? Y.season(calD || days[0]) : null, cells = '';
    for (var i = 0; i < first; i++) cells += '<span></span>';
    var plans = {};
    days.forEach(function (d) {
      var p = plans[d] = specials(d), f = feasts(d), k = (first + +d.slice(8) - 1) % 7;
      var a = p.list.filter(function (x) { return !x.pastor; }).length, b = p.list.length - a;
      cells += '<button type="button" data-d="' + d + '" class="' + (k ? '' : 'sun') + (d === today ? ' now' : '') + '" aria-pressed="' + (d === calD) + '" aria-label="' + esc(day(d) + (d === today ? ', 오늘' : '') + f.map(function (x) { return ', ' + x.name; }).join('') + (a ? ', 일정 ' + a + '개' : '') + (b ? ', 목사님 일정 ' + b + '개' : '') + (snapN(d) ? ', 사진 ' + snapN(d) + '장' : '')) + '">' + (snapN(d) ? '<span class="cb">' + icon(CAM) + '</span>' : '') +
        '<b>' + +d.slice(8) + '</b>' + (f[0] ? '<i style="--f:' + f[0].color + '">' + esc(f[0].short) + '</i>' : '') + '<em>' + (a ? '<u></u>' : '') + (b ? '<u class="p"></u>' : '') + '</em></button>';
    });
    var out = '<div class="cal"><div class="calhead"><button type="button" data-m="-1" aria-label="앞 달">' + icon('<path d="M26 8 13 21 26 34"/>') + '</button><p aria-live="polite"><strong>' + +calM.slice(5) + '월</strong><span>' + calM.slice(0, 4) + '년' + '</span></p><button type="button" data-m="1" aria-label="다음 달">' + icon('<path d="M16 8 29 21 16 34"/>') + '</button></div>' +
      '<div class="grid head" aria-hidden="true">' + '일월화수목금토'.split('').map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div><div class="grid">' + cells + '</div>' +
      '<p class="legend"><span><u></u>교회 일정</span><span><u class="p"></u>목사님 일정</span>' + (s ? '<span style="--f:' + s[1] + '" class="sea">' + s[0] + '</span>' : '') + '</p></div>';
    if (calD) {
      var p = specials(calD), f = feasts(calD), staff = planner(), can = staff && gap(calD) > -60 && gap(calD) < 365, shot = snapN(calD);
      if (staff || shot || calD !== today || p.list.length || f.length) out += '<div class="card pick" id="pick"><h3>' + esc(day(calD)) + (calD === today ? ' 오늘' : '') + '</h3>' + f.map(function (x) { return '<p class="fline">' + feastTag(x) + (x.say ? '<span>' + esc(x.say) + '</span>' : '') + '</p>'; }).join('') +
        (p.list.length ? '<ul>' + p.list.map(function (x) {
          return '<li>' + (x.pastor ? tag('목사님') : '') + '<strong>' + esc(x.title) + '</strong><small>' + esc([x.time, x.place].filter(Boolean).join(', ')) + '</small>' + (x.body ? '<small class="body">' + esc(x.body) + '</small>' : '') + (x.href ? '<a href="' + x.href + '">자세히 보기</a>' : '') + (can && x.id ? '<button type="button" class="planfix" data-plan="' + esc(x.id) + '" aria-label="' + esc(x.title) + ' 고치기">고치기</button>' : '') + '</li>';
        }).join('') + '</ul>' : f.length ? '' : '<p class="meta">따로 올라온 일정이 없습니다.</p>') + (calSay ? '<p class="plansay" role="status">' + esc(calSay) + '</p>' : '') + snapHtml(calD) +
        (staff ? '<div class="' + (can ? 'two' : 'one') + '">' + (can ? '<button type="button" class="btn" data-plan="">일정 추가</button>' : '') + '<button type="button" class="btn" data-snapadd>' + icon(CAM) + '사진</button></div>' : '') + '</div>';
    }
    if (snapMonths().indexOf(calM) >= 0) out += '<a class="btn line" href="#/album/' + calM + '">' + icon(CAM) + +calM.slice(5) + '월 사진 모아 보기</a>';
    if (full) {
      var list = days.map(function (d) { var q = plans[d]; q.list = q.list.filter(function (x) { return !x.pastor; }); return q; }).filter(function (q) { return q.list.length; });
      var fs = []; days.forEach(function (d) { fs = fs.concat(feasts(d)); });
      out += '<section><h2>' + +calM.slice(5) + '월 일정</h2>' + (list.length ? planHtml(list, true) : '<p class="empty">이 달에 올라온 일정이 없습니다.</p>') + '</section>' +
        (fs.length ? '<section><h2>' + +calM.slice(5) + '월 절기</h2><ul class="feasts">' + fs.map(function (x) { return '<li style="--f:' + x.color + '"><b>' + +x.date.slice(8) + '일</b><span><strong>' + esc(x.name) + '</strong>' + (x.say ? '<small>' + esc(x.say) + '</small>' : '') + '</span></li>'; }).join('') + '</ul></section>' : '');
    }
    return out;
  }
  /** 오늘부터의 목사님 일정 */
  function pastor(always) {
    var today = iso(korea()), ds = {};
    (data.events || []).forEach(function (e) { if (e.type === '목회 일정' && e.date >= today) ds[e.date] = 1; });
    var list = Object.keys(ds).sort().slice(0, 10).map(function (d) { var p = specials(d); p.list = p.list.filter(function (x) { return x.pastor; }); p.list.forEach(function (x) { x.pastor = false; }); return p; });
    if (!list.length && !always) return '';
    return '<section><h2>목사님 일정</h2>' + (list.length ? planHtml(list, true) : '<p class="empty">올라온 목사님 일정이 없습니다.</p>') + '</section>';
  }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('#cal [data-d],#cal [data-m]'), box = document.getElementById('cal');
    var pl = e.target.closest('#cal [data-plan]'); if (pl) return openKeeper('CAL', 'plan', calD + (pl.dataset.plan ? '/' + encodeURIComponent(pl.dataset.plan) : ''));
    if (!b) return;
    calSay = ''; var cam = !!e.target.closest('.cb');
    var today = iso(korea()), sel;
    if (b.dataset.m) {
      var t = new Date(calM + '-01T00:00:00Z'); t.setUTCMonth(t.getUTCMonth() + +b.dataset.m);
      calM = iso(t).slice(0, 7); calD = calM === today.slice(0, 7) ? today : ''; sel = '[data-m="' + b.dataset.m + '"]';
    } else { calD = b.dataset.d; sel = '[data-d="' + calD + '"]'; }
    box.innerHTML = calHtml(box.dataset.full === '1');
    box.querySelector(sel).focus({ preventScroll: true });
    var k = document.getElementById('pick');
    if (cam && document.getElementById('snaps')) return document.getElementById('snaps').scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (!b.dataset.m && k && k.getBoundingClientRect().top > window.innerHeight - 180) k.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });

  /* ---------- 오늘의 말씀 ----------
     관리자가 적은 말씀 > 매일 공개 API에서 받아 둔 말씀(daily/words.json) > 절기에 맞춘 말씀(words.js) */
  var gift = { words: {}, songs: [], at: 0 };
  try { gift.words = JSON.parse(localStorage.getItem('church_daily')) || {}; } catch (e) { /* 처음 */ }
  function loadDaily() {
    if (Date.now() - gift.at < 36e5) return;
    gift.at = Date.now();
    file('daily/words.json').then(function (d) {
      var was = JSON.stringify(gift.words);
      gift.words = d;
      try { localStorage.setItem('church_daily', JSON.stringify(d)); } catch (e) { /* 저장 공간 없음 */ }
      if (JSON.stringify(d) === was) return;
      var box = document.getElementById('drift');
      if (box) { box.outerHTML = drift(); flow(); } else if (here(/^#\/word/)) render();
    }).catch(function () { gift.at = 0; });
    file('daily/songs.json').then(function (d) { gift.songs = d; if (here(/^#\/(praise|song\/)/)) render(); }).catch(function () {});
  }
  /** 넘겨 볼 말씀: 오늘 말씀, 지난 날 말씀, 그다음은 미리 모아 둔 말씀 */
  function verses() {
    var out = [], seen = {}, W = window.CHURCH_WORDS;
    function add(text, ref, date, line) { if (!text && !line || seen[ref || line]) return; seen[ref || line] = 1; out.push({ text: text, ref: ref, date: date, line: line || '' }); }
    for (var i = 0; i < 30 && out.length < 30; i++) {
      var d = iso(korea(-i)), w = i < 7 || gift.words[d] ? wordOf(d) : null;
      if (w) add(w.text, w.ref, d, w.line);
      (gift.words[d] || []).forEach(function (v) { add(v[0], v[1], d); });
    }
    if (W) { var n = Math.round(Date.parse(iso(korea()) + 'T00:00:00Z') / 864e5); for (var k = 1; out.length < 30 && k < 60; k++) { var x = W.all[(n * 97 + k * 31) % W.all.length]; add(x[0], x[1], ''); } }
    return out;
  }
  function wordOf(date) {
    var W = window.CHURCH_WORDS, Y = window.CHURCH_YEAR, mine = (data.words || []).filter(function (w) { return w.date === date; })[0] || {}, v = null;
    if (W && Y) {
      var n = Math.round(Date.parse(date + 'T00:00:00Z') / 864e5), y = Y.year(+date.slice(0, 4)), s = Y.season(date)[0];
      var from = function (name) { var f = y.filter(function (x) { return x.name === name; })[0]; return f ? n - Math.round(Date.parse(f.date + 'T00:00:00Z') / 864e5) : -1; };
      var key = { '대림절': 'advent', '성탄절기': 'xmas', '사순절': 'lent', '고난주간': 'holy' }[s] || 'all', a = from('부활주일'), b = from('성령강림주일'), c = from('추수감사주일'), d = from('맥추감사주일');
      if (a >= 0 && a < 20) key = 'easter'; else if (b >= 0 && b < 14) key = 'spirit'; else if (c >= 0 && c < 7 || d >= 0 && d < 7) key = 'thanks';
      v = W[key][key === 'all' ? n * 97 % W.all.length : n % W[key].length];
    }
    if (gift.words[date]) v = gift.words[date][0];
    if (mine.text) v = [mine.text, mine.ref];
    return v || mine.line ? { date: date, text: v ? v[0] : '', ref: v ? v[1] : '', line: mine.line || '' } : null;
  }
  /** 말씀을 두 줄에 들어갈 만큼씩 나눠요 */
  function pieces(t) {
    var out = [], cur = '', max = 26, n = Math.ceil(t.length / max), want = Math.ceil(t.length / n);
    t.split(/\s+/).forEach(function (w) { if (cur && (cur + ' ' + w).length > want + 3) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; });
    if (cur) out.push(cur);
    return out;
  }
  function drift() {
    var w = wordOf(iso(korea()));
    if (!w) return '';
    return '<a class="drift" id="drift" href="#/word" aria-label="' + esc('한 줄 말씀 묵상. ' + w.text + ' ' + w.ref + (w.line ? '. 한 줄 묵상. ' + w.line : '')) + '"><b class="dt" aria-hidden="true">한 줄 말씀 묵상</b><span class="lines" aria-hidden="true"><span class="flow"></span></span><small aria-hidden="true"></small></a>';
  }
  /** 한 토막이 제자리에서 서서히 나타났다 사라지면 다음 토막이 나와요 */
  function flow() {
    var box = document.getElementById('drift'), w = wordOf(iso(korea()));
    if (!box || !w) return;
    var span = box.querySelector('.flow'), ref = box.lastChild, i = 0;
    var list = pieces(w.text).map(function (t) { return [t, w.ref]; }).concat(w.line ? pieces(w.line).map(function (t) { return [t, '한 줄 묵상']; }) : []);
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { span.textContent = w.line || w.text; ref.textContent = w.line ? '한 줄 묵상' : w.ref; box.classList.add('still-word'); return; }
    function next() { span.textContent = list[i][0]; ref.textContent = list[i][1]; i = (i + 1) % list.length; span.style.animation = 'none'; void span.offsetWidth; span.style.animation = ''; }
    span.addEventListener('animationend', next);
    next();
  }

  function week() {
    var out = [];
    for (var n = 0; n < 7; n++) {
      var p = dayPlan(n);
      p.list = p.list.filter(function (x) { return !x.daily; });
      if (p.list.length || feasts(p.date).length) out.push(p);
    }
    var e = (data.worship || []).filter(daily).map(function (w) { return '<p class="meta dawnline">' + esc(w.name + '는 매일 ' + String(w.time).replace(/:00$/, '시')) + '입니다.' + (/새벽/.test(w.name) ? ' <small>(월요일은 자율기도)</small>' : '') + '</p>'; });
    return (out.length ? planHtml(out) : '<p class="empty">이번 주에 올라온 일정이 없습니다.</p>') + e.join('');
  }

  var PHOTOS = '<rect x="4" y="10" width="29" height="25" rx="4"/><path d="M10 5H34A4 4 0 0 1 38 9V28M5 30 13 22 19 27 24 22 32 30"/><circle cx="23" cy="17" r="2.500"/>';
  /** 교회 사진첩(네이버 밴드)과 교회 영상(유튜브 채널)을 한 상자에 두 줄로 */
  function album() {
    return [['밴드', 'o-pic', PHOTOS, '교회 사진첩<em>(회원가입)</em>', '네이버 밴드에서 보기'], ['유튜브', 'o-tube', MENU[1][2], '교회 영상', '유튜브 채널에서 보기']].map(function (x) {
      return web(set(x[0])) ? '<a href="' + esc(set(x[0])) + '" target="_blank" rel="noopener"><i class="' + x[1] + '">' + icon(x[2]) + '</i><span><strong>' + x[3] + '</strong><small>' + x[4] + '</small></span>' + icon('<path d="M16 9 28 21 16 33"/>') + '</a>' : '';
    }).join('').replace(/^(.+)$/, '<div class="outs">$1</div>');
  }
  /* ---------- 긴급 공지 알림 ----------
     켠 휴대폰마다 서버에 받을 주소 하나만 남아요. 이름은 묻지 않아요. */
  var bell = { url: '', busy: false, say: '' };
  try { bell.url = localStorage.getItem('church_push') || ''; } catch (e) { /* 처음 */ }
  var IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  function store(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* 이번에만 씀 */ } }
  function canBell() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function bellHtml() {
    if (!data.push) return '';
    var on = !!bell.url, can = canBell(), no = can && Notification.permission === 'denied', say = bell.say;
    if (!can) say = IPHONE ? '아이폰은 사파리 공유 버튼에서 \'홈 화면에 추가\'를 누른 뒤, 홈 화면의 아이콘으로 열어야 켤 수 있습니다.' : '지금 보시는 창에서는 켤 수 없습니다. 크롬으로 열어 주세요.';
    else if (no) say = '이 휴대폰에서 알림이 막혀 있습니다. 휴대폰 설정의 앱 알림에서 창녕중앙교회(또는 크롬)를 허용해 주세요.';
    return '<section class="bell"><h2>알림 설정</h2><p>폭설로 예배 시간이 바뀌는 것처럼 급한 일이 있을 때만 휴대폰으로 알려 드립니다.</p><button type="button" class="card swrow" role="switch" aria-checked="' + on + '" data-bell="' + (on ? 'off' : 'on') + '"' + (!can || no || bell.busy ? ' disabled' : '') + '>' +
      '<span class="txt"><strong>긴급 공지 알림</strong></span><span class="sw" aria-hidden="true"><b>' + (bell.busy ? '잠시만요' : on ? '켜짐' : '꺼짐') + '</b><i></i></span></button>' +
      '<div role="status">' + (say ? '<p class="meta">' + esc(say) + '</p>' : '') + '</div></section>';
  }
  /** 목회자 알림을 켠 휴대폰이면 그 표시도 함께 옮겨요 */
  function careKey() { try { return localStorage.getItem('church_push_care') || ''; } catch (e) { return ''; } }
  function tell(action, url) {
    return fetch(window.CHURCH_API, { method: 'POST', body: JSON.stringify({ action: action, url: url, care: careKey() }) }).then(function (r) { return r.json(); }).then(function (d) { if (!d.ok) throw new Error(d.error); });
  }
  function keyBytes(s) { var b = atob(s.replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function sameKey(sub) { var k = sub.options && sub.options.applicationServerKey; if (!k) return true; var a = new Uint8Array(k), b = keyBytes(data.push); return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
  function subscribe() {
    return navigator.serviceWorker.ready.then(function (reg) {
      return reg.pushManager.getSubscription().then(function (s) { return s && !sameKey(s) ? s.unsubscribe().then(function () { return null; }) : s; })
        .then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(data.push) }); })
        .then(function (s) { return tell('pushOn', s.endpoint).then(function () { bell.url = s.endpoint; store('church_push', s.endpoint); store('church_push_at', String(Date.now())); return reg; }); });
    });
  }
  /** 휴대폰이 받을 주소를 바꾸는 일이 있어서 사흘에 한 번 다시 알려 줘요 */
  function keepBell() {
    var at = 0; try { at = +localStorage.getItem('church_push_at') || 0; } catch (e) { /* 없음 */ }
    if (!bell.url || !data.push || !canBell() || Notification.permission !== 'granted' || Date.now() - at < 2592e5) return;
    subscribe().catch(function () {});
  }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bell]'); if (!b) return;
    var act = b.dataset.bell, redraw = function () { if (here(/^#\/all\/?$/)) render(); };
    if (act === 'off') {
      var url = bell.url; bell.url = ''; bell.say = careKey() ? '알림을 껐습니다. 목사님의 기도·심방 부탁 알림도 함께 꺼졌습니다.' : '알림을 껐습니다.'; store('church_push', ''); store('church_push_care', ''); redraw();
      tell('pushOff', url).catch(function () {});
      navigator.serviceWorker.ready.then(function (r) { return r.pushManager.getSubscription(); }).then(function (s) { if (s) s.unsubscribe(); }).catch(function () {});
      return;
    }
    bell.busy = true; bell.say = '';
    Promise.resolve(Notification.requestPermission()).then(function (p) {
      if (p !== 'granted') { bell.busy = false; bell.say = p === 'denied' ? '' : '알림을 허용하셔야 받을 수 있습니다.'; return redraw(); }
      redraw();
      return subscribe().then(function (reg) {
        bell.busy = false; bell.say = '알림을 켰습니다.'; redraw();
        reg.showNotification('알림을 켰습니다', { body: '교회에 급한 일이 있을 때 이렇게 알려 드립니다.', icon: 'icons/icon-192.png?v=cross1', badge: 'icons/badge.png', tag: 'hello', data: '#/' });
      });
    }).catch(function () { bell.busy = false; bell.say = '알림을 켜지 못했습니다. 잠시 뒤 다시 눌러 주세요.'; redraw(); });
    b.disabled = true;
  });
  function menu(list, cls) {
    return '<nav class="menu ' + (cls || '') + '" aria-label="메뉴">' + list.map(function (m) { return '<a href="' + m[0] + '">' + icon(m[2]) + '<span>' + m[1] + '</span></a>'; }).join('') + '</nav>';
  }
  function offline() {
    return state === 'offline' ? '<p class="offline" role="status">새 내용을 불러오지 못해 저장된 내용을 보여 드립니다.</p>' : '';
  }
  var PHONE = '<path d="M9 5H15L18 14 14 17C16 22 20 26 25 28L28 24 37 27V33C37 36 35 38 32 37 17 35 7 25 5 10 5 7 6 5 9 5Z"/>';
  var PIN = '<path d="M21 38C12 28 8 22 8 16A13 13 0 0 1 34 16C34 22 30 28 21 38Z"/><circle cx="21" cy="16" r="4.500"/>';
  function tag(t) { return t ? '<span class="tag' + ({ '행사': ' ev', '광고': ' ad', '칼럼': ' ad', '긴급': ' urgent' }[t] || '') + '">' + esc(t) + '</span>' : ''; }
  function thumb(id) { return /^[\w-]{10,80}$/.test(id || '') ? '<img class="mini" loading="lazy" alt="" src="https://drive.google.com/thumbnail?id=' + id + '&sz=w300">' : ''; }
  function newsList(items) {
    if (!items.length) return '<p class="empty">' + (state === 'loading' ? '소식을 불러오고 있습니다.' : '지금 올라온 소식이 없습니다.') + '</p>';
    return '<ul class="list">' + items.map(function (n) {
      return '<li><a class="row side" href="#/news/' + encodeURIComponent(n.id) + '"><span class="txt">' + tag(n.type) + '<strong>' + esc(n.title) + '</strong><small>' +
        esc(n.eventDate ? '행사 ' + day(n.eventDate) : day(n.date)) + '</small></span>' + thumb(n.photo) + '</a></li>';
    }).join('') + '</ul>';
  }
  /** 예배 시간표. 앞의 색 점은 새벽, 아침, 낮, 저녁 하늘빛이에요. */
  function sky(t) { var m = clock(t); return m === null ? '#8A98AD' : m < 420 ? '#5B63B7' : m < 690 ? '#F2A33C' : m < 1020 ? '#3E8EE0' : '#1B2F63'; }
  function times(items, withPlace) {
    var keys = [], by = {}, nx = nextWorship(false);
    items.forEach(function (w) { if (!by[w.day]) { by[w.day] = []; keys.push(w.day); } by[w.day].push(w); });
    return '<div class="table">' + keys.map(function (k) {
      return '<div class="day"><h3>' + esc(k) + '</h3><ol>' + by[k].slice().sort(function (a, b) { return clock(a.time) - clock(b.time); }).map(function (w) {
        var t = /^([가-힣]*)\s*(.*)$/.exec(w.time || '') || ['', '', ''];
        return '<li><span class="time" style="--sky:' + sky(w.time) + '"><small>' + esc(t[1]) + '</small><b>' + esc(t[2]) + '</b></span><span class="txt"><strong>' + esc(w.name) + '</strong>' +
          (withPlace && w.place ? '<small>' + esc(w.place) + '</small>' : '') + (nx && !nx.x.special && nx.x.title === w.name ? '<span class="tag">' + (nx.live ? '지금 예배 중' : '다음 예배') + '</span>' : '') + '</span></li>';
      }).join('') + '</ol></div>';
    }).join('') + '</div>' + (set('예배안내') ? '<p class="meta">' + esc(set('예배안내')) + '</p>' : '');
  }
  function contact() {
    return '<div class="two"><a class="btn" href="' + esc(tel(set('전화_사무실'))) + '">' + icon(PHONE) + '전화하기</a>' + out(mapUrl(), '오시는 길', '', PIN) + '</div>';
  }
  /** 길 이름과 번호가 떨어져 줄이 바뀌지 않게 묶어요 */
  function addr() { return set('주소').replace(/\s+(\d[\d-]*)$/, '\u00a0$1'); }
  function place() {
    return '<div class="place">' + icon(PIN) + '<p><strong>' + esc(addr()) + '</strong><small>우편번호 ' + esc(set('우편번호')) + '</small></p></div>' + out(mapUrl(), '네이버 지도에서 보기');
  }
  var cur = 'home', SUB = {
    intro: '', wed: '수요예배 강해 자료', video: '지난 예배를 다시 드릴 수 있습니다', live: '어디서나 함께 예배드립니다', sermon: '말씀을 다시 읽어 보세요', praise: '셀라찬양단과 함께 부릅니다', news: '교회의 새 소식을 전합니다',
    community: '어느 집이든 편하게 들어오세요', help: '함께 기도하며 섬깁니다', love: '사랑으로 이웃과 함께 걷습니다', post: '', calendar: '절기와 교회 일정', album: '함께한 날을 사진으로 모았습니다', bulletin: '예배 순서와 교회 소식', bulletins: '날짜를 누르면 그 주의 주보가 열립니다', ask: '함께 기도하겠습니다', welcome: '사영리, 예배 시간 안내, 오시는 길', all: '', note: '말씀을 읽고 빈칸을 채우고 생각을 적어 보세요', share: '주변 분들께 교회 앱을 알려 주세요'
  };
  function page(title, html, sub) {
    var text = sub === undefined ? (location.hash.split('/').length < 3 ? SUB[cur] : '') : sub;
    return '<div class="banner b-' + cur + (title.length > 14 ? ' long' : '') + '"><h1>' + esc(title) + '</h1>' + (text ? '<p>' + esc(text) + '</p>' : '') + '</div><div class="wrap sheet page p-' + cur + '">' + offline() + html + '</div>';
  }

  /* ---------- 화면 ---------- */
  var VIEWS = {
    home: function () {
      var news = data.news || [];
      var pin = news.filter(function (n) { return n.type === '긴급'; })[0]; // 급한 일이 있을 때만 띠가 보여요
      return '<h1 class="sr">창녕중앙교회</h1><div class="hero"><img src="img/hero.jpg?v=123" width="1200" height="1430" alt="동트는 새벽, 멀리 운무 위로 보이는 교회"><div class="over"><div id="livetop">' + (L.live ? liveBar() : '') + '</div><div class="next" id="next">' + nextHtml() + '</div>' + drift() + '</div></div>' +
        '<div class="wrap sheet home"><div class="stack">' + offline() +
        (pin ? '<a class="notice urgent" href="#/news/' + encodeURIComponent(pin.id) + '"><b>긴급 공지</b><span>' + esc(pin.title) + '</span></a>' : '') +
        menu([MENU[0], MENU[2], MENU[3], MENU[5], PAPERS, NOTE]) + '</div><div class="cols"><div class="col">' +
        '<section><h2 class="hicon">' + icon(MENU[4][2]) + MENU[4][1] + '</h2>' + newsList(news.slice(0, 3)) + '<a class="btn line" href="#/news">소식·광고 모두 보기</a></section>' +
        '<section><h2>온라인예배</h2>' + duo() + (data.video ? '<ul class="videos">' + videoCard(data.video) + '</ul>' : '') + '</section>' +
        '<div class="stack">' + album() + '</div></div><div class="col side-b">' +
        '<section><h2>이번 주 일정</h2>' + week() + '</section>' +
        '<section><h2>교회력</h2><div class="stack calbox" id="cal">' + calHtml() + '</div></section>' + pastor() + '</div><div class="col last">' +
        '<section><h2>함께하기</h2><div class="pair"><a href="#/welcome">' + icon(MORE[4][2]) + '<strong>처음 오셨나요?</strong><small>사영리, 예배 시간 안내</small></a><a href="#/ask">' + icon(MORE[2][2]) + '<strong>기도·심방 부탁</strong><small>' + '담임 목사님만 볼 수 있습니다' + '</small></a></div></section>' +
        contact() + '</div></div></div>';
    },
    word: function () {
      var list = verses(), today = iso(korea());
      if (!list.length) return page('오늘의 말씀', '<p class="empty">말씀을 불러오지 못했습니다.</p>');
      return page('오늘의 말씀', deck(list.map(function (v, i) {
        return '<article class="slide dark verse" data-text="' + esc((v.text ? v.text + '\n' + v.ref : '') + (v.line ? '\n\n' + v.line : '')) + '" aria-label="' + list.length + '개 가운데 ' + (i + 1) + '번째 말씀"><p class="eye">' + esc(v.date === today ? '오늘의 말씀' : v.date ? day(v.date) + ' 말씀' : '함께 읽는 말씀') + '</p>' +
          (v.text ? '<blockquote' + (v.text.length > 90 ? ' class="long"' : '') + '>' + esc(v.text) + '</blockquote><p class="note">' + esc(v.ref) + '</p>' : '') + (v.line ? '<div class="line-word"><strong>한 줄 묵상</strong><p>' + esc(v.line) + '</p></div>' : '') + '</article>';
      }), '이전 말씀', '다음 말씀') + '<button type="button" class="btn" data-share="now">이 말씀 보내기</button>' +
        '<p class="meta">본문은 성경전서 개역한글판(대한성서공회)입니다. 매일의 구절은 Midvash와 OurManna의 공개 자료를 따릅니다.</p>', day(today, true));
    },
    all: function () { return page('전체 메뉴', menu([MENU[0], MORE[4]].concat(MENU.slice(1, 4), [PAPERS], MENU.slice(4), [MORE[0], NOTE], MORE.slice(1, 4), [MORE[5]]), 'rows') + '<div class="stack">' + album() + '</div>' + bellHtml() + '<section><h2>교회 앱 알리기</h2><a class="btn" href="#/share">앱 공유하기</a></section>', set('비전')); },
    share: function () { return shareView(); },
    /* 교회 전체 묵상 노트. 적고 제출하는 방법은 청소년부 묵상 노트와 같아요 */
    note: function (id) {
      var d = loadDept('CH'), L = notesOf(d), n = id && L.filter(function (x) { return x.id === id; })[0], none = d.news ? '아직 올라온 묵상 노트가 없습니다.' : d.fail ? '불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.' : '불러오고 있습니다.';
      if (id) return page(n ? n.title : '묵상 노트', (n ? newsBody(n) : '<p class="empty">' + (d.news ? '글이 내려갔거나 볼 수 없는 글입니다.' : none) + '</p>') + '<a class="btn line" href="#/note">묵상 노트 더보기</a>', '묵상 노트');
      return page('묵상 노트', '<button type="button" class="tkey" data-tadmin="CH" data-what="notes">제출 확인</button>' + (L.length ? noteRows('CH', L) : '<p class="empty">' + none + '</p>'));
    },
    times: function () { return VIEWS.welcome(); },
    calendar: function () { return page('교회력', '<div class="stack calbox" id="cal" data-full="1">' + calHtml(true) + '</div>' + pastor(true)); },
    album: function (id) { return snapPage(id); },
    welcome: function () {
      var info = (data.intro || []).filter(function (i) { return i.type === '새가족 안내'; });
      return page('처음 오셨나요?', gospel() +
        '<section><h2>예배 시간 안내</h2>' + times(data.worship || [], true) + '</section>' +
        info.map(function (i) { return '<section><h2>' + esc(i.title) + '</h2><div class="card">' + photo(i.photo, i.title) + '<p class="body">' + esc(i.body) + '</p></div></section>'; }).join('') +
        '<p class="hello">예배 시간에 맞춰 편하게 오시면 됩니다. 궁금한 점은 사무실로 전화해 주세요.</p>' +
        '<a class="btn" href="' + esc(tel(set('전화_사무실'))) + '">' + icon(PHONE) + '<span class="tel">사무실 ' + esc(set('전화_사무실')) + '</span>' + '</a>' +
        '<section><h2>오시는 길</h2>' + place() + '</section>');
    },
    bulletins: function () {
      var list = fetched('bulletins', '');
      if (typeof list === 'string') return page('주보', '<p class="empty">' + (list === 'wait' ? '주보 목록을 불러오고 있습니다.' : '주보 목록을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.') + '</p>');
      if (!list.rows.length) return page('주보', '<p class="empty">아직 올라온 주보가 없습니다.</p>');
      return page('주보', '<ul class="list">' + list.rows.map(function (x, i) {
        var d = x.date.split('-');
        return '<li><a class="row dated" href="#/bulletin/' + encodeURIComponent(x.id) + '"><span class="date"><b>' + +d[2] + '</b><span>' + d[0].slice(2) + '년 ' + +d[1] + '월</span></span><span class="txt">' + (i ? '' : tag('최신')) + '<strong>' + esc(x.title || '주보') + '</strong><small>' + esc(day(x.date, true)) + '</small></span></a></li>';
      }).join('') + '</ul>');
    },
    bulletin: function (id) {
      var one = id || (data.bulletin && data.bulletin.id);
      if (!one) return page('주보', '<p class="empty">' + (state === 'loading' ? '주보를 불러오고 있습니다.' : '아직 올라온 주보가 없습니다.') + '</p>');
      var b = fetched('bulletin', one), list = fetched('bulletins', '');
      if (typeof b === 'string') return page('주보', '<p class="empty">' + { wait: '주보를 불러오고 있습니다.', none: '숨겨졌거나 없는 주보입니다.', fail: '주보를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.' }[b] + '</p>');
      b = b.row;
      var past = typeof list === 'string' ? [] : list.rows.filter(function (x) { return x.id !== one; });
      return page(b.title || '주보', b.parts.map(function (p) {
        if (!/[|｜]/.test(p[1])) return '<section><h2>' + esc(p[0]) + '</h2><p class="card body">' + esc(p[1]) + '</p></section>';
          return '<section><h2>' + esc(p[0]) + '</h2><ol class="order">' + p[1].split('\n').filter(function (l) { return l.trim(); }).map(function (l) {
          var c = l.split(/\s*[|｜]\s*/);
          return '<li><b>' + esc(c[0]) + '</b><span>' + esc(c.slice(1, -1).join(' ')) + '</span><em>' + esc(c.length > 1 ? c[c.length - 1] : '') + '</em></li>';
        }).join('') + '</ol></section>';
      }).join('') + (b.news ? '<section><h2>교회 소식</h2><p class="card body">' + esc(b.news) + '</p></section>' : '') +
        (past.length ? '<section><h2>지난 주보</h2><ul class="list">' + past.map(function (x) {
          return '<li><a class="row" href="#/bulletin/' + encodeURIComponent(x.id) + '"><strong>' + esc(day(x.date, true)) + '</strong><small>' + esc(x.title) + '</small></a></li>';
        }).join('') + '</ul></section>' : ''), day(b.date, true) + ' 주보');
    },
    ask: function () {
      var phone = '<a class="btn line" href="' + esc(tel(set('전화_목양실'))) + '">목양실에 전화하기</a>';
      if (askSent) return page('기도·심방 부탁', '<p class="done" role="status">잘 남겨졌습니다. 담임 목사님만 볼 수 있습니다.</p><p>급한 일은 목양실로 전화해 주세요.</p>' + phone);
      return page('기도·심방 부탁', '<p class="card">기도 제목과 희망 심방 일자를 남겨 주세요. 기도 제목과 심방 내용은 담임 목사님만 볼 수 있습니다. 목양실로 편하게 연락해 주세요.</p><form class="stack" id="ask" novalidate>' +
        '<div class="field"><label for="a3">기도 제목</label><textarea id="a3" name="body" maxlength="1000" aria-describedby="a3h"></textarea><small class="meta" id="a3h">다른 분의 병이나 사정은 그분께 허락을 받고 적어 주세요.</small></div>' +
        '<div class="field"><label for="a4">심방 희망일</label><input id="a4" name="day" type="date" min="' + iso(korea()) + '" aria-describedby="a4h"><small class="meta" id="a4h">심방을 원하실 때만 고르시면 됩니다.</small></div>' +
        '<div class="field"><label for="a1">이름</label><input id="a1" name="name" maxlength="20" autocomplete="name"></div>' +
        '<div class="field"><label for="a2">전화번호</label><input id="a2" name="phone" type="tel" maxlength="20" autocomplete="tel" aria-describedby="a2h"><small class="meta" id="a2h">심방을 원하시면 꼭 적어 주세요.</small></div>' +
        '<input class="trap" name="site" tabindex="-1" autocomplete="off" aria-hidden="true">' +
        '<div class="card stack"><p><strong>개인정보 안내</strong></p><p>적어 주신 이름, 전화번호, 기도 제목, 심방 희망일을 기도와 심방에만 씁니다. 마친 뒤 30일이 지나면 지웁니다. 동의하지 않으시면 전화로 부탁하실 수 있습니다.</p><label class="agree"><input type="checkbox" name="agree">읽었고 동의합니다</label></div>' +
        '<div id="askErr" role="alert"></div><button class="btn" type="submit">남기기</button></form>' + phone);
    },
    intro: function () {
      var groups = {};
      (data.intro || []).forEach(function (i) { (groups[i.type] = groups[i.type] || []).push(i); });
      var people = groups['섬기는 분'] || [];
      delete groups['섬기는 분'];
      delete groups['새가족 안내'];
      var y = /(\d{4})년/.exec(set('창립일')), age = y ? korea().getUTCFullYear() - y[1] : 0;
      return page('교회 소개',
        '<section class="creed"><blockquote>' + esc(set('비전')) + '</blockquote><cite>' + esc(set('비전성구')) + '</cite><ul>' + set('표어').split(/\s*·\s*/).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></section>' +
        '<p class="since">' + (age > 0 ? '<b>' + age + '년</b>' : '') + '<span>' + esc(set('창립일')) + '에 세워져 오늘까지 예배드리고 있습니다.</span></p>' +
        Object.keys(groups).map(function (g) {
          return '<section><h2>' + esc(g) + '</h2>' + groups[g].map(function (i) {
            return '<article class="card story">' + photo(i.photo, i.title) + (i.title ? '<h3>' + esc(i.title) + '</h3>' : '') + '<p class="body">' + esc(i.body) + '</p></article>';
          }).join('') + '</section>';
        }).join('') +
        '<section><h2>예배 시간</h2>' + times(data.worship || [], true) + '</section>' +
        (people.length ? '<section><h2>섬기는 분</h2><ul class="people">' + people.map(function (p) {
          return '<li>' + (thumb(p.photo) || '<span class="mono" aria-hidden="true">' + esc((p.body || p.title).trim().charAt(0)) + '</span>') + '<span><small>' + esc(p.title) + '</small><strong>' + esc(p.body) + '</strong></span></li>';
        }).join('') + '</ul></section>' : '') +
        '<section><h2>오시는 길</h2>' + place() +
        '<div class="two"><a class="btn line" href="' + esc(tel(set('전화_사무실'))) + '">' + icon(PHONE) + '사무실</a><a class="btn line" href="' + esc(tel(set('전화_목양실'))) + '">' + icon(PHONE) + '목양실</a></div></section>');
    },
    live: function () { return liveView(); },
    video: function (id) {
      if (id) return videoOne(id);
      var tube = web(set('유튜브')) ? out(set('유튜브'), '유튜브 채널 보기', 'line') : '';
      if (!V.cats) { if (!V.fail) loadVideos(0); return page('예배 다시보기', liveBar() + '<p class="empty">' + (V.fail ? '영상 목록을 불러오지 못했습니다. 유튜브 채널에서 보실 수 있습니다.' : '영상을 불러오고 있습니다.') + '</p>' + tube); }
      var tabs = [{ id: 'all', name: '모든 예배' }].concat(V.cats, V.etc ? [{ id: 'etc', name: '행사·기타' }] : []);
      return page('예배 다시보기', liveBar() + '<div class="tabs" role="group" aria-label="예배 고르기">' + tabs.map(function (t) {
        return '<button type="button" class="btn line" data-w="' + esc(t.id) + '" aria-label="' + esc(t.name) + '" aria-pressed="' + (V.w === t.id) + '">' + esc(t.id === 'all' ? '모두' : t.name.replace(/(.)예배$/, '$1')) + '</button>';
      }).join('') + '</div>' + (V.rows.length ? '<ul class="videos">' + V.rows.map(videoCard).join('') + '</ul>' : '<p class="empty">' + (V.busy ? '영상을 불러오고 있습니다.' : '아직 영상이 없습니다.') + '</p>') +
        (V.more ? '<button type="button" class="btn" id="more"' + (V.busy ? ' disabled' : '') + '>' + (V.busy ? '불러오고 있습니다' : '지난 영상 더 보기') + '</button>' : '') + tube);
    },
    sermon: function (id) {
      if (id) return sermonOne(id);
      loadWed();
      var top = storyRow('talks') + (wed && wed.length ? '<section><h2>수요성경강해 자료</h2>' + wedList(wed.slice(0, 3)) + (wed.length > 3 ? '<a class="btn line" href="#/wed">수요강해 자료 모두 보기</a>' : '') + '</section>' : '');
      if (!sermons) { loadSermons(); return page('설교·칼럼', top + '<p class="empty">' + (sermonFail ? '목록을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.' : '목록을 불러오고 있습니다.') + '</p>'); }
      if (!sermons.length) return page('설교·칼럼', top + '<p class="empty">아직 올라온 설교나 칼럼이 없습니다.</p>');
      return page('설교·칼럼', top + '<section><h2>설교와 칼럼</h2><label class="stack" for="q"><strong>제목, 성경 본문, 날짜로 찾기</strong><input id="q" type="search" autocomplete="off" value="' + esc(query) + '"></label><div id="found" aria-live="polite">' + found() + '</div></section>');
    },
    talks: function () {
      var a = talkList();
      return page('1분 설교', a.length ? '<section class="reels all"><p class="meta">최근에 올라온 영상부터 보여 드립니다. 누르면 세로 화면으로 재생됩니다.</p><ul>' + a.map(function (s, i) { return reelCard(s, i === 0); }).join('') + '</ul></section>' : '<p class="empty">' + (state === 'loading' ? '영상을 불러오고 있습니다.' : '아직 올라온 1분 설교가 없습니다.') + '</p>') + '<a class="btn line" href="#/sermon">설교·칼럼으로 가기</a>';
    },
    wed: function (id) {
      if (id) return wedView(id);
      loadWed();
      return page('수요성경강해', wed && wed.length ? wedList(wed) : '<p class="empty">자료를 불러오고 있습니다.</p>');
    },
    praise: function () {
      return page('찬양·악보', '<section class="song"><img alt="" src="img/hero.jpg?v=123"><svg class="staff" aria-hidden="true" viewBox="0 0 495 132"><defs><linearGradient id="stL" x1="0" x2="495" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#FFE6C2" stop-opacity="0"/><stop offset=".15" stop-color="#FFE6C2" stop-opacity="0.75"/><stop offset=".85" stop-color="#FFE6C2" stop-opacity="0.75"/><stop offset="1" stop-color="#FFE6C2" stop-opacity="0"/></linearGradient><linearGradient id="stN" x1="0" x2="0" y1="0" y2="132" gradientUnits="userSpaceOnUse"><stop stop-color="#FFE9C9"/><stop offset="1" stop-color="#FFC98A"/></linearGradient></defs><g fill="url(#stN)"><path d="M0.0 88.8L12.4 91.3L24.8 93.8L37.1 96.0L49.5 97.9L61.9 99.6L74.2 101.0L86.6 101.9L99.0 102.6L111.4 102.8L123.8 102.6L136.1 102.1L148.5 101.2L160.9 100.0L173.2 98.5L185.6 96.7L198.0 94.7L210.4 92.5L222.8 90.2L235.1 87.9L247.5 85.6L259.9 83.4L272.2 81.3L284.6 79.3L297.0 77.6L309.4 76.1L321.8 75.0L334.1 74.1L346.5 73.6L358.9 73.4L371.2 73.6L383.6 74.1L396.0 74.9L408.4 76.1L420.8 77.5L433.1 79.1L445.5 80.9L457.9 82.8L470.2 84.8L482.6 86.8L495.0 88.8M0.0 79.3L12.4 81.7L24.8 83.9L37.1 86.0L49.5 87.8L61.9 89.3L74.2 90.5L86.6 91.3L99.0 91.8L111.4 91.9L123.8 91.6L136.1 90.9L148.5 89.9L160.9 88.6L173.2 87.0L185.6 85.1L198.0 83.1L210.4 80.9L222.8 78.6L235.1 76.2L247.5 73.9L259.9 71.7L272.2 69.6L284.6 67.7L297.0 66.0L309.4 64.6L321.8 63.5L334.1 62.7L346.5 62.3L358.9 62.2L371.2 62.5L383.6 63.2L396.0 64.1L408.4 65.4L420.8 67.0L433.1 68.7L445.5 70.7L457.9 72.8L470.2 74.9L482.6 77.1L495.0 79.3M0.0 69.8L12.4 72.0L24.8 74.1L37.1 75.9L49.5 77.6L61.9 78.9L74.2 80.0L86.6 80.6L99.0 81.0L111.4 80.9L123.8 80.5L136.1 79.8L148.5 78.6L160.9 77.2L173.2 75.5L185.6 73.6L198.0 71.5L210.4 69.2L222.8 66.9L235.1 64.6L247.5 62.2L259.9 60.0L272.2 57.9L284.6 56.1L297.0 54.4L309.4 53.1L321.8 52.0L334.1 51.4L346.5 51.0L358.9 51.1L371.2 51.5L383.6 52.2L396.0 53.4L408.4 54.8L420.8 56.5L433.1 58.4L445.5 60.5L457.9 62.8L470.2 65.1L482.6 67.4L495.0 69.8M0.0 60.3L12.4 62.3L24.8 64.2L37.1 65.9L49.5 67.4L61.9 68.6L74.2 69.5L86.6 70.0L99.0 70.2L111.4 70.0L123.8 69.5L136.1 68.6L148.5 67.4L160.9 65.9L173.2 64.1L185.6 62.1L198.0 59.9L210.4 57.6L222.8 55.2L235.1 52.9L247.5 50.5L259.9 48.3L272.2 46.3L284.6 44.4L297.0 42.8L309.4 41.5L321.8 40.6L334.1 40.0L346.5 39.7L358.9 39.9L371.2 40.4L383.6 41.3L396.0 42.6L408.4 44.1L420.8 46.0L433.1 48.1L445.5 50.3L457.9 52.8L470.2 55.3L482.6 57.8L495.0 60.3M0.0 50.8L12.4 52.6L24.8 54.4L37.1 55.9L49.5 57.2L61.9 58.2L74.2 59.0L86.6 59.3L99.0 59.4L111.4 59.1L123.8 58.4L136.1 57.4L148.5 56.1L160.9 54.5L173.2 52.6L185.6 50.5L198.0 48.3L210.4 46.0L222.8 43.6L235.1 41.2L247.5 38.8L259.9 36.6L272.2 34.6L284.6 32.8L297.0 31.2L309.4 30.0L321.8 29.1L334.1 28.6L346.5 28.5L358.9 28.7L371.2 29.4L383.6 30.4L396.0 31.8L408.4 33.5L420.8 35.5L433.1 37.7L445.5 40.2L457.9 42.7L470.2 45.4L482.6 48.1L495.0 50.8" fill="none" stroke="url(#stL)" stroke-width="1.05"/><path d="M96.2 91.5C100 91.5 104.6 88 104.6 84.4C104.6 82.2 102.9 80.8 100.5 80.8C95.8 80.8 92 84.3 92 88C92 90.2 93.8 91.5 96.2 91.5Z"/><path d="M103.2 84.5H104.6V49.8H103.2Z"/><path d="M150.4 101.4C154.4 101.4 159.3 97.7 159.3 93.9C159.3 91.6 157.5 90.2 154.9 90.2C150 90.2 146 93.8 146 97.7C146 100 147.9 101.4 150.4 101.4Z"/><path d="M190.5 85.1C194.6 85.1 199.6 81.3 199.6 77.4C199.6 75 197.8 73.5 195.1 73.5C190.1 73.5 186 77.3 186 81.2C186 83.6 188 85.1 190.5 85.1Z"/><path d="M157.8 94.0H159.3V57.1H157.8Z"/><path d="M198.1 77.5H199.6V45.9H198.1Z"/><path d="M157.8 57.1L199.6 45.9V51.5L157.8 62.8Z"/><path d="M244.5 57.8C248.7 57.8 253.8 53.9 253.8 50C253.8 47.6 251.9 46.1 249.3 46.1C244.1 46.1 240 49.9 240 53.9C240 56.3 242 57.8 244.5 57.8Z"/><path d="M240.0 53.8H241.5V91.7H240.0Z"/><path d="M296.5 49.2C300.6 49.2 305.7 45.4 305.7 41.5C305.7 39.1 303.8 37.6 301.2 37.6C296.1 37.6 292 41.4 292 45.4C292 47.8 294 49.2 296.5 49.2Z"/><path d="M336.4 34.4C340.5 34.4 345.4 30.6 345.4 26.7C345.4 24.4 343.6 23 341 23C336 23 332 26.7 332 30.6C332 32.9 334 34.4 336.4 34.4Z"/><path d="M292.0 45.3H293.5V79.0H292.0Z"/><path d="M332.0 30.5H333.5V67.4H332.0Z"/><path d="M292.0 79.0L333.5 67.4V61.6L292.0 73.2Z"/><path d="M394.2 69.1C398.1 69.1 402.8 65.5 402.8 61.8C402.8 59.6 401.1 58.2 398.6 58.2C393.8 58.2 390 61.7 390 65.5C390 67.7 391.9 69.1 394.2 69.1Z"/><path d="M401.4 61.9H402.8V26.7H401.4Z"/></g></svg>' +
        '<h2>셀라찬양단 콘티메이커</h2><p>예배 때 부를 찬양의 순서와 <span>콘티를 볼 수 있습니다.</span></p>' + (web(set('콘티메이커')) ? out(set('콘티메이커'), '콘티메이커 열기', 'light') : '') + '</section><div id="conti" class="contis">' + contiHtml() + '</div>' + songsHtml());
    },
    song: function (id) {
      var s = gift.songs.filter(function (x) { return x.id === id; })[0], back = '<a class="btn" href="#/praise">추천 찬양 더 보기</a>';
      if (!vid(id) || !s) return page('추천 찬양', '<p class="empty">' + (vid(id) && !gift.songs.length ? '찬양을 불러오고 있습니다.' : '목록에 없는 찬양입니다.') + '</p>' + back);
      return page(s.title, player(id, s.title) + out('https://www.youtube.com/watch?v=' + id, '유튜브에서 보기', 'line') + back, s.by);
    },
    news: function (id) {
      var all = data.news || [];
      if (!id) return page('소식·광고', newsList(all));
      var n = all.filter(function (x) { return x.id === id; })[0];
      if (!n) return page('소식·광고', '<p class="empty">' + (state === 'loading' ? '소식을 불러오고 있습니다.' : '게시 기간이 끝났거나 없는 소식입니다.') + '</p><a class="btn" href="#/news">소식 목록 보기</a>');
      return page(n.title, '<article class="story">' + tag(n.type) + ' <span class="meta">' + esc(n.eventDate ? '행사 ' + day(n.eventDate) : day(n.date)) + '</span>' + photo(n.photo, n.title) + '<p class="body">' + esc(n.body) + '</p></article><a class="btn line" href="#/news">소식 목록 보기</a>');
    },
    community: function (id, sub) {
      if (id && sub === 'new') return writeView(id, null);
      if (id && sub === 'qtnew') return writeView(id, null, 'qt');
      if (id) return orgView(id, sub || '');
      skin = 'warm';
      var names = [], groups = {}, r = loadBoard('recent', {}), n = (r && r.count) || {};
      (data.orgs || []).forEach(function (o) {
        if (!groups[o.group]) { groups[o.group] = []; names.push(o.group); }
        groups[o.group].push(o);
      });
      return page('기관별 커뮤니티', storyRow('stories') + (r && r.rows && r.rows.length ? '<section><h2>새로 올라온 글</h2>' + postList(r.rows, true) + '</section>' : '') + names.map(function (g, k) {
        return '<section class="street"><h2>' + esc(g) + '</h2><ul class="homes">' + groups[g].map(function (o, i) {
          var has = n[o.id] ? '글 ' + n[o.id] + '개' : o.talent ? '달란트 점수판' : links(o).length ? '연결 사이트 ' + links(o).length + '곳' : '';
          return '<li><a href="#/community/' + encodeURIComponent(o.id) + '">' + house(k * 3 + i, o) + '<strong>' + esc(o.name) + '</strong>' + (has ? '<small>' + has + '</small>' : '') + '</a></li>';
        }).join('') + '</ul></section>';
      }).join(''));
    },
    story: function (id) { return storyView(id); },
    love: function () { return loveView(); },
    help: function () {
      var g = {}, all = data.helps || [];
      all.forEach(function (h) { (g[h.group] = g[h.group] || []).push(h); });
      return page('돕는 교회·기관', (all.length ? '<p>우리 교회가 돕는 교회와 기관, 선교사님 ' + all.length + '곳입니다.</p>' : '') + (all.length ? Object.keys(g).map(function (k) {
        return '<section><h2>' + esc(k) + '</h2><ul class="helps">' + g[k].map(function (h) {
          return '<li><strong>' + esc(h.name) + '</strong>' + (h.who ? '<span>' + esc(h.who) + '</span>' : '') + (h.intro ? '<p class="body">' + esc(h.intro) + '</p>' : '') + (web(h.url) ? out(h.url, '누리집 보기', 'line') : '') + '</li>';
        }).join('') + '</ul></section>';
      }).join('') : '<p class="empty">' + (state === 'loading' ? '불러오고 있습니다.' : '아직 올라온 곳이 없습니다.') + '</p>'));
    },
    post: function (id, sub) { return sub === 'edit' ? writeView('', id) : postView(id); }
  };

  /* ---------- 이웃사랑·나눔 ----------
     교회의 나눔을 전한 신문 기사예요. 기사는 신문사 화면에서 읽어요 */
  var LOVE = { rows: null, at: '', busy: false, fail: false, finding: false, say: '', more: false, pics: false, bad: {} };
  var GIFTS = {
    '연탄 나눔': ['#F1DDD0', '<g fill="#3B3F4A"><rect x="9" y="22" width="30" height="17" rx="5"/><ellipse cx="24" cy="22" rx="15" ry="7" fill="#565C6B"/></g><g fill="#23262E"><circle cx="24" cy="22" r="1.700"/><circle cx="17.500" cy="22" r="1.500"/><circle cx="30.500" cy="22" r="1.500"/><circle cx="21" cy="18.800" r="1.300"/><circle cx="27" cy="18.800" r="1.300"/><circle cx="21" cy="25.300" r="1.300"/><circle cx="27" cy="25.300" r="1.300"/></g><path d="M24 14c-4-3-1-5-1-8 4 2 6 5 1 8Z" fill="#F08A2C"/>'],
    '쌀 나눔': ['#E3EFD3', '<path d="M13 15c-5 7-6 17-3 23 1 2 3 3 5 3h18c2 0 4-1 5-3 3-6 2-16-3-23Z" fill="#FFF9EA" stroke="#B99B5E" stroke-width="2"/><path d="M14 8h20l-2 7H16Z" fill="#F3E3B8" stroke="#B99B5E" stroke-width="2" stroke-linejoin="round"/><path d="M24 34V23M24 27c-4 0-5-2-5-5 3 0 5 2 5 5Zm0 0c4 0 5-2 5-5-3 0-5 2-5 5Z" stroke="#4F8A3A" stroke-width="2" fill="#7DB55F" stroke-linecap="round"/>'],
    '겨울나기 나눔': ['#DCE9F8', '<rect x="7" y="30" width="34" height="9" rx="4.500" fill="#3E74BF"/><rect x="7" y="21" width="34" height="9" rx="4.500" fill="#F2C14E"/><rect x="7" y="12" width="34" height="9" rx="4.500" fill="#E4755E"/><path d="M19 12v27M29 12v27" stroke="#fff" stroke-width="2.500"/>'],
    '성금 기탁': ['#FBE1E1', '<path d="M24 31c-9-6-12-10-12-15a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 5-3 9-12 15Z" fill="#DE4F57"/><path d="M8 38c5-5 9-4 13-2h7c3 0 3 4 0 4h-6M28 39l8-5c3-2 5 1 3 3l-8 6H17l-9-2" fill="none" stroke="#8A5A3C" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>'],
    '이웃 나눔': ['#E6E0F7', '<path d="M7 23 24 9l17 14" fill="none" stroke="#5A46B0" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 22v18h24V22L24 12Z" fill="#fff"/><path d="M24 35c-6-4-7-6-7-9a3.600 3.600 0 0 1 7-1 3.600 3.600 0 0 1 7 1c0 3-1 5-7 9Z" fill="#E4755E"/>'],
    '표창': ['#FBEFC9', '<path d="M16 25 11 41l7-2 4 5 3-14M32 25l5 16-7-2-4 5-3-14" fill="#3E74BF"/><circle cx="24" cy="19" r="13" fill="#F2B632"/><path d="m24 11 2.400 5 5.500.700-4 3.800 1 5.500-4.900-2.700-4.900 2.700 1-5.500-4-3.800 5.500-.700Z" fill="#fff"/>']
  };
  function loadLove() {
    if (LOVE.busy || LOVE.rows || LOVE.fail) return;
    LOVE.busy = true;
    call('action=love').then(function (d) { if (!d.ok) throw new Error(d.error); loveSet(d); lovePics(4); })
      .catch(function () { LOVE.fail = true; })
      .then(function () { LOVE.busy = false; if (here(/^#\/love/)) render(); LOVE.fail = false; });
  }
  function loveSet(d) { LOVE.rows = d.rows; LOVE.at = d.at; LOVE.more = d.more; }
  /* 새 기사의 대표 사진은 화면을 먼저 보여 준 뒤에 뒤에서 조용히 찾아요 */
  function lovePics(n) {
    if (!LOVE.more || !n || LOVE.pics) return;
    LOVE.pics = true;
    call('action=lovePics').then(function (d) { LOVE.pics = false; if (!d.ok || LOVE.finding) return; loveSet(d); if (here(/^#\/love/)) { render(); lovePics(n - 1); } }).catch(function () { LOVE.pics = false; });
  }
  /* 사진이 열리지 않으면 같은 나눔을 쓴 다른 신문의 사진으로 바꾸고, 그래도 없으면 사진 자리를 없애요 */
  function lovePic(g) {
    if (g.own) { var o = thumb(g.own).replace('sz=w300', 'sz=w1000').replace('class="mini"', 'class="lvpic"').replace('alt=""', 'alt="' + esc(g.title) + ' 사진"'); if (o) return o; }
    var p = (g.pics || []).filter(function (x) { return !LOVE.bad[x.src]; })[0];
    return p ? '<a class="lvpic" href="' + esc(p.url) + '" target="_blank" rel="noopener" aria-label="' + esc(p.name) + ' 기사 보기"><img loading="lazy" referrerpolicy="origin" alt="" src="' + esc(p.src) + '"></a>' : '';
  }
  app.addEventListener('error', function (e) {
    var i = e.target, li = i.tagName === 'IMG' && i.closest('.lvpic') && i.closest('li'); if (!li) return;
    LOVE.bad[i.getAttribute('src')] = true;
    var g = (LOVE.rows || [])[+li.dataset.n], h = g ? lovePic(g) : '', a = i.closest('.lvpic');
    if (h) a.outerHTML = h; else { a.remove(); li.classList.add('bare'); }
  }, true);
  function loveView() {
    loadLove();
    var years = [], by = {};
    (LOVE.rows || []).forEach(function (g) { var y = g.date.slice(0, 4); if (!by[y]) { by[y] = []; years.push(y); } by[y].push(g); });
    var m = /^\d{4}-(\d\d)-(\d\d) (\d\d:\d\d)/.exec(LOVE.at || '');
    return page('이웃사랑·나눔', '<div class="lvword"><blockquote>자녀들아 우리가 말과 혀로만 사랑하지 말고 오직 행함과 진실함으로 하자</blockquote><cite>요한일서 3:18</cite></div>' +
      '<div class="lvintro"><p>추운 겨울 누군가의 방이 따뜻해지기를, 한 끼 밥상이 든든해지기를 기도하며 이웃의 문을 두드려 왔습니다.</p><p>크지 않은 정성이지만, 먼저 받은 사랑이 있어 나눌 수 있었습니다. 그 걸음을 여기에 모았습니다.</p></div>' +
      (LOVE.rows ? '<div class="lvbar"><span><small>마지막 확인</small>' + (m ? +m[1] + '월 ' + +m[2] + '일' : '아직 없음') + '</span><button type="button" class="btn" id="loveNow"' + (LOVE.finding ? ' disabled' : '') + '>' +
        (LOVE.finding ? '찾고 있습니다' : '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.300 6.300M20 5v6h-6"/></svg>기사 업데이트') + '</button><p role="status">' + esc(LOVE.say) + '</p></div>' : '') +
      (years.length ? years.map(function (y) {
        var kinds = by[y].map(function (g) { return GIFTS[g.kind] ? g.kind : '이웃 나눔'; }).filter(function (k, i, a) { return a.indexOf(k) === i; }); // 그해 나눔의 종류마다 그림 하나
        return '<section class="lvyear"><h2>' + y + '년' + kinds.map(function (k) { return '<svg role="img" aria-label="' + k + '" viewBox="0 0 48 48" style="background:' + GIFTS[k][0] + '">' + GIFTS[k][1] + '</svg>'; }).join('') + '</h2><ul>' + by[y].map(function (g) {
          var img = lovePic(g);
          return '<li data-n="' + LOVE.rows.indexOf(g) + '"' + (img ? '' : ' class="bare"') + '>' + img + '<div><small>' + +g.date.slice(5, 7) + '월 ' + +g.date.slice(8) + '일, <span>' + esc(g.kind) + '</span></small><strong>' + esc(g.title) + '</strong></div><p>' +
            g.links.filter(function (a) { return /^https?:\/\//.test(a.url); }).map(function (a) { return '<a href="' + esc(a.url) + '" target="_blank" rel="noopener" aria-label="' + esc(a.name) + ' 기사 보기">' + esc(a.name) + '</a>'; }).join('') + '</p></li>';
        }).join('') + '</ul></section>';
      }).join('') + '<p class="meta">신문사 이름을 누르면 그 신문의 기사로 갑니다.</p><div class="lvword end"><blockquote>임금이 대답하여 가라사대 내가 진실로 너희에게 이르노니 너희가 여기 내 형제 중에 지극히 작은 자 하나에게 한 것이 곧 내게 한 것이니라 하시고</blockquote><cite>마태복음 25:40</cite><p>우리 곁의 이웃 한 분 한 분을 주님 대하듯 섬기겠습니다.</p></div>' : '<p class="empty">' + (LOVE.fail ? '불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.' : LOVE.rows ? '아직 모은 기사가 없습니다.' : '불러오고 있습니다.') + '</p>'));
  }
  app.addEventListener('click', function (e) {
    if (!e.target.closest('#loveNow') || LOVE.finding) return;
    LOVE.finding = true; LOVE.say = '신문 기사를 찾고 있습니다. 조금만 기다려 주세요.'; render();
    call('action=loveNow').then(function (d) {
      if (!d.ok) { LOVE.say = d.error === 'busy' ? '지금 다른 분이 찾고 있습니다. 잠시 뒤 다시 눌러 주세요.' : '기사를 찾지 못했습니다. 잠시 뒤 다시 눌러 주세요.'; return; }
      loveSet(d); lovePics(2);
      LOVE.say = d.added ? '새 기사 ' + d.added + '건을 더했습니다.' : d.soon ? '방금 확인했습니다. 새 기사가 없습니다.' : '새로 나온 기사가 없습니다.';
    }).catch(function () { LOVE.say = '인터넷 연결을 확인하고 다시 눌러 주세요.'; })
      .then(function () { LOVE.finding = false; if (here(/^#\/love/)) { render(); var b = document.getElementById('loveNow'); if (b) b.focus({ preventScroll: true }); } });
  });

  /* ---------- 주보 불러오기, 부탁 보내기 ---------- */
  var got = {}, askSent = false, askDirty = false;
  function fetched(action, id) {
    var k = action + '/' + id;
    if (!Object.prototype.hasOwnProperty.call(got, k)) {
      got[k] = 'wait';
      call('action=' + action + '&id=' + encodeURIComponent(id)).then(function (d) { got[k] = d.ok ? d : 'none'; }).catch(function () { got[k] = 'fail'; })
        .then(function () { if (here(/^#\/bulletin/)) render(); if (got[k] === 'fail') delete got[k]; });
    }
    return got[k];
  }
  var ASK_SAY = { ask_many: '잠시 부탁이 많이 들어왔습니다. 10분 뒤에 다시 보내시거나 전화해 주세요.', bad_value: '전화번호를 확인해 주세요.', busy: '잠시 뒤 다시 눌러 주세요.' };
  app.addEventListener('submit', function (e) {
    if (e.target.id !== 'ask') return;
    e.preventDefault();
    var f = e.target.elements, b = e.target.querySelector('[type=submit]'), box = document.getElementById('askErr');
    function bad(m, x) { box.innerHTML = '<p class="error">' + esc(m) + '</p>'; b.disabled = false; b.textContent = '남기기'; if (x) x.focus(); }
    if (!f.body.value.trim() && !f.day.value) return bad(f.day.validity.badInput ? '심방 희망일을 다시 골라 주세요.' : '기도 제목이나 심방 희망일을 남겨 주세요.', f.body);
    if (f.day.value && f.day.value < iso(korea())) return bad('심방 희망일은 오늘이나 그 뒤로 골라 주세요.', f.day);
    if (!f.name.value.trim()) return bad('이름을 적어 주세요.', f.name);
    if (f.day.value && !f.phone.value.trim()) return bad('심방을 원하시면 전화번호를 적어 주세요.', f.phone);
    if (!f.agree.checked) return bad('개인정보 안내를 읽고 동의해 주세요.', f.agree);
    b.disabled = true; b.textContent = '보내고 있습니다'; box.innerHTML = '';
    fetch(window.CHURCH_API, { method: 'POST', body: JSON.stringify({ action: 'ask', kind: f.day.value ? '심방 부탁' : '기도 부탁', day: f.day.value, name: f.name.value, phone: f.phone.value, body: f.body.value, agree: true, site: f.site.value }) })
      .then(function (r) { return r.json(); }).then(function (d) {
        if (!d.ok) return bad(ASK_SAY[d.error] || '보내지 못했습니다. 다시 눌러 주세요.');
        askSent = true; askDirty = false; if (here(/^#\/ask/)) render(true);
      }).catch(function () { bad('인터넷 연결을 확인하고 다시 눌러 주세요.'); });
  });

  /* ---------- 예배 영상 ---------- */
  var V = { w: 'all', cats: null, etc: false, rows: [], more: false, busy: false, fail: false, n: 0 }, films = {};
  function vid(id) { return /^[\w-]{11}$/.test(id || '') ? id : ''; }
  function player(id, title, play, api) {
    // 전체 화면은 유튜브의 오른쪽 아래 단추를 그대로 써요. 한 번 더 누르면 돌아와요
    return vid(id) ? '<div class="player"><div class="screen"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '?rel=0&playsinline=1' + (play ? '&autoplay=1' : '') + (api ? '&enablejsapi=1&origin=' + encodeURIComponent(location.origin) : '') + '" title="' + esc(title) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></div>' : '';
  }
  /* 전체 화면이 되면 휴대폰을 돌리지 않아도 가로로 보여 주고, 닫으면 원래대로 돌려놔요. */
  function fullEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (n) {
    document.addEventListener(n, function () {
      var f = fullEl(), o = window.screen && screen.orientation;
      if (!f && taleFull) { taleFull = false; setTimeout(function () { if (taleFrom && here(/^#\/story\//)) history.back(); }, 120); } // 뒤로 가기 한 번에 목록까지 돌아와요
      try { if (f && o && o.lock && cur !== 'story' && !taleFull) o.lock('landscape').catch(function () {}); else if (!f && o && o.unlock) o.unlock(); } catch (e) { /* 지원하지 않는 휴대폰 */ }
    });
  });
  /* ---------- 중앙교회 스토리 ----------
     교회 채널에 쇼츠를 올리면 저절로 늘어나요. 설교 쇼츠는 설교 화면의 '1분 설교'로 가요. 동그라미를 누르면 세로 화면으로 재생돼요 */
  var taleFrom = null, taleFull = false; // 1분 설교를 누른 자리, 우리가 연 전체 화면인지
  var lastStory = '', TALES = { stories: ['중앙교회 스토리', '#/community', '기관별 커뮤니티'], talks: ['1분 설교', '#/sermon', '설교·칼럼'] };
  function taleOf(id) { return storyList('talks').some(function (s) { return s.id === id; }) ? 'talks' : 'stories'; }
  function storyList(k) { return (data[k] || []).filter(function (s) { return vid(s.id); }); }
  /* 1분 설교: 목사님 얼굴이 잘 보이게 세로(9:16) 둥근 사각형 카드, 최신이 맨 왼쪽, 좌우로 밀어 보기, 10편이 넘으면 「모든 1분 설교 보기」 */
  var REEL_MAX = 10;
  function talkList() {
    return storyList('talks').map(function (s, i) { return [s, i]; }).sort(function (x, y) { return String(y[0].up || y[0].date || '').localeCompare(String(x[0].up || x[0].date || '')) || x[1] - y[1]; }).map(function (x) { return x[0]; });
  }
  function reelCard(s, first) {
    return '<li><a class="reel" href="#/story/' + s.id + '"><span class="rthumb"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + s.id + '/hqdefault.jpg">' + (first ? '<span class="rnew">최신</span>' : '') +
      '<svg aria-hidden="true" viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" fill="rgba(12,24,44,.5)" stroke="#fff" stroke-width="2"/><path d="M25 19 42 30 25 41Z" fill="#fff"/></svg></span><strong>' + esc(s.title) + '</strong>' + (s.date ? '<small>' + esc(day(s.date, true)) + '</small>' : '') + (s.service ? '<small class="rsvc">' + esc(s.service) + '</small>' : '') + '</a></li>';
  }
  function talkRow() {
    var a = talkList(); if (!a.length) return '';
    var many = a.length > REEL_MAX;
    return '<section class="reels"><div class="rhead"><h2>1분 설교</h2>' + (many ? '<a href="#/talks">모든 1분 설교 보기 ›</a>' : '') + '</div><ul>' + a.slice(0, REEL_MAX).map(function (s, i) { return reelCard(s, i === 0); }).join('') +
      (many ? '<li><a class="reel rall" href="#/talks"><span class="rthumb"><span>모든 1분 설교<br>보기<b>' + a.length + '편</b></span></span></a></li>' : '') + '</ul></section>';
  }
  function storyRow(k) {
    if (k === 'talks') return talkRow();
    var a = storyList(k);
    return a.length ? '<section class="tales"><h2>' + TALES[k][0] + '</h2><ul id="tales">' + a.map(function (s) {
      return '<li><a href="#/story/' + s.id + '"><span class="orb"><span><img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + s.id + '/hqdefault.jpg"></span></span><strong>' + esc(s.title) + '</strong></a></li>';
    }).join('') + '</ul></section>' : '';
  }
  function storyView(id) {
    var k = taleOf(id), a = k === 'talks' ? talkList() : storyList(k), n = -1; a.forEach(function (s, i) { if (s.id === id) n = i; });
    if (n < 0) return page('중앙교회 스토리', '<p class="empty">' + (state === 'loading' ? '영상을 불러오고 있습니다.' : '숨겨졌거나 없는 영상입니다.') + '</p><a class="btn" href="#/community">기관별 커뮤니티로 가기</a>');
    skin = 'telling'; lastStory = id;
    var round = k === 'talks' && a.length > 1; // 1분 설교는 끝까지 가면 처음으로 돌아와요
    if (round) setTimeout(talkLoop, 0);
    var go = function (i, t) { if (round) i = (i + a.length) % a.length; return a[i] ? '<a class="btn" data-tale href="#/story/' + a[i].id + '">' + t + '</a>' : '<span></span>'; };
    // 1분 설교는 단추 없이 화면 가득 나와요. 뒤로 가기가 없는 아이폰과 주소로 바로 연 때만 작은 닫기를 둬요
    if (k === 'talks') return '<div class="tale full"><div class="tbar"><h1 class="sr">' + esc(a[n].title) + '</h1>' + (IPHONE || !taleFrom ? '<a class="tclose" data-tale href="' + TALES[k][1] + '" aria-label="닫기">' + icon('<path d="M11 11 31 31M31 11 11 31"/>') + '</a>' : '') + '</div>' + player(id, a[n].title, true, round) + '</div>';
    return '<div class="tale"><div class="tbar"><h1>' + esc(a[n].title) + '</h1><a class="btn" data-tale href="' + TALES[k][1] + '">닫기</a></div>' +
      player(id, a[n].title, true, round) + (a.length > 1 ? '<div class="tturn">' + go(n - 1, '앞 영상') + '<span class="tnum">' + (n + 1) + ' / ' + a.length + '</span>' + go(n + 1, '다음 영상') + '</div>' : '') + '</div>';
  }
  /* ---------- 1분 설교 이어 듣기 ----------
     한 편이 끝나면 다음 편을 같은 재생기에 불러와요. 재생기를 새로 만들면 아이폰이 소리 나는 자동 재생을 막아요.
     유튜브가 쇼츠를 저절로 되풀이할 때는 '끝남'을 알려 주지 않을 수 있어서, 시간이 끝에서 처음으로 돌아간 것도 함께 봐요 */
  var ytWait = null, loopNow = null; // 이 파일의 YT는 청소년부 메뉴라서, 유튜브 것은 꼭 window.YT로 불러요
  function ytApi() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    return ytWait || (ytWait = new Promise(function (ok, no) {
      var s = document.createElement('script');
      window.onYouTubeIframeAPIReady = ok;
      s.src = 'https://www.youtube.com/iframe_api'; s.onerror = function () { ytWait = null; s.remove(); no(); };
      document.head.appendChild(s);
    }));
  }
  function talkLoop() {
    var f = app.querySelector('.tale iframe'); if (!f || f.dataset.loop) return;
    f.dataset.loop = '1';
    ytApi().then(function () {
      if (!f.isConnected) return;
      var me = { f: f, go: null, busy: false, onplay: null, onstop: null }, was = 0, bad = 0, p = new window.YT.Player(f, { events: {
        onReady: function () {
          me.go = function (id) { was = 0; p.loadVideoById(id); talkShow(id); };
          loopNow = me; talkSwipe(f, p, me);
          var t = setInterval(function () {
            if (!f.isConnected) { clearInterval(t); if (loopNow === me) loopNow = null; return; }
            var c = p.getCurrentTime() || 0, d = p.getDuration() || 0;
            if (d > 5 && was > d - 1.5 && c < 1.5) next(); else was = c;
          }, 250);
        },
        onStateChange: function (e) { if (e.data === 1) { bad = 0; if (me.onplay) me.onplay(); } if (e.data === 2 && me.onstop) me.onstop(); if (e.data === 0) next(); },
        onError: function () { if (++bad < talkList().length) setTimeout(next, 1500); } // 볼 수 없는 영상은 건너뛰어요
      } });
      function next() {
        if (!me.go || me.busy || !f.isConnected) return;
        var a = talkList(), n = a.map(function (s) { return s.id; }).indexOf(lastStory);
        if (a.length) me.go(a[(n + 1) % a.length].id);
      }
    }).catch(function () { /* 이어 듣기만 안 되고 보던 영상은 그대로 나와요 */ });
  }
  /** 쇼츠처럼 위로 밀면 다음 편, 아래로 밀면 앞 편. 유튜브 화면은 손가락 움직임을 알려 주지 않아서 투명한 막을 덮어 받아요.
      맨 아래 재생 막대 자리는 비워 둬요. 눌러도 재생이 안 되는 휴대폰과 아이폰은 유튜브 단추를 직접 누를 수 있게 막을 잠깐 걷어요 */
  function talkSwipe(f, p, me) {
    var box = f.closest('.player'); if (!box) return;
    var add = function (tag, cls) { var x = document.createElement(tag); x.className = cls; if (tag === 'img') x.alt = ''; box.appendChild(x); return x; };
    var up = add('img', 'tpic tup'), down = add('img', 'tpic tdown'), cover = add('img', 'tpic tcover'), pad = add('div', 'tpad');
    var from = null, hide = 0, full = 0, held = false; // full: 전체 화면을 켠 때, held: 손으로 멈췄는지
    cover.hidden = true;
    function near(n) { var a = talkList(), i = a.map(function (s) { return s.id; }).indexOf(lastStory); return a[(i + n + a.length) % a.length].id; }
    function pic(id) { return 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'; }
    function move(y, slow) { box.style.transition = slow ? 'transform .22s ease-out' : 'none'; box.style.transform = y ? 'translateY(' + y + ')' : ''; }
    function clear() { clearTimeout(hide); cover.hidden = true; }
    function on() { return p.getPlayerState() === 1 || p.getPlayerState() === 3; }
    me.onplay = function () {
      held = false; pad.classList.add('on'); clear();
      if (!full) { full = Date.now(); talkFull(); }
    };
    me.onstop = function () { if (!held && full && Date.now() - full < 2500) setTimeout(function () { if (!held && !on()) p.playVideo(); }, 250); }; // 전체 화면으로 바뀌며 멈췄으면 이어서 틀어요
    if (!IPHONE) pad.classList.add('on');
    if (p.getPlayerState() === 1) me.onplay();
    else [0, 700, 1800].forEach(function (t) { setTimeout(function () { if (f.isConnected && !held && !full && !on()) p.playVideo(); }, t); }); // 저절로 시작하지 않으면 다시 틀어 봐요
    function turn(n) {
      var id = near(n);
      me.busy = true; held = false; move(n > 0 ? '-100%' : '100%', true);
      setTimeout(function () {
        me.busy = false; if (!f.isConnected) return;
        cover.src = pic(id); cover.hidden = false; clearTimeout(hide); hide = setTimeout(clear, 3000); // 새 영상이 나올 때까지 그 영상의 그림을 보여 줘요
        move(0); me.go(id);
      }, 230);
    }
    pad.addEventListener('pointerdown', function (e) {
      if (me.busy || from || !e.isPrimary) return;
      from = { y: e.clientY, x: e.clientX, t: Date.now() };
      up.src = pic(near(-1)); down.src = pic(near(1));
      try { pad.setPointerCapture(e.pointerId); } catch (x) { /* 괜찮아요 */ }
    });
    pad.addEventListener('pointermove', function (e) { if (from && e.isPrimary) move(Math.round(e.clientY - from.y) + 'px'); });
    pad.addEventListener('pointerup', function (e) {
      if (!from || !e.isPrimary) return;
      var dy = e.clientY - from.y, dx = e.clientX - from.x, ms = Date.now() - from.t; from = null;
      if (Math.abs(dy) > Math.abs(dx) && (Math.abs(dy) > box.clientHeight * .18 || Math.abs(dy) > 40 && ms < 350)) return turn(dy < 0 ? 1 : -1);
      move(0, true);
      if (Math.abs(dy) < 10 && Math.abs(dx) < 10) { // 톡 누르면 멈추고 다시 누르면 이어져요
        if (p.getPlayerState() === 1) { held = true; p.pauseVideo(); }
        else { held = false; p.playVideo(); setTimeout(function () { if (f.isConnected && !held && !on()) pad.classList.remove('on'); }, 1500); }
      }
      if (full) talkFull();
    });
    pad.addEventListener('pointercancel', function () { from = null; move(0, true); });
  }
  /** 재생기는 그대로 두고 제목, 번호, 단추, 주소만 바꿔요 */
  function talkShow(id) {
    var box = document.createElement('div'); box.innerHTML = storyView(id);
    ['.tbar', '.tturn'].forEach(function (q) { var x = app.querySelector('.tale ' + q), y = box.querySelector(q); if (x && y) x.innerHTML = y.innerHTML; });
    history.replaceState(null, '', '#/story/' + id); lastHash = location.hash;
    var h = app.querySelector('.tale h1'); if (h) document.title = h.textContent + ' - ' + set('교회이름');
  }
  /* 영상을 여러 개 넘겨 보아도 뒤로 가기를 한 번 누르면 보던 화면으로 돌아가요 */
  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tale]'); if (!b) return;
    e.preventDefault();
    var m = /^#\/story\/(.+)/.exec(b.getAttribute('href'));
    if (!m && taleFrom) return history.back();
    location.replace(b.getAttribute('href'));
  });
  /* 1분 설교를 누르면 그 자리를 기억해요. 전체 화면은 영상이 나오기 시작한 뒤에 켜요(talkFull). 먼저 켜면 영상이 멈춘 채로 시작해요 */
  app.addEventListener('click', function (e) {
    var b = e.target.closest('a.reel[href^="#/story/"]'); if (!b || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var ul = b.closest('ul');
    taleFrom = { h: location.hash, y: window.scrollY, x: ul ? ul.scrollLeft : 0 };
  });
  /** 휴대폰 전체 화면. 손을 댄 지 몇 초 안에만 켜져요. 못 쓰는 휴대폰은 앱 화면을 가득 채운 채로 둬요 */
  function talkFull() {
    var el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!f || !taleFrom || taleFull || fullEl()) return;
    taleFull = true;
    try {
      var p = f.call(el, { navigationUI: 'hide' });
      if (p && p.then) p.then(function () { if (!here(/^#\/story\//) && fullEl()) document.exitFullscreen(); }, function () { taleFull = false; });
    } catch (x) { taleFull = false; }
  }
  /** 1분 설교에서 돌아오면 전체 화면을 닫고, 누르기 전에 보던 자리로 가요 */
  function taleBack() {
    var t = taleFrom; taleFrom = null;
    if (taleFull) { taleFull = false; if (fullEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
    if (!t || t.h !== location.hash) return;
    window.scrollTo(0, t.y);
    var ul = app.querySelector('.reels ul'); if (ul) ul.scrollLeft = t.x;
  }
  function videoCard(v) { return film('#/video/' + v.id, v.id, v.title, day(v.date, true)); }
  function film(href, id, title, sub) {
    return vid(id) ? '<li><a class="film" href="' + esc(href) + '"><span class="thumb"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + id + '/mqdefault.jpg"><svg aria-hidden="true" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="rgba(12,24,44,.62)" stroke="#fff" stroke-width="2"/><path d="M25 19 42 30 25 41Z" fill="#fff"/></svg></span><strong>' + esc(title) + '</strong><small>' + esc(sub) + '</small></a></li>' : '';
  }
  /* ---------- 사영리 ----------
     영상은 한국CCC 공식 채널의 것을 그대로 불러와요. 그림 네 장과 설명은 우리 앱에서 새로 만들었어요. */
  var GOSPEL = 'UqhXlxiLrDU', BY = '영상: 한국대학생선교회(CCC) 공식 유튜브';
  var LAWS = [
    ['하나님은 당신을\n사랑하십니다', '하나님은 우리를 사랑으로 지으셨고, 함께 살며 참된 기쁨을 누리기를 바라십니다.', '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 저를 믿는 자마다 멸망치 않고 영생을 얻게 하려 하심이니라', '요한복음 3:16', '빛이 비치는 땅에 한 사람이 서 있는 그림'],
    ['죄가 그 사이를\n갈라놓았습니다', '사람은 하나님을 떠나 제 뜻대로 살다가 그 사랑을 잃어버렸습니다. 착한 일이나 노력만으로는 이 틈을 건널 수 없습니다.', '모든 사람이 죄를 범하였으매 하나님의 영광에 이르지 못하더니', '로마서 3:23', '땅이 갈라져 사람과 빛이 멀어진 그림'],
    ['예수님이\n길이 되셨습니다', '예수 그리스도께서 우리 죄를 대신해 십자가에서 죽으시고 다시 살아나셔서, 하나님께 가는 길을 여셨습니다.', '우리가 아직 죄인 되었을 때에 그리스도께서 우리를 위하여 죽으심으로 하나님께서 우리에게 대한 자기의 사랑을 확증하셨느니라', '로마서 5:8', '갈라진 틈 위에 십자가가 다리로 놓인 그림'],
    ['예수님을 마음에\n모셔 들입니다', '예수님을 나의 구주와 주님으로 믿고 받아들이면, 하나님의 자녀가 되어 새 삶을 시작합니다.', '영접하는 자 곧 그 이름을 믿는 자들에게는 하나님의 자녀가 되는 권세를 주셨으니', '요한복음 1:12', '한 사람이 십자가 다리를 건너 빛으로 가는 그림']
  ];
  function scene(n, alt) {
    var man = '<g class="man"><circle cx="0" cy="-31" r="7"/><path d="M-8 0V-13a8 9 0 0 1 16 0V0Z"/></g>';
    return '<svg preserveAspectRatio="xMidYMid slice" class="scene s' + n + '" role="img" aria-label="' + alt + '" viewBox="0 0 320 170"><defs><linearGradient id="sk' + n + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17306A"/><stop offset=".62" stop-color="#6F8CC6"/><stop offset="1" stop-color="#FFC27A"/></linearGradient><radialGradient id="gl' + n + '"><stop offset="0" stop-color="#FFF6DC"/><stop offset=".35" stop-color="#FFDf9A" stop-opacity=".85"/><stop offset="1" stop-color="#FFC878" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="320" height="170" fill="url(#sk' + n + ')"/><g class="sun"><circle cx="262" cy="72" r="70" fill="url(#gl' + n + ')"/><circle cx="262" cy="72" r="17" fill="#FFF8E6"/></g>' +
      (n === 1 ? '<path class="land" d="M0 120H320V170H0Z"/>' : '<path class="land l" d="M0 120H112L104 145 110 170H0Z"/><path class="land r" d="M208 120H320V170H212L218 146Z"/>') +
      (n > 2 ? '<g class="cross"><path d="M98 113H222V123H98Z"/><path d="M155 66H165V123H155ZM139 80H181V90H139Z"/></g>' : '') +
      '<g transform="translate(' + (n === 1 ? 178 : 62) + ' ' + (n === 4 ? 113 : 120) + ')">' + man + '</g></svg>';
  }
  function gospel() {
    return '<section class="gospel" id="gospel"><h2>사영리</h2><p>하나님을 만나는 길을 네 가지로 풀어 쓴 이야기입니다. 교회가 처음이신 분도 편하게 보실 수 있습니다.</p>' +
      '<h3>그림으로 보는 사영리</h3>' +
      deck(LAWS.map(function (l, i) {
        return '<article class="slide dark law">' + scene(i + 1, l[4]) + '<div><h2>' + l[0] + '</h2><p>' + l[1] + '</p><blockquote>' + l[2] + '<cite>' + l[3] + '</cite></blockquote></div></article>';
      })) + '<h3>영상으로 보는 사영리</h3>' +
      '<div id="gfilm"><button type="button" class="film" data-play aria-label="사영리 영상 보기. ' + BY + '"><span class="thumb"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + GOSPEL + '/mqdefault.jpg"><svg aria-hidden="true" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="rgba(12,24,44,.62)" stroke="#fff" stroke-width="2"/><path d="M25 19 42 30 25 41Z" fill="#fff"/></svg></span><small class="by">' + BY + '</small></button></div></section>';
  }
  app.addEventListener('click', function (e) {
    if (!e.target.closest('[data-play]')) return;
    var b = document.getElementById('gfilm');
    b.innerHTML = player(GOSPEL, '사영리에 대하여 들어 보셨습니까?').replace('?rel=0', '?autoplay=1&rel=0') + '<p class="meta">' + BY + '</p>';
  });
  /** 오늘의 추천 찬양: 채널마다 한 곡씩, 날마다 다른 곡 */
  var songTurn = 0;
  function songsHtml() {
    var by = {}, names = [];
    gift.songs.forEach(function (s) { if (!vid(s.id)) return; if (!by[s.by]) { by[s.by] = []; names.push(s.by); } by[s.by].push(s); });
    if (!names.length) return '';
    var n = Math.floor(Date.parse(iso(korea()) + 'T00:00:00Z') / 864e5) + songTurn;
    return '<section id="songs"><h2>오늘의 추천 찬양</h2><ul class="videos">' + names.map(function (k, i) { var a = by[k], s = a[(n * 7 + i * 3) % a.length]; return film('#/song/' + s.id, s.id, s.title, s.by); }).join('') + '</ul><button type="button" class="btn line" id="moreSongs">다른 찬양 추천받기</button><p class="meta">각 찬양팀 유튜브 채널에서 많이 듣는 곡입니다.</p></section>';
  }
  app.addEventListener('click', function (e) {
    if (e.target.id !== 'moreSongs') return;
    songTurn++; var box = document.getElementById('songs'); box.outerHTML = songsHtml();
    document.getElementById('songs').scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  function here(re) { return re.test(location.hash); }
  function loadVideos(from) {
    var my = ++V.n; V.busy = true; V.fail = false;
    call('action=videos&w=' + encodeURIComponent(V.w) + '&from=' + from).then(function (d) {
      if (my !== V.n) return;
      if (!d.ok) throw new Error(d.error);
      V.cats = d.cats; V.etc = d.etc; V.more = d.more; V.rows = from ? V.rows.concat(d.rows) : d.rows;
    }).catch(function () { if (my === V.n && !V.rows.length) { V.cats = null; V.fail = true; } })
      .then(function () { if (my !== V.n) return; V.busy = false; if (here(/^#\/video\/?$/)) render(); V.fail = false; });
  }
  /* ---------- 실시간 예배 ----------
     방송이 시작되면 띠가 빨갛게 바뀌고, 이 화면을 열어 두었으면 저절로 재생돼요 */
  var L = { live: null, next: null, at: 0, known: false, busy: false, seen: null, over: false };
  function liveBar() {
    var v = L.live, t = liveNext();
    return '<a class="livebar' + (v ? ' on' : '') + '" href="#/live" data-livebar><img alt="" src="' + (v ? 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg' : 'img/hero.jpg?v=123') + '" onerror="this.remove()"><span class="lb">' +
      '<small>' + (v ? '방송 중' : t && t[0] !== '지금은' ? '다음 실시간 예배' : '실시간 예배') + '</small><strong>' + esc(v ? v.title : t ? t[3] : '온라인예배') + '</strong>' +
      (v ? '<span>지금 함께 예배드리고 있습니다</span>' : t ? '<span>' + esc(t[0] === '지금은' ? '방송을 기다리고 있습니다' : t[1] + ' ' + t[2]) + '</span>' : '') +
      '<b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500 19.500 12 7 19.500Z" fill="currentColor"/></svg>' + (v ? '바로 보기' : '실시간 예배 보기') + '</b></span></a>';
  }
  /** 첫 화면의 '온라인예배': 실시간 예배와 지난 예배를 나란히 둬요 */
  function duo() {
    var v = L.live, t = liveNext(), nb = function (x) { return '<span>' + esc(x) + '</span> '; };
    return '<div class="duo" id="duo"><a href="#/live"' + (v ? ' class="on"' : '') + '>' + icon(LIVE[2]) + '<strong>' + (v ? '지금 방송 중' : '실시간 예배') + '</strong><small>' + (v ? esc(v.title) : t ? nb(t[1]) + nb(t[2]) : '방송 보기') + '</small></a>' +
      '<a href="#/video">' + icon(MENU[1][2]) + '<strong>지난 예배</strong><small>다시보기</small></a></div>';
  }
  /** 짧게 적은 다음 방송: ['다음 예배', '내일', '오후 11:00', '송구영신예배'] */
  function liveNext() {
    var n = L.next, w, near = function (k, d) { return ['오늘', '내일', '모레'][k] || day(d); };
    if (n) { var h = +n.at.slice(11, 13), d = n.at.slice(0, 10); return ['방송 예정', near(gap(d), d), (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + n.at.slice(14), n.title]; }
    w = nextWorship(false);
    return w ? (w.live ? ['지금은', '예배', '시간입니다', w.x.title] : ['다음 예배', near(w.n, w.date), w.x.time, w.x.title]) : null;
  }
  function liveWhen() {
    var n = L.next, w;
    if (n) { var d = n.at.slice(0, 10), h = +n.at.slice(11, 13); return '방송 예정: ' + when(gap(d), d) + ' ' + (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + n.at.slice(14); }
    w = nextWorship(false);
    return w ? (w.live ? '예배 시간입니다. 방송을 기다리고 있습니다' : '다음 예배: ' + when(w.n, w.date) + ' ' + w.x.time) : '';
  }
  function liveView() {
    var v = L.live, tube = web(set('유튜브')) ? out(set('유튜브').replace(/\/$/, '') + '/streams', '유튜브 채널에서 보기', 'line') : '', again = '<a class="btn line" href="#/video">지난 예배 다시보기</a>';
    if (v) L.seen = v.id;
    if (v) return page('실시간 예배', '<p class="liveon"><b>방송 중</b><strong>' + esc(v.title) + '</strong></p>' +
      (v.embed ? player(v.id, v.title, true) + '<p class="meta">소리가 나지 않거나 멈춰 있으면 화면 가운데를 한 번 눌러 주세요.</p>' : '<p class="card">이 방송은 유튜브에서만 볼 수 있습니다.</p>') +
      '<div id="liveend" role="status"></div>' + out('https://www.youtube.com/watch?v=' + v.id, '유튜브에서 보기', v.embed ? 'line' : '') + again);
    return page('실시간 예배', '<div class="card livewait"><span aria-hidden="true">' + icon(LIVE[2]) + '</span><h2>' + (L.known ? '지금은 방송이 없습니다' : L.at ? '방송을 확인하지 못했습니다' : '방송을 찾고 있습니다') + '</h2><p>' + esc(liveWhen()) + '</p><p class="meta">이 화면을 열어 두시면 방송이 시작될 때 저절로 나옵니다.</p><button type="button" class="btn" id="liveask">방송 다시 확인하기</button></div>' +
      (data.video ? '<section><h2>최근 예배</h2><ul class="videos">' + videoCard(data.video) + '</ul></section>' : '') + again + tube);
  }
  function askLive() {
    if (L.busy || !window.CHURCH_API) return Promise.resolve();
    L.busy = true;
    return call('action=live').then(function (d) {
      if (!d.ok || d.unknown) throw new Error('live');
      L.known = true; L.live = d.live && vid(d.live.id) ? d.live : null; L.next = d.next;
      if (d.done && d.done !== L.done) { L.done = d.done; newVideo(d.done); }
    }).catch(function () { /* 잠깐 끊긴 것이면 보던 방송을 그대로 둬요 */ }).then(function () { L.busy = false; L.at = Date.now(); paintLive(); });
  }
  /** 방송이 끝나 새 영상이 올라오면 최근 예배와 예배 다시보기를 새로 읽어요 */
  function newVideo(id) {
    if (V.cats && !(V.rows[0] && V.rows[0].id === id)) { if (here(/^#\/video\/?$/)) loadVideos(0); else V.cats = null; }
    if (!(data && data.video && data.video.id === id)) refresh(true);
  }
  function paintLive() {
    var top = document.getElementById('livetop'); // 첫 화면에서는 방송 중일 때 맨 위로 올라와요
    if (top) { top.innerHTML = L.live ? liveBar() : ''; document.getElementById('duo').outerHTML = duo(); }
    document.querySelectorAll('[data-livebar]').forEach(function (b) { b.outerHTML = liveBar(); });
    navLive();
    if (!here(/^#\/live/)) return;
    var on = app.querySelector('.player'), end = document.getElementById('liveend');
    if (!on || L.live && L.live.id !== L.seen) return render();
    if (end) end.innerHTML = L.live ? '' : '<p class="card">방송이 끝났습니다.</p>' + (L.seen === L.done ? '<a class="btn" href="#/video/' + esc(L.seen) + '">이 예배 다시보기</a>' : ''); // 보던 화면은 끊지 않아요
  }
  /** 방송 중에는 아래 '예배' 단추가 바로 방송으로 가요 */
  function navLive() {
    var a = document.querySelector('#nav a[data-n="video"]'); if (!a) return;
    a.classList.toggle('air', !!L.live); a.setAttribute('href', L.live ? '#/live' : '#/video'); a.querySelector('span').textContent = L.live ? '방송 중' : '예배';
  }
  setInterval(function () {
    if (document.hidden) return;
    var w = nextWorship(false), soon = w && !w.n && w.x.at !== null && w.x.at - (korea().getUTCHours() * 60 + korea().getUTCMinutes()) < 25;
    if (Date.now() - L.at > (here(/^#\/live/) ? 40e3 : L.live || soon ? 60e3 : 300e3)) askLive();
  }, 10e3);
  setTimeout(askLive, 600);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - L.at > 30e3) askLive(); });
  app.addEventListener('click', function (e) {
    var b = e.target.closest('#liveask'); if (!b) return;
    b.disabled = true; b.textContent = '확인하고 있습니다'; askLive();
  });
  function videoOne(id) {
    var back = '<a class="btn line" href="#/video">다른 영상 보기</a>';
    if (!vid(id)) return page('예배 다시보기', '<p class="empty">없는 영상입니다.</p>' + back);
    var f = films[id];
    if (!f) {
      films[id] = 'wait';
      call('action=video&id=' + id).then(function (d) { films[id] = d.ok ? d.row : 'none'; }).catch(function () { films[id] = 'fail'; })
        .then(function () { if (location.hash === '#/video/' + id) render(); if (films[id] === 'fail') delete films[id]; });
      f = 'wait';
    }
    if (typeof f === 'string') return page('예배 다시보기', '<p class="empty">' + { wait: '영상을 불러오고 있습니다.', none: '숨겨졌거나 없는 영상입니다.', fail: '영상을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.' }[f] + '</p>' + back);
    return page(f.title, player(id, f.title) +
      (f.sermon ? '<a class="btn" href="#/sermon/' + encodeURIComponent(f.sermon.id) + '">설교 원고 보기</a>' : '') + out('https://www.youtube.com/watch?v=' + id, '유튜브에서 보기', 'line') + back, day(f.date, true));
  }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'more') { loadVideos(V.rows.length); render(); }
    if (b.dataset.w) { V.w = b.dataset.w; V.rows = []; V.more = false; loadVideos(0); var y = app.querySelector('.sheet').getBoundingClientRect().top + window.scrollY, far = window.scrollY > y; render(); if (far) window.scrollTo(0, y + 28); var on = app.querySelector('[aria-pressed="true"]'); if (on) on.focus({ preventScroll: true }); }
  });

  /* ---------- 설교·칼럼 ---------- */
  var sermons = null, sermonFail = false, sermonBusy = false, query = '', bodies = {};
  function call(q) {
    if (!window.CHURCH_API) return Promise.reject(new Error('no server'));
    return fetch(window.CHURCH_API + '?' + q).then(function (r) { return r.json(); });
  }
  function loadSermons() {
    if (sermonBusy) return;
    sermonBusy = true;
    call('action=sermons').then(function (d) { if (!d.ok) throw new Error(d.error); sermons = d.rows; sermonFail = false; })
      .catch(function () { sermonFail = true; })
      .then(function () { if (/^#\/sermon\/?$/.test(location.hash)) render(); sermonBusy = false; });
  }
  function info(s) { return [s.type, s.worship, day(s.date), s.verse, s.by].filter(Boolean).join(', '); }
  function found() {
    var words = query.toLowerCase().split(/\s+/).filter(Boolean);
    var hit = sermons.filter(function (s) {
      var t = (s.title + ' ' + info(s) + ' ' + s.date).toLowerCase();
      return words.every(function (w) { return t.indexOf(w) >= 0; });
    });
    if (!hit.length) return '<p class="empty">찾는 글이 없습니다.</p>';
    return '<ul class="list">' + hit.map(function (s) {
      var d = s.date.split('-');
      return '<li><a class="row dated" href="#/sermon/' + encodeURIComponent(s.id) + '"><span class="date"><b>' + (+d[2] || '') + '</b><span>' + (d[1] ? d[0].slice(2) + '년 ' + +d[1] + '월' : '') + '</span></span><span class="txt">' + tag(s.type) + '<strong>' + esc(s.title) + '</strong><small>' + esc([s.verse, s.worship, s.by].filter(Boolean).join(', ')) + '</small></span></a></li>';
    }).join('') + '</ul>';
  }
  /** 설교 자료 JPG를 한 장씩 넘겨 봐요 */
  /** 사진 주소. 'repo-'로 시작하면 앱에 함께 올려 둔 그림(img/dept)이에요 */
  function picUrl(id, w) { return /^repo-/.test(id) ? 'img/dept/' + id.slice(5) + '.jpg' : 'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + w; }
  function pics(ids, title) {
    ids = ids.filter(function (x) { return /^[\w-]{10,80}$/.test(x); });
    if (!ids.length) return '';
    return '<div class="photos">' + deck(ids.map(function (x, i) { return '<div class="slide pic"><img src="' + picUrl(x, 1600) + '"' + (i ? ' loading="lazy"' : '') + ' alt="' + esc(title) + ' 자료 ' + (i + 1) + '번째 장"></div>'; })) +
      (document.fullscreenEnabled || document.webkitFullscreenEnabled ? '<button type="button" class="btn line" data-big>가로로 크게 보기</button>' : '') + '</div>';
  }
  /** 온라인 주보는 책장을 넘겨 봐요 (js/book.js) */
  function book(ids, title) {
    ids = ids.filter(function (x) { return /^[\w-]{10,80}$/.test(x); });
    return ids.length ? '<div class="book" data-title="' + esc(title) + '" data-pages="' + ids.map(function (x) { return esc(picUrl(x, 1600)); }).join('&#10;') + '"></div>' : '';
  }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-big]'); if (!b) return;
    var box = b.closest('.photos');
    if (fullEl()) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    var p = (box.requestFullscreen || box.webkitRequestFullscreen).call(box);
    if (p && p.then) p.then(function () { if (screen.orientation && screen.orientation.lock) return screen.orientation.lock('landscape'); }).catch(function () {});
  });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (n) { document.addEventListener(n, function () { var b = app.querySelector('[data-big]'); if (b) b.textContent = fullEl() ? '닫기' : '가로로 크게 보기'; }); });
  /* 화면이 돌아가도 보던 장을 그대로 보여 줘요 */
  var slideNo = 0, slideW = window.innerWidth;
  window.addEventListener('resize', function () { var box = document.getElementById('slides'); if (box && slideW !== window.innerWidth) box.scrollTo({ left: slideNo * box.clientWidth, behavior: 'instant' }); slideW = window.innerWidth; });
  function sermonOne(id) {
    var back = '<a class="btn" href="#/sermon">설교·칼럼 목록 보기</a>';
    var b = Object.prototype.hasOwnProperty.call(bodies, id) ? bodies[id] : null;
    if (!b) {
      bodies[id] = 'wait';
      call('action=sermon&id=' + encodeURIComponent(id)).then(function (d) { bodies[id] = d.ok ? d.row : 'none'; })
        .catch(function () { bodies[id] = 'fail'; }).then(function () { if (location.hash === '#/sermon/' + encodeURIComponent(id)) render(); });
      b = 'wait';
    }
    if (typeof b === 'string') {
      if (b === 'fail') delete bodies[id];
      return page('설교·칼럼', '<p class="empty">' + { wait: '글을 불러오고 있습니다.', none: '숨겨졌거나 없는 글입니다.', fail: '글을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.' }[b] + '</p>' + back);
    }
    return page(b.title, pics(b.pics || [], b.title) + (b.body ? '<article class="story"><p class="body">' + esc(b.body) + '</p></article>' : '') +
      (/^[\w-]{10,80}$/.test(b.file || '') ? '<iframe class="pdf" src="https://drive.google.com/file/d/' + b.file + '/preview" title="' + esc(b.title) + ' 원고" loading="lazy"></iframe>' + out('https://drive.google.com/file/d/' + b.file + '/view', '원고 크게 보기') : '') + back, info(b));
  }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-share]');
    if (!b) return;
    var box = document.getElementById('slides'), text = (b.dataset.share === 'now' ? box.children[slideAt(box)].dataset.text : b.dataset.share) + '\n\n' + set('교회이름') + ' ' + location.href.split('#')[0].split('?')[0];
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { b.textContent = '복사했습니다. 붙여 넣어 보내세요.'; }).catch(function () {});
  });

  /* ---------- 앱 공유 ----------
     카카오톡은 콘티메이커처럼 단추가 달린 카드로 보내고, 카드를 쓸 수 없으면 휴대폰의 공유 창을 열어요 */
  var APP_URL = 'https://cncc1944.github.io/church/', QR = 'img/qr.png', CARD = 'img/share-card.jpg', shareSay = '', cardFile = null;
  function shareText() { return set('교회이름') + ' 앱입니다.\n예배 영상, 주보, 말씀, 찬양, 교회 소식을 휴대폰에서 볼 수 있습니다.'; }
  function shareView() {
    if (!cardFile && window.File) { cardFile = 'wait'; fetch(CARD).then(function (r) { return r.blob(); }).then(function (b) { cardFile = new File([b], '창녕중앙교회_앱.jpg', { type: 'image/jpeg' }); }).catch(function () { cardFile = null; }); }
    if (!window.Kakao) loadKakao().catch(function () {}); // 누르자마자 열리게 미리 받아요
    return page('앱 공유하기', '<div class="card sharebox"><img src="' + QR + '" width="984" height="984" alt="교회 앱으로 이어지는 QR 코드"><p>휴대폰 카메라로 비추면 앱이 열립니다.</p><p class="link">' + APP_URL.replace('https://', '').replace(/\/$/, '') + '</p></div>' +
      '<div class="stack one"><button type="button" class="btn kakao" data-send="kakao">카카오톡으로 보내기</button><button type="button" class="btn" data-send="sms">문자로 링크 보내기</button>' +
      (navigator.share ? '<button type="button" class="btn line" data-send="file">링크와 QR 그림 함께 보내기</button>' : '') + '<button type="button" class="btn line" data-send="copy">링크 복사하기</button><a class="btn line" href="' + QR + '" download="창녕중앙교회_앱_QR.png">QR 그림 저장하기</a></div>' +
      '<p class="meta" id="sharesay" role="status">' + esc(shareSay) + '</p><a class="btn line" href="#/all">전체 메뉴로</a>');
  }
  function loadKakao() {
    return loadKakao.p = loadKakao.p || new Promise(function (ok, no) {
      var t = document.createElement('script'); t.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.2/kakao.min.js'; t.onload = ok; t.onerror = function () { loadKakao.p = null; no(new Error('kakao')); }; document.head.appendChild(t);
    }).then(function () { if (!window.Kakao.isInitialized()) window.Kakao.init(set('카카오키') || '030604c8d2cf972727be08e514e93ba0'); });
  }
  function sayShare(t) { shareSay = ''; var b = document.getElementById('sharesay'); if (b) b.textContent = t; }
  function sendFile() {
    var o = { title: set('교회이름') + ' 앱', text: shareText() + '\n' + APP_URL };
    if (cardFile && cardFile !== 'wait' && navigator.canShare && navigator.canShare({ files: [cardFile] })) o.files = [cardFile]; else o = { title: o.title, text: shareText(), url: APP_URL };
    return navigator.share(o).catch(function (e) { if (e && e.name !== 'AbortError') sayShare('공유 창을 열지 못했습니다. 링크를 복사해 보내 주세요.'); });
  }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-send]'); if (!b) return;
    var how = b.dataset.send;
    if (how === 'sms') { location.href = 'sms:' + (IPHONE ? '&' : '?') + 'body=' + encodeURIComponent(shareText() + '\n' + APP_URL); return; }
    if (how === 'file') { sendFile(); return; }
    if (how === 'copy') {
      (navigator.clipboard ? navigator.clipboard.writeText(APP_URL) : Promise.reject()).then(function () { sayShare('링크를 복사했습니다. 보낼 곳에 붙여 넣어 주세요.'); }).catch(function () { sayShare('복사하지 못했습니다. 위의 주소를 길게 눌러 복사해 주세요.'); });
      return;
    }
    sayShare('카카오톡을 열고 있습니다.');
    var L = { mobileWebUrl: APP_URL, webUrl: APP_URL }, base = location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/, '');
    loadKakao().then(function () { return window.Kakao.Share.scrapImage({ imageUrl: base + CARD }); }).then(function (up) {
      window.Kakao.Share.sendDefault({ objectType: 'feed',
        content: { title: set('교회이름') + ' 앱', description: '예배 영상, 주보, 말씀, 찬양, 교회 소식을 한곳에서 봅니다.', imageUrl: up.infos.original.url, imageWidth: 800, imageHeight: 800, link: L },
        buttons: [{ title: '앱 열기', link: L }, { title: '예배 다시보기', link: { mobileWebUrl: APP_URL + '#/video', webUrl: APP_URL + '#/video' } }] });
      sayShare('');
    }).catch(function (e) {
      if (/[?&]check=/.test(location.search)) { var why = ''; try { why = JSON.stringify(e, Object.getOwnPropertyNames(Object(e))).slice(0, 500); } catch (x) {} sayShare('점검: ' + why); return; } // 점검할 때만 까닭을 보여요
      // 카카오에 이 사이트가 아직 등록되지 않았거나 인터넷이 막힌 때
      sayShare(navigator.share ? "카카오톡 카드를 만들지 못했습니다. '링크와 QR 그림 함께 보내기'를 눌러 카카오톡을 골라 주세요." : '카카오톡 카드를 만들지 못했습니다. 링크를 복사해 보내 주세요.');
    });
  });

  /* ---------- 찬양 콘티 (셀라찬양단 콘티메이커에서 읽어 와요) ----------
     보는 화면은 콘티메이커의 공유 보기(share.html)예요. present=1 전자악보, live=1 인도자 화면 따라가기 */
  var CONTI_API = 'https://script.google.com/macros/s/AKfycbwHOLKGkWo_qeHH8pbK66S5bIkETsMD5_46DlpMZIKf9pD-9MO1ZjtZKrTpaxzfk8L3Lw/exec';
  var K = { box: null, busy: false, fail: false, at: 0, live: '', lead: '', timer: 0 };
  function conti(o) { return fetch(CONTI_API, { method: 'POST', body: JSON.stringify(o) }).then(function (r) { return r.json(); }).then(function (d) { if (!d.ok) throw new Error(d.error); return d; }); }
  function contiBox() {
    if (!K.box) { try { K.box = JSON.parse(localStorage.getItem('church_conti2')); localStorage.removeItem('church_conti'); } catch (e) { /* 처음 */ } }
    return (K.box = K.box || { now: 0, c: {}, s: {} });
  }
  /** 예배 이름이 적힌 콘티만, 날짜가 최근인 순서로. 시험용은 빼요 */
  function contiList() {
    var c = contiBox().c;
    return Object.keys(c).map(function (id) { return c[id]; }).filter(function (x) { return x.service && x.songs.length && !/테스트|시험/.test(x.title); })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.up - a.up; });
  }
  /** 그 콘티의 예배가 끝나는 때(분). 예배 시간을 알면 두 시간 반 뒤, 모르면 그날 밤까지로 봐요. 송구영신예배처럼 자정을 넘겨도 맞아요 */
  function contiEnd(c) {
    var k = Math.round(Date.parse(c.date + 'T00:00:00Z') / 864e5); if (isNaN(k)) return 0;
    var n = c.service.replace(/\s/g, ''), w = dayPlan(gap(c.date)).list.filter(function (x) { var t = x.title.replace(/\s/g, ''); return x.at !== null && n && (t.indexOf(n) >= 0 || n.indexOf(t) >= 0); })[0];
    return k * 1440 + (w ? w.at + 150 : 1440);
  }
  /** 이번 찬양: 아직 끝나지 않은 예배 가운데 가장 가까운 것. 앞으로의 콘티가 없으면 가장 최근 것 */
  function contiNear(list) {
    var now = korea().getTime() / 6e4;
    return list.map(function (c) { return { c: c, end: contiEnd(c) }; }).filter(function (x) { return x.end > now; }).sort(function (a, b) { return a.end - b.end || b.c.up - a.c.up; }).map(function (x) { return x.c; });
  }
  function loadConti() {
    if (K.busy || Date.now() - K.at < 60000) return;
    K.busy = true; K.fail = false;
    var box = contiBox();
    conti({ action: 'pull', since: Math.max(0, box.now - 60000) }).then(function (d) {
      (d.songs || []).forEach(function (x) { box.s[x.id] = String(x.title || ''); });
      (d.contis || []).forEach(function (x) {
        if (x.deleted) delete box.c[x.id];
        else box.c[x.id] = { id: x.id, title: String(x.title || ''), date: String(x.date || ''), service: String(x.service || ''), up: x.updatedAt || 0, songs: (x.items || []).map(function (i) {
          return [i.songId].concat((i.mix || []).map(function (m) { if (!box.s[m.songId] && m.title) box.s[m.songId] = String(m.title); return m.songId; })); }) };
      });
      box.now = d.now; K.at = Date.now(); save('church_conti2', JSON.stringify(box));
    }).catch(function () { K.fail = true; }).then(function () { K.busy = false; paintConti(); peek(); });
  }
  function paintConti() { var b = document.getElementById('conti'); if (b) b.innerHTML = contiHtml(); }
  /** 지금 인도자가 실시간으로 넘기고 있는 콘티가 있는지 */
  function peek() {
    if (!document.getElementById('conti') || document.hidden) return;
    var all = contiList(), near = contiNear(all).slice(0, 3), look = near.concat(all.filter(function (c) { return near.indexOf(c) < 0 && gap(c.date) <= 0; }).slice(0, 1));
    Promise.all(look.map(function (c) {
      return conti({ action: 'liveGet', c: c.id }).then(function (r) { var l = r.live; return l && !l.end && r.now - (l.ts || 0) < 600000 ? { id: c.id, lead: l.lead } : null; }).catch(function () { return null; });
    })).then(function (all) {
      var on = all.filter(Boolean)[0] || { id: '', lead: '' };
      if (on.id !== K.live) { K.live = on.id; K.lead = on.lead; paintConti(); }
    });
  }
  function songName(id) { return String(contiBox().s[id] || '').replace(/\s*\(믹스\)\s*$/, '').trim(); }
  /** 번호가 붙는 목록: 콘티메이커와 똑같이 믹스한 곡은 1-1, 1-2, 1-3 */
  function songRows(c) {
    return c.songs.map(function (ids, i) {
      return ids.map(function (id, k) { var t = songName(id); return t ? '<li data-n="' + (i + 1) + (ids.length > 1 ? '-' + (k + 1) : '') + '"' + (k ? ' class="mixed"' : '') + '>' + esc(t) + '</li>' : ''; }).join('');
    }).join('');
  }
  /** 번호가 없는 곳의 곡 이름들. 이어 부르는 믹스 곡은 '첫 곡 - 둘째 곡 - 셋째 곡'처럼 한 곡으로 이어 적어요 */
  function songs(c) {
    return c.songs.map(function (ids) {
      return ids.map(songName).filter(function (t, i, a) { return t && t !== a[i - 1]; }).join(' - ');
    }).filter(Boolean);
  }
  function contiHtml() {
    setTimeout(loadConti, 0);
    if (!K.timer) K.timer = setInterval(peek, 20000);
    var list = contiList();
    if (!list.length) return '<p class="empty">' + (K.fail ? '콘티를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.' : K.at ? '아직 올라온 콘티가 없습니다.' : '콘티를 불러오고 있습니다.') + '</p>';
    var next = contiNear(list)[0], top = list.filter(function (c) { return c.id === K.live; })[0] || next || list[0], name = next ? '이번 찬양' : '최근 찬양', on = top.id === K.live, some = K.all ? list : list.slice(0, 10);
    return '<section><h2>' + (on ? '지금 예배 찬양' : name) + '</h2><article class="card conti">' + (on ? '<p class="onair">지금 ' + esc(K.lead || '인도자') + '님이 함께 보기를 진행하고 있습니다</p>' : '') +
      '<h3>' + esc(top.title) + '</h3><p class="meta">' + esc([day(top.date, true), top.service].filter(Boolean).join(', ')) + '</p><ol class="songs">' + songRows(top) + '</ol>' +
      '<button type="button" class="btn' + (on ? ' line' : '') + '" data-conti="' + esc(top.id) + '" data-mode="present">악보 보기</button>' +
      '<button type="button" class="btn' + (on ? ' live' : ' line') + '" data-conti="' + esc(top.id) + '" data-mode="live"><i class="rec" aria-hidden="true"></i>실시간 예배악보 함께 보기</button>' +
      '<p class="meta">함께 보기를 누르면 인도자가 넘기는 대로 악보가 저절로 넘어갑니다.</p></article></section>' +
      '<section><h2>콘티 리스트</h2><ul class="list">' + some.map(function (c) {
        var d = c.date.split('-'), t = c === top ? (on ? '지금 예배' : name) : gap(c.date) > 0 ? '예정' : '';
        return '<li><button type="button" class="row dated" data-conti="' + esc(c.id) + '" data-mode="present"><span class="date"><b>' + (+d[2] || '') + '</b><span>' + (d[1] ? d[0].slice(2) + '년 ' + +d[1] + '월' : '') + '</span></span><span class="txt">' + (t ? '<span class="tag">' + t + '</span>' : '') + '<strong>' + esc(c.title) + '</strong><small>' + esc(songs(c).join(', ')) + '</small></span></button></li>';
      }).join('') + '</ul>' + (some.length < list.length ? '<button type="button" class="btn line" data-contiall>지난 콘티 더 보기 (' + (list.length - some.length) + '개)</button>' : '') + '</section>';
  }
  app.addEventListener('click', function (e) {
    if (e.target.closest('[data-contiall]')) { K.all = true; return paintConti(); }
    var b = e.target.closest('[data-conti]');
    if (!b || b.disabled) return;
    var label = b.innerHTML;
    b.disabled = true; if (b.classList.contains('btn')) b.textContent = '악보를 여는 중입니다';
    conti({ action: 'makeShare', id: b.dataset.conti }).then(function (d) {
      var home = set('콘티메이커').replace(/[^\/]*$/, '');
      location.href = home + 'share.html#c=' + encodeURIComponent(b.dataset.conti) + '&t=' + encodeURIComponent(d.token) + '&' + b.dataset.mode + '=1';
      setTimeout(function () { b.disabled = false; b.innerHTML = label; }, 4000);
    }).catch(function () { b.disabled = false; b.innerHTML = label; if (b.classList.contains('btn')) b.textContent = '열지 못했습니다. 다시 눌러 주세요'; });
  });

  /* ---------- 수요성경강해 자료 (wed 폴더) ---------- */
  var wed = null, wedOne = {};
  function file(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function loadWed() {
    if (wed) return;
    wed = [];
    file('wed/index.json').then(function (d) { wed = d; if (here(/^#\/(sermon|wed)\/?$/)) render(); }).catch(function () { wed = null; });
  }
  function wedList(list) {
    return '<ul class="list">' + list.map(function (w) {
      var d = w.date.split('-');
      return '<li><a class="row dated" href="#/wed/' + esc(w.date) + '"><span class="date"><b>' + +d[2] + '</b><span>' + d[0].slice(2) + '년 ' + +d[1] + '월</span></span><span class="txt"><span class="tag">' + esc(w.series) + '</span><strong>' + esc(w.title) + '</strong><small>' + esc(w.verse) + '</small></span></a></li>';
    }).join('') + '</ul>';
  }
  function wedCard(c, i, n) {
    return '<article class="slide' + (c.tone === 'dark' ? ' dark' : '') + '" aria-label="' + n + '장 가운데 ' + (i + 1) + '장">' + (c.eyebrow ? '<p class="eye">' + esc(c.eyebrow) + '</p>' : '') + (c.title ? '<h2>' + esc(c.title) + '</h2>' : '') +
      (c.big ? '<p class="big">' + esc(c.big) + '</p>' : '') + (c.note ? '<p class="note">' + esc(c.note) + '</p>' : '') +
      (c.items ? '<ul>' + c.items.map(function (t) { return '<li>' + (t.n ? '<b>' + esc(t.n) + '</b>' : '') + '<div>' + (t.h ? '<strong>' + esc(t.h) + '</strong>' : '') + '<p>' + esc(t.t) + '</p>' + (t.s || []).map(function (x) { return '<small>' + esc(x) + '</small>'; }).join('') + '</div></li>'; }).join('') + '</ul>' : '') + '</article>';
  }
  function wedView(id) {
    var back = '<a class="btn line" href="#/wed">수요강해 자료 모두 보기</a>';
    if (!/^\d{4}-\d\d-\d\d$/.test(id)) return page('수요성경강해', '<p class="empty">없는 자료입니다.</p>' + back);
    var d = wedOne[id];
    if (!d) {
      d = wedOne[id] = 'wait';
      file('wed/' + id + '.json').then(function (x) { wedOne[id] = x; }).catch(function (e) { wedOne[id] = /404/.test(e.message) ? 'none' : 'fail'; })
        .then(function () { if (location.hash === '#/wed/' + id) render(); if (wedOne[id] === 'fail') delete wedOne[id]; });
    }
    if (typeof d === 'string') return page('수요성경강해', '<p class="empty">' + { wait: '자료를 불러오고 있습니다.', none: '없는 자료입니다.', fail: '자료를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.' }[d] + '</p>' + back);
    return page(d.title, deck(d.cards.map(function (c, i) { return wedCard(c, i, d.cards.length); })) + back, '수요성경강해 ' + d.series + ', ' + day(d.date, true));
  }
  /** 옆으로 넘겨 보는 틀. 한 장이면 버튼을 빼요 */
  function deck(slides, prev, next) {
    return '<div class="deck"><div class="slides" id="slides" tabindex="0" aria-label="옆으로 밀어서 넘겨 보세요">' + slides.join('') + '</div>' + (slides.length < 2 ? '' :
      '<div class="turn"><button type="button" class="btn line" data-go="-1" disabled>' + (prev || '이전') + '</button><span id="count" aria-live="polite">1 / ' + slides.length + '</span><button type="button" class="btn" data-go="1">' + (next || '다음') + '</button></div>') + '</div>';
  }
  function slideAt(box) { return Math.round(box.scrollLeft / box.clientWidth); }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]'), box = document.getElementById('slides');
    if (b && box) box.scrollTo({ left: (slideAt(box) + +b.dataset.go) * box.clientWidth, behavior: 'smooth' });
  });
  app.addEventListener('scroll', function (e) {
    if (e.target.id !== 'slides') return;
    var i = slideAt(e.target); clearTimeout(slideAt.t); slideAt.t = setTimeout(function () { if (document.contains(e.target)) slideNo = slideAt(e.target); }, 250);
    var n = e.target.children.length, t = (i + 1) + ' / ' + n, c = document.getElementById('count');
    if (c.textContent !== t) c.textContent = t;
    app.querySelector('[data-go="-1"]').disabled = i === 0; app.querySelector('[data-go="1"]').disabled = i === n - 1;
  }, true);


  /* ---------- 기관 게시판 ----------
     비밀글을 여는 일과 이름 가리기는 모두 서버가 해요. 연 비밀글의 비밀번호는 앱을 닫으면 잊어요. */
  var B = { got: {}, name: '', n: 0, rows: {}, pw: {} }, boardDirty = false, shots = [];
  try { B.name = localStorage.getItem('church_name') || ''; } catch (e) { /* 저장 못 하는 휴대폰 */ }
  function keep(k, v) { B[k] = v; try { if (v) localStorage.setItem('church_' + k, v); else localStorage.removeItem('church_' + k); } catch (e) { /* 이번에만 씀 */ } }
  var BOARD_SAY = {
    many_links: '인터넷 주소는 두 개까지만 적을 수 있습니다.', wrong_pw: '글 비밀번호가 맞지 않습니다.', locked: '여러 번 틀려 잠시 잠겼습니다. 10분 뒤에 다시 해 주세요.', short_pw: '글 비밀번호는 네 글자 이상이어야 합니다.',
    many: '지금 글이 많이 올라오고 있습니다. 10분 뒤에 다시 해 주세요.', many_pics: '사진은 세 장까지 올릴 수 있습니다.', bad_file: '올릴 수 없는 사진입니다. 다른 사진을 골라 주세요.', not_found: '글이 내려갔거나 볼 수 없는 글입니다.',
    need: '비어 있는 칸이 있습니다', too_long: '글이 너무 깁니다', busy: '다른 분이 올리고 있습니다. 잠시 뒤 다시 눌러 주세요.', net: '인터넷 연결을 확인하고 다시 해 주세요.'
  };
  function send(action, o) {
    return fetch(window.CHURCH_API, { method: 'POST', body: JSON.stringify(Object.assign({ action: action }, o)) }).then(function (r) { return r.json(); }).catch(function () { throw { code: 'net' }; }).then(function (d) {
      if (d.ok) return d;
      throw { code: d.error, detail: d.detail };
    });
  }
  function boardSay(e) { var m = BOARD_SAY[e.code] || '문제가 생겼습니다. 다시 해 주세요.'; return e.detail ? e.detail + ': ' + m : m; }
  /** 받아 둔 것이 있으면 돌려주고, 없으면 받아 온 뒤 화면을 다시 그려요 */
  function loadBoard(action, o) {
    var k = action + JSON.stringify(o), my = B.n;
    if (B.got[k]) return B.got[k];
    B.got[k] = { wait: true };
    var p = window.CHURCH_API ? send(action, o) : Promise.reject({ code: 'net' });
    p.catch(function (e) { return { fail: e }; })
      .then(function (d) { if (my !== B.n) return; B.got[k] = d; if (here(/^#\/(community|post|note)/) && !boardDirty && !typing()) render(); });
    return B.got[k];
  }
  function links(o) {
    var out = [];
    if (web(o.url)) out.push({ name: o.name + ' 앱 열기', url: o.url });
    (o.links || []).forEach(function (l) { if (web(l.url)) out.push(l); });
    if (/셀라/.test(o.name) && web(set('콘티메이커')) && !out.some(function (l) { return l.url === set('콘티메이커'); })) out.push({ name: '콘티메이커 열기', url: set('콘티메이커') });
    return out;
  }
  function wrote(t) { var d = String(t || '').split(' '); return d[0] === iso(korea()) ? '오늘 ' + (d[1] || '') : day(d[0], d[0].slice(0, 4) !== iso(korea()).slice(0, 4)); }
  function postList(rows, withOrg) {
    return '<ul class="list">' + rows.map(function (p) {
      return '<li><a class="row" href="#/post/' + encodeURIComponent(p.id) + '"><span>' + (p.pin && !withOrg ? '<span class="tag ad">고정</span> ' : '') + (withOrg ? '<span class="tag">' + esc(p.orgName) + (p.room ? ' QT' : '') + '</span> ' : '') + (p.secret ? '<span class="tag only">비밀글</span>' : '') + '</span><strong>' + esc(p.title) + '</strong><small>' +
        esc([p.name, wrote(p.at), p.pics ? '사진 ' + p.pics + '장' : '', p.replies ? '댓글 ' + p.replies : ''].filter(Boolean).join(', ')) + '</small></a></li>';
    }).join('') + '</ul>';
  }
  function waitOr(r, title, back) {
    if (r.wait) return page(title, '<p class="empty">불러오고 있습니다.</p>');
    return page(title, '<p class="empty">' + esc(boardSay(r.fail)) + '</p>' + back);
  }
  /* 기관마다 불 켜진 집 한 채. 지붕 색은 묶음마다, 모양은 집마다 조금씩 달라요 */
  var skin = '';
  /* 비스듬히 본 작은 집. 지붕색은 기관 색, 모양은 네 가지로 바뀌어요 */
  function house(n, o) {
    var t = window.CHURCH_ORG(o.name), c = isYouth(o) ? ['#4A35C9', '#7C5CFF'] : [t.acc, t.hill], a = n % 4;
    function box(x, y, w, h, f, r) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" fill="' + f + '"/>'; }
    function win(x, y, w) { return box(x - 1.5, y - 1.5, w + 3, 17, '#fff', 2) + box(x, y, w, 14, '#FFD98A', 1) + '<path d="M' + x + ' ' + (y + 14) + 'v-5l' + w + '-9v5z" fill="#fff" opacity=".45"/><path d="M' + (x + w / 2) + ' ' + y + 'v14" stroke="#fff" stroke-width="1.4"/>'; }
    function tree(x, y, r) { return '<path d="M' + x + ' ' + y + 'v-' + r * 1.6 + '" stroke="#8C7460" stroke-width="2.2" stroke-linecap="round"/><circle cx="' + x + '" cy="' + (y - r * 1.9) + '" r="' + r + '" fill="#7FBBA2"/><path d="M' + x + ' ' + (y - r * 2.9) + 'a' + r + ' ' + r + ' 0 0 1 0 ' + r * 2 + 'z" fill="#69A98F"/>'; }
    function fir(x, y, h) { return '<path d="M' + x + ' ' + (y - h) + 'c5 ' + h * .4 + ' 7 ' + h * .6 + ' 7 ' + h * .8 + 'a7 5 0 0 1-14 0c0-' + h * .2 + ' 2-' + h * .4 + ' 7-' + h * .8 + 'z" fill="#7FBBA2"/><path d="M' + x + ' ' + (y - h) + 'c5 ' + h * .4 + ' 7 ' + h * .6 + ' 7 ' + h * .8 + 'a7 5 0 0 1-7 5z" fill="#69A98F"/>'; }
    return '<svg class="house" viewBox="0 0 160 112" aria-hidden="true">' + box(0, 0, 160, 112, '#DCEBFA') + '<circle cx="' + (a % 2 ? 132 : 28) + '" cy="24" r="9" fill="#FFF3D6"/>' +
      '<path d="M0 84c34-14 66-10 92-3s48-6 68-2v33H0z" fill="#CDE6DC"/><path d="M0 97c44-9 92-3 160-7v22H0z" fill="#B7DACB"/>' +
      '<g' + (a % 2 ? ' transform="matrix(-1 0 0 1 160 0)"' : '') + '>' +
      (a === 0 ? tree(134, 98, 9) : a === 1 ? fir(134, 99, 34) + fir(145, 101, 24) : a === 2 ? tree(20, 99, 8) + tree(139, 97, 6) : fir(17, 100, 30)) +
      (a === 0 || a === 3 ? box(94, 22, 9, 22, '#F3EEE6', 1) + box(99, 22, 4, 22, '#DCD5CA') + box(92.500, 20, 12, 4, c[0], 1) : '') +
      '<path d="M78 58h44v40H78z" fill="#E9E4DC"/><path d="M34 98V58l22-24 22 24v40z" fill="#FFFDF8"/>' +
      '<path d="M56 31h50l22 27a2 2 0 0 1-1.600 3.200H81z" fill="' + c[1] + '"/><path d="M80 58h47.500l1 1.200a1.500 1.500 0 0 1-1 2.500H82z" fill="' + c[0] + '"/>' +
      '<path d="M31 61 56 33l25 28" fill="none" stroke="' + c[0] + '" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>' +
      (a === 2 ? '<path d="M92 52V43l8-7 8 7v9z" fill="#FFFDF8"/><path d="m90 44 10-9 10 9" fill="none" stroke="' + c[0] + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' + box(97, 43, 6, 7, '#FFD98A', 1) : '') +
      '<circle cx="56" cy="55" r="5.500" fill="#fff"/><circle cx="56" cy="55" r="4" fill="#FFD98A"/>' +
      win(87, 70, 12) + win(105, 70, 12) +
      '<path d="M48 98V78a8 8 0 0 1 16 0v20z" fill="' + c[0] + '"/><path d="M56 70a8 8 0 0 1 8 8v20h-8z" fill="' + c[1] + '"/><circle cx="60.500" cy="86" r="1.300" fill="#fff"/>' +
      '<path d="M46 98h20l7 14H36z" fill="#F4EFE4"/><g fill="#8CC7AE"><circle cx="86" cy="97" r="5"/><circle cx="94" cy="98" r="4"/><circle cx="116" cy="97" r="5"/></g><g fill="' + c[1] + '"><circle cx="85" cy="95" r="1.300"/><circle cx="93" cy="97" r="1.300"/><circle cx="117" cy="95" r="1.300"/></g></g></svg>';
  }

  /* 기관 공지, 온라인 주보, 점수판. 받아 둔 것을 먼저 보여 주고 뒤에서 새로 받아요 */
  var DEPT = {};
  function loadDept(id) {
    var d = DEPT[id] = DEPT[id] || { at: 0, news: null, talent: null, rows: null };
    if (window.CHURCH_API && !d.busy && Date.now() - d.at > 45000) {
      d.busy = true;
      Promise.all([call('action=dept&org=' + encodeURIComponent(id)), (data.orgs || []).some(function (o) { return o.id === id && o.talent; }) ? call('action=scores&org=' + encodeURIComponent(id)) : null]).then(function (a) {
        var was = JSON.stringify([d.news, d.talent, !d.rows]);
        if (a[0] && a[0].ok) { d.news = a[0].news; d.talent = a[0].talent; }
        if (a[1] && a[1].ok) { d.rows = a[1].rows; d.feed = a[1].feed || []; }
        d.fail = !(a[0] && a[0].ok);
        d.at = Date.now(); d.busy = false;
        if (was !== JSON.stringify([d.news, d.talent, !d.rows]) || d.fail) redraw(id);
      }).catch(function () { d.busy = false; d.at = Date.now() - 30000; d.fail = !d.news; redraw(id); });
    }
    return d;
  }
  function redraw(id) { if (location.hash.indexOf(id === 'CH' ? '#/note' : '#/community/' + encodeURIComponent(id)) === 0 && !boardDirty && !typing()) render(); }
  function typing() { var a = document.activeElement; return !!(a && a.closest && a.closest('.nsend,[data-note]')); }
  function orgHash(id, sub) { return id === 'CH' ? '#/note' + (sub ? '/' + encodeURIComponent(sub) : '') : '#/community/' + encodeURIComponent(id) + (sub ? '/' + encodeURIComponent(sub) : ''); }
  function newsRows(id, rows) {
    return '<ul class="list">' + rows.map(function (n) {
      return '<li><a class="row" href="' + orgHash(id, n.id) + '">' + (n.pin ? '<span><span class="tag ad">고정</span></span>' : '') + '<strong>' + esc(n.title) + '</strong><small>' + esc(day(n.date, true)) + '</small></a></li>';
    }).join('') + '</ul>';
  }
  function covers(id, rows) {
    return '<ul class="covers">' + rows.map(function (n) {
      var ok = /^[\w-]{10,80}$/.test(n.pics[0] || '');
      return '<li><a href="' + orgHash(id, n.id) + '"><span class="cover">' + (ok ? '<img loading="lazy" alt="" src="' + picUrl(n.pics[0], 600) + '">' : icon(PAPER)) + '</span><strong>' + esc(n.title) + '</strong><small>' + esc(day(n.date, true)) + '</small></a></li>';
    }).join('') + '</ul>';
  }
  /** 유치부, 어린이부, 청소년부는 기관관리자를 '선생님'이라고 불러요 */
  function isSchool(o) { return /^(유치부|어린이부|청소년부)$/.test(o.name); }
  function isYouth(o) { return /청소년부/.test(o.name); }
  /** room: 'qt'이면 청년부 QT나눔, 없으면 게시판 */
  function boardAsk(id, room) { return room ? { org: id, room: room } : { org: id }; }
  function boardPart(id, few, room) {
    var r = loadBoard('board', boardAsk(id, room)), more = B.rows[id + (room || '')] || { rows: [], more: null };
    if (r.wait || r.fail) return '<p class="empty">' + (r.wait ? '글을 불러오고 있습니다.' : esc(boardSay(r.fail))) + '</p>';
    var rows = r.rows.concat(more.rows);
    return '<a class="btn" href="' + orgHash(id, room ? 'qtnew' : 'new') + '">' + (room ? '나눔 쓰기' : '글쓰기') + '</a>' + (rows.length ? postList(few ? rows.slice(0, few) : rows) : '<p class="empty">아직 ' + (room ? '나눔이' : '글이') + ' 없습니다. 첫 ' + (room ? '나눔을' : '글을') + ' 남겨 주세요.</p>') +
      (few ? (rows.length > few ? '<a class="btn line" href="' + orgHash(id, room || 'board') + '">' + (room ? 'QT나눔' : '게시판') + ' 모두 보기</a>' : '') : (more.more === null ? r.more : more.more) ? '<button type="button" class="btn line" data-older="' + esc(id) + '" data-room="' + (room || '') + '">지난 글 더 보기</button>' : '');
  }
  function orgView(id, sub) {
    var o = (data.orgs || []).filter(function (x) { return x.id === id; })[0], back = '<a class="btn line" href="#/community">다른 기관 보기</a>';
    skin = 'warm';
    if (!o) return page('기관별 커뮤니티', '<p class="empty">' + (state === 'loading' ? '불러오고 있습니다.' : '없는 기관입니다.') + '</p>' + back);
    return site(o, sub, loadDept(id));
  }
  /* 묵상 노트: 빈칸과 적는 칸은 이 휴대폰에만 저장돼요. 서버로 보내지 않아요 */
  function notesOf(d) { return (d.news || []).filter(function (n) { return n.type === '묵상 노트'; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }); }
  /* 이달의 예배위원: 한 줄에 한 주, 칸은 | 로 나눠요. 빈 칸은 앞 칸과 합쳐요 */
  function dutyHtml(d) {
    var n = (d.news || []).filter(function (x) { return x.type === '예배위원'; })[0]; if (!n) return '';
    return '<section class="duty"><h2>' + esc(n.title) + '</h2>' + dutyTable(n) + '</section>';
  }
  /* 표(|)로 적지 않고 '1월 3일(주일)' 아래에 '- 대표기도: 이름'처럼 풀어 적은 글도 같은 표로 바꿔요 */
  function dutyLines(body) {
    var L = body.split('\n').map(function (l) { return l.trim(); }).filter(Boolean), cols = [], rows = [];
    if (/[|｜]/.test(body)) return L;
    L.forEach(function (l) {
      var m = /^[^\d\[]{0,3}(\d{1,2})\s*(?:월|\/)\s*(\d{1,2})\s*일?\s*(?:\([^)]*\))?\s*:?$/.exec(l), r = rows[rows.length - 1], k;
      if (m) return rows.push({ at: m[1] + '/' + m[2], is: {}, all: [] });
      if (!r) return;
      l = l.replace(/^[-–·•*]\s*/, ''); k = /^([^:：]{1,10}?)\s*[:：]\s*(.+)$/.exec(l);
      if (!k) return r.all.push(l);
      if (cols.indexOf(k[1]) < 0) cols.push(k[1]);
      r.is[k[1]] = k[2];
    });
    if (!rows.length || !cols.length) return L;
    return [['일자'].concat(cols).join(' | ')].concat(rows.map(function (r) {
      var put = r.all.join(' ');
      return [r.at].concat(cols.map(function (c) { var v = r.is[c] || put; if (!r.is[c]) put = ''; return v.replace(/[|｜]/g, '/'); })).join(' | ');
    }));
  }
  function dutyTable(n) {
    var L = dutyLines(n.body).map(function (l) { return l.split(/\s*[|｜]\s*/).map(function (c) { return c.trim(); }); }), w = L[0] ? L[0].length : 0;
    var row = function (c, t) { var h = '', i, k; for (i = 0; i < w; i += k) { for (k = 1; t === 'td' && i + k < w && !c[i + k]; k++); h += '<' + (t === 'td' && !i ? 'th scope="row"' : t + (t === 'th' ? ' scope="col"' : '')) + (k > 1 ? ' colspan="' + k + '"' : '') + '>' + (t === 'td' && i ? esc(c[i] || '').replace(/^([가-힣]{2,4}) ([가-힣]+)$/, k > 1 ? '$&' : '<b>$1</b> <small>$2</small>') : esc(c[i] || '')) + '</' + (t === 'td' && !i ? 'th' : t) + '>'; } return '<tr' + (t === 'td' && c === now ? ' class="now"' : '') + '>' + h + '</tr>'; };
    var yr = (n.date || '').slice(0, 4), td = iso(korea()), now = L.slice(1).filter(function (c) { var m = /^(\d{1,2})\/(\d{1,2})$/.exec(c[0]); return m && yr + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2) >= td; })[0];
    return L.length ? '<div class="dbox"><table><thead>' + row(L[0], 'th') + '</thead><tbody>' + L.slice(1).map(function (c) { return row(c, 'td'); }).join('') + '</tbody></table></div>' : '';
  }
  function noteKeep(id) { try { return JSON.parse(localStorage.getItem('church_note_' + id)) || {}; } catch (e) { return {}; } }
  function noteRows(id, rows) {
    return '<ul class="list nrows">' + rows.map(function (n) {
      var t = n.date.split('-'), on = Object.keys(noteKeep(n.id)).length;
      return '<li><a class="row" href="' + orgHash(id, n.id) + '"><span class="nd"><b>' + +t[2] + '</b>' + +t[1] + '월</span><span class="nt"><strong>' + esc(n.title) + '</strong><small>' + esc(day(n.date, true)) + (on ? ' · 내가 적은 노트' : '') + '</small></span></a></li>';
    }).join('') + '</ul>';
  }
  function noteBody(n) {
    var had = noteKeep(n.id), k = 0;
    var h = n.body.split('\n').map(function (l) {
      if (!l.trim()) return '';
      if (/^\[\s*적기\s*\]$/.test(l.trim())) { k++; return '<textarea data-n="' + k + '" maxlength="2000" aria-label="내 생각 적기" placeholder="여기에 적어 보세요">' + esc(had[k] || '') + '</textarea>'; }
      var t = esc(l).replace(/\[\s*\]/g, function () { k++; return '<input data-n="' + k + '" maxlength="40" autocomplete="off" aria-label="빈칸" value="' + esc(had[k] || '') + '">'; });
      return /^\d+\.\s/.test(l) ? '<h3>' + t + '</h3>' : '<p>' + t + '</p>';
    }).join('');
    return '<p class="meta">' + esc(day(n.date, true)) + '</p>' + pics(n.pics, n.title) + '<div class="nbook" data-note="' + esc(n.id) + '">' + h + '</div><p class="meta" id="nsaved" role="status">쓰는 동안에는 이 휴대폰에만 저장됩니다.</p>' +
      '<form class="nsend" data-id="' + esc(n.id) + '" novalidate><h3>다 적었으면 제출해 주세요</h3><div class="nline"><label class="sr" for="nname">이름</label><input id="nname" name="name" maxlength="20" autocomplete="name" placeholder="이름" value="' + esc(noteName()) + '"><button class="btn" type="submit">제출하기</button></div><input class="trap" name="site" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="nsay" role="status">' + (noteSent(n.id) ? esc(noteSent(n.id)) : '') + '</p><p class="meta">제출하면 ' + (/^(K|CH-)/.test(n.id) ? '목사님과' : '이 부서 선생님과 목사님,') + ' 교회 앱 관리자만 볼 수 있습니다. 다시 제출하면 고친 내용으로 바뀝니다.</p></form>';
  }
  app.addEventListener('input', function (e) {
    var box = e.target.closest && e.target.closest('[data-note]'); if (!box) return;
    var o = {}; box.querySelectorAll('[data-n]').forEach(function (x) { if (x.value.trim()) o[x.dataset.n] = x.value; });
    store('church_note_' + box.dataset.note, Object.keys(o).length ? JSON.stringify(o) : '');
    document.getElementById('nsaved').textContent = '저장했습니다. 아직 제출한 것은 아닙니다.';
  });
  function noteGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function noteName() { return noteGet('church_note_name'); }
  function noteSent(id) { var t = noteGet('church_note_sent_' + id); return t ? t + '에 제출했습니다.' : ''; }
  var noteKey = '';
  function noteDevice() {
    noteKey = noteKey || noteGet('church_note_key');
    if (!/^[0-9a-f]{32}$/.test(noteKey)) { noteKey = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); store('church_note_key', noteKey); }
    return noteKey;
  }
  app.addEventListener('submit', function (e) {
    var f = e.target.closest('.nsend'); if (!f) return;
    e.preventDefault();
    var say = f.querySelector('.nsay'), b = f.querySelector('button'), box = app.querySelector('[data-note="' + f.dataset.id + '"]'), a = {}, name = f.elements.name.value.trim();
    box.querySelectorAll('[data-n]').forEach(function (x) { if (x.value.trim()) a[x.dataset.n] = x.value; });
    var no = function (t) { say.className = 'nsay bad'; say.textContent = t; };
    if (!Object.keys(a).length) return no('빈칸이나 생각을 하나라도 적어 주세요.');
    if (!name) { no('이름을 적어 주세요.'); return f.elements.name.focus(); }
    store('church_note_name', name); b.disabled = true; b.textContent = '보내는 중'; say.className = 'nsay'; say.textContent = '';
    send('noteSend', { id: f.dataset.id, name: name, a: a, key: noteDevice(), site: f.elements.site.value }).then(function (d) {
      var t = new Date(Date.now() + 9 * 36e5), h = t.getUTCHours();
      store('church_note_sent_' + f.dataset.id, (t.getUTCMonth() + 1) + '월 ' + t.getUTCDate() + '일 ' + (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + ('0' + t.getUTCMinutes()).slice(-2));
      say.className = 'nsay good'; say.textContent = name + ' 님, ' + (d.again ? '고친 내용으로 다시 제출했습니다.' : '잘 제출했습니다. 수고했어요!');
      document.getElementById('nsaved').textContent = '';
    }).catch(function (x) { no(x.code === 'many' ? '한꺼번에 많이 제출하고 있습니다. 잠시 뒤 다시 눌러 주세요.' : boardSay(x)); }).then(function () { b.disabled = false; b.textContent = '다시 제출하기'; });
  });
  function newsBody(n) { if (n.type === '묵상 노트') return noteBody(n); if (n.type === '예배위원') return dutyTable(n); return '<p class="meta">' + esc(day(n.date, true)) + '</p>' + (n.type === '온라인 주보' ? book : pics)(n.pics, n.title) + (n.body ? '<p class="card body">' + esc(n.body) + '</p>' : ''); }

  /* ---------- 기관 화면 ----------
     틀은 모든 기관이 같아요: 위에 기관 그림, 그 아래 메뉴, 홈·공지·게시판. 색과 그림, 메뉴 이름은 js/orgs.js에 있어요.
     청소년부만 밤하늘 모습을 따로 써요 */
  var YT = [['', '홈'], ['notice', '공지'], ['paper', '주보'], ['note', '묵상'], ['talent', '달란트'], ['board', '게시판']];
  /* 청소년부 홈의 공지: 가장 새 주보 날짜부터 올라온 공지를 모두 옆으로 넘기는 카드로. 지난 공지는 공지 탭에 있어요 */
  function todayNews(id, news, p, none) {
    var last = news.map(function (n) { return n.date; }).sort().pop() || '', from = p && p.date < last ? p.date : last;
    var rows = news.filter(function (n) { return n.date >= from; });
    return '<div class="ytile ynews"><h2><a href="' + orgHash(id, 'notice') + '">공지사항</a>' + (from ? '<small>' + esc(day(from)) + '</small>' : '') + '</h2>' + (rows.length ? '<ol>' + rows.map(function (n, i) {
      return '<li><a href="' + orgHash(id, n.id) + '"><b>' + (i + 1) + '</b><span>' + esc(n.title) + '<small>' + esc(n.body.replace(/\s+/g, ' ')) + '</small></span></a></li>';
    }).join('') + '</ol>' : '<small>' + none + '</small>') + '</div>';
  }
  function site(o, sub, d) {
    var id = o.id, y = isYouth(o), t = y ? null : window.CHURCH_ORG(o.name), tabs = y ? YT : t.tabs;
    skin = y ? 'youth' : 'warm org o-' + t.key; tone = t;
    var of = function (k) { return (d.news || []).filter(function (n) { return n.type === k; }); }, has = function (k) { return tabs.some(function (x) { return x[0] === k; }); };
    var news = of('공지'), papers = of('온라인 주보'), notes = notesOf(d), item = /^D/.test(sub) && (d.news || []).filter(function (x) { return x.id === sub; })[0];
    var kind = item && { '공지': 'notice', '온라인 주보': 'paper', '묵상 노트': 'note' }[item.type], at = item ? (has(kind) ? kind : '') : has(sub) ? sub : '';
    var w = (data.worship || []).filter(function (x) { return x.name.indexOf(o.name) >= 0; })[0], none = d.news ? '아직 올라온 글이 없습니다.' : d.fail ? '불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.' : '불러오고 있습니다.', h = '';
    var tile = function (to, name, inner, cls) { return '<a class="ytile ' + (cls || '') + '" href="' + orgHash(id, to) + '"><h2>' + name + '</h2>' + inner + '</a>'; }, empty = '<p class="empty">' + none + '</p>';
    if (item) h = '<h2 class="ytitle">' + esc(item.title) + '</h2>' + newsBody(item) + '<a class="btn line" href="' + orgHash(id, at) + '">' + { notice: '공지 목록 보기', note: '묵상 노트 더보기', paper: '주보 목록 보기', '': esc(o.name) + ' 홈으로' }[at] + '</a>';
    else if (/^D/.test(sub)) h = '<p class="empty">' + (d.news ? '글이 내려갔거나 볼 수 없는 글입니다.' : none) + '</p>';
    else if (at === 'notice') h = news.length ? newsRows(id, news) : empty;
    else if (at === 'paper') h = (id === 'O02' || id === 'O03' ? '<a class="tkey" href="admin.html#/paper/' + esc(id) + '">주보 올리기</a>' : '') + (papers.length ? covers(id, papers) : empty);
    else if (at === 'note') h = '<button type="button" class="tkey" data-tadmin="' + esc(id) + '" data-what="notes">제출 확인</button><h2 class="ytitle">오늘의 묵상 노트</h2>' + (notes.length ? noteRows(id, notes) : empty);
    else if (at === 'talent') h = o.talent ? talentHtml(o, d) : '<p class="empty">지금은 점수판을 쓰지 않습니다.</p>';
    else if (at === 'qt') h = qtWord() + boardPart(id, 0, 'qt');
    else if (at === 'board') h = o.board === false ? '<p class="empty">지금은 게시판을 쓰지 않습니다.</p>' : boardPart(id);
    else {
      var p = papers[0], ok = p && /^[\w-]{10,80}$/.test(p.pics[0] || ''), two = has('paper') || has('qt'), lk = links(o);
      var line = function (n) { return '<strong>' + esc(n.title) + '</strong><small>' + esc(day(n.date, true)) + '</small>'; };
      lk = lk.length ? '<div class="stack">' + lk.map(function (l) { return out(l.url, l.name, y ? 'line' : ''); }).join('') + '</div>' : '';
      h = (o.intro ? '<p class="yintro body">' + esc(o.intro) + '</p>' : '') + (y ? '' : lk) + (y && o.talent ? talentHtml(o, d, true) : '') + '<div class="ygrid">' +
        (o.talent && !y && has('talent') ? tile('talent', esc((d.talent && d.talent.title) || '달란트 점수판'), art([['spark', 50, 8, 9, 0], ['note2', 60, 30, 8, 3], ['star', 52, 62, 9, 5], ['cspark', 90, 8, 6, 2]]) + '<img class="mini-ch" alt="" src="img/talent/church.webp"><span class="ytop" id="ytop">' + topThree(d.rows) + '</span>', 'wide') : '') +
        (y ? todayNews(id, news, p, none) : tile('notice', '공지사항', news.length ? (two ? news.slice(0, 1) : news.slice(0, 3)).map(line).join('') : '<small>' + none + '</small>', two ? '' : 'full')) +
        (!y && has('paper') ? tile('paper', '온라인 주보', (ok ? '<img class="ycover" alt="" src="' + picUrl(p.pics[0], 600) + '">' : '') + (p ? line(p) : '<small>' + none + '</small>'), ok ? 'has' : '') : '') +
        (has('qt') ? tile('qt', 'QT나눔', '<strong>오늘 읽은 말씀을 나눠요</strong><small>눌러서 읽고 쓰기</small>', 'qt') : '') +
        (notes[0] ? '<a class="ytile wide ynote" href="' + orgHash(id, notes[0].id) + '"><h2>오늘의 묵상 노트</h2><strong>' + esc(notes[0].title) + '</strong><small>' + esc(day(notes[0].date, true)) + ' · 눌러서 적기</small></a>' : '') + '</div>' + (!y && notes[0] && has('note') ? '<a class="btn line" href="' + orgHash(id, 'note') + '">묵상 노트 더보기</a>' : '') +
        (papers.length && !has('paper') ? '<section><h2>온라인 주보</h2>' + covers(id, papers) + '</section>' : '') +
        (y || o.board === false ? '' : '<section><h2>게시판</h2>' + boardPart(id, 3) + '</section>') + dutyHtml(d) + (y ? lk : '') + '<a class="btn line" href="#/community">다른 기관 보기</a>';
    }
    var time = w ? [w.day, w.time, w.place].filter(Boolean).join(' ') : y ? '' : o.group;
    return '<div class="yt">' + (y ? '<div class="ysky" aria-hidden="true"><i></i><i></i><i></i></div>' : '') + '<div class="yhead' + (o.name.length > 5 ? ' long' : '') + '">' + (y ? '' : orgScene(t)) + '<h1>' + esc(o.name) + '</h1>' + (time ? '<p>' + esc(time) + '</p>' : '') + '</div>' +
      '<nav class="ytabs n' + tabs.length + '" aria-label="' + esc(o.name) + ' 메뉴">' + tabs.map(function (x) { return '<a href="' + orgHash(id, x[0]) + '"' + (x[0] === at ? ' aria-current="page"' : '') + '>' + x[1] + '</a>'; }).join('') + '</nav><div class="wrap ybody">' + offline() + h + '</div></div>';
  }
  /** 기관 그림: 하늘은 배경색, 언덕은 화면 폭만큼 늘어나고, 그림은 오른쪽에 서 있어요 */
  function orgScene(t) {
    return '<svg class="ohill" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 26C70 4 150 6 220 18s130 10 180-8v50H0z" fill="' + t.hill + '"/></svg><svg class="oart" viewBox="0 0 220 170" aria-hidden="true">' + t.art + '</svg><svg class="ohill front" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 48c90-14 170-10 250-4s110 2 150-6v23H0z" fill="' + t.ground + '"/></svg>';
  }
  /** 기관 색을 화면 전체에 입혀요 (render가 body에 적어요) */
  var tone = null;
  function toneCss(t) {
    if (!t) return '';
    var dark = '#' + [1, 3, 5].map(function (i) { return ('0' + Math.round(parseInt(t.acc.substr(i, 2), 16) * .78).toString(16)).slice(-2); }).join('');
    return '--sky:linear-gradient(' + t.sky[0] + ',' + (t.mid ? t.mid + ' 46%,' : '') + t.sky[1] + ');--sky1:' + t.sky[0] + ';--on:' + t.on + ';--hill:' + t.hill + ';--ground:' + t.ground + ';--blue:' + t.acc + ';--blue-dark:' + dark + ';--tint:' + t.tint + ';--shade:' + (t.on === '#fff' ? '0 1px 12px rgba(0,0,0,.28)' : 'none');
  }
  function qtWord() {
    var v = verses()[0]; if (!v || !v.text) return '';
    return '<div class="qtword"><h2>오늘의 말씀</h2><p>' + esc(v.text) + '</p><small>' + esc(v.ref) + '</small></div>';
  }

  /* ---------- 달란트 점수판 ----------
     점수판이 보이는 동안 몇 초마다 새 점수를 물어보고, 바뀐 사람만 움직여요 */
  function ranked(rows) {
    var a = (rows || []).slice().sort(function (x, y) { return y.n - x.n || x.name.localeCompare(y.name, 'ko'); });
    a.forEach(function (r) { r.rank = 1 + a.filter(function (x) { return x.n > r.n; }).length; });
    return a;
  }
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }
  function topThree(rows) {
    var a = ranked(rows).filter(function (r) { return r.n > 0; }).slice(0, 3);
    if (!rows) return '<small>점수를 불러오고 있습니다.</small>';
    var more = a.length === 3 ? rows.filter(function (r) { return r.n === a[2].n; }).length - a.filter(function (r) { return r.n === a[2].n; }).length : 0;
    return a.length ? a.map(function (r) { return '<span><b>' + r.rank + '위</b> ' + esc(r.name) + ' <em>' + comma(r.n) + '</em></span>'; }).join('') + (more ? '<small>같은 점수 ' + more + '명 더</small>' : '') : '<small>곧 점수가 올라옵니다.</small>';
  }
  var talMode = 'board', LAP = 30;
  /** 스티커판: 한 판에 서른 칸, 다 채우면 다음 판으로 넘어가요. 색은 무엇으로 받았는지(규칙 그림의 바탕색)예요 */
  function stickers(r) {
    var lap = r.n ? Math.floor((r.n - 1) / LAP) : 0, on = r.n - lap * LAP, h = '', days = [];
    (r.d || []).forEach(function (x) { for (var k = 0; k < x[1]; k++) days.push(x[0]); }); // 스티커마다 받은 날(1/3)
    for (var i = 1; i <= LAP; i++) {
      var star = i % 10 === 0, dd = i <= on ? days[i - 1] || '' : '';
      h += '<i class="' + (star ? 'st' : '') + (i <= on ? ' on k' + ((r.c || '')[i - 1] || 5) : '') + (dd ? ' dated' : '') + '" data-i="' + (lap * LAP + i) + '">' + (star ? '<svg viewBox="0 0 40 40"><path d="M20 3l5 10.500 11.500 1.500-8.500 8 2.200 11.500L20 29l-10.200 5.500L12 23 3.500 15 15 13.500z"/></svg><b>' + (lap * LAP + i) + '</b>' : '') + (dd ? '<span class="gd g' + dd.length + '">' + esc(dd) + '</span>' : '') + '</i>';
    }
    return '<span class="dots" aria-hidden="true">' + h + '</span>';
  }
  var CHEER = [['Jesus Loves You!', '예수님은 너를 사랑해'], ['Use Your Talent!', '받은 달란트를 써 보자'], ['God Is Good!', '하나님은 좋으신 분'], ['Shine for Jesus!', '예수님의 빛이 되자'], ['Grow in Faith!', '믿음이 쑥쑥'], ['God Bless You!', '하나님의 복이 가득'], ['You Are Loved!', '너는 사랑받는 사람']];
  /** 두 줄로 볼 때 사람 수가 홀수이면 남는 칸을 응원 그림으로 채워요 */
  function cheer() {
    var t = CHEER[Math.floor((Date.now() + 9 * 36e5) / 864e5) % CHEER.length], im = function (n) { return '<img alt="" class="c-' + n + '" src="img/talent/' + n + '.webp">'; };
    return '<li class="ghost">' + im('church') + im('note') + im('star') + im('spark') + '<p><strong lang="en">' + esc(t[0]) + '</strong><span>' + esc(t[1]) + '</span></p></li>';
  }
  function boardHtml(rows) {
    return '<ol class="stick">' + rows.map(function (r, i) {
      var lap = r.n ? Math.floor((r.n - 1) / LAP) : 0;
      return '<li data-s="' + esc(r.id) + '"><span class="no">' + (i + 1) + '</span><button type="button" class="nm" data-who="' + esc(r.id) + '">' + esc(r.name) + '</button>' + stickers(r) + '<b class="num">' + comma(r.n) + '</b>' + (lap ? '<span class="lap">' + (lap + 1) + '번째 판</span>' : '') + '</li>';
    }).join('') + (rows.length % 2 ? cheer() : '') + '</ol>';
  }
  function rankHtml(rows) {
    var a = ranked(rows), max = Math.max(1, a[0].n), top = a[0].n > 0 && a.length > 2 ? a.slice(0, 3) : [];
    return (top.length ? '<ol class="podium">' + [1, 0, 2].map(function (i) { var r = top[i]; return '<li class="p' + r.rank + '" data-s="' + esc(r.id) + '"><button type="button" class="pname" data-who="' + esc(r.id) + '">' + esc(r.name) + '</button><b class="num">' + comma(r.n) + '</b><span class="pillar">' + r.rank + '</span></li>'; }).join('') + '</ol>' : '') +
      (a.length > top.length ? '<ol class="ranks">' + a.slice(top.length).map(function (r) { return '<li data-s="' + esc(r.id) + '"><i style="width:' + Math.round(r.n / max * 100) + '%"></i><span class="rk r' + r.rank + '">' + r.rank + '</span><button type="button" class="nm" data-who="' + esc(r.id) + '">' + esc(r.name) + '</button><b class="num">' + comma(r.n) + '</b></li>'; }).join('') + '</ol>' : '');
  }
  function kst() { var d = new Date(Date.now() + 9 * 36e5); return { m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }
  function val(r) { return talMode === 'month' ? r.m || 0 : r.n; }
  /** 방금 준 달란트를 하나씩 돌려 보여 줘요. 누가 주었는지는 서버가 보내지 않아요 */
  var feedAt = 0;
  function feedHtml(d) {
    var L = d.feed || [], x = L[feedAt % (L.length || 1)];
    return x ? '<span class="fd"><img alt="" src="img/talent/rule' + ruleIcon(x.item) + '.webp?v=2"><span><strong>' + esc(x.name) + '</strong> ' + esc(x.item) + '</span><b>+' + x.n + '</b></span>' : '';
  }
  function scoreHtml(rows) {
    if (!rows) return '<p class="tnone">점수를 불러오고 있습니다.</p>';
    if (!rows.length) return '<p class="tnone">아직 올라온 이름이 없습니다.<br>이름을 넣으면 여기에 나타납니다.</p>';
    if (talMode === 'month' && !rows.some(function (r) { return r.m > 0; })) return '<p class="tnone">' + kst().m + '월에 받은 달란트가 아직 없습니다.<br>곧 별이 올라옵니다.</p>';
    return talMode === 'board' ? boardHtml(rows) : rankHtml(rows.map(function (r) { return { id: r.id, name: r.name, n: val(r) }; }));
  }
  var ART = [['spark', 60, 2, 9, 0], ['spark2', 69, 7, 6, 1], ['cspark', 34, 5, 5, 2], ['note2', 63, 14, 6, 3], ['note', 90, 17, 8, 4], ['star', 3, 24, 9, 5], ['pstar', 28, 21, 6, 1], ['clef', 1, 62, 7, 2], ['spark', 93, 48, 8, 3], ['star', 94, 74, 7, 0], ['pstar', 2, 82, 6, 4], ['cspark', 95, 33, 5, 5], ['note', 45, 97, 7, 2]];
  function art(list) {
    return '<span class="art" aria-hidden="true">' + list.map(function (p, i) { return '<img alt="" src="img/talent/' + p[0] + '.webp" style="left:' + p[1] + '%;top:' + p[2] + '%;--s:' + p[3] + ';--d:' + (6 + p[4] * 1.4).toFixed(1) + 's;--w:-' + (i * 1.3).toFixed(1) + 's">'; }).join('') + '</span>';
  }
  function ruleIcon(n, i) { return /출석|주보/.test(n) ? 1 : /퀴즈/.test(n) ? 2 : /M\.?O\.?M|오늘의/i.test(n) ? 3 : /새친구|새 친구|전도/.test(n) ? 4 : 5; }
  /** 첫 화면에서는 점수판의 윗그림만 보이고, 누르면 펼쳐져요. 다른 화면에 다녀오면 다시 접혀요 */
  var talOpen = false;
  function openSay() { return talOpen ? '결과판<span>접기 ▲</span>' : '실시간<span>결과판 ▼</span>'; }
  function foldTal(on) {
    var t = document.getElementById('tal'), b = t.querySelector('[data-topen]'); talOpen = on;
    t.classList.toggle('shut', !on); b.innerHTML = openSay(); b.setAttribute('aria-expanded', String(on));
    if (!on && t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'center' });
    if (!on) b.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', function () { talOpen = false; });
  /** home: 청소년부 첫 화면에도 같은 점수판을 보여 줘요. 규칙과 큰 화면 단추는 달란트 탭에만 있어요 */
  function talentHtml(o, d, home) {
    var t = d.talent || {}, ok = /^[\w-]{10,80}$/.test(t.pic || ''), name = t.title || '달란트 점수판', sub = isYouth(o) ? name.replace(/청소년부|달란트|점수판/g, '').trim() : '';
    var star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.900z" fill="currentColor"/></svg>', keys = (PAST[o.id] ? '<button type="button" class="tkey" data-past="' + esc(o.id) + '">' + PAST[o.id].name + ' <span>달란트 결과 보기</span></button>' : '') + '<button type="button" class="tkey" data-tadmin="' + esc(o.id) + '">' + star + '<span>달란트 관리</span></button>';
    return (home ? '' : '<div class="tkeys">' + keys + '</div>') + '<div class="tstage' + (home ? ' thome' + (talOpen ? '' : ' shut') : '') + '" id="tal" data-org="' + esc(o.id) + '">' + art(ART) + (isYouth(o) ? '<img class="saeft" alt="" src="img/talent/saeft.webp">' : '') + '<img class="chapel" alt="" src="img/talent/church.webp">' +
      '<h3>' + (isYouth(o) ? '<img src="img/talent/title.webp" width="1200" height="274" alt="창녕중앙교회 청소년부 달란트 점수판, 달란트를 모아라!">' : esc(name)) + '</h3>' +
      '<p class="tbar">' + (sub ? '<strong>' + esc(sub) + '</strong>' : '') + '<strong class="tday">' + kst().m + '월 ' + kst().d + '일 달란트 현황</strong><span class="tlive"><i aria-hidden="true"></i>실시간</span></p>' + (ok ? '<img class="tpic" alt="" src="https://drive.google.com/thumbnail?id=' + t.pic + '&sz=w1200">' : '') +
      (home ? '<div class="thkeys"><button type="button" class="tkey" data-topen aria-controls="talrows" aria-expanded="' + talOpen + '">' + openSay() + '</button>' + keys + '</div>' : '') +
      '<div class="tfeed" id="talfeed" aria-live="off">' + feedHtml(d) + '</div><div class="tcols"><div class="tmain"><div class="tmode" role="group" aria-label="보는 방법">' + [['board', '스티커판'], ['rank', '전체 순위'], ['month', kst().m + '월 순위']].map(function (m) { return '<button type="button" data-mode="' + m[0] + '" aria-pressed="' + (talMode === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div><div id="talrows">' + scoreHtml(d.rows) + '</div></div>' +
      (!home && (t.rules || []).length ? '<div class="trule"><h4>달란트 획득 규칙</h4><ul>' + t.rules.map(function (r, i) { return '<li><img alt="" src="img/talent/rule' + ruleIcon(r.name, i) + '.webp?v=2"><span><strong>' + esc(r.name) + '</strong>' + (r.n ? '<em>' + r.n + '달란트 <span class="kd" aria-hidden="true">' + new Array(Math.min(r.n, 10) + 1).join('<i class="k' + ruleIcon(r.name) + '"></i>') + '</span></em>' : '') + (r.note ? '<small>' + esc(r.note) + '</small>' : '') + '</span></li>'; }).join('') + '</ul></div>' : '') +
      '</div>' + (home ? '<button type="button" class="topen tfold" data-topen>접기 ▲</button>' : '') + '<img class="jesus" alt="" src="img/talent/jesus.webp"></div>' +
      (!home && (document.fullscreenEnabled || document.webkitFullscreenEnabled) ? '<button type="button" class="btn line" data-tv>점수판을 큰 화면으로 보기</button>' : '');
  }
  /* 이름을 누르면 나오는 개인 통계: 무엇으로 몇 번, 몇 달란트를 받았는지 */
  var who1 = document.createElement('dialog');
  who1.className = 'who1'; who1.setAttribute('aria-labelledby', 'who1n'); document.body.appendChild(who1);
  function fillWho(d, id) {
    var r = (d.rows || []).filter(function (x) { return x.id === id; })[0]; if (!r) return shutWho();
    var got = {}, rules = ((d.talent || {}).rules || []).filter(function (x) { return x.n; }), rest = r.n, extra = [], ec = 0, en = 0, me = ranked(d.rows).filter(function (x) { return x.id === id; })[0];
    (r.s || []).forEach(function (a) { got[a[0]] = a; rest -= a[2]; });
    var line = function (k, name, c, n, note) {
      return '<li' + (n ? '' : ' class="zero"') + '><img alt="" src="img/talent/rule' + k + '.webp?v=2"><span class="t"><strong>' + esc(name) + '</strong>' + (note ? '<small>' + esc(note) + '</small>' : '') + '</span><span class="x"><i class="k' + k + '" aria-hidden="true"></i>× ' + n + '</span></li>';
    };
    var h = rules.map(function (x) { var a = got[x.name] || [x.name, 0, 0]; delete got[x.name]; return line(ruleIcon(x.name), x.name, a[1], a[2], a[1] ? a[1] + '번 받음' : '아직 없음'); }).join('');
    Object.keys(got).forEach(function (k) { ec += got[k][1]; en += got[k][2]; extra.push(k + ' ' + got[k][2]); });
    if (rest) { en += rest; extra.push('점수 조정 ' + (rest > 0 ? '+' : '') + rest); }
    h += line(5, '그 외', ec, en, extra.join(', ') || '아직 없음');
    who1.id1 = id;
    who1.innerHTML = '<div class="wtop"><h3 id="who1n">' + esc(r.name) + '</h3><p>' + (r.n ? me.rank + '위 · ' : '') + kst().m + '월에 ' + comma(r.m || 0) + '달란트</p><button type="button" class="wx" data-shut aria-label="닫기">✕</button></div><ul>' + h + '</ul><p class="wsum"><span>모두 더해서</span><b>' + comma(r.n) + '<small>달란트</small></b></p><button type="button" class="wclose" data-shut>닫기</button>';
  }
  function openWho(d, id) {
    fillWho(d, id); if (who1.open) return;
    if (who1.showModal) who1.showModal(); else who1.setAttribute('open', '');
    who1.scrollTop = 0;
  }
  function shutWho() { if (!who1.open) return; if (who1.close) who1.close(); else who1.removeAttribute('open'); }
  who1.addEventListener('click', function (e) { if (e.target === who1 || e.target.closest('[data-shut]')) shutWho(); });
  window.addEventListener('hashchange', shutWho);
  /* 지난해 달란트 결과. 지금 점수판과는 따로 두는, 끝난 해의 합계표예요. rows는 head 차례대로 이름, 합계, 받은 횟수. pts는 항목마다 한 번에 받는 달란트(스티커 수), per는 그 단위예요 */
  var PAST = { O03: { name: '2026년 하반기', title: '청소년부 달란트 합계', head: ['이름', '합계', '출석', '퀴즈', 'M.O.M', '새친구', '성탄행사'], pts: [1, 2, 1, 5, 5], per: ['1회당', '1회당', '1회당', '1명당', '참여 시'], rows: [
    ['아영', 30, 9, 8, 0, 0, 1], ['지윤', 26, 9, 6, 0, 0, 1], ['은서', 24, 7, 6, 0, 0, 1], ['서인', 9, 2, 1, 0, 0, 1], ['주원', 10, 4, 3, 0, 0, 0], ['찬희', 23, 11, 6, 0, 0, 0],
    ['태희', 5, 0, 0, 0, 0, 1], ['호민', 52, 9, 9, 0, 4, 1], ['연우', 3, 1, 1, 0, 0, 0], ['두연', 8, 1, 1, 0, 0, 1], ['예슬', 1, 1, 0, 0, 0, 0], ['예담', 34, 11, 9, 0, 0, 1]] } };
  var past1 = document.createElement('dialog');
  past1.className = 'who1 past1'; past1.setAttribute('aria-labelledby', 'past1n'); document.body.appendChild(past1);
  function openPast(id) {
    var p = PAST[id]; if (!p || past1.open) return;
    past1.innerHTML = '<div class="wtop"><h3 id="past1n">' + p.name + ' 결과</h3><p>' + esc(p.title) + '</p><button type="button" class="wx" data-shut aria-label="닫기">✕</button></div>' +
      '<ul class="pkey">' + p.head.slice(2).map(function (h, k) { return '<li><strong class="k' + (k + 1) + '">' + p.pts[k] + '<span class="sr">달란트</span></strong><b>' + esc(h) + '</b><small>' + esc(p.per[k]) + '</small></li>'; }).join('') + '</ul><p class="pnote">동그라미 안의 숫자가 받는 달란트입니다</p>' +
      '<ol class="pstick">' + p.rows.map(function (r) {
        var h = '';
        p.pts.forEach(function (v, k) { h += new Array(r[k + 2] * v + 1).join('<i class="k' + (k + 1) + '"></i>'); });
        return '<li><strong>' + esc(r[0]) + '</strong><span class="pd" aria-hidden="true">' + h + '</span><b>' + r[1] + '<small class="sr">달란트</small></b></li>';
      }).join('') + '</ol>' +
      '<p class="wsum"><span>총 합계</span><b>' + comma(p.rows.reduce(function (a, r) { return a + r[1]; }, 0)) + '<small>달란트</small></b></p>' +
      '<details><summary>항목별 횟수 보기</summary><table><thead><tr>' + p.head.map(function (h) { return '<th scope="col">' + ({ '성탄행사': '성탄<br>행사', '새친구': '새<br>친구' }[h] || esc(h)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      p.rows.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th>' + r.slice(1).map(function (n) { return '<td' + (n ? '' : ' class="zero"') + '>' + n + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></details>' +
      '<button type="button" class="wclose" data-shut>닫기</button>';
    if (past1.showModal) past1.showModal(); else past1.setAttribute('open', '');
    past1.scrollTop = 0;
  }
  function shutPast() { if (!past1.open) return; if (past1.close) past1.close(); else past1.removeAttribute('open'); }
  past1.addEventListener('click', function (e) { if (e.target === past1 || e.target.closest('[data-shut]')) shutPast(); });
  window.addEventListener('hashchange', shutPast);
  /* 달란트 관리: 현황판 위에 관리 화면을 바로 띄워요. 로그인은 관리자 화면(admin.html)이 그대로 맡아요 */
  var keeper = document.createElement('dialog');
  keeper.className = 'keep1'; keeper.setAttribute('aria-label', '달란트 관리'); document.body.appendChild(keeper);
  /* 달력에서 일정을 저장하면 창을 닫고 달력을 새로 받아요 */
  window.addEventListener('message', function (e) {
    var f = keeper.querySelector('iframe'), m = e.data && e.data.churchPlan;
    if (!f || e.source !== f.contentWindow || e.origin !== location.origin || !m || !/^\d{4}-\d\d-\d\d$/.test(m.date)) return;
    backKeeper(); calM = m.date.slice(0, 7); calD = m.date; calSay = String(m.say) + ' 달력을 새로 받고 있습니다.';
    var paint = function () { var box = document.getElementById('cal'); if (box) box.innerHTML = calHtml(box.dataset.full === '1'); };
    paint(); refresh(true, function (ok) { calSay = String(m.say) + (ok ? '' : ' 달력에는 잠시 뒤에 나타납니다.'); });
  });
  function openKeeper(id, what, at) {
    if (keeper.open) return;
    var t = what === 'notes' ? '묵상 노트 제출 확인' : what === 'plan' ? '일정' : '달란트 관리'; keeper.setAttribute('aria-label', t);
    keeper.innerHTML = '<div class="ktop"><strong>' + t + '</strong><button type="button" class="khome" data-khome>교회 앱</button><button type="button" data-kshut>닫기</button></div><iframe title="' + t + '" src="admin.html?in=' + encodeURIComponent(id) + '#/' + (what === 'plan' ? 'plan/' + at : what === 'notes' ? 'notes/' + encodeURIComponent(id) : 'score/' + encodeURIComponent(id) + '/give') + '"></iframe>';
    if (keeper.showModal) keeper.showModal(); else keeper.setAttribute('open', '');
    document.documentElement.classList.add('kopen');
    try { history.pushState({ keeper: 1 }, ''); } catch (e) { /* 뒤로 가기로 닫기만 안 돼요 */ }
  }
  function shutKeeper() {
    if (!keeper.open) return;
    if (keeper.close) keeper.close(); else keeper.removeAttribute('open');
    keeper.innerHTML = ''; document.documentElement.classList.remove('kopen');
  }
  function backKeeper() { if (history.state && history.state.keeper) history.back(); else shutKeeper(); }
  keeper.addEventListener('click', function (e) {
    if (e.target.closest('[data-kshut]')) return backKeeper();
    if (e.target.closest('[data-khome]')) { shutKeeper(); if (history.state && history.state.keeper) { history.replaceState(null, '', '#/'); lastHash = '#/'; render(true); } else location.hash = '#/'; }
  });
  keeper.addEventListener('cancel', function (e) { e.preventDefault(); backKeeper(); });
  window.addEventListener('popstate', shutKeeper);
  function still() { return window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches; }
  function paintScores(d, rows) {
    var was = {}, pos = {}, box = document.getElementById('talrows'), mini = document.getElementById('ytop');
    (d.rows || []).forEach(function (r) { was[r.id] = val(r); });
    d.rows = rows;
    if (mini) mini.innerHTML = topThree(rows);
    if (who1.open && who1.id1) fillWho(d, who1.id1);
    if (!box) return;
    box.querySelectorAll('[data-s]').forEach(function (e) { pos[e.dataset.s] = e.getBoundingClientRect(); });
    box.innerHTML = scoreHtml(rows);
    box.querySelectorAll('[data-s]').forEach(function (e) {
      var id = e.dataset.s, p = pos[id], q = e.getBoundingClientRect(), r = rows.filter(function (x) { return x.id === id; })[0], now = val(r), up = now - (was[id] === undefined ? now : was[id]);
      if (p && !still() && e.animate) e.animate([{ transform: 'translate(' + (p.left - q.left) + 'px,' + (p.top - q.top) + 'px)' }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.9,.25,1)' });
      if (!up) return;
      e.querySelectorAll('.dots .on').forEach(function (c) { var k = +c.dataset.i - was[id]; if (k > 0) { c.classList.add('new'); c.style.animationDelay = Math.min(k, 12) * 70 + 'ms'; } });
      var tip = document.createElement('span'); tip.className = 'tip' + (up < 0 ? ' down' : ''); tip.textContent = (up > 0 ? '+' : '') + comma(up); e.appendChild(tip); e.classList.add('hit');
      setTimeout(function () { tip.remove(); e.classList.remove('hit'); }, 2600);
      var num = e.querySelector('.num'), t0 = 0, from = now - up;
      if (!still()) requestAnimationFrame(function step(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / 900); num.textContent = comma(Math.round(from + up * (1 - Math.pow(1 - k, 3)))); if (k < 1 && num.isConnected) requestAnimationFrame(step); });
    });
  }
  var asking = false;
  setInterval(function () {
    var el = document.getElementById('tal') || document.getElementById('ytop'), m = /^#\/community\/([^\/]+)/.exec(location.hash);
    if (!el || !m || document.hidden || asking || !window.CHURCH_API) return;
    var id = decodeURIComponent(m[1]), d = DEPT[id];
    if (!d || !d.rows) return;
    asking = true;
    call('action=scores&org=' + encodeURIComponent(id)).then(function (a) { 
      if (!a.ok) return;
      var top = function (f) { return f && f[0] ? f[0].id : ''; }, news = top(a.feed) !== top(d.feed), sig = function (l) { return JSON.stringify(l.map(function (r) { return [r.id, r.name, r.n, r.m, r.c, r.d, r.s]; })); };
      d.feed = a.feed || []; feedAt = news ? 0 : feedAt + 1;
      var f = document.getElementById('talfeed');
      if (f && (news || d.feed.length > 1)) { f.innerHTML = feedHtml(d); f.classList.toggle('new', news); }
      if (sig(a.rows) !== sig(d.rows)) paintScores(d, a.rows);
    }).catch(function () {}).then(function () { asking = false; });
  }, 4000);
  app.addEventListener('click', function (e) {
    var m = e.target.closest('[data-mode]');
    if (m) {
      talMode = m.dataset.mode; var org = document.getElementById('tal').dataset.org;
      document.querySelectorAll('[data-mode]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === m)); });
      document.getElementById('talrows').innerHTML = scoreHtml(DEPT[org] && DEPT[org].rows); return;
    }
    var w = e.target.closest('#talrows [data-s]'), at = w && document.getElementById('tal'); // 이름만이 아니라 그 아이의 칸 어디를 눌러도 열려요
    if (at) return openWho(DEPT[at.dataset.org], w.dataset.s);
    if (e.target.closest('[data-topen],.tstage.shut') && !e.target.closest('[data-past],[data-tadmin]')) return foldTal(!talOpen);
    var pb = e.target.closest('[data-past]'); if (pb) return openPast(pb.dataset.past);
    var ad = e.target.closest('[data-tadmin]'); if (ad) return openKeeper(ad.dataset.tadmin, ad.dataset.what);
    if (!e.target.closest('[data-tv]')) return;
    var b = document.getElementById('tal'); (b.requestFullscreen || b.webkitRequestFullscreen).call(b);
  });
  function skinOf(org) {
    var o = (data.orgs || []).filter(function (x) { return x.id === org; })[0]; if (!o) return 'warm';
    if (isYouth(o)) return 'youth form';
    tone = window.CHURCH_ORG(o.name); return 'warm org form o-' + tone.key;
  }
  function postView(id) {
    var r = loadBoard('post', { id: id, pw: B.pw[id] });
    if (r.fail && B.pw[id]) delete B.pw[id];
    if (!r.row) return waitOr(r, '기관 게시판', '<a class="btn" href="#/community">커뮤니티로 가기</a>');
    skin = skinOf(r.row.org);
    var p = r.row, pics = '', toOrg = '<a class="btn line" href="' + orgHash(p.org, p.room || 'board') + '">' + esc(p.orgName) + (p.room ? ' QT나눔으로' : ' 게시판으로') + '</a>';
    if (r.locked) return page('비밀글입니다', (p.staff ? '<p class="empty">관리자만 보는 글입니다.</p>' : '<form class="card stack" id="unlock" data-id="' + esc(id) + '" novalidate><p>쓴 분과 관리자, 목사님만 볼 수 있습니다.</p><div class="field"><label for="up">글 비밀번호</label><input id="up" name="pw" type="password" autocomplete="off" maxlength="50"></div><div class="boardErr" role="alert"></div><button class="btn" type="submit">글 열기</button></form>') + toOrg, [p.orgName, p.name, wrote(p.at)].filter(Boolean).join(', '));
    for (var i = 0; i < p.pics; i++) pics += '<div class="shot" data-shot="' + i + '"><p class="empty">사진을 불러오고 있습니다.</p></div>';
    setTimeout(function () { loadShots(id, p.pics); }, 0);
    return page(p.title, '<article class="story">' + (p.secret ? '<span class="tag only">비밀글</span>' : '') + '<p class="body">' + esc(p.body) + '</p>' + pics + '</article>' +
      (!p.staff ? '<a class="btn line" href="#/post/' + encodeURIComponent(id) + '/edit">내가 쓴 글 고치기·지우기</a>' : '') +
      '<section><h2>댓글' + (r.replies.length ? ' ' + r.replies.length : '') + '</h2>' + (r.replies.length ? '<ul class="replies">' + r.replies.map(function (c) {
        return '<li><p class="who"><strong>' + esc(c.name) + '</strong> <small>' + esc(wrote(c.at)) + '</small></p><p class="body">' + esc(c.body) + '</p>' + (c.staff ? '' : '<details><summary>내 댓글 지우기</summary><form class="stack" data-erase="' + esc(c.id) + '" novalidate><label class="field"><span>글 비밀번호</span><input name="pw" type="password" autocomplete="off" maxlength="50"></label><div class="boardErr" role="alert"></div><button class="btn danger" type="submit">댓글 지우기</button></form></details>') + '</li>';
      }).join('') + '</ul>' : '<p class="empty">첫 댓글을 남겨 주세요.</p>') +
        '<form class="card stack" id="reply" data-id="' + esc(id) + '" novalidate><div class="field"><label for="rb">댓글 쓰기</label><textarea id="rb" name="body" maxlength="1000"></textarea></div>' + who() + '<div class="boardErr" role="alert"></div><button class="btn" type="submit">댓글 올리기</button></form></section>' + toOrg, [p.orgName, p.name, wrote(p.at)].filter(Boolean).join(', '));
  }
  function who() {
    return '<div class="field"><label for="wn">이름</label><input id="wn" name="name" maxlength="20" autocomplete="name" value="' + esc(B.name) + '"></div><div class="field"><label for="wp">글 비밀번호</label><input id="wp" name="pw" type="password" autocomplete="off" maxlength="50" aria-describedby="wph"><small class="meta" id="wph">고치거나 지울 때 씁니다. 네 글자 이상, 다른 곳에서 쓰지 않는 것으로 정해 주세요.</small></div><input class="trap" name="site" tabindex="-1" autocomplete="off" aria-hidden="true">';
  }
  function writeView(org, id, room) {
    var p = null, r;
    if (id) { r = loadBoard('post', { id: id, pw: B.pw[id] }); if (r.locked) return postView(id); if (!r.row) return waitOr(r, '글 고치기', ''); p = r.row; org = p.org; room = p.room; }
    else { r = loadBoard('board', boardAsk(org, room)); if (r.wait || r.fail) return waitOr(r, '글쓰기', '<a class="btn" href="#/community">커뮤니티로 가기</a>'); }
    var o = (data.orgs || []).filter(function (x) { return x.id === org; })[0] || { name: '' }, back = '<a class="btn line" href="' + (id ? '#/post/' + encodeURIComponent(id) : orgHash(org, room || 'board')) + '">' + (id ? '고치지 않고 돌아가기' : '쓰지 않고 돌아가기') + '</a>';
    skin = skinOf(org);
    if (!shots.on) { shots = []; shots.on = true; for (var i = 0; p && i < p.pics; i++) shots.push({ n: i }); }
    setTimeout(drawShots, 0);
    return page(id ? '글 고치기' : room ? 'QT나눔 쓰기' : '글쓰기', '<form class="stack" id="write" data-room="' + (room || '') + '" data-org="' + esc(org) + '" data-id="' + esc(id || '') + '" novalidate>' +
      '<div class="field"><label for="wt">' + (room ? '읽은 말씀 (예: 시편 23편)' : '제목') + '</label><input id="wt" name="title" maxlength="80" value="' + esc(p ? p.title : '') + '"></div>' +
      '<div class="field"><label for="wb">' + (room ? '나눔' : '내용') + '</label><textarea id="wb" name="body" maxlength="5000"' + (room ? ' placeholder="마음에 남은 말씀, 깨달은 점, 오늘 실천할 것을 편하게 적어 주세요"' : '') + '>' + esc(p ? p.body : '') + '</textarea></div>' +
      '<div class="field"><label for="wf">사진 (세 장까지)</label><div id="shots" class="shots"></div><input id="wf" type="file" accept="image/*" multiple aria-describedby="wfh"><small class="meta" id="wfh">일반글의 사진은 누구나 봅니다. 아이들 얼굴이 나온 사진은 부모님께 먼저 여쭤봐 주세요.</small></div>' +
      '<fieldset class="field"><legend>글 종류</legend><div class="radios"><label><input type="radio" name="kind" value="일반글"' + (p && p.secret ? '' : ' checked') + '>일반글</label><label><input type="radio" name="kind" value="비밀글"' + (p && p.secret ? ' checked' : '') + '>비밀글</label></div><small class="meta">일반글은 인터넷에서 누구나 보고, 이름은 김○호처럼 일부만 보입니다. 비밀글은 글 비밀번호를 아는 분과 관리자, 목사님만 봅니다.</small></fieldset>' +
      (id ? '<div class="field"><label for="wp">글 쓸 때 정한 비밀번호</label><input id="wp" name="pw" type="password" autocomplete="off" maxlength="50" value="' + esc(B.pw[id] || '') + '"></div>' : who()) +
      '<p class="card">다른 분의 병이나 사정, 전화번호, 헌금 이야기는 일반글에 적지 말아 주세요.</p><div class="boardErr" role="alert"></div><button class="btn" type="submit">' + (id ? '고친 글 올리기' : '올리기') + '</button>' + (id ? '<button class="btn danger" type="button" data-down="' + esc(id) + '">이 글 지우기</button>' : '') + '</form>' + back, o.name);
  }
  /* 글에 붙은 사진: 글을 볼 수 있는 분에게만 서버가 보내 줘요 */
  var picGot = {};
  function loadShots(id, n) {
    for (var i = 0; i < n; i++) (function (i) {
      var k = id + '/' + i + '/' + B.n;
      if (!picGot[k]) picGot[k] = send('pic', { id: id, n: i, pw: B.pw[id] }).then(function (d) { return 'data:image/jpeg;base64,' + d.data; });
      picGot[k].then(function (src) { var b = app.querySelector('[data-shot="' + i + '"]'); if (b && here(/^#\/post\//) && !b.querySelector('img')) b.innerHTML = '<img class="photo" alt="글에 붙은 사진 ' + (i + 1) + '" src="' + src + '">'; })
        .catch(function () { delete picGot[k]; var b = app.querySelector('[data-shot="' + i + '"]'); if (b) b.innerHTML = '<p class="empty">사진을 불러오지 못했습니다.</p>'; });
    })(i);
  }
  function drawShots() {
    var box = document.getElementById('shots'); if (!box) return;
    box.innerHTML = shots.map(function (s, i) { return '<div>' + (s.data ? '<img alt="올릴 사진 ' + (i + 1) + '" src="data:image/jpeg;base64,' + s.data + '">' : '<span class="meta">올려 둔 사진 ' + (s.n + 1) + '</span>') + '<button type="button" class="btn line" data-unshot="' + i + '" aria-label="사진 ' + (i + 1) + ' 빼기">빼기</button></div>'; }).join('');
  }
  /** 긴 쪽을 1200px로 줄이고 400KB 아래로 맞춰요. 촬영 위치 정보도 지워져요. */
  function shrink(file, px, cap) {
    cap = cap || 520000;
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(u); no({ code: 'bad_file' }); };
      im.onload = function () {
        var side = px || 1200, q = .8, d;
        do {
          var k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          d = c.toDataURL('image/jpeg', q).split(',')[1] || ''; side *= .85; q = Math.max(.6, q - .05);
        } while (d.length > cap && side > 150);
        URL.revokeObjectURL(u); if (/^\/9j\//.test(d) && d.length <= cap) ok(d); else no({ code: 'bad_file' });
      };
      im.src = u;
    });
  }
  function boardErr(form, m) { var b = form.querySelector('.boardErr'); b.innerHTML = m ? '<p class="error">' + esc(m) + '</p>' : ''; if (m) b.scrollIntoView({ block: 'center' }); }
  function work(form, p) {
    var bs = form.querySelectorAll('button'), s = form.querySelector('[type=submit]'), t = s.textContent;
    boardErr(form, ''); bs.forEach(function (b) { b.disabled = true; }); s.textContent = '잠시만 기다려 주세요';
    return p.catch(function (e) { if (form.isConnected) { bs.forEach(function (b) { b.disabled = false; }); s.textContent = t; boardErr(form, boardSay(e)); } throw e; });
  }
  function fresh() { B.got = {}; B.rows = {}; B.n++; boardDirty = false; shots = []; }
  function goBoard(h) { fresh(); if (location.hash === h) render(true); else location.hash = h; }
  app.addEventListener('submit', function (e) {
    var f = e.target, v = f.elements, no = function () {};
    if (!f.matches('#unlock,#write,#reply,[data-erase]')) return;
    e.preventDefault();
    function blank(k, m) { if (v[k].value.trim()) return false; boardErr(f, m); v[k].focus(); return true; }
    if (f.id === 'unlock') {
      if (blank('pw', '글 비밀번호를 적어 주세요.')) return;
      work(f, send('post', { id: f.dataset.id, pw: v.pw.value })).then(function () { B.pw[f.dataset.id] = v.pw.value; fresh(); render(); }).catch(no);
    } else if (f.id === 'write') {
      var id = f.dataset.id;
      if (blank('title', '제목을 적어 주세요.') || blank('body', '내용을 적어 주세요.') || !id && blank('name', '이름을 적어 주세요.') || blank('pw', '글 비밀번호를 적어 주세요.')) return;
      if (v.kind.value === '일반글' && /01\d[- .]?\d{3,4}[- .]?\d{4}/.test(v.title.value + v.body.value) && !window.confirm('전화번호가 들어 있습니다. 인터넷에서 누구나 볼 수 있습니다. 그대로 올릴까요?')) return;
      if (!id) keep('name', v.name.value.trim());
      work(f, send('write', { id: id, org: f.dataset.org, room: f.dataset.room || undefined, title: v.title.value, body: v.body.value, secret: v.kind.value === '비밀글', name: id ? '' : v.name.value, pw: v.pw.value, site: id ? '' : v.site.value,
        keep: shots.filter(function (s) { return !s.data; }).map(function (s) { return s.n; }), photos: shots.filter(function (s) { return s.data; }).map(function (s) { return s.data; }) }))
        .then(function (d) { if (d.id) { if (v.kind.value === '비밀글') B.pw[d.id] = v.pw.value; else delete B.pw[d.id]; } goBoard(d.id ? '#/post/' + encodeURIComponent(d.id) : '#/community'); }).catch(no);
    } else if (f.id === 'reply') {
      if (blank('body', '댓글을 적어 주세요.') || blank('name', '이름을 적어 주세요.') || blank('pw', '글 비밀번호를 적어 주세요.')) return;
      keep('name', v.name.value.trim());
      work(f, send('reply', { id: f.dataset.id, open: B.pw[f.dataset.id], body: v.body.value, name: v.name.value, pw: v.pw.value, site: v.site.value })).then(function () { fresh(); render(); }).catch(no);
    } else {
      if (blank('pw', '글 비밀번호를 적어 주세요.')) return;
      work(f, send('erase', { kind: 'reply', id: f.dataset.erase, pw: v.pw.value })).then(function () { fresh(); render(); }).catch(no);
    }
  });
  app.addEventListener('click', function (e) {
    var t = e.target.closest('[data-older],[data-unshot],[data-down]'); if (!t) return;
    if (t.dataset.older) {
      var org = t.dataset.older, room = t.dataset.room, ask = boardAsk(org, room), r = loadBoard('board', ask), m = B.rows[org + room] = B.rows[org + room] || { rows: [], more: null }, my = B.n;
      t.disabled = true; t.textContent = '불러오고 있습니다';
      send('board', { org: org, room: room || undefined, from: r.rows.length + m.rows.length }).then(function (d) { if (my !== B.n) return; m.rows = m.rows.concat(d.rows); m.more = d.more; render(); }).catch(function () { t.disabled = false; t.textContent = '다시 눌러 주세요'; });
    } else if (t.dataset.unshot) { shots.splice(+t.dataset.unshot, 1); boardDirty = true; drawShots(); }
    else {
      var f = t.form, pw = f.elements.pw;
      if (!pw.value.trim()) { boardErr(f, '글 비밀번호를 적어 주세요.'); pw.focus(); return; }
      if (!window.confirm('이 글을 지울까요? 댓글과 사진도 함께 지워지고 되돌릴 수 없습니다.')) return;
      work(f, send('erase', { id: t.dataset.down, pw: pw.value })).then(function () { goBoard('#/community/' + encodeURIComponent(f.dataset.org)); }).catch(function () {});
    }
  });
  app.addEventListener('change', function (e) {
    if (e.target.id !== 'wf') return;
    var inp = e.target, f = inp.form, list = Array.prototype.slice.call(inp.files); boardDirty = true; boardErr(f, '');
    if (shots.length + list.length > 3) { inp.value = ''; return boardErr(f, BOARD_SAY.many_pics); }
    list.reduce(function (p, x) { return p.then(function () { return shrink(x).then(function (d) { shots.push({ data: d }); drawShots(); }); }); }, Promise.resolve()).catch(function (x) { boardErr(f, boardSay(x)); }).then(function () { inp.value = ''; });
  });

  app.addEventListener('input', function (e) {
    if (e.target.closest('#write,#reply')) boardDirty = true;
    if (e.target.closest('#ask')) askDirty = true;
    if (e.target.id === 'q') { query = e.target.value; document.getElementById('found').innerHTML = found(); }
  });

  function render(moved) {
    var p = location.hash.replace(/^#\/?/, '').split('/');
    var id = '';
    try { id = p[1] ? decodeURIComponent(p[1]) : ''; } catch (e) { /* 잘못된 주소 */ }
    var name = Object.prototype.hasOwnProperty.call(VIEWS, p[0]) ? p[0] : 'home';
    if (moved) { fresh(); }
    if (moved) bell.say = '';
    if (moved) { calM = ''; calD = ''; }
    if (name !== 'ask') { askSent = false; askDirty = false; }
    cur = name;
    skin = ''; tone = null;
    var sub = ''; try { sub = decodeURIComponent(p[2] || ''); } catch (e) { /* 잘못된 주소 */ }
    var rl = !moved && app.querySelector('.reels ul'), rx = rl ? rl.scrollLeft : 0; // 새 내용을 받아 다시 그려도 밀어 둔 자리는 그대로
    app.innerHTML = VIEWS[name](id, sub);
    document.body.className = ('app ' + skin).trim(); document.body.style.cssText = toneCss(tone);
    slideNo = 0;
    loadDaily();
    if (name === 'home') flow();
    document.body.classList.toggle('home', name === 'home');
    document.getElementById('nav').innerHTML = NAV.slice(0, 5).concat(WIDE, NAV.slice(5)).map(function (n) { return '<a data-n="' + n[0] + '" href="' + n[1] + '"' + (WIDE.indexOf(n) < 0 ? '' : ' class="more"') + (n[0] === ({ live: 'video', wed: 'sermon', song: 'praise', post: 'community', story: taleOf(id) === 'talks' ? 'sermon' : 'community', talks: 'sermon', bulletin: 'bulletins', share: 'all', note: 'all', love: 'all' }[name] || name) ? ' aria-current="page"' : '') + '>' + icon(n[3]) + '<span>' + n[2] + '</span></a>'; }).join(''); navLive();
    if (moved && name === 'live' && Date.now() - L.at > 15e3) askLive();
    var h = app.querySelector('h1');
    var at = (/^#\/community\/([^/]+)/.exec(location.hash) || [])[1], sc = (data.orgs || []).filter(function (o) { return o.id === at && isSchool(o); })[0], fl = document.querySelectorAll('.foot .admin-link');
    var inOrg = !!at || name === 'post'; // 일반 화면 두 가지, 기관 화면 세 가지, 유치부·어린이부·청소년부는 부르는 이름이 달라요
    if (fl.length === 3) { (sc ? ['목사님', '선생님', '관리자'] : inOrg ? ['목회자', '기관관리자', '전체관리자'] : ['목회자', '', '관리자']).forEach(function (t, i) { fl[i].textContent = t; fl[i].hidden = !t; }); fl[1].setAttribute('href', 'admin.html#/org' + (at ? '/' + at : '')); }
    document.title = name === 'home' ? set('교회이름') + ' - 경남 창녕 한국기독교장로회' : (h ? h.textContent + ' - ' : '') + set('교회이름');
    document.getElementById('denom').textContent = set('교단');
    document.getElementById('churchName').textContent = set('교회이름');
    if (!id && lastStory) { var tl = document.getElementById('tales'), ta = tl && tl.querySelector('[href$="/' + lastStory + '"]'); if (ta) tl.scrollLeft = ta.offsetLeft - tl.offsetLeft - 16; }
    if (moved) { window.scrollTo(0, 0); app.focus({ preventScroll: true }); }
    if (moved && name !== 'story') taleBack();
    if (rx && (rl = app.querySelector('.reels ul'))) rl.scrollLeft = rx;
  }

  /* ---------- 달력의 미니 사진첩 ----------
     사진은 누구나 보고, 올리고 지우는 일은 목사님과 전체관리자만 해요. 권한은 서버가 확인해요 */
  var SN = {}, snFull = {}, snPick = [], snBusy = false;
  function snapN(d) { return (data.album || {})[d] || 0; }
  function snapMonths() { var o = {}; Object.keys(data.album || {}).forEach(function (d) { o[d.slice(0, 7)] = 1; }); return Object.keys(o).sort(); }
  /** when: 하루('2027-01-10')나 한 달('2027-01')의 작은 사진들 */
  function snapLoad(when) {
    if (SN[when]) return SN[when];
    var box = SN[when] = { wait: true };
    send('albumList', { when: when }).then(function (d) { return { rows: d.rows }; }, function () { return { fail: true }; }).then(function (r) { if (SN[when] !== box) return; SN[when] = r; snapPaint(when); });
    return box;
  }
  function snapPaint(when) {
    if (when.length === 7) { if (here(/^#\/album/)) render(); return; }
    var box = document.getElementById('snaps'); if (box && box.dataset.when === when) box.outerHTML = snapHtml(when);
  }
  function snapGrid(rows, when) {
    return '<div class="snaps">' + rows.map(function (r, i) { return '<button type="button" data-snap="' + esc(r.id) + '" data-when="' + when + '" aria-label="' + esc(day(r.date) + ' 사진 ' + (i + 1) + (r.memo ? ', ' + r.memo : '')) + ' 크게 보기"><img alt="" src="data:image/jpeg;base64,' + esc(r.small) + '"></button>'; }).join('') + '</div>';
  }
  function memos(rows) { var o = []; rows.forEach(function (r) { if (r.memo && o.indexOf(r.memo) < 0) o.push(r.memo); }); return o.join(', '); }
  function snapSay(s) { return '<p class="meta" role="status">' + (s.fail ? '사진을 불러오지 못했습니다. <button type="button" class="planfix" data-snapre>다시 불러오기</button>' : '사진을 불러오고 있습니다.') + '</p>'; }
  function snapHtml(d) {
    if (!snapN(d)) return '';
    var s = snapLoad(d);
    return '<div id="snaps" data-when="' + d + '"><h4>' + icon(CAM) + '이날의 사진</h4>' + (s.rows ? (memos(s.rows) ? '<p class="memo">' + esc(memos(s.rows)) + '</p>' : '') + snapGrid(s.rows, d) : snapSay(s)) + '</div>';
  }
  function snapPage(id) {
    var ms = snapMonths(), m = ms.indexOf(id) >= 0 ? id : ms[ms.length - 1], back = '<a class="btn line" href="#/calendar">달력으로 가기</a>';
    if (!m) return page('미니 사진첩', '<p class="empty">아직 올라온 사진이 없습니다.</p>' + back);
    var i = ms.indexOf(m), s = snapLoad(m), by = {};
    (s.rows || []).forEach(function (r) { (by[r.date] = by[r.date] || []).push(r); });
    var go = function (k, t) { return ms[k] ? '<a class="btn line" href="#/album/' + ms[k] + '">' + t + ' ' + +ms[k].slice(5) + '월</a>' : ''; };
    return page('미니 사진첩', '<h2>' + m.slice(0, 4) + '년 ' + +m.slice(5) + '월</h2>' + (s.rows ? Object.keys(by).sort().reverse().map(function (d) { return '<section class="card snapday"><h3>' + esc(day(d)) + '</h3>' + (memos(by[d]) ? '<p class="memo">' + esc(memos(by[d])) + '</p>' : '') + snapGrid(by[d], m) + '</section>'; }).join('') : snapSay(s)) +
      (ms.length > 1 ? '<div class="two">' + go(i - 1, '이전') + go(i + 1, '다음') + '</div>' : '') + back);
  }
  var snap = document.createElement('dialog'); document.body.appendChild(snap);
  function snapOpen(cls, label, html) {
    snap.className = cls; snap.setAttribute('aria-label', label); snap.innerHTML = html;
    if (snap.open) return;
    if (snap.showModal) snap.showModal(); else snap.setAttribute('open', '');
    document.documentElement.classList.add('kopen');
    try { history.pushState({ snap: 1 }, ''); } catch (e) { /* 뒤로 가기로 닫기만 안 돼요 */ }
  }
  function snapHide() {
    if (!snap.open) return;
    if (snap.close) snap.close(); else snap.removeAttribute('open');
    snap.innerHTML = ''; snPick = []; document.documentElement.classList.remove('kopen');
  }
  function snapBack() { if (snBusy) return; if (history.state && history.state.snap) history.back(); else snapHide(); }
  window.addEventListener('popstate', snapHide);
  snap.addEventListener('cancel', function (e) { e.preventDefault(); snapBack(); });
  /* 크게 보기 */
  function snapView(when, id) {
    var rows = (SN[when] || {}).rows || [], at = Math.max(0, rows.map(function (r) { return r.id; }).indexOf(id));
    if (!rows.length) return;
    snapOpen('snapv', '사진 크게 보기', '<div class="ktop"><strong></strong><button type="button" data-snapx>닫기</button></div><div class="sl" tabindex="0">' + rows.map(function (r) { return '<figure><img alt="' + esc(r.memo || day(r.date) + ' 사진') + '" src="data:image/jpeg;base64,' + esc(r.small) + '"></figure>'; }).join('') + '</div><p class="cap" aria-live="polite"></p><div class="sk"><button type="button" data-sgo="-1">이전</button>' + (planner() ? '<button type="button" class="del" data-snapdel>지우기</button>' : '') + '<button type="button" data-sgo="1">다음</button></div>');
    var sl = snap.querySelector('.sl'), now = -1;
    function on() {
      var i = Math.max(0, Math.min(rows.length - 1, Math.round(sl.scrollLeft / (sl.clientWidth || 1)))); if (i === now) return; now = i;
      var r = rows[i]; snap.dataset.id = r.id; snap.dataset.when = when;
      snap.querySelector('strong').textContent = day(r.date); snap.querySelector('.cap').textContent = (r.memo ? r.memo + ', ' : '') + (i + 1) + ' / ' + rows.length;
      snap.querySelector('[data-sgo="-1"]').disabled = !i; snap.querySelector('[data-sgo="1"]').disabled = i === rows.length - 1;
      [i, i + 1].forEach(function (k) {
        var x = rows[k]; if (!x) return;
        if (!snFull[x.id]) snFull[x.id] = send('albumPic', { id: x.id }).then(function (d) { return 'data:image/jpeg;base64,' + d.data; });
        snFull[x.id].then(function (src) { var im = sl.isConnected && sl.children[k] && sl.children[k].firstChild; if (im && im.src !== src) im.src = src; }).catch(function () { delete snFull[x.id]; });
      });
    }
    sl.addEventListener('scroll', on, { passive: true });
    sl.scrollLeft = at * sl.clientWidth; on();
  }
  function snapFail(e) { return { login_again: '로그인 시간이 지났습니다. 맨 아래 관리자를 눌러 다시 로그인해 주세요.', denied: '사진은 목사님과 전체관리자만 올리고 지울 수 있습니다.', many_day: '하루에 30장까지 올릴 수 있습니다.', future: '아직 오지 않은 날에는 사진을 올릴 수 없습니다.', not_found: '이미 지워진 사진입니다.' }[e.code] || boardSay(e); }
  function snapFresh(d) { delete SN[d]; delete SN[d.slice(0, 7)]; }
  function calPaint() { var box = document.getElementById('cal'); if (box) box.innerHTML = calHtml(box.dataset.full === '1'); }
  function snapCount(d, k) { var a = data.album = data.album || {}; a[d] = Math.max(0, (a[d] || 0) + k); if (!a[d]) delete a[d]; snapFresh(d); save(KEY, JSON.stringify(data)); }
  /* 올리기 */
  function snapAdd(d) {
    snPick = [];
    snapOpen('snapa', '사진 올리기', '<div class="ktop"><strong>' + esc(day(d)) + ' 사진</strong><button type="button" data-snapx>닫기</button></div><form class="stack" data-date="' + d + '" novalidate><label class="snappick">' + icon(CAM) + '<span>사진 고르기</span><input type="file" accept="image/*" multiple></label><div class="snaps" id="snpick"></div>' +
      '<div class="field"><label for="snm">한 줄 설명 (안 적어도 됩니다)</label><input id="snm" maxlength="60" autocomplete="off"></div><p class="meta">앱을 여는 누구나 보는 사진입니다. 아이들 얼굴이 나온 사진은 부모님께 먼저 여쭤봐 주세요.</p><div class="boardErr" role="alert"></div><button class="btn" type="submit" disabled>사진 올리기</button></form>');
  }
  function snapDraw() {
    snap.querySelector('#snpick').innerHTML = snPick.map(function (s, i) { return '<button type="button" data-snapout="' + i + '" aria-label="고른 사진 ' + (i + 1) + ' 빼기"><img alt="" src="data:image/jpeg;base64,' + s.small + '"><b aria-hidden="true">✕</b></button>'; }).join('');
    var b = snap.querySelector('[type=submit]'); b.disabled = !snPick.length; b.textContent = snPick.length ? '사진 ' + snPick.length + '장 올리기' : '사진 올리기';
  }
  snap.addEventListener('change', function (e) {
    if (e.target.type !== 'file') return;
    var inp = e.target, f = inp.form, list = Array.prototype.slice.call(inp.files), t = snap.querySelector('.snappick span'), bad = 0, over = list.length > 30 - snPick.length;
    boardErr(f, ''); list = list.slice(0, 30 - snPick.length); inp.disabled = true; snap.querySelector('[type=submit]').disabled = true; t.textContent = '사진을 준비하고 있습니다';
    list.reduce(function (p, x) { return p.then(function () { return shrink(x).then(function (b) { return shrink(x, 360, 44000).then(function (s) { if (f.isConnected) { snPick.push({ data: b, small: s }); snapDraw(); snap.querySelector('[type=submit]').disabled = true; } }); }).catch(function () { bad++; }); }); }, Promise.resolve())
      .then(function () { if (!f.isConnected) return; inp.value = ''; inp.disabled = false; t.textContent = snPick.length ? '사진 더 고르기' : '사진 고르기'; snapDraw(); if (bad || over) boardErr(f, bad ? '열 수 없는 사진 ' + bad + '장은 뺐습니다.' : '한 번에 30장까지 고를 수 있습니다.'); });
  });
  snap.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, d = f.dataset.date, memo = f.querySelector('#snm').value.trim(), b = f.querySelector('[type=submit]'), all = snPick.length, token = '', done = 0;
    if (!all || snBusy) return;
    try { token = sessionStorage.getItem('church_admin') || ''; } catch (x) { /* 로그인 안 됨 */ }
    snBusy = true; boardErr(f, ''); f.querySelectorAll('button,input').forEach(function (x) { x.disabled = true; });
    function next() {
      if (!snPick.length) return Promise.resolve();
      b.textContent = '올리고 있습니다 (' + (done + 1) + ' / ' + all + ')';
      return send('albumAdd', { token: token, date: d, memo: memo, photo: snPick[0].data, small: snPick[0].small }).then(function () { snPick.shift(); done++; snapCount(d, 1); return next(); });
    }
    next().then(function () { snBusy = false; calM = d.slice(0, 7); calD = d; calSay = '사진 ' + all + '장을 올렸습니다.'; if (f.isConnected) snapBack(); calPaint(); }, function (x) {
      snBusy = false; calPaint(); if (!f.isConnected) return;
      f.querySelectorAll('button,input').forEach(function (y) { y.disabled = false; }); snapDraw(); boardErr(f, (done ? done + '장은 올라갔고 ' + snPick.length + '장이 남았습니다. ' : '') + snapFail(x));
    });
  });
  snap.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if ('snapx' in t.dataset) return snapBack();
    if (t.dataset.snapout) { snPick.splice(+t.dataset.snapout, 1); return snapDraw(); }
    var sl = snap.querySelector('.sl'); if (!sl) return;
    if (t.dataset.sgo) return sl.scrollTo({ left: (Math.round(sl.scrollLeft / sl.clientWidth) + +t.dataset.sgo) * sl.clientWidth, behavior: still() ? 'instant' : 'smooth' });
    if ('snapdel' in t.dataset && !snBusy && window.confirm('이 사진을 지울까요? 되돌릴 수 없습니다.')) {
      var id = snap.dataset.id, r = ((SN[snap.dataset.when] || {}).rows || []).filter(function (x) { return x.id === id; })[0], token = '';
      try { token = sessionStorage.getItem('church_admin') || ''; } catch (x) { /* 로그인 안 됨 */ }
      snBusy = true; t.disabled = true; t.textContent = '지우는 중';
      send('albumDrop', { token: token, id: id }).then(function () { snBusy = false; snapCount(r.date, -1); snapBack(); if (here(/^#\/album/)) render(); else { calSay = '사진을 지웠습니다.'; calPaint(); } }, function (x) { snBusy = false; t.disabled = false; t.textContent = '지우기'; snap.querySelector('.cap').textContent = snapFail(x); });
    }
  });
  app.addEventListener('click', function (e) {
    var t = e.target.closest('[data-snap],[data-snapadd],[data-snapre]'); if (!t) return;
    if (t.dataset.snap) return snapView(t.dataset.when, t.dataset.snap);
    if ('snapre' in t.dataset) { Object.keys(SN).forEach(function (k) { if (SN[k].fail) delete SN[k]; }); if (here(/^#\/album/)) render(); else calPaint(); return; }
    if (calD > iso(korea())) { calSay = '사진은 그날이 되면 올릴 수 있습니다.'; return calPaint(); }
    snapAdd(calD);
  });

  /* ---------- 관리 화면과 바로 오가기 ----------
     맨 아래 이름이나 '달란트 관리' 같은 기능 단추를 누르면, 로그인돼 있을 때는 바로 열리고 아니면 로그인부터 물어요.
     돌아올 때는 관리 화면의 '이전 화면'이 보던 자리로 데려와요. 권한은 서버가 확인해요 */
  function mem(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } }
  function hopOrg() {
    var m = /^#\/(community|post)\/([^/]+)/.exec(location.hash), id = m && m[1] === 'community' ? decodeURIComponent(m[2]) : '', o = (data.orgs || []).filter(function (x) { return x.id === id; })[0];
    return { org: o ? o.id : '', name: o ? o.name : '' };
  }
  window.addEventListener('pagehide', function () { var o = hopOrg(); try { sessionStorage.setItem('church_from', JSON.stringify({ h: location.hash || '#/', y: Math.round(window.scrollY), org: o.org, name: o.name })); } catch (e) { /* 괜찮아요 */ } });
  window.addEventListener('pageshow', function (e) { if (e.persisted) refresh(); });
  /** '이전 화면'으로 돌아왔으면 보던 높이까지 내려 줘요. 글이 늦게 오니 잠깐 기다리고, 손을 대면 그만둬요 */
  function backTo() {
    var f = mem('church_from'), end = Date.now() + 6000, stop = false; try { if (!sessionStorage.getItem('church_back')) return; sessionStorage.removeItem('church_back'); } catch (e) { return; }
    if (f.h !== location.hash || !(f.y > 60)) return;
    ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(function (k) { window.addEventListener(k, function () { stop = true; }, { once: true, passive: true }); });
    (function go() {
      if (stop || location.hash !== f.h || Date.now() > end) return;
      if (document.documentElement.scrollHeight >= f.y + window.innerHeight - 4 && Math.abs(window.scrollY - f.y) > 2) window.scrollTo(0, f.y);
      setTimeout(go, 200);
    })();
  }

  /* ---------- 글씨 크기 ---------- */
  var sizeBtn = document.getElementById('sizeBtn');
  function paintSize() {
    var big = document.documentElement.classList.contains('big');
    sizeBtn.textContent = big ? '보통 글씨' : '글씨 크게';
    sizeBtn.setAttribute('aria-pressed', String(big));
  }
  sizeBtn.addEventListener('click', function () {
    var big = document.documentElement.classList.toggle('big');
    save('church_big', big ? '1' : '0');
    paintSize();
  });

  /* ---------- 시작 ---------- */
  function refresh(again, done) {
    if (!window.CHURCH_API) { state = 'ok'; render(); return; }
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    fetch(window.CHURCH_API + '?action=home', ctl ? { signal: ctl.signal } : {})
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.ok) throw new Error((d && d.error) || 'bad');
        data = d; state = 'ok'; save(KEY, JSON.stringify(d));
        // 새 예배 영상이 있는지 뒤에서 조용히 확인해요
        if (!again && L.done && !(d.video && d.video.id === L.done)) refresh(true);
        if (!again) call('action=sync').then(function (s) { if (s.ok && s.changed) { if (!here(/^#\/video/)) V.cats = null; refresh(true); } }).catch(function () {});
      })
      .catch(function () { state = 'offline'; })
      .then(function () { clearTimeout(timer); if (done) done(state === 'ok'); keepBell(); if (!here(/^#\/((video|sermon|wed|song)\/.|word)/) && !(here(/^#\/live/) && app.querySelector('.player')) && !app.querySelector('.tale') && !(askDirty && here(/^#\/ask/)) && !((boardDirty || typing()) && here(/^#\/(community|post|note)/))) render(); });
  }
  var lastHash = location.hash;
  window.addEventListener('hashchange', function () {
    if (location.hash === lastHash) return;
    if (boardDirty && !window.confirm('쓰던 글이 사라집니다. 나갈까요?')) { history.replaceState(null, '', lastHash || '#/'); return; }
    lastHash = location.hash; render(true);
  });
  setInterval(function () { var n = document.getElementById('next'); if (n && !document.hidden) { var h = nextHtml(); if (n.dataset.h !== h) { n.innerHTML = h; n.dataset.h = h; } } }, 30000);
  paintSize();
  render();
  refresh();
  backTo();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  /* 새 버전이 올라오면 스스로 다시 열어요. 글을 쓰는 중이거나 창이 떠 있으면 다음에 해요 */
  var VER = (/[?&]v=(\d+)/.exec(((document.querySelector('script[src*="js/app.js"]') || {}).src) || '') || [])[1], asked = Date.now();
  function newest() {
    if (!VER || document.hidden || Date.now() - asked < 60000) return;
    asked = Date.now();
    fetch('sw.js', { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
      var v = (/church-v(\d+)/.exec(t) || [])[1], a = document.activeElement, tried = '';
      try { tried = sessionStorage.getItem('church_up') || ''; } catch (e) { return; }
      if (!v || +v <= +VER || tried === v || boardDirty || document.querySelector('dialog[open],.tale') || document.fullscreenElement || a && /^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(a.tagName)) return;
      sessionStorage.setItem('church_up', v); location.reload();
    }).catch(function () {});
  }
  document.addEventListener('visibilitychange', newest); setInterval(newest, 120000);
})();
