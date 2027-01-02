/**
 * 창녕중앙교회 웹앱 서버 (Google Apps Script)
 *
 * 처음 한 번: 편집기 위쪽에서 함수 'setup'을 고르고 [실행] → 교회 계정으로 권한 허용
 *   → 구글 시트 '창녕중앙교회 웹앱 DB'가 만들어지고 탭 15개와 기본 내용이 들어가요.
 * 이 파일은 공개 저장소에 있으니 비밀번호, 교인 코드, 교인 이름은 적지 마세요.
 */
var SERVER_VER = '2027-01-02.8';
var DB_KEY = 'DB_ID';
var CACHE_KEY = 'home_v14';
var CACHE_SEC = 60;

var TABS = {
  '설정': ['항목', '값', '설명'],
  '소개': ['소개ID', '구분', '제목', '본문', '사진파일ID', '순서', '표시'],
  '예배': ['예배ID', '예배명', '요일', '시간', '장소', '순서', '표시'],
  '영상': ['영상ID', '제목', '예배ID', '예배일', '썸네일주소', '표시', '가져온시각', '방송', '쇼츠', '쇼츠자리', '설교일', '설교예배'],
  '설교칼럼': ['글ID', '구분', '예배ID', '제목', '성경본문', '설교자', '날짜', '본문', '첨부파일ID', '영상ID', '상태', '수정시각', '자료사진'],
  '소식': ['소식ID', '구분', '제목', '본문', '사진파일ID', '행사일', '게시시작일', '게시종료일', '상단고정', '공개범위', '상태', '작성자ID', '작성시각'],
  '주보': ['주보ID', '날짜', '제목', '주일오전', '주일오후', '수요저녁', '교회소식', '상태', '작성자ID', '수정시각'],
  '일정': ['일정ID', '구분', '제목', '날짜', '시간', '장소', '내용', '예배ID', '상태', '작성자ID', '수정시각'],
  '사진첩': ['사진ID', '날짜', '설명', '작성자ID', '상태', '올린시각'],
  '묵상': ['묵상ID', '날짜', '한줄묵상', '말씀', '출처', '상태', '작성자ID', '수정시각'],
  '부탁': ['부탁ID', '구분', '이름', '연락처', '내용', '처리', '받은시각', '마친시각', '희망일'],
  '기관': ['기관ID', '묶음', '기관명', '소개', '웹앱주소', '담당자', '순서', '표시', '연결주소', '게시판', '점수판', '점수판제목', '점수판그림', '점수규칙'],
  '기관소식': ['기관소식ID', '기관ID', '구분', '제목', '날짜', '본문', '자료사진', '상단고정', '상태', '작성자ID', '작성시각', '수정시각'],
  '달란트': ['점수ID', '기관ID', '이름', '점수', '상태', '수정시각'],
  '묵상노트': ['노트ID', '제목', '날짜', '본문', '자료사진', '상태', '작성자ID', '작성시각', '수정시각'],
  '묵상제출': ['제출ID', '기관ID', '기관소식ID', '이름', '내용', '제출시각', '확인', '상태', '열쇠'],
  '달란트기록': ['기록ID', '기관ID', '점수ID', '이름', '항목', '점수', '준날', '부여자', '부여자ID', '적은시각', '취소', '취소한사람', '취소시각'],
  '달란트기록보관': ['기록ID', '기관ID', '점수ID', '이름', '항목', '점수', '준날', '부여자', '부여자ID', '적은시각', '취소', '취소한사람', '취소시각'],
  '돕는곳': ['곳ID', '구분', '이름', '담당', '소개', '연결주소', '순서', '표시', '수정시각'],
  '나눔': ['기사ID', '제목', '신문사', '날짜', '주소', '종류', '큰제목', '표시', '가져온시각', '사진', '사진보이기', '교회사진'],
  '알림': ['주소', '켠시각', '목회자ID', '목회자열쇠'],
  '게시글': ['글ID', '기관ID', '제목', '본문', '작성자이름', '글비밀번호해시', '사진파일ID', '공개범위', '상단고정', '상태', '작성시각', '수정시각', '작성자ID', '비밀글', '목회자확인', '나눔'],
  '댓글': ['댓글ID', '글ID', '본문', '작성자이름', '글비밀번호해시', '상태', '작성시각', '작성자ID'],
  '관리자': ['관리자ID', '이름', '권한', '기관ID', '비밀번호해시', '사용여부', '마지막로그인'],
  '기록': ['시각', '관리자ID', '작업', '대상탭', '대상ID', '변경전내용']
};

/* ---------- 앱이 읽어 가는 곳 ---------- */

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || 'home';
  try {
    if (action === 'ping') return json_({ ok: true, ver: SERVER_VER, ready: !!dbId_(), tidy: PropertiesService.getScriptProperties().getProperty('TALENT_SAID') || '', seal: unseal_(seal_('기도 확인')) === '기도 확인' });
    if (action === 'urgent') return json_(urgent_());
    if (action === 'home') return json_(home_());
    if (action === 'scores') return json_(scores_(e.parameter.org));
    if (action === 'dept') return json_(dept_(e.parameter.org));
    if (action === 'bulletins') return json_(bulletins_());
    if (action === 'bulletin') return json_(bulletin_(e.parameter.id));
    if (action === 'videos') return json_(videos_(e.parameter));
    if (action === 'video') return json_(video_(e.parameter.id));
    if (action === 'live') return json_(onAir_());
    if (action === 'sync') return json_(sync_());
    if (action === 'love') return json_(love_());
    if (action === 'lovePics') return json_(lovePics_());
    if (action === 'loveNow') return json_(loveNow_());
    if (action === 'sermons') return json_(sermons_());
    if (action === 'sermon') return json_(sermon_(e.parameter.id));
    return json_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server_error' });
  }
}

/** 누구나 볼 수 있는 내용만 골라서 돌려줘요. */
function home_() {
  if (!dbId_()) return { ok: false, error: 'not_ready' };
  var cache = CacheService.getScriptCache();
  var hit = cache.get(CACHE_KEY);
  if (hit) return JSON.parse(hit);
  applyPost_();

  var ss = SpreadsheetApp.openById(dbId_());
  var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');

  var settings = {};
  rows_(ss, '설정').forEach(function (r) { if (r['항목']) settings[r['항목']] = r['값']; });

  var out = {
    ok: true,
    ver: SERVER_VER,
    settings: settings,
    video: videoRows_(ss).filter(function (v) { return v.wid || v.aired; })[0] || null,
    stories: stories_(ss, '스토리'),
    talks: stories_(ss, '설교'),
    intro: rows_(ss, '소개').filter(shown_).sort(byOrder_).map(function (r) {
      return { type: r['구분'], title: r['제목'], body: r['본문'], photo: r['사진파일ID'] };
    }),
    worship: rows_(ss, '예배').filter(shown_).sort(byOrder_).map(function (r) {
      return { id: r['예배ID'], name: r['예배명'], day: r['요일'], time: r['시간'], place: r['장소'] };
    }),
    news: rows_(ss, '소식').map(withId_('소식ID')).filter(function (r) { return newsVisible_(r, today); }).map(function (r) {
      return {
        id: r['소식ID'], type: r['구분'], title: r['제목'], body: r['본문'], photo: r['사진파일ID'],
        eventDate: ymd_(r['행사일']), date: ymd_(r['게시시작일']), pinned: r['상단고정'] === '예'
      };
    }).sort(function (a, b) {
      if ((a.type === '긴급') !== (b.type === '긴급')) return a.type === '긴급' ? -1 : 1;
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
    }),
    events: events_(ss),
    album: albumDays_(ss),
    albumView: ALBUM_VIEW,
    bulletin: bulletinRows_(ss).slice(0, 1).map(function (b) { return { id: b.id, date: b.date, title: b.title }; })[0] || null,
    words: words_(ss),
    helps: rows_(ss, '돕는곳').filter(function (r) { return r['이름'] && shown_(r); }).sort(byOrder_).map(function (r) {
      return { group: r['구분'], name: r['이름'], who: r['담당'], intro: r['소개'], url: r['연결주소'] };
    }),
    push: vapid_().pub,
    ask: true,
    orgs: rows_(ss, '기관').filter(shown_).sort(byOrder_).map(function (r) {
      return { id: r['기관ID'], talent: r['점수판'] === '사용', group: r['묶음'], name: r['기관명'], intro: r['소개'], url: r['웹앱주소'], links: String(r['연결주소'] || '').split('\n').map(function (l) { var c = l.split(/\s*[|｜]\s*/); return { name: c[0], url: c[1] || '' }; }).filter(function (l) { return l.url; }), board: r['게시판'] !== '사용 안 함' };
    })
  };
  try { cache.put(CACHE_KEY, JSON.stringify(out), CACHE_SEC); } catch (ignore) {} // 100KB를 넘으면 저장하지 않음
  return out;
}

/** 두 달 전부터 1년 뒤까지의 일정 */
function events_(ss) {
  var end = Utilities.formatDate(new Date(Date.now() + 366 * 24 * 3600 * 1000), 'Asia/Seoul', 'yyyy-MM-dd');
  var start = Utilities.formatDate(new Date(Date.now() - 62 * 24 * 3600 * 1000), 'Asia/Seoul', 'yyyy-MM-dd');
  return rows_(ss, '일정').map(withId_('일정ID')).map(function (r) {
    return { id: r['일정ID'], type: r['구분'], title: r['제목'], date: ymd_(r['날짜']), time: r['시간'], place: r['장소'], body: r['내용'], wid: r['예배ID'], on: r['상태'] === '게시' };
  }).filter(function (r) { var ok = r.on && r.title && r.date >= start && r.date <= end; delete r.on; return ok; })
    .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
}

/** 지난 여섯 날부터 이틀 뒤까지의 한 줄 묵상 */
function words_(ss) {
  var day = function (n) { return Utilities.formatDate(new Date(Date.now() + n * 24 * 3600 * 1000), 'Asia/Seoul', 'yyyy-MM-dd'); };
  var from = day(-6), to = day(2);
  return rows_(ss, '묵상').filter(function (r) { var d = ymd_(r['날짜']); return r['상태'] === '게시' && d >= from && d <= to; }).map(function (r) {
    return { date: ymd_(r['날짜']), line: r['한줄묵상'], text: r['말씀'], ref: r['출처'] };
  });
}

/** 순서 칸 하나를 화면의 묶음으로. '## 이름' 줄이 있으면 거기부터 그 이름의 묶음으로 나눠요. (송구영신예배 같은 특별 예배) */
function parts_(name, text) {
  var out = [], cur = [name, []];
  String(text || '').split('\n').forEach(function (l) {
    var m = /^##\s*(.+)$/.exec(l);
    if (m) { out.push(cur); cur = [m[1].trim(), []]; } else cur[1].push(l);
  });
  out.push(cur);
  return out.map(function (p) { return [p[0], p[1].join('\n').trim()]; }).filter(function (p) { return p[1]; });
}

/** 주보 */
function bulletinRows_(ss) {
  return rows_(ss, '주보').map(withId_('주보ID')).filter(function (r) { return r['상태'] === '게시' && ymd_(r['날짜']); }).map(function (r) {
    return { id: r['주보ID'], date: ymd_(r['날짜']), title: r['제목'],
      parts: parts_('주일오전예배', r['주일오전']).concat(parts_('주일오후예배', r['주일오후']), parts_('수요저녁예배', r['수요저녁'])), news: r['교회소식'] };
  }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
}

function bulletins_() {
  if (!dbId_()) return { ok: false, error: 'not_ready' };
  return { ok: true, rows: bulletinRows_(SpreadsheetApp.openById(dbId_())).slice(0, 60).map(function (b) { return { id: b.id, date: b.date, title: b.title }; }) };
}

function bulletin_(id) {
  if (!dbId_()) return { ok: false, error: 'not_ready' };
  var b = bulletinRows_(SpreadsheetApp.openById(dbId_())).filter(function (x) { return x.id === id; })[0];
  return b ? { ok: true, row: b } : { ok: false, error: 'not_found' };
}

/** 부탁을 읽을 목회자가 등록되어 있는지 */
function careOn_(ss) {
  return rows_(ss, '관리자').some(function (r) { return r['권한'] === '목양' && r['사용여부'] === '예'; });
}

/** 설교·칼럼 목록(내용은 빼고)과 한 편 읽기 */
function sermons_() {
  if (!dbId_()) return { ok: false, error: 'not_ready' };
  return { ok: true, rows: sermonRows_().filter(readable_).map(function (r) { delete r.body; delete r.file; delete r.pics; delete r.video; return r; }).slice(0, 500) };
}

/** 읽을 원고나 자료가 있는 글만 목록에 보여요. 영상만 있는 예배는 예배 다시보기에 있어요. */
function readable_(r) { return !!(r.body || r.file || r.pics.length); }

function sermon_(id) {
  if (!dbId_()) return { ok: false, error: 'not_ready' };
  var r = sermonRows_().filter(function (x) { return x.id === id; })[0];
  return r ? { ok: true, row: r } : { ok: false, error: 'not_found' };
}

function sermonRows_() {
  var ss = SpreadsheetApp.openById(dbId_());
  var names = {};
  rows_(ss, '예배').forEach(function (r) { names[r['예배ID']] = r['예배명']; });
  var auto = {}; // 영상을 고르지 않은 설교는 날짜와 예배가 같은 영상을 찾아 줘요
  videoRows_(ss).forEach(function (v) { auto[v.id] = v.id; if (v.wid && !auto[v.wid + v.date]) auto[v.wid + v.date] = v.id; });
  return rows_(ss, '설교칼럼').map(withId_('글ID')).filter(function (r) { return r['제목'] && r['상태'] === '게시'; }).map(function (r) {
    return { id: r['글ID'], type: r['구분'], worship: names[r['예배ID']] || '', title: r['제목'], verse: r['성경본문'],
      by: r['설교자'], date: ymd_(r['날짜']), body: r['본문'], file: r['첨부파일ID'], pics: String(r['자료사진'] || '').split(',').filter(Boolean),
      video: r['영상ID'] ? auto[r['영상ID']] || '' : r['구분'] === '설교' && auto[r['예배ID'] + ymd_(r['날짜'])] || '' };
  }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
}

/** 시트에 직접 적어 ID가 없는 줄은 줄 번호로 대신해요. */
function withId_(k) { return function (r, i) { if (!r[k]) r[k] = 'r' + (i + 2); return r; }; }

function newsVisible_(r, today) {
  if (!r['제목'] || r['상태'] !== '게시' || r['공개범위'] !== '전체') return false;
  var from = ymd_(r['게시시작일']);
  var to = ymd_(r['게시종료일']);
  if (r['게시시작일'] && !from) return false; // 날짜를 잘못 적으면 숨겨 둠
  if (r['게시종료일'] && !to) return false;
  return (!from || from <= today) && (!to || today <= to);
}

/* ---------- 처음 한 번 실행 ---------- */

function setup() {
  var ss;
  if (dbId_()) {
    ss = SpreadsheetApp.openById(dbId_());
  } else {
    ss = SpreadsheetApp.create('창녕중앙교회 웹앱 DB');
    ss.setSpreadsheetTimeZone('Asia/Seoul');
    PropertiesService.getScriptProperties().setProperty(DB_KEY, ss.getId());
  }
  var seed = seed_();
  Object.keys(TABS).forEach(function (name) {
    makeTab_(ss, name, seed[name] || []);
  });
  ['Sheet1', '시트1'].forEach(function (n) {
    var s = ss.getSheetByName(n);
    if (s && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s);
  });
  CacheService.getScriptCache().remove(CACHE_KEY);
  console.log('준비가 끝났어요. 시트 주소: ' + ss.getUrl());
}

function makeTab_(ss, name, data) {
  var head = TABS[name];
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() > 0) return sh; // 이미 내용이 있는 탭은 건드리지 않음
  sh.getRange(1, 1, sh.getMaxRows(), head.length).setNumberFormat('@'); // 날짜·전화번호가 바뀌지 않게 글자로
  sh.getRange(1, 1, 1, head.length).setValues([head])
    .setFontWeight('bold').setBackground('#14284A').setFontColor('#FFFFFF');
  sh.setFrozenRows(1);
  if (data.length) sh.getRange(2, 1, data.length, head.length).setValues(data).setWrap(true);
  choices_(sh, head);
  return sh;
}

/** 정해진 값만 고르도록 목록 상자를 넣어요. */
function choices_(sh, head) {
  var lists = {
    '표시': ['예', '아니오'], '상단고정': ['예', '아니오'], '사용여부': ['예', '아니오'],
    '공개범위': ['전체', '교인'], '상태': ['게시', '숨김'], '권한': ['전체', '기관', '목양'], '처리': ['새 부탁', '확인함', '마침']
  };
  head.forEach(function (h, i) {
    if (!lists[h]) return;
    var rule = SpreadsheetApp.newDataValidation().requireValueInList(lists[h], true).setAllowInvalid(false).build();
    sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setDataValidation(rule);
  });
}

function seed_() {
  var orgs = [
    ['교육부서', ['유치부', '어린이부', '청소년부', '청년부']],
    ['여신도회', ['마리아회', '마르다회', '한나회']],
    ['남신도회', ['바울회', '여호수아회', '아브라함회']],
    ['찬양 기관', ['셀라찬양단', '할렐루야 성가대']],
    ['특별부서', ['예배부', '관리부', '재정부', '봉사부', '오병이어전도대']]
  ];
  var orgRows = [];
  orgs.forEach(function (g) {
    g[1].forEach(function (n) {
      var k = orgRows.length + 1;
      orgRows.push(['O' + ('0' + k).slice(-2), g[0], n, '', '', '', String(k), '예', '', '사용', n === '청소년부' ? '사용' : '', n === '청소년부' ? '달란트 점수판' : '', '', '']);
    });
  });
  return {
    '설정': [
      ['교회이름', '창녕중앙교회', ''],
      ['교단', '한국기독교장로회', ''],
      ['비전', '말씀과 기도로 든든히 서 가는 교회', '첫 화면 이름 아래에 보여요'],
      ['비전성구', '여호수아 1:8', ''],
      ['표어', '믿음의 씨앗을 뿌리고 기쁨으로 거두는 교회 · 강권하여 내 집을 채우라', ''],
      ['창립일', '1944년 5월 10일', ''],
      ['주소', '경남 창녕군 창녕읍 술정동탑길 6', '오시는 길 버튼에 쓰여요'],
      ['우편번호', '50325', ''],
      ['전화_사무실', '055-533-0691', '전화하기 버튼에 쓰여요'],
      ['전화_목양실', '055-533-2439', ''],
      ['유튜브', 'https://www.youtube.com/@cncc1944', ''],
      ['콘티메이커', 'https://sinchangclaude-blip.github.io/conti/', '찬양 메뉴에서 열려요'],
      ['밴드', 'https://band.us/band/51590783', '첫 화면의 교회 사진첩 버튼에 쓰여요'],
      ['예배안내', '주일오전예배는 15분 전부터 찬양이 시작됩니다. 월요일 새벽은 자율기도입니다.', '예배 시간 아래에 보여요']
    ],
    '소개': [
      ['I01', '섬기는 분', '담임목사', '임석민', '', '1', '예']
    ],
    '예배': [
      ['W01', '주일오전예배', '주일', '오전 11:00', '본당', '1', '예'],
      ['W02', '주일오후예배', '주일', '오후 2:00', '본당', '2', '예'],
      ['W03', '수요저녁예배', '수요일', '오후 7:30', '', '3', '예'],
      ['W04', '새벽기도회', '매일', '새벽 5:00', '', '4', '예'],
      ['W05', '유치부·어린이부', '주일', '오전 9:20', '교육관', '5', '예'],
      ['W06', '청소년부·청년부', '주일', '오전 9:20', '본당', '6', '예']
    ],
    '소식': [
      ['N01', '공지', '2027년 교회 달력', '2027년 달력이 나왔습니다. 일반 달력은 한 부씩, 탁상 달력은 50부 한정입니다.', '', '', '2026-12-06', '2027-01-03', '아니오', '전체', '게시', '', ''],
      ['N02', '행사', '성탄축하발표회', '교회학교, 각 기관과 부서, 남녀 신도회가 함께합니다.\n12월 20일(주일) 오후 2:30', '', '2026-12-20', '2026-12-06', '2026-12-20', '예', '전체', '게시', '', '']
    ],
    '기관': orgRows
  };
}

/* ---------- 도우미 ---------- */

function dbId_() { return PropertiesService.getScriptProperties().getProperty(DB_KEY); }

function rows_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  var v = sh.getDataRange().getDisplayValues();
  var head = v.shift();
  return v.map(function (r) {
    var o = {};
    head.forEach(function (h, i) { o[h] = String(r[i]).trim(); });
    return o;
  });
}

function shown_(r) { return r['표시'] === '예'; }
function byOrder_(a, b) { return (Number(a['순서']) || 999) - (Number(b['순서']) || 999); }

/** 2026-12-6, 2026.12.06, 2026. 12. 6 을 모두 2026-12-06으로 맞춰요. */
function ymd_(s) {
  var m = String(s || '').match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D*$/);
  return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
