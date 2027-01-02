/**
 * 관리자 기능: 로그인, 글 저장, 숨기기, 파일 올리기, 관리자 초대.
 *
 * 첫 관리자 만들기: 편집기에서 함수 'adminCode'를 [실행] → 로그에 나온 초대 코드를
 *   앱의 관리자 화면 '초대 코드로 시작하기'에 넣고 아이디와 비밀번호를 직접 정해요.
 * 비밀번호를 잊어 아무도 못 들어갈 때도 같은 방법으로 새 관리자를 만들 수 있어요.
 */
var SESSION_SEC = 21600;  // 6시간
var LOCK_SEC = 600;       // 10분
var MAX_FAIL = 5;
var ROUNDS = 300;
var MAX_FILE = 15 * 1024 * 1024;
var ALL = '전체', ORG = '기관', CARE = '목양'; // 전체 = 부탁 읽기만 빼고 모두. 목양(목회자) = 관리자 계정 관리만 빼고 모두
var KEEP_DAYS = 30;       // 마친 부탁의 이름·연락처·내용을 지우기까지

/** 화면에 보일 입력 칸. 서버도 이 목록에 있는 것만 저장해요. */
var FORMS = {
  '소식': { id: '소식ID', prefix: 'N', state: '상태', on: '게시', off: '숨김', title: '제목', sub: ['구분', '게시시작일'], newest: '게시시작일', fields: [
    { k: '구분', type: 'choice', opts: ['공지', '광고', '행사', '긴급'], req: true, help: "'긴급'은 첫 화면 맨 위에 빨간색으로 나옵니다." },
    { k: '제목', type: 'text', max: 80, req: true },
    { k: '본문', type: 'long', max: 5000 },
    { k: '사진파일ID', label: '사진', type: 'photo' },
    { k: '행사일', type: 'date', help: '행사가 아니면 비워 두세요.' },
    { k: '게시시작일', type: 'date', req: true, today: true },
    { k: '게시종료일', type: 'date', help: '이날까지 보이고 자동으로 사라집니다. 비우면 계속 보입니다.' },
    { k: '상단고정', label: '소식 목록 맨 위에 고정', type: 'choice', opts: ['아니오', '예'], req: true }] },
  '주보': { id: '주보ID', prefix: 'B', state: '상태', on: '게시', off: '숨김', title: '날짜', sub: ['제목'], newest: '날짜', fields: [
    { k: '날짜', label: '주일 날짜', type: 'date', req: true, today: true },
    { k: '제목', label: '절기·주일 이름', type: 'text', max: 60, help: '예: 대림절 둘째 주일' },
    { k: '주일오전', label: '주일오전예배 순서', type: 'long', max: 4000, copy: true, help: "한 줄에 하나씩, 칸은 | 로 나눕니다. 예: 찬송 | 99장 | 다같이. 특별한 예배는 '## 송구예배'처럼 적은 줄부터 그 이름으로 따로 묶입니다.",
      def: '입례송 | |\n예배부름 | | 인도자\n기원 | | 인도자\n찬송 | | 다같이\n성시교독 | | 다같이\n신앙고백 | 사도신경 | 다같이\n대표기도 | |\n교회소식 | | 인도자\n봉헌특송 | |\n봉헌기도 | | 인도자\n찬양 | | 할렐루야 성가대\n성경봉독 | | 인도자\n설교 | |\n찬송 | | 다같이\n축복기도 | |' },
    { k: '주일오후', label: '주일오후예배 순서', type: 'long', max: 4000, copy: true },
    { k: '수요저녁', label: '수요저녁예배 순서', type: 'long', max: 4000, copy: true },
    { k: '교회소식', label: '교회 소식', type: 'long', max: 6000, help: '누구나 보는 글입니다. 헌금하신 분 명단, 환자 소식, 전화번호는 적지 말아 주세요.' }] },
  '일정': { id: '일정ID', prefix: 'E', state: '상태', on: '게시', off: '숨김', title: '제목', sub: ['날짜', '시간', '구분'], newest: '날짜', fields: [
    { k: '구분', type: 'choice', opts: ['행사', '모임', '예배', '예배 쉼', '목회 일정', '절기'], req: true, help: "'예배'는 첫 화면 '다음 예배'에도 나옵니다. '목회 일정'은 목사님 일정으로 따로 보입니다. 누구나 보니 댁을 비우시는 일이나 심방받는 분 이름은 적지 말아 주세요. 절기는 자동으로 나오고, 날짜를 다르게 지킬 때만 같은 이름의 '절기'로 올립니다." },
    { k: '제목', type: 'text', max: 60, req: true, help: '예: 송구영신예배' },
    { k: '날짜', type: 'date', req: true, today: true },
    { k: '시간', type: 'text', max: 20, help: '예: 오후 7:30' },
    { k: '장소', type: 'text', max: 30 },
    { k: '내용', type: 'long', max: 1000 },
    { k: '예배ID', label: '쉬는 예배', type: 'worship', help: "'예배 쉼'일 때만 고릅니다. 그날 그 예배가 일정에서 빠집니다." }] },
  '묵상': { id: '묵상ID', prefix: 'M', state: '상태', on: '게시', off: '숨김', title: '날짜', sub: ['한줄묵상', '출처'], newest: '날짜', fields: [
    { k: '날짜', type: 'date', req: true, today: true },
    { k: '한줄묵상', label: '한 줄 묵상', type: 'long', max: 150, help: '그날 첫 화면에서 말씀에 이어 흘러갑니다.' },
    { k: '말씀', label: '성경 말씀', type: 'long', max: 250, help: '비우면 그날의 말씀이 자동으로 나옵니다. 직접 적을 때는 저작권 허가가 필요 없는 개역한글판으로 적어 주세요.' },
    { k: '출처', label: '성경 장절', type: 'text', max: 40, help: '예: 시편 23:1' }] },
  '설교칼럼': { id: '글ID', prefix: 'S', state: '상태', on: '게시', off: '숨김', title: '제목', sub: ['구분', '날짜'], newest: '날짜', fields: [
    { k: '구분', type: 'choice', opts: ['설교', '칼럼'], req: true },
    { k: '예배ID', label: '예배', type: 'worship' },
    { k: '제목', type: 'text', max: 80, req: true },
    { k: '성경본문', label: '성경 본문', type: 'text', max: 60, help: '예: 예레미야애가 3:19~26' },
    { k: '설교자', label: '설교자·글쓴이', type: 'text', max: 30 },
    { k: '날짜', type: 'date', req: true, today: true },
    { k: '본문', label: '원고·내용', type: 'long', max: 40000 },
    { k: '자료사진', label: '설교 자료 사진 (JPG)', type: 'photos', max: 40, help: 'PPT는 JPG로 저장해 한꺼번에 고르면 앱에서 한 장씩 넘겨 볼 수 있습니다. 40장까지 올립니다.' },
    { k: '첨부파일ID', label: '설교 원고 PDF', type: 'pdf' },
    { k: '영상ID', label: '예배 영상', type: 'video', help: "영상은 '예배 다시보기'에만 나옵니다. 그 영상 아래에 이 글로 가는 버튼이 생깁니다. 고르지 않으면 날짜와 예배가 같은 영상을 찾습니다." }] },
  '영상': { id: '영상ID', state: '표시', on: '예', off: '아니오', title: '제목', sub: ['예배일'], newest: '예배일', noNew: true, fields: [
    { k: '예배ID', label: '예배 구분', type: 'worship', help: "고르지 않으면 '행사·기타'에 보입니다. 제목은 유튜브에서 고쳐 주세요." },
    { k: '쇼츠자리', label: '쇼츠가 보이는 곳', type: 'choice', opts: ['자동', '중앙교회 스토리', '1분 설교'], help: "쇼츠에만 쓰입니다. '자동'은 제목에 '설교'가 있거나 설명에 #1분설교 가 있으면 설교 화면의 '1분 설교'에, 아니면 기관별 커뮤니티의 '중앙교회 스토리'에 보입니다." }] },
  '나눔': { id: '기사ID', prefix: 'L', state: '표시', on: '예', off: '아니오', title: '제목', sub: ['날짜', '신문사'], newest: '날짜', fields: [
    { k: '제목', label: '기사 제목', type: 'text', max: 120, req: true },
    { k: '신문사', type: 'text', max: 30, req: true },
    { k: '날짜', label: '기사 날짜', type: 'date', req: true, today: true },
    { k: '주소', label: '기사 주소', type: 'url', req: true },
    { k: '종류', type: 'choice', opts: ['이웃 나눔', '연탄 나눔', '쌀 나눔', '겨울나기 나눔', '성금 기탁', '표창'], req: true, help: '종류가 같고 2주 안에 나온 기사는 앱에서 하나로 묶입니다.' },
    { k: '큰제목', label: '앱에 크게 보일 제목', type: 'text', max: 80, help: '여러 소식을 모은 기사처럼 제목에 우리 교회가 없을 때만 적습니다. 비우면 기사 제목이 보입니다.' },
    { k: '사진보이기', label: '기사 대표 사진 보이기', type: 'choice', opts: ['예', '아니오'], help: '사진은 신문사에 있는 것을 불러와 작게 보여 주고, 누르면 그 기사로 갑니다.' },
    { k: '교회사진', label: '교회가 찍은 사진', type: 'photo', help: '올리면 기사 사진 대신 이 사진이 보입니다.' }] },
  '소개': { id: '소개ID', prefix: 'I', state: '표시', on: '예', off: '아니오', title: '제목', sub: ['구분'], fields: [
    { k: '구분', type: 'text', max: 20, req: true, help: "예: 인사말, 교회 역사, 섬기는 분. '새가족 안내'로 적으면 처음 오셨나요 화면에 나옵니다." },
    { k: '제목', type: 'text', max: 60, req: true, help: "'섬기는 분'이면 직분을 적습니다." },
    { k: '본문', type: 'long', max: 10000, help: "'섬기는 분'이면 이름을 적습니다. 본인 동의를 받아 주세요." },
    { k: '사진파일ID', label: '사진', type: 'photo' },
    { k: '순서', type: 'num' }] },
  '예배': { id: '예배ID', prefix: 'W', state: '표시', on: '예', off: '아니오', title: '예배명', sub: ['요일', '시간'], fields: [
    { k: '예배명', label: '예배 이름', type: 'text', max: 30, req: true, help: "이름에 '예배'가 들어가면 첫 화면 '다음 예배'에 나옵니다." },
    { k: '요일', type: 'text', max: 20, help: '예: 주일, 수요일, 매일' },
    { k: '시간', type: 'text', max: 20, req: true, help: '예: 오전 11:00' },
    { k: '장소', type: 'text', max: 30 },
    { k: '순서', type: 'num' }] },
  '기관': { id: '기관ID', prefix: 'O', state: '표시', on: '예', off: '아니오', title: '기관명', sub: ['묶음'], fields: [
    { k: '묶음', type: 'text', max: 20, req: true },
    { k: '기관명', label: '기관 이름', type: 'text', max: 30, req: true, org: true },
    { k: '소개', type: 'long', max: 500, org: true },
    { k: '웹앱주소', label: '기관 앱·누리집 주소', type: 'url', org: true, help: '기관 화면 맨 위에 큰 버튼으로 나옵니다. 없으면 비워 두세요.' },
    { k: '연결주소', label: '함께 연결할 사이트', type: 'links', max: 6, org: true, help: '밴드, 단톡방, 사진첩, 설문 같은 주소를 한 줄에 하나씩 적습니다. 이름과 주소를 | 로 나눕니다. 예: 바울회 밴드 | https://band.us/...' },
    { k: '게시판', type: 'choice', opts: ['사용', '사용 안 함'], req: true, org: true, help: '사용하지 않으면 소개와 연결 버튼만 보입니다. 쓴 글은 지워지지 않습니다.' },
    { k: '점수판', label: '달란트 점수판', type: 'choice', opts: ['사용 안 함', '사용'], org: true, help: '사용하면 기관 화면에 실시간 점수판이 나옵니다. 점수는 관리자 첫 화면의 달란트 점수판에서 고칩니다.' },
    { k: '점수판제목', label: '점수판 이름', type: 'text', max: 40, org: true, help: '예: 달란트 점수판 2027 상반기' },
    { k: '점수규칙', label: '달란트 규칙', type: 'long', max: 600, org: true, help: '한 줄에 하나씩, 칸은 | 로 나눕니다. 예: 빈칸 퀴즈 | 2 | 설명. 점수를 적으면 점수 올리는 화면에 버튼이 생깁니다.' },
    { k: '점수판그림', label: '점수판에 더할 그림', type: 'photo', org: true, help: '없어도 됩니다. 넣으면 점수판 제목 아래에 나옵니다.' },
    { k: '순서', type: 'num' }] },
  '기관소식': { id: '기관소식ID', prefix: 'D', state: '상태', on: '게시', off: '숨김', title: '제목', sub: ['구분', '기관이름', '날짜'], newest: '날짜', board: true, fields: [
    { k: '기관ID', label: '기관', type: 'org', req: true },
    { k: '구분', type: 'choice', opts: ['공지', '온라인 주보', '묵상 노트', '예배위원'], req: true, help: "묵상 노트는 내용에 [ ] 를 적으면 빈칸이, 한 줄에 [적기] 라고 적으면 글 쓰는 칸이 생깁니다. '1. 제목'처럼 번호로 시작하는 줄은 굵게 나옵니다. 예배위원은 한 줄에 한 주씩, 칸을 | 로 나눠 적으면 홈 화면 아래에 표로 나옵니다. 첫 줄은 제목 줄입니다. 예: 일자 | 대표기도 | 헌금위원 | 설교" },
    { k: '제목', type: 'text', max: 80, req: true, help: '온라인 주보라면 예: 1월 3일 청소년부 주보' },
    { k: '날짜', type: 'date', req: true, today: true },
    { k: '본문', label: '내용', type: 'long', max: 5000, help: '누구나 보는 글입니다. 학생 전화번호나 집안 사정은 적지 말아 주세요.' },
    { k: '자료사진', label: '사진이나 주보 그림 (JPG)', type: 'photos', max: 12, help: '여러 장을 한꺼번에 고르면 파일 이름 순서대로 올라가고, 앱에서 한 장씩 넘겨 봅니다. 학생 얼굴이 나온 사진은 부모님께 먼저 여쭤봐 주세요.' },
    { k: '상단고정', label: '맨 위에 고정', type: 'choice', opts: ['아니오', '예'], req: true }] },
  '묵상노트': { id: '노트ID', prefix: 'K', state: '상태', on: '게시', off: '숨김', title: '제목', sub: ['날짜'], newest: '날짜', fields: [
    { k: '제목', type: 'text', max: 80, req: true, help: '예: 여기까지 도와주신 하나님 (사무엘상 7:12)' },
    { k: '날짜', type: 'date', req: true, today: true },
    { k: '본문', label: '내용', type: 'long', max: 5000, req: true, help: "[ ] 를 적으면 빈칸이, 한 줄에 [적기] 라고 적으면 길게 쓰는 칸이 됩니다. '1. '로 시작하는 줄은 큰 제목이 됩니다. 제출한 분이 있으면 빈칸의 수와 순서는 바꾸지 말아 주세요." },
    { k: '자료사진', label: '함께 볼 사진 (JPG)', type: 'photos', max: 12, help: '없어도 됩니다.' }] },
  '돕는곳': { id: '곳ID', prefix: 'H', state: '표시', on: '예', off: '아니오', title: '이름', sub: ['구분', '담당'], fields: [
    { k: '구분', type: 'choice', opts: ['교회', '기관', '선교사'], req: true },
    { k: '이름', type: 'text', max: 40, req: true },
    { k: '담당', label: '담당자나 하는 일', type: 'text', max: 40, help: '이름 옆에 작게 나옵니다. 누구나 보니, 이름을 밝히기 어려운 분은 비워 두세요.' },
    { k: '소개', type: 'long', max: 500, help: '돕는 내용이나 기도제목을 적습니다. 비워도 됩니다.' },
    { k: '연결주소', label: '누리집 주소', type: 'url' },
    { k: '순서', type: 'num' }] },
  '게시글': { id: '글ID', prefix: 'G', state: '상태', on: '게시', off: '숨김', title: '제목', sub: ['종류', '기관이름', '작성자이름', '작성시각'], newest: '작성시각', board: true, fields: [
    { k: '기관ID', label: '기관', type: 'org', req: true },
    { k: '제목', type: 'text', max: 80, req: true },
    { k: '본문', label: '내용', type: 'long', max: 5000, req: true },
    { k: '비밀글', type: 'choice', opts: ['아니오', '예'], req: true, help: '비밀글은 쓴 분과 관리자, 목회자만 봅니다.' },
    { k: '상단고정', label: '게시판 맨 위에 고정', type: 'choice', opts: ['아니오', '예'], req: true }] },
  '댓글': { id: '댓글ID', state: '상태', on: '게시', off: '숨김', title: '본문', sub: ['기관이름', '작성자이름', '작성시각'], newest: '작성시각', board: true, noNew: true, noEdit: true, fields: [] },
  '부탁': { id: '부탁ID', title: '구분', sub: ['처리', '이름', '받은시각'], fixed: true, newest: '받은시각', fields: [
    { k: '받은시각', label: '받은 때', type: 'show' },
    { k: '이름', type: 'show' },
    { k: '연락처', type: 'show' },
    { k: '희망일', label: '심방 희망일', type: 'show' },
    { k: '내용', label: '기도 제목', type: 'show' },
    { k: '처리', type: 'choice', opts: ['새 부탁', '확인함', '마침'], req: true, help: "'마침'으로 바꾸고 30일이 지나면 이름, 연락처, 희망일, 기도 제목이 지워집니다." }] },
  '설정': { id: '항목', title: '항목', sub: ['값'], fixed: true, fields: [
    { k: '값', label: '내용', type: 'long', max: 500 }] }
};

/* ---------- 편집기에서 실행 ---------- */

function adminCode() {
  console.log('관리자 초대 코드: ' + newInvite_({ role: ALL, org: '' }) + '  (24시간 동안 한 번만 쓸 수 있어요)');
}

/** 사진·PDF·유튜브 권한이 빠졌을 때 [실행]하면 허용 창이 나와요. */
function allowAll() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  console.log('필요한 권한이 모두 허용되어 있어요.');
}

/* ---------- 요청 받기 ---------- */

function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents);
    var open = { login: login_, join: join_, ask: ask_, recent: recent_, board: board_, post: post_, pic: pic_, write: write_, reply: reply_, erase: erase_, pushOn: pushOn_, pushOff: pushOff_, ring: ringText_, noteSend: noteSend_, albumOpen: albumOpen_, albumList: albumList_, albumPic: albumPic_ };
    var priv = { me: me_, careMark: careMark_, adminRole: adminRole_, logout: logout_, list: list_, save: save_, state: state_, upload: upload_, paperRead: paperRead_, password: password_,
      admins: admins_, syncNow: syncNow_, invite: invite_, adminState: adminState_, postView: postView_, postPic: postPic_, staffReply: staffReply_, remove: remove_, careBell: careBell_, score: score_, noteList: noteList_, noteLink: noteLink_, noteMark: noteMark_, albumAdd: albumAdd_, albumDrop: albumDrop_, albumPw: albumPw_ };
    if (has_(open, q.action)) return json_(open[q.action](q));
    if (!has_(priv, q.action)) fail_('bad_request');
    return json_(priv[q.action](q, auth_(q.token)));
  } catch (err) {
    if (err && err.say) return json_({ ok: false, error: err.say, detail: err.detail || '' });
    console.error(err && err.stack || err);
    return json_({ ok: false, error: 'server_error' });
  }
}

/* ---------- 로그인 ---------- */

function login_(q) {
  var id = str_(q.id, 20).toLowerCase();
  var cache = CacheService.getScriptCache();
  var key = 'F_' + sha_(id);
  if (Number(cache.get(key) || 0) >= MAX_FAIL) fail_('locked');
  var a = adminRows_().filter(function (r) { return r['관리자ID'].toLowerCase() === id; })[0];
  // 없는 아이디도 똑같이 계산해서 아이디가 있는지 알 수 없게 해요.
  var good = checkPw_(String(q.pw || ''), a ? a['비밀번호해시'] : 'v1$' + ROUNDS + '$none$none');
  if (!a || !good || a['사용여부'] !== '예') {
    cache.put(key, String(Number(cache.get(key) || 0) + 1), LOCK_SEC);
    fail_('bad_login');
  }
  cache.remove(key);
  writeCells_('관리자', a._row, { '마지막로그인': now_() });
  return session_(a);
}

var CODE_TRIES = 10; // 코드가 여섯 자리라서, 모두 합쳐 10번 틀리면 남은 코드를 전부 취소해요.

function join_(q) {
  var props = PropertiesService.getScriptProperties();
  var key = 'INV_' + sha_(str_(q.code, 20).replace(/\D/g, ''));
  return locked_(function () {
    var inv = JSON.parse(props.getProperty(key) || 'null');
    if (!inv || inv.exp < Date.now()) { missCode_(props); fail_('bad_code'); }
    var pw = newPw_(q.pw);
    var rows = adminRows_();
    var a;
    if (inv.reset) {
      a = rows.filter(function (r) { return r['관리자ID'] === inv.reset; })[0];
      if (!a) fail_('bad_code');
      writeCells_('관리자', a._row, { '비밀번호해시': pw });
      a['비밀번호해시'] = pw;
      if (a['사용여부'] !== '예') fail_('bad_code');
    } else {
      var id = str_(q.id, 20).toLowerCase();
      if (!/^[a-z0-9._-]{4,20}$/.test(id)) fail_('bad_id');
      if (rows.some(function (r) { return r['관리자ID'].toLowerCase() === id; })) fail_('taken');
      var name = str_(q.name, 20);
      if (!name) fail_('need', '이름');
      a = { '관리자ID': id, '이름': name, '권한': inv.role, '기관ID': inv.org || '', '비밀번호해시': pw, '사용여부': '예', '마지막로그인': now_() };
      append_('관리자', a);
    }
    props.deleteProperty(key);
    CacheService.getScriptCache().remove(CACHE_KEY);
    log_(a['관리자ID'], inv.reset ? '비밀번호 재설정' : '관리자 등록', '관리자', a['관리자ID'], '');
    return session_(a);
  });
}

function session_(a) {
  var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  CacheService.getScriptCache().put('S_' + sha_(token), JSON.stringify({ id: a['관리자ID'], p: a['비밀번호해시'].slice(-12) }), SESSION_SEC);
  return Object.assign({ token: token }, me_({}, pub_(a)));
}

/** 요청할 때마다 시트를 다시 봐서, 사용 중지나 권한 변경이 바로 적용돼요. */
function auth_(token) {
  var s = JSON.parse(CacheService.getScriptCache().get('S_' + sha_(String(token || ''))) || 'null');
  if (!s) fail_('login_again');
  var a = adminRows_().filter(function (r) { return r['관리자ID'] === s.id; })[0];
  if (!a || a['사용여부'] !== '예' || a['비밀번호해시'].slice(-12) !== s.p) fail_('login_again');
  return pub_(a);
}

function pub_(a) {
  if ([ALL, ORG, CARE].indexOf(a['권한']) < 0) fail_('denied');
  return { id: a['관리자ID'], name: a['이름'], role: a['권한'], org: a['기관ID'] };
}

function all_(me) { return me.role === ALL || me.role === CARE; }
function boss_(me) { if (me.role !== ALL) fail_('boss_only'); } // 관리자 계정은 전체관리자만 다뤄요
function unread_(r) { return secret_(r) && r['상태'] === '게시' && !r['작성자ID'] && r['목회자확인'] !== '예'; }

function me_(q, me) {
  var forms = {}, noted = {};
  read_('기관소식').forEach(function (r) { if (r['구분'] === '묵상 노트') noted[r['기관ID']] = true; });
  Object.keys(FORMS).forEach(function (t) {
    if (!may_(t, me)) return;
    var f = JSON.parse(JSON.stringify(FORMS[t]));
    if (!all_(me) && t === '기관') { f.fields = f.fields.filter(function (x) { return x.org; }); f.fixed = true; }
    forms[t] = f;
  });
  return {
    phones: all_(me) ? read_('알림').length : 0,
    push: me.role === CARE ? vapid_().pub : '',
    secrets: me.role === CARE ? read_('게시글').filter(unread_).length : 0,
    waiting: me.role === ALL && !careOn_(SpreadsheetApp.openById(dbId_())) ? read_('부탁').filter(function (r) { return r['처리'] === '새 부탁'; }).length : 0, // 목회자가 없을 때 쌓인 수만
    ok: true, me: { id: me.id, name: me.name, title: staffName_(me), role: me.role, org: me.org }, forms: forms, fresh: me.role === CARE ? read_('부탁').filter(function (r) { return r['처리'] === '새 부탁'; }).length : 0,
    worship: read_('예배').map(function (r) { return { id: r['예배ID'], name: r['예배명'] }; }),
    videos: all_(me) ? read_('영상').filter(function (r) { return !r['쇼츠']; }).slice(0, 60).map(function (r) { return { id: r['영상ID'], name: r['예배일'] + ' ' + cleanTitle_(r['제목']) }; }) : [],
    orgs: read_('기관').filter(function (r) { return r['기관ID'] && (all_(me) || r['기관ID'] === me.org); }).map(function (r) { return { id: r['기관ID'], name: r['기관명'], group: r['묶음'], score: r['점수판'] === '사용', rules: rules_(r['점수규칙']), note: !!noted[r['기관ID']] }; })
  };
}

function logout_(q) {
  CacheService.getScriptCache().remove('S_' + sha_(String(q.token)));
  return { ok: true };
}

function password_(q, me) {
  return locked_(function () {
    var a = adminRows_().filter(function (r) { return r['관리자ID'] === me.id; })[0];
    if (!checkPw_(String(q.old || ''), a['비밀번호해시'])) fail_('bad_login');
    a['비밀번호해시'] = newPw_(q.pw);
    writeCells_('관리자', a._row, { '비밀번호해시': a['비밀번호해시'] });
    log_(me.id, '비밀번호 변경', '관리자', me.id, '');
    return session_(a);
  });
}

/* ---------- 글 ---------- */

function may_(tab, me) {
  if (tab === '부탁') return me.role === CARE;
  return all_(me) || tab === '기관' || !!FORMS[tab].board;
}
function form_(tab, me) {
  if (!has_(FORMS, tab)) fail_('bad_request');
  if (!may_(tab, me)) fail_('denied');
  return FORMS[tab];
}

/** 이 줄이 어느 기관 것인지. 기관 관리자는 자기 기관 것만 다뤄요. */
function orgOf_(tab, r) {
  if (tab === '묵상노트') return CHURCH;
  if (tab === '기관' || tab === '게시글' || tab === '기관소식') return r['기관ID'];
  var p = tab === '댓글' && read_('게시글').filter(function (x) { return x['글ID'] === r['글ID']; })[0];
  return p ? p['기관ID'] : '';
}
function own_(tab, r, me) { return all_(me) || !!me.org && orgOf_(tab, r) === me.org; }

function list_(q, me) {
  var f = form_(q.tab, me);
  if (!f.fixed && !f.noNew) fillIds_(q.tab, f);
  if (q.tab === '부탁') oldAsks_();
  var rows = read_(q.tab).filter(function (r) { return r[f.id]; });
  if (q.tab === '부탁') rows.forEach(function (r) { LOCKED.forEach(function (k) { r[k] = unseal_(r[k]); }); });
  if (f.board) {
    var names = {}, posts = {};
    read_('기관').forEach(function (r) { names[r['기관ID']] = r['기관명']; });
    if (q.tab === '댓글') read_('게시글').forEach(function (r) { posts[r['글ID']] = r['기관ID']; });
    rows.forEach(function (r) { r._o = q.tab === '댓글' ? posts[r['글ID']] : r['기관ID']; r['기관이름'] = names[r._o] || ''; r['작성자이름'] = staffBy_(r['작성자ID'], r['작성자이름']); r['종류'] = (r['비밀글'] === '예' ? '비밀글' : '') + (r['나눔'] === 'QT' ? ' QT나눔' : ''); r['처리'] = !secret_(r) || r['작성자ID'] ? '' : r['목회자확인'] === '예' ? '확인함' : '미확인'; });
    rows = rows.filter(function (r) { return all_(me) || me.org && r._o === me.org; });
  } else rows = rows.filter(function (r) { return all_(me) || r[f.id] === me.org; });
  var keep = [f.id, f.state, f.title].concat(f.sub, f.fields.map(function (x) { return x.k; }), f.board ? ['작성자ID'] : [], me.role === CARE ? ['처리'] : []).filter(Boolean);
  rows = rows.map(function (r) { var o = {}; keep.forEach(function (k) { o[k] = r[k]; }); return o; });
  if (f.newest) {
    var by = f.newest;
    rows.reverse(); // 같은 때에 쓴 글은 나중 것이 위로
    rows.sort(function (a, b) { var x = ymd_(a[by]) || a[by], y = ymd_(b[by]) || b[by]; return x < y ? 1 : x > y ? -1 : 0; });
    rows = rows.slice(0, 500);
  } else if (rows[0] && '순서' in rows[0]) rows.sort(byOrder_);
  return { ok: true, rows: rows };
}

function save_(q, me) {
  var f = form_(q.tab, me);
  var input = q.row || {};
  var row = {};
  if (f.noEdit) fail_('denied');
  f.fields.forEach(function (x) {
    if (!all_(me) && !x.org && !f.board || x.type === 'show') return;
    row[x.k] = clean_(x, input[x.k], q.tab, q.id);
  });
  if (row['게시종료일'] && row['게시종료일'] < row['게시시작일']) fail_('bad_period');
  if (q.tab === '묵상' && !row['한줄묵상'] && !row['말씀']) fail_('need', '한 줄 묵상');
  if (q.tab === '묵상' && row['말씀'] && !row['출처']) fail_('need', '성경 장절');
  if (q.tab === '일정' && row['구분'] !== '예배 쉼') row['예배ID'] = '';
  if (q.tab === '일정' && row['구분'] === '예배 쉼' && !row['예배ID']) fail_('need', '쉬는 예배');
  if (q.tab === '부탁') row['마친시각'] = row['처리'] === '마침' ? now_() : '';

  var fresh = null;
  var done = locked_(function () {
    var id = str_(q.id, 60);
    var old = null;
    if (id) {
      old = read_(q.tab).filter(function (r) { return r[f.id] === id; })[0];
      if (!old) fail_('not_found');
      if (!own_(q.tab, old, me)) fail_('denied');
      if (f.board && row['기관ID'] && !all_(me) && row['기관ID'] !== me.org) fail_('denied');
    } else {
      if (f.fixed || f.noNew || !all_(me) && !(f.board && row['기관ID'] === me.org)) fail_('denied');
      if (f.board) { row['작성자이름'] = staffName_(me); row['공개범위'] = '전체'; }
      if (q.tab === '소식') row['공개범위'] = '전체';
      id = row[f.id] = f.prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
      row[f.state] = f.on;
    }
    if (!all_(me)) ownFiles_(f, old, row, me);
    var head = TABS[q.tab];
    if (head.indexOf('수정시각') >= 0) row['수정시각'] = now_();
    if (!old && head.indexOf('작성시각') >= 0) row['작성시각'] = now_();
    if (!old && head.indexOf('작성자ID') >= 0) row['작성자ID'] = me.id;
    if (old) writeCells_(q.tab, old._row, row); else append_(q.tab, row);
    log_(me.id, old ? '수정' : '등록', q.tab, id, q.tab === '부탁' || f.board ? null : old); // 부탁 내용은 기록에 남기지 않아요
    CacheService.getScriptCache().remove(CACHE_KEY);
    var after = Object.assign({}, old || {}, row);
    deptClear_(orgOf_(q.tab, after)); if (old) deptClear_(orgOf_(q.tab, old));
    if (q.tab === '기관') CacheService.getScriptCache().remove('SCORE3_' + id);
    if (q.tab === '소식' && !old) fresh = after;
    return { ok: true, id: id, warn: share_(f, old, after) };
  });
  if (fresh) done.rang = ring_(fresh);
  return done;
}

/** 지우지 않고 숨겨요. 언제든 다시 보이게 할 수 있어요. */
function state_(q, me) {
  var f = form_(q.tab, me);
  if (!all_(me) && !f.board) fail_('denied');
  if (!f.state) fail_('bad_request');
  return locked_(function () {
    var old = read_(q.tab).filter(function (r) { return r[f.id] === q.id; })[0];
    if (!old) fail_('not_found');
    if (!own_(q.tab, old, me)) fail_('denied');
    var ch = {};
    ch[f.state] = q.on ? f.on : f.off;
    writeCells_(q.tab, old._row, ch);
    deptClear_(orgOf_(q.tab, old));
    if (q.tab === '기관') CacheService.getScriptCache().remove('SCORE3_' + q.id);
    log_(me.id, q.on ? '다시 보이기' : '숨기기', q.tab, q.id, f.board ? null : old);
    CacheService.getScriptCache().remove(CACHE_KEY);
    return { ok: true, warn: share_(f, old, Object.assign({}, old, ch)) };
  });
}

function clean_(x, v, tab, id) {
  var name = x.label || x.k;
  v = String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim();
  if (!v) { if (x.req) fail_('need', name); return ''; }
  if (x.type === 'photos') {
    var ids = v.split(/[\s,]+/).filter(Boolean);
    if (ids.length > x.max || ids.some(function (d) { return !/^[\w-]{10,80}$/.test(d); })) fail_('bad_value', name);
    return ids.join(',');
  }
  if (x.max && x.type !== 'links' && v.length > x.max) fail_('too_long', name + ' (최대 ' + x.max + '자)');
  if (x.type !== 'long' && x.type !== 'links') v = v.replace(/\n/g, ' ');
  if (x.type === 'choice' && x.opts.indexOf(v) < 0) fail_('bad_value', name);
  if (x.type === 'date') { v = ymd_(v); if (!v) fail_('bad_value', name); }
  if (x.type === 'num' && !/^\d{1,3}$/.test(v)) fail_('bad_value', name);
  var link = x.type === 'url' || (tab === '설정' && (id === '유튜브' || id === '콘티메이커' || id === '밴드'));
  if (link && !/^https:\/\/[^\s"'<>]+$/.test(v)) fail_('bad_url', name);
  if ((x.type === 'photo' || x.type === 'pdf') && !/^[\w-]{10,80}$/.test(v)) fail_('bad_value', name);
  if (x.type === 'links') {
    var lines = v.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    if (lines.length > x.max) fail_('too_long', name + ' (최대 ' + x.max + '줄)');
    return lines.map(function (l) {
      var c = /^(.{1,30}?)\s*[|｜]\s*(https:\/\/[^\s"'<>|]+)$/.exec(l);
      if (!c) fail_('bad_link', name);
      return c[1] + ' | ' + c[2];
    }).join('\n');
  }
  if (x.type === 'org' && !read_('기관').some(function (r) { return r['기관ID'] === v; })) fail_('bad_value', name);
  if (x.type === 'video' && !read_('영상').some(function (r) { return r['영상ID'] === v; })) fail_('bad_value', name);
  if (x.type === 'worship' && !read_('예배').some(function (r) { return r['예배ID'] === v; })) fail_('bad_value', name);
  return v;
}

/* ---------- 기도·심방 부탁 ---------- */

/** 로그인하지 않은 분도 보낼 수 있어요. 읽는 것은 목회자만 할 수 있어요. */
function ask_(q) {
  if (q.site) return { ok: true }; // 자동으로 채우는 프로그램이 보낸 글은 버려요
  if (q.agree !== true) fail_('need', '개인정보 안내 확인');
  var name = clean_({ k: '이름', type: 'text', max: 20, req: true }, q.name);
  var day = clean_({ k: '희망일', label: '심방 희망일', type: 'date' }, q.day);
  if (day && day < now_().slice(0, 10)) fail_('bad_value', '심방 희망일');
  var visit = !!day || q.kind === '심방 부탁';
  var phone = clean_({ k: '연락처', type: 'text', max: 20, req: visit }, q.phone);
  if (phone && !/^[0-9+() -]{8,20}$/.test(phone)) fail_('bad_value', '연락처');
  var body = clean_({ k: '내용', label: '기도 제목', type: 'long', max: 1000, req: !day }, q.body);
  var row = { '부탁ID': 'P' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), '구분': visit ? '심방 부탁' : '기도 부탁', '이름': seal_(name), '연락처': seal_(phone), '희망일': seal_(day), '내용': seal_(body), '처리': '새 부탁', '받은시각': now_() };
  var done = locked_(function () {
    var cache = CacheService.getScriptCache();
    var n = Number(cache.get('ASK_N') || 0);
    if (n >= 20) fail_('ask_many'); // 10분에 20건까지
    cache.put('ASK_N', String(n + 1), 600);
    append_('부탁', row);
    return { ok: true };
  });
  ringCare_();
  return done;
}

/* 시트를 열어 보는 분에게 부탁 내용이 보이지 않게 잠가서 적어요. 목회자로 로그인하면 서버가 풀어서 보여 줘요.
   열쇠(ASK_KEY)는 스크립트 속성에 있어요. 지우면 이미 받은 부탁을 다시 읽을 수 없어요. */
var LOCKED = ['이름', '연락처', '희망일', '내용'], SEAL = '잠금:';
function askKey_() {
  var props = PropertiesService.getScriptProperties(), k = props.getProperty('ASK_KEY');
  if (!k) locked_(function () { k = props.getProperty('ASK_KEY'); if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('ASK_KEY', k); } });
  return Utilities.newBlob(k).getBytes();
}
function mix_(bytes, salt, key) {
  var out = [], pad;
  for (var i = 0; i < bytes.length; i++) {
    if (i % 32 === 0) pad = Utilities.computeHmacSha256Signature(Utilities.newBlob(salt + ':' + i / 32).getBytes(), key);
    out.push((bytes[i] ^ pad[i % 32]) << 24 >> 24);
  }
  return out;
}
function seal_(s) {
  if (!s) return '';
  var salt = Utilities.getUuid().replace(/-/g, '');
  return SEAL + salt + ':' + Utilities.base64EncodeWebSafe(mix_(Utilities.newBlob(s).getBytes(), salt, askKey_()));
}
function unseal_(s) {
  if (String(s || '').indexOf(SEAL) !== 0) return s;
  var p = s.slice(SEAL.length).split(':');
  try { return Utilities.newBlob(mix_(Utilities.base64DecodeWebSafe(p[1]), p[0], askKey_())).getDataAsString('UTF-8'); } catch (e) { return '(열 수 없는 내용입니다)'; }
}

/** 마친 지 30일이 지난 부탁은 이름, 연락처, 희망일, 내용을 지워요. */
function oldAsks_() {
  var limit = Utilities.formatDate(new Date(Date.now() - KEEP_DAYS * 24 * 3600 * 1000), 'Asia/Seoul', 'yyyy-MM-dd');
  var old = function () { return read_('부탁').filter(function (r) { return r['처리'] === '마침' && r['이름'] && r['마친시각'] && r['마친시각'].slice(0, 10) < limit; }); };
  if (old().length) locked_(function () { old().forEach(function (r) { writeCells_('부탁', r._row, { '이름': '', '연락처': '', '희망일': '', '내용': '' }); }); });
}

/* ---------- 파일 ---------- */

function drive_() { return Drive; }

/** 기관 관리자는 방금 자기가 올린 사진만 새로 붙일 수 있어요. 드라이브의 다른 파일이 공개되지 않게 해요. */
function ownFiles_(f, old, row, me) {
  var cache = CacheService.getScriptCache();
  f.fields.forEach(function (x) {
    if (x.type !== 'photo' && x.type !== 'photos' && x.type !== 'pdf' || !row[x.k]) return;
    var had = String(old && old[x.k] || '').split(',');
    row[x.k].split(',').forEach(function (id) { if (had.indexOf(id) < 0 && cache.get('UP_' + id) !== me.id) fail_('bad_file'); });
  });
}

function upload_(q, me) {
  if (!all_(me)) {
    if (!me.org || q.kind !== 'photo' && q.kind !== 'photos') fail_('denied');
    var c = CacheService.getScriptCache(), n = Number(c.get('UPN_' + me.id) || 0);
    if (n >= 60) fail_('many');
    c.put('UPN_' + me.id, String(n + 1), 600);
  }
  var bytes;
  try { bytes = Utilities.base64Decode(String(q.data || '')); } catch (e) { fail_('bad_file'); }
  if (!bytes.length || bytes.length > MAX_FILE) fail_('big_file');
  var h = bytes.slice(0, 12).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
  var kind = /^ffd8ff/.test(h) ? ['image/jpeg', '.jpg'] : /^89504e470d0a1a0a/.test(h) ? ['image/png', '.png'] : /^255044462d/.test(h) ? ['application/pdf', '.pdf'] : null;
  if (!kind || (q.kind === 'pdf') !== (kind[1] === '.pdf')) fail_('bad_file');
  var name = str_(q.name, 80).replace(/\.[A-Za-z0-9]{1,5}$/, '').replace(/[\\\/:*?"<>|\n]/g, ' ').trim() || '파일';
  var file = drive_().Files.create({ name: name + kind[1], parents: [folder_()] }, Utilities.newBlob(bytes, kind[0], name + kind[1]), { fields: 'id' });
  log_(me.id, '파일 올리기', '드라이브', file.id, '');
  if (!all_(me)) CacheService.getScriptCache().put('UP_' + file.id, me.id, SESSION_SEC);
  return { ok: true, id: file.id, name: name + kind[1] };
}

function folder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('FOLDER_ID');
  if (id) return id;
  return locked_(function () {
    id = props.getProperty('FOLDER_ID');
    if (id) return id;
    id = drive_().Files.create({ name: '창녕중앙교회 웹앱 파일', mimeType: 'application/vnd.google-apps.folder' }, null, { fields: 'id' }).id;
    props.setProperty('FOLDER_ID', id);
    return id;
  });
}

/** 공개된 글의 파일만 링크로 볼 수 있게 하고, 숨기거나 바꾼 파일은 다시 비공개로 돌려요. */
function share_(f, before, after) {
  var ff = f.fields.filter(function (x) { return x.type === 'photo' || x.type === 'photos' || x.type === 'pdf'; });
  if (!ff.length) return '';
  var ids = function (r) { return r ? ff.map(function (x) { return r[x.k] || ''; }).join(',').split(',').filter(Boolean) : []; };
  var now = ids(after), was = ids(before), live = function (r) { return !!r && r[f.state] === f.on && (!('공개범위' in r) || r['공개범위'] === '전체'); };
  var open = live(after), same = live(before) === open;
  var warn = '';
  was.forEach(function (id) { if (now.indexOf(id) < 0) warn = perm_(id, false) || warn; });
  now.forEach(function (id) { if (!same || was.indexOf(id) < 0) warn = perm_(id, open) || warn; });
  return warn;
}

function perm_(id, open) {
  if (/^repo-/.test(id)) return ''; // 앱에 함께 올려 둔 그림
  try {
    if (open) drive_().Permissions.create({ role: 'reader', type: 'anyone' }, id);
    else drive_().Permissions.remove(id, 'anyoneWithLink');
    return '';
  } catch (e) {
    if (!open && /not found/i.test(String(e))) return ''; // 원래 비공개
    console.error(e);
    return open ? 'share_failed' : 'unshare_failed';
  }
}

/* ---------- 관리자 관리 ---------- */

function admins_(q, me) {
  boss_(me);
  var orgs = {};
  read_('기관').forEach(function (o) { orgs[o['기관ID']] = o['기관명']; });
  return { ok: true, rows: adminRows_().map(function (r) {
    return { id: r['관리자ID'], last: r['마지막로그인'], name: r['이름'], title: titled_(r['이름'], r['권한'], orgs[r['기관ID']]), role: r['권한'], org: r['기관ID'], orgName: orgs[r['기관ID']] || '', on: r['사용여부'] === '예' };
  }) };
}

/** 이미 있는 관리자의 권한을 바꿔요 */
function adminRole_(q, me) {
  boss_(me);
  if (q.id === me.id) fail_('self');
  if ([ALL, ORG, CARE].indexOf(q.role) < 0) fail_('bad_request');
  if (q.role === ORG && !read_('기관').some(function (r) { return r['기관ID'] && r['기관ID'] === q.org; })) fail_('need', '기관');
  return locked_(function () {
    var a = adminRows_().filter(function (r) { return r['관리자ID'] === q.id; })[0];
    if (!a) fail_('not_found');
    if (q.role === CARE) choices_(sheet_('관리자'), TABS['관리자']);
    CacheService.getScriptCache().remove(CACHE_KEY);
    writeCells_('관리자', a._row, { '권한': q.role, '기관ID': q.role === ORG ? q.org : '' });
    log_(me.id, '권한 바꾸기: ' + a['권한'] + ' → ' + q.role, '관리자', q.id, '');
    return { ok: true };
  });
}

function invite_(q, me) {
  boss_(me);
  var inv;
  if (q.reset) {
    var who = adminRows_().filter(function (r) { return r['관리자ID'] === q.reset; })[0];
    if (!who) fail_('not_found');
    inv = { reset: q.reset };
  } else {
    if ([ALL, ORG, CARE].indexOf(q.role) < 0) fail_('bad_request');
    if (q.role === CARE) choices_(sheet_('관리자'), TABS['관리자']);
    if (q.role === ORG && !read_('기관').some(function (r) { return r['기관ID'] && r['기관ID'] === q.org; })) fail_('need', '기관');
    inv = { role: q.role, org: q.role === ORG ? q.org : '' };
  }
  var code = newInvite_(inv);
  log_(me.id, '초대 코드 발급', '관리자', q.reset || q.role, '');
  return { ok: true, code: code };
}

function adminState_(q, me) {
  boss_(me);
  if (q.id === me.id) fail_('self');
  return locked_(function () {
    var a = adminRows_().filter(function (r) { return r['관리자ID'] === q.id; })[0];
    if (!a) fail_('not_found');
    CacheService.getScriptCache().remove(CACHE_KEY);
    writeCells_('관리자', a._row, { '사용여부': q.on ? '예' : '아니오' });
    log_(me.id, q.on ? '관리자 사용' : '관리자 중지', '관리자', q.id, '');
    return { ok: true };
  });
}

function newInvite_(inv) {
  var props = PropertiesService.getScriptProperties();
  var all = props.getProperties();
  Object.keys(all).forEach(function (k) { // 기한이 지난 코드 정리
    if (k.indexOf('INV_') === 0 && JSON.parse(all[k]).exp < Date.now()) props.deleteProperty(k);
  });
  var code;
  do { code = ('00000' + parseInt(sha_(Utilities.getUuid() + Utilities.getUuid()).slice(0, 12), 16) % 1000000).slice(-6); }
  while (props.getProperty('INV_' + sha_(code)));
  inv.exp = Date.now() + 24 * 3600 * 1000;
  inv.miss = 0;
  props.setProperty('INV_' + sha_(code), JSON.stringify(inv));
  return code;
}

function missCode_(props) {
  var all = props.getProperties();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('INV_') !== 0) return;
    var inv = JSON.parse(all[k]);
    inv.miss = (inv.miss || 0) + 1;
    if (inv.miss >= CODE_TRIES || inv.exp < Date.now()) props.deleteProperty(k);
    else props.setProperty(k, JSON.stringify(inv));
  });
}

/* ---------- 비밀번호 ---------- */

function newPw_(pw) {
  pw = String(pw || '');
  if (pw.length < 8 || pw.length > 100) fail_('weak_pw');
  return hashPw_(pw);
}

function hashPw_(pw) {
  var salt = Utilities.getUuid().replace(/-/g, '');
  return 'v1$' + ROUNDS + '$' + salt + '$' + derive_(pw, salt, ROUNDS);
}

function checkPw_(pw, saved) {
  var p = String(saved || '').split('$');
  if (p.length !== 4 || p[0] !== 'v1') return false;
  var a = derive_(pw.slice(0, 100), p[2], Number(p[1])), b = p[3], d = a.length ^ b.length;
  for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

/** 시트가 새어 나가도 풀 수 없게, 시트 밖(스크립트 속성)에 있는 열쇠를 함께 써요. */
function derive_(pw, salt, rounds) {
  var props = PropertiesService.getScriptProperties();
  var pep = props.getProperty('PEPPER');
  if (!pep) { pep = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('PEPPER', pep); }
  var key = Utilities.newBlob(pep + salt).getBytes();
  var h = Utilities.computeHmacSha256Signature(Utilities.newBlob(pw).getBytes(), key);
  for (var i = 1; i < rounds; i++) h = Utilities.computeHmacSha256Signature(h, key);
  return hex_(h);
}

/* ---------- 시트 읽고 쓰기 ---------- */

function sheet_(tab) {
  if (!dbId_()) fail_('not_ready');
  var ss = SpreadsheetApp.openById(dbId_());
  return ss.getSheetByName(tab) || locked_(function () { return makeTab_(ss, tab, []); }); // 새로 생긴 탭은 처음 쓸 때 만들어요
}

function read_(tab) {
  var v = sheet_(tab).getDataRange().getDisplayValues();
  var head = v.shift();
  return v.map(function (r, i) {
    var o = { _row: i + 2 };
    head.forEach(function (h, j) { o[h] = String(r[j]).trim(); });
    return o;
  }).filter(function (o) { return head.some(function (h) { return o[h]; }); });
}

function adminRows_() { return read_('관리자').filter(function (r) { return r['관리자ID']; }); }

/** 첫 줄의 칸 이름. 앱이 바뀌어 새로 생긴 칸은 맨 끝에 붙여요. */
function head_(sh, tab) {
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0];
  (TABS[tab] || []).forEach(function (k) {
    if (head.indexOf(k) >= 0) return;
    if (sh.getMaxColumns() <= head.length) sh.insertColumnAfter(head.length);
    sh.getRange(1, head.length + 1).setValue(k);
    head.push(k);
  });
  return head;
}

function writeCells_(tab, row, ch) {
  var sh = sheet_(tab);
  var head = head_(sh, tab);
  Object.keys(ch).forEach(function (k) {
    var c = head.indexOf(k);
    if (c >= 0) sh.getRange(row, c + 1).setNumberFormat('@').setValue(cell_(ch[k]));
  });
}

function append_(tab, o) {
  var sh = sheet_(tab);
  var head = head_(sh, tab);
  var row = sh.getLastRow() + 1;
  if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
  sh.getRange(row, 1, 1, head.length).setNumberFormat('@').setValues([head.map(function (h) { return cell_(o[h]); })]);
}

/** '='로 시작하는 글이 수식으로 바뀌지 않게 앞에 빈칸을 넣어요. 읽을 때는 빈칸을 빼요. */
function cell_(v) { v = String(v == null ? '' : v); return /^[=+\-@']/.test(v) ? ' ' + v : v; }

/** 시트에 직접 적은 줄에 ID가 없으면 채워요. */
function fillIds_(tab, f) {
  var miss = read_(tab).filter(function (r) { return !r[f.id] && r[f.title]; });
  if (!miss.length) return;
  locked_(function () {
    read_(tab).forEach(function (r) {
      if (r[f.id] || !r[f.title]) return;
      var ch = {};
      ch[f.id] = f.prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
      writeCells_(tab, r._row, ch);
    });
    CacheService.getScriptCache().remove(CACHE_KEY);
  });
}

function log_(who, what, tab, id, old) {
  var copy = '';
  if (old) { copy = Object.assign({}, old); delete copy._row; delete copy['글비밀번호해시']; copy = JSON.stringify(copy).slice(0, 45000); }
  append_('기록', { '시각': now_(), '관리자ID': who, '작업': what, '대상탭': tab, '대상ID': id, '변경전내용': copy });
}

/* ---------- 도우미 ---------- */

var lockDepth_ = 0;
function locked_(fn) {
  var lock = LockService.getScriptLock();
  if (!lockDepth_ && !lock.tryLock(15000)) fail_('busy');
  lockDepth_++;
  try { var r = fn(); if (lockDepth_ === 1) SpreadsheetApp.flush(); return r; }
  finally { lockDepth_--; if (!lockDepth_) lock.releaseLock(); }
}
function fail_(code, detail) { var e = new Error(code); e.say = code; e.detail = detail; throw e; }
function has_(o, k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); }
function str_(v, max) { return String(v == null ? '' : v).trim().slice(0, max); }
function now_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'); }
function hex_(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
function sha_(s) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
