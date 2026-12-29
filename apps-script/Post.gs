/**
 * 주보 사진에서 옮긴 내용. 서버가 올라간 뒤 처음 열릴 때 구글 시트에 한 번만 적어요.
 * 그 뒤에는 관리자 화면에서 고치거나 숨기면 되고, 여기 내용이 다시 덮어쓰지 않아요.
 *
 * 공개 저장소입니다. 헌금하신 분, 환자, 새가족, 기도·안내 담당 교인 이름과 연락처는 적지 않습니다.
 * 새 주보는 POST를 통째로 바꾸고 key를 새 날짜로 적습니다. 같은 주보를 고칠 때는 관리자 화면을 씁니다.
 */
var POST = {
  key: '2026-12-29e',
  // 비어 있는 칸만 채워요. 관리자가 이미 적은 것은 그대로 둬요.
  fill: { '기관': { 'O03': { '점수판': '사용', '점수판제목': '달란트 점수판 2027 상반기',
    '점수규칙': '출석 (주보) | 1\n빈칸 퀴즈 | 2\n오늘의 M.O.M | 1\n새친구 | 5 | 3주 연속 출석하면 새친구와 전도한 친구 모두\n그 외 활동 | | 앞으로 계속 채워져요' },
    'O02': { '점수판': '사용', '점수판제목': '어린이부 달란트 점수판', '점수규칙': '출석 | 1\n퀴즈 | 2\n새친구 | 5' } } },
  // 12월 27일까지의 주보는 이미 시트에 옮겨 적었어요. (옮긴 내용은 저장소 기록에 있어요)
  rows: {
    '설정': [{ '항목': '카카오키', '값': '', '설명': '카카오톡 카드로 앱을 공유할 때 쓰는 JavaScript 키. 비워 두면 콘티메이커의 키를 함께 써요' }],
    '기관': [
      { '기관ID': 'O16', '묶음': '특별부서', '기관명': '봉사부', '순서': '16', '표시': '예', '게시판': '사용' },
      { '기관ID': 'O17', '묶음': '특별부서', '기관명': '오병이어전도대', '순서': '17', '표시': '예', '게시판': '사용' }
    ]
  }
};

/** 아직 옮기지 않은 주보가 있으면 시트에 적어요. 같은 ID가 이미 있으면 건드리지 않아요. */
function applyPost_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('POST_DONE') === POST.key) return;
  try {
    locked_(function () {
      if (props.getProperty('POST_DONE') === POST.key) return;
      Object.keys(POST.rows).forEach(function (tab) {
        var id = FORMS[tab].id, have = {};
        read_(tab).forEach(function (r) { have[r[id]] = true; });
        POST.rows[tab].forEach(function (r) {
          if (have[r[id]]) return;
          var row = Object.assign({ '상태': '게시', '작성시각': now_(), '수정시각': now_(), '작성자ID': '주보' }, r);
          append_(tab, row);
          log_('주보', '등록', tab, r[id], '');
        });
      });
      Object.keys(POST.fill || {}).forEach(function (tab) {
        read_(tab).forEach(function (r) {
          var want = POST.fill[tab][r[FORMS[tab].id]], ch = {};
          if (!want) return;
          Object.keys(want).forEach(function (k) { if (!r[k]) ch[k] = want[k]; });
          if (Object.keys(ch).length) { writeCells_(tab, r._row, ch); log_('주보', '수정', tab, r[FORMS[tab].id], null); }
        });
      });
      props.setProperty('POST_DONE', POST.key);
    });
  } catch (e) { console.error(e && e.stack || e); } // 못 적어도 앱은 그대로 보여요. 다음에 다시 해요.
}
