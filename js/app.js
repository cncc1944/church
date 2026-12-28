/* 창녕중앙교회 웹앱 화면. 내용은 구글 시트에서 오고, 연결이 안 되면 아래 기본값이나 지난번 내용을 보여 줘요. */
(function () {
  'use strict';

  var BASE = {
    settings: {
      '교회이름': '창녕중앙교회', '교단': '한국기독교장로회',
      '비전': '말씀과 기도로 든든히 서 가는 교회', '비전성구': '여호수아 1:8',
      '표어': '따뜻한 사랑 · 구원의 기쁨 · 행복의 시작', '창립일': '1944년 5월 10일',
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
      ['특별부서', '예배부,관리부,재정부']].reduce(function (all, g) {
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
  function out(url, label, cls) {
    return '<a class="btn ' + (cls || '') + '" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(label) + '</a>';
  }
  function icon(p) {
    return '<svg aria-hidden="true" viewBox="0 0 42 42" fill="none" stroke="#0F4C4A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  }

  /* ---------- 조각 ---------- */
  var SCENE = '<svg class="scene" viewBox="0 0 390 104" role="img" aria-label="산 능선 아래 붉은 벽돌 교회와 종탑 그림">' +
    '<circle cx="292" cy="58" r="25" fill="#F2B632"/><path d="M0 74 52 48 92 62 150 26 196 54 238 38 300 68 346 50 390 66V104H0Z" fill="#2B716C"/>' +
    '<path d="M0 88C70 68 130 84 200 80S330 68 390 84V104H0Z" fill="#7FB0A9"/><path d="M62 94V60L106 36 142 54V94ZM142 94V44H164V94Z" fill="#A5503C"/>' +
    '<path d="M144 44 153 12 162 44Z" fill="#5B6B6A"/><path d="M58 62 106 36 142 54" fill="none" stroke="#F3E9E4" stroke-width="3"/>' +
    '<path d="M153 14V2M149 6H157M106 36V26M102 30H110" stroke="#fff" stroke-width="2.5"/>' +
    '<path d="M95 71V60A11 11 0 0 1 117 60V71ZM149 52H157V62H149Z" fill="#CFE3E0"/><circle cx="78" cy="66" r="5.5" fill="#CFE3E0"/><circle cx="131" cy="66" r="5.5" fill="#CFE3E0"/>' +
    '<path d="M84 74H128V81H84Z" fill="#F3E9E4"/><path d="M90 81H122V94H90Z" fill="#16302E"/><path d="M0 98C90 86 250 94 390 92V104H0Z" fill="#EEF3F2"/></svg>';

  var MENU = [
    ['#/intro', '교회 소개', '<path d="M21 3V13M16.500 7H25.500M9 38V23L21 13 33 23V38ZM17 38V29H25V38"/>'],
    ['#/video', '예배 다시보기', '<rect x="3" y="8" width="36" height="26" rx="5"/><path d="M17 15 27 21 17 27Z" fill="#0F4C4A"/>'],
    ['#/sermon', '설교·칼럼', '<path d="M21 11C16 7 9 7 4 9V34C9 32 16 32 21 36 26 32 33 32 38 34V9C33 7 26 7 21 11ZM21 11V36"/>'],
    ['#/praise', '찬양', '<path d="M15 32V9L35 5V28"/><circle cx="10" cy="32" r="5" fill="#0F4C4A"/><circle cx="30" cy="28" r="5" fill="#0F4C4A"/>'],
    ['#/news', '소식·광고', '<path d="M5 16V26H12L31 35V7L12 16ZM12 26 15 37H20L18 29M36 17V25"/>'],
    ['#/community', '기관별 커뮤니티', '<circle cx="15" cy="13" r="7"/><path d="M3 36C3 27 8 24 15 24S27 27 27 36M27 7A6.500 6.500 0 0 1 27 19M32 25C37 27 39 30 39 36"/>']
  ];

  function offline() {
    return state === 'offline' ? '<p class="offline" role="status">새 내용을 불러오지 못해 저장된 내용을 보여 드립니다.</p>' : '';
  }
  function newsList(items) {
    if (!items.length) return '<p class="empty">' + (state === 'loading' ? '소식을 불러오고 있습니다.' : '지금 올라온 소식이 없습니다.') + '</p>';
    return '<ul class="list">' + items.map(function (n) {
      return '<li><a class="row" href="#/news/' + encodeURIComponent(n.id) + '"><strong>' + esc(n.title) + '</strong><small>' +
        esc([n.type, n.eventDate ? '행사 ' + day(n.eventDate) : day(n.date)].filter(Boolean).join(', ')) + '</small></a></li>';
    }).join('') + '</ul>';
  }
  function times(items, withPlace) {
    return '<dl class="card times">' + items.map(function (w) {
      return '<div><dt>' + esc(w.name) + '</dt><dd>' + esc([w.day, w.time].filter(Boolean).join(' ')) +
        (withPlace && w.place ? ' / ' + esc(w.place) : '') + '</dd></div>';
    }).join('') + '</dl>' + (set('예배안내') ? '<p class="meta">' + esc(set('예배안내')) + '</p>' : '');
  }
  function contact() {
    return '<div class="two"><a class="btn" href="' + esc(tel(set('전화_사무실'))) + '">전화하기</a>' + out(mapUrl(), '오시는 길') + '</div>';
  }
  function page(title, html) {
    return '<div class="wrap page"><h1>' + esc(title) + '</h1>' + offline() + html + '<a class="btn line" href="#/">처음으로</a></div>';
  }

  /* ---------- 화면 ---------- */
  var VIEWS = {
    home: function () {
      var news = data.news || [];
      var pin = news.filter(function (n) { return n.pinned; })[0];
      return '<p class="vision">' + esc(set('비전')) + '</p>' + SCENE + '<div class="wrap"><div class="stack">' + offline() +
        (pin ? '<a class="notice" href="#/news/' + encodeURIComponent(pin.id) + '"><b>공지</b><span>' + esc(pin.title) + '</span></a>' : '') +
        '<nav class="menu" aria-label="주요 메뉴">' + MENU.map(function (m) {
          return '<a href="' + m[0] + '">' + icon(m[2]) + '<span>' + m[1] + '</span></a>';
        }).join('') + '</nav></div>' +
        (data.video ? '<section><h2>최근 예배</h2><ul class="videos">' + videoCard(data.video) + '</ul></section>' : '') +
        '<section><h2>이번 주 소식</h2>' + newsList(news.slice(0, 3)) + '<a class="btn line" href="#/news">소식 모두 보기</a></section>' +
        '<section><h2>예배 시간</h2>' + times(data.worship || []) + contact() + '</section></div>';
    },
    intro: function () {
      var groups = {};
      (data.intro || []).forEach(function (i) { (groups[i.type] = groups[i.type] || []).push(i); });
      var people = groups['섬기는 분'] || [];
      delete groups['섬기는 분'];
      return page('교회 소개',
        '<section class="card"><h2>' + esc(set('비전')) + '</h2><p class="meta">' + esc(set('비전성구')) + '</p><p>' + esc(set('표어')) + '</p><p>창립일: ' + esc(set('창립일')) + '</p></section>' +
        Object.keys(groups).map(function (g) {
          return '<section><h2>' + esc(g) + '</h2>' + groups[g].map(function (i) {
            return '<div class="card">' + (i.title ? '<h3>' + esc(i.title) + '</h3>' : '') + photo(i.photo, i.title) + '<p class="body">' + esc(i.body) + '</p></div>';
          }).join('') + '</section>';
        }).join('') +
        '<section><h2>예배 시간</h2>' + times(data.worship || [], true) + '</section>' +
        (people.length ? '<section><h2>섬기는 분</h2><dl class="card times">' + people.map(function (p) {
          return '<div><dt>' + esc(p.title) + '</dt><dd>' + esc(p.body) + '</dd></div>';
        }).join('') + '</dl></section>' : '') +
        '<section><h2>오시는 길</h2><div class="card"><p>(' + esc(set('우편번호')) + ') ' + esc(set('주소')) + '</p></div>' + out(mapUrl(), '네이버 지도에서 보기') +
        '<div class="two"><a class="btn line" href="' + esc(tel(set('전화_사무실'))) + '">사무실 전화</a><a class="btn line" href="' + esc(tel(set('전화_목양실'))) + '">목양실 전화</a></div></section>');
    },
    video: function (id) {
      if (id) return videoOne(id);
      var tube = web(set('유튜브')) ? out(set('유튜브'), '유튜브 채널 보기', 'line') : '';
      if (!V.cats) { if (!V.fail) loadVideos(0); return page('예배 다시보기', '<p class="empty">' + (V.fail ? '영상 목록을 불러오지 못했습니다. 유튜브 채널에서 보실 수 있습니다.' : '영상을 불러오고 있습니다.') + '</p>' + tube); }
      var tabs = [{ id: 'all', name: '모든 예배' }].concat(V.cats, V.etc ? [{ id: 'etc', name: '행사·기타' }] : []);
      return page('예배 다시보기', '<div class="tabs" role="group" aria-label="예배 고르기">' + tabs.map(function (t) {
        return '<button type="button" class="btn line" data-w="' + esc(t.id) + '" aria-pressed="' + (V.w === t.id) + '">' + esc(t.name) + '</button>';
      }).join('') + '</div>' + (V.rows.length ? '<ul class="videos">' + V.rows.map(videoCard).join('') + '</ul>' : '<p class="empty">' + (V.busy ? '영상을 불러오고 있습니다.' : '아직 영상이 없습니다.') + '</p>') +
        (V.more ? '<button type="button" class="btn" id="more"' + (V.busy ? ' disabled' : '') + '>' + (V.busy ? '불러오고 있습니다' : '지난 영상 더 보기') + '</button>' : '') + tube);
    },
    sermon: function (id) {
      if (id) return sermonOne(id);
      if (!sermons) { loadSermons(); return page('설교·칼럼', '<p class="empty">' + (sermonFail ? '목록을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.' : '목록을 불러오고 있습니다.') + '</p>'); }
      if (!sermons.length) return page('설교·칼럼', '<p class="empty">아직 올라온 설교나 칼럼이 없습니다.</p>');
      return page('설교·칼럼', '<label class="stack" for="q"><strong>제목, 성경 본문, 날짜로 찾기</strong><input id="q" type="search" autocomplete="off" value="' + esc(query) + '"></label><div id="found" aria-live="polite">' + found() + '</div>');
    },
    praise: function () {
      return page('찬양', '<section><p class="card">셀라찬양단 콘티메이커에서 찬양 콘티를 볼 수 있습니다.</p>' +
        (web(set('콘티메이커')) ? out(set('콘티메이커'), '콘티메이커 열기') : '') + '</section>');
    },
    news: function (id) {
      var all = data.news || [];
      if (!id) return page('소식·광고', newsList(all));
      var n = all.filter(function (x) { return x.id === id; })[0];
      if (!n) return page('소식·광고', '<p class="empty">' + (state === 'loading' ? '소식을 불러오고 있습니다.' : '게시 기간이 끝났거나 없는 소식입니다.') + '</p><a class="btn" href="#/news">소식 목록 보기</a>');
      return page(n.title, '<article class="card stack"><p class="meta">' +
        esc([n.type, n.eventDate ? '행사 ' + day(n.eventDate) : day(n.date)].filter(Boolean).join(', ')) + '</p>' + photo(n.photo, n.title) + '<p class="body">' + esc(n.body) + '</p></article><a class="btn" href="#/news">소식 목록 보기</a>');
    },
    community: function () {
      var names = [], groups = {};
      (data.orgs || []).forEach(function (o) {
        if (!groups[o.group]) { groups[o.group] = []; names.push(o.group); }
        groups[o.group].push(o);
      });
      return page('기관별 커뮤니티', '<p>기관별 게시판은 준비하고 있습니다. 앱이 있는 기관은 이름을 누르면 열립니다.</p>' + names.map(function (g) {
        return '<section><h2>' + esc(g) + '</h2><ul class="list">' + groups[g].map(function (o) {
          var inner = '<strong>' + esc(o.name) + '</strong>' + (o.intro ? '<small>' + esc(o.intro) + '</small>' : '');
          return '<li>' + (web(o.url) ? '<a class="row" target="_blank" rel="noopener" href="' + esc(o.url) + '">' + inner + '<small>앱 열기</small></a>' : '<div class="row">' + inner + '</div>') + '</li>';
        }).join('') + '</ul></section>';
      }).join(''));
    }
  };

  /* ---------- 예배 영상 ---------- */
  var V = { w: 'all', cats: null, etc: false, rows: [], more: false, busy: false, fail: false, n: 0 }, films = {};
  function vid(id) { return /^[\w-]{11}$/.test(id || '') ? id : ''; }
  function player(id, title) {
    return vid(id) ? '<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '?rel=0&playsinline=1" title="' + esc(title) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>' : '';
  }
  function videoCard(v) {
    return vid(v.id) ? '<li><a class="film" href="#/video/' + v.id + '"><span class="thumb"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg"><svg aria-hidden="true" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#0F4C4A" stroke="#fff" stroke-width="3"/><path d="M24 18 43 30 24 42Z" fill="#fff"/></svg></span><strong>' + esc(v.title) + '</strong><small>' + esc(day(v.date, true)) + '</small></a></li>' : '';
  }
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
    return page(f.title, '<div class="stack"><p class="meta">' + esc(day(f.date, true)) + '</p>' + player(id, f.title) + '</div>' +
      (f.sermon ? '<a class="btn" href="#/sermon/' + encodeURIComponent(f.sermon.id) + '">설교 원고 보기</a>' : '') + out('https://www.youtube.com/watch?v=' + id, '유튜브에서 크게 보기', f.sermon ? 'line' : '') + back);
  }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'more') { loadVideos(V.rows.length); render(); }
    if (b.dataset.w) { V.w = b.dataset.w; V.rows = []; V.more = false; loadVideos(0); render(); var on = app.querySelector('[aria-pressed="true"]'); if (on) on.focus(); }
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
      return '<li><a class="row" href="#/sermon/' + encodeURIComponent(s.id) + '"><strong>' + esc(s.title) + '</strong><small>' + esc(info(s)) + '</small></a></li>';
    }).join('') + '</ul>';
  }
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
    return page(b.title, '<article class="card stack"><p class="meta">' + esc(info(b)) + '</p>' + player(b.video, b.title + ' 예배 영상') + (b.body ? '<p class="body">' + esc(b.body) + '</p>' : '') + '</article>' +
      (/^[\w-]{10,80}$/.test(b.file || '') ? out('https://drive.google.com/file/d/' + b.file + '/view', 'PDF 파일 보기') : '') + back);
  }
  app.addEventListener('input', function (e) {
    if (e.target.id === 'q') { query = e.target.value; document.getElementById('found').innerHTML = found(); }
  });

  function render(moved) {
    var p = location.hash.replace(/^#\/?/, '').split('/');
    var id = '';
    try { id = p[1] ? decodeURIComponent(p[1]) : ''; } catch (e) { /* 잘못된 주소 */ }
    var name = Object.prototype.hasOwnProperty.call(VIEWS, p[0]) ? p[0] : 'home';
    app.innerHTML = VIEWS[name](id);
    var h = app.querySelector('h1');
    document.title = (h ? h.textContent + ' - ' : '') + set('교회이름');
    document.getElementById('denom').textContent = set('교단');
    document.getElementById('churchName').textContent = set('교회이름');
    document.getElementById('footAddr').textContent = set('주소');
    document.getElementById('footTel').textContent = '사무실 ' + set('전화_사무실');
    if (moved) { window.scrollTo(0, 0); app.focus({ preventScroll: true }); }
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
  function refresh(again) {
    if (!window.CHURCH_API) { state = 'ok'; render(); return; }
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    fetch(window.CHURCH_API + '?action=home', ctl ? { signal: ctl.signal } : {})
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.ok) throw new Error((d && d.error) || 'bad');
        data = d; state = 'ok'; save(KEY, JSON.stringify(d));
        // 새 예배 영상이 있는지 뒤에서 조용히 확인해요
        if (!again) call('action=sync').then(function (s) { if (s.ok && s.changed) { if (!here(/^#\/video/)) V.cats = null; refresh(true); } }).catch(function () {});
      })
      .catch(function () { state = 'offline'; })
      .then(function () { clearTimeout(timer); if (!here(/^#\/(video|sermon)\/./)) render(); });
  }
  window.addEventListener('hashchange', function () { render(true); });
  paintSize();
  render();
  refresh();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
