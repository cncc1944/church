/**
 * 주보 사진에서 옮긴 내용. 서버가 올라간 뒤 처음 열릴 때 구글 시트에 한 번만 적어요.
 * 그 뒤에는 관리자 화면에서 고치거나 숨기면 되고, 여기 내용이 다시 덮어쓰지 않아요.
 *
 * 공개 저장소입니다. 헌금하신 분, 환자, 새가족, 기도·안내 담당 교인 이름과 연락처는 적지 않습니다.
 * 새 주보는 POST를 통째로 바꾸고 key를 새 날짜로 적습니다. 같은 주보를 고칠 때는 관리자 화면을 씁니다.
 */
var POST = {
  key: '2027-01-02a',
  // 이미 올린 글을 바꿔요. 지금 내용이 [앞의 것]과 똑같을 때만 [뒤의 것]으로 바꿔서, 관리자가 고친 글은 건드리지 않아요.
  swap: { '설정': { '표어': { '값': ['따뜻한 사랑 · 구원의 기쁨 · 행복의 시작', '믿음의 씨앗을 뿌리고 기쁨으로 거두는 교회 · 강권하여 내 집을 채우라'] } } },
  rows: {
    "주보": [
      {
        "주보ID": "B20270102",
        "날짜": "2027-01-02",
        "제목": "1월 월삭새벽예배",
        "주일오전": "## 월삭새벽예배\n인도 | | 임석민 목사\n반주 | | 집사\n묵상 | 시편 91:9~15 | 다같이\n찬송 | 546장 | 다같이\n대표기도 | | 장로\n성경봉독 | 열왕기하 4:1~4, 마태복음 25:20~23 |\n특송 | 461장, 당회원·원로·피택장로 부부 |\n교회소식 | | 인도자\n헌금기도 | | 인도자\n설교 | 2027년 - 아주 작은 것부터 | 임석민 목사\n축복기도 | | 임석민 목사\n## 2027년 표어\n교회표어: 믿음의 씨앗을 뿌리고 기쁨으로 거두는 교회 (시126:5~6)\n전도표어: 강권하여 내 집을 채우라 (눅14:23)",
        "주일오후": "",
        "수요저녁": "",
        "교회소식": "1. 새해주일예배: 1월 3일(주일) 오전 11:00\n\n2. 주일오후예배: 1월 3일(주일) 오후 2:00\n\n3. 공동의회: 1월 3일(주일) 오전예배 후\n2026-2027년 예산·결산 심의의 건\n\n4. 유치부·어린이부: 1월 3일(주일) 오전 9:20\n설교: 임석민 목사\n\n5. 청소년부·청년부: 1월 3일(주일) 오전 9:20\n설교: 장로\n\n6. 창녕군기독교연합회 신년하례회: 1월 7일(목) 온천상남교회(부곡)\n오후 4:30~6:30 사우나(로얄호텔온천)\n오후 6:30~7:30 신년하례감사예배 (설교: 임석민 목사)\n오후 7:30~8:30 저녁식사(로얄호텔뷔페)\n참가: 목사·장로 부부, 남녀신도회 임원단\n\n7. 부산노회 신년하례예배: 1월 12일(화) 오전 11:00, 창녕중앙교회"
      }
    ],
    "일정": [
      {
        "일정ID": "E20270107",
        "구분": "행사",
        "제목": "창녕군기독교연합회 신년하례회",
        "날짜": "2027-01-07",
        "시간": "오후 4:30",
        "장소": "온천상남교회(부곡)",
        "내용": "오후 4:30~6:30 사우나(로얄호텔온천)\n오후 6:30~7:30 신년하례감사예배 (설교: 임석민 목사)\n오후 7:30~8:30 저녁식사(로얄호텔뷔페)\n참가: 목사·장로 부부, 남녀신도회 임원단"
      },
      {
        "일정ID": "E20270112",
        "구분": "행사",
        "제목": "부산노회 신년하례예배",
        "날짜": "2027-01-12",
        "시간": "오전 11:00",
        "장소": "창녕중앙교회",
        "내용": ""
      }
    ],
    "소식": [
      {
        "소식ID": "N20270102a",
        "구분": "공지",
        "제목": "신년하례회와 부산노회 신년하례예배",
        "게시시작일": "2027-01-02",
        "게시종료일": "2027-01-12",
        "상단고정": "아니오",
        "공개범위": "전체",
        "본문": "창녕군기독교연합회 신년하례회\n1월 7일(목), 온천상남교회(부곡)\n오후 4:30~6:30 사우나(로얄호텔온천)\n오후 6:30~7:30 신년하례감사예배 (설교: 임석민 목사)\n오후 7:30~8:30 저녁식사(로얄호텔뷔페)\n참가: 목사·장로 부부, 남녀신도회 임원단\n\n부산노회 신년하례예배\n1월 12일(화) 오전 11:00, 창녕중앙교회"
      }
    ],
    "설교칼럼": [
      {
        "글ID": "S20270102",
        "구분": "설교",
        "예배ID": "",
        "제목": "2027년 - 아주 작은 것부터",
        "성경본문": "열왕기하 4:1~4, 마태복음 25:20~23",
        "설교자": "임석민 목사",
        "날짜": "2027-01-02"
      }
    ]
  }
};

/** 아직 옮기지 않은 주보가 있으면 시트에 적어요. 같은 ID가 이미 있으면 건드리지 않아요. */
function applyPost_() { applySet_(POST, 'POST_DONE'); applySet_(YOUTH_POST, 'YOUTH_DONE'); }
function applySet_(set, mark) {
  var props = PropertiesService.getScriptProperties();
  if (!set || props.getProperty(mark) === set.key) return;
  try {
    locked_(function () {
      if (props.getProperty(mark) === set.key) return;
      Object.keys((set.rows || {})).forEach(function (tab) {
        var id = FORMS[tab].id, have = {};
        read_(tab).forEach(function (r) { have[r[id]] = true; });
        (set.rows || {})[tab].forEach(function (r) {
          if (have[r[id]]) return;
          var row = Object.assign({ '상태': '게시', '작성시각': now_(), '수정시각': now_(), '작성자ID': '주보' }, r);
          append_(tab, row);
          log_('주보', '등록', tab, r[id], '');
          deptClear_(orgOf_(tab, r));
        });
      });
      Object.keys(set.fill || {}).forEach(function (tab) {
        read_(tab).forEach(function (r) {
          var want = set.fill[tab][r[FORMS[tab].id]], ch = {};
          if (!want) return;
          Object.keys(want).forEach(function (k) { if (!r[k]) ch[k] = want[k]; });
          if (Object.keys(ch).length) { writeCells_(tab, r._row, ch); log_('주보', '수정', tab, r[FORMS[tab].id], null); }
        });
      });
      Object.keys(set.swap || {}).forEach(function (tab) {
        read_(tab).forEach(function (r) {
          var want = set.swap[tab][r[FORMS[tab].id]], ch = {};
          if (!want) return;
          Object.keys(want).forEach(function (k) { if (r[k] === want[k][0]) ch[k] = want[k][1]; });
          if (!Object.keys(ch).length) return;
          writeCells_(tab, r._row, ch); log_('주보', '수정', tab, r[FORMS[tab].id], null);
          deptClear_(orgOf_(tab, r));
        });
      });
      props.setProperty(mark, set.key);
    });
  } catch (e) { console.error(e && e.stack || e); } // 못 적어도 앱은 그대로 보여요. 다음에 다시 해요.
}
