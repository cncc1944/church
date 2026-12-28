/* 교회 절기 계산 (한국기독교장로회 교회력: 9월 첫째 주일부터 대림절 전까지 창조절).
   교회에서 다르게 지키는 날은 관리자 화면 '일정'에서 구분을 '절기'로, 같은 이름으로 올리면 그 날짜가 대신 나와요. */
(function () {
  'use strict';
  var DAY = 864e5, cache = {};
  var C = { purple: '#6A4C9C', gold: '#8F5A06', red: '#B83227', green: '#2C7A56', gray: '#5B6B80' };
  function at(y, m, d) { return Date.UTC(y, m - 1, d); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function wd(t) { return new Date(t).getUTCDay(); }
  function nth(y, m, n) { var a = at(y, m, 1); return a + ((7 - wd(a)) % 7 + (n - 1) * 7) * DAY; } // m월 n번째 주일
  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return at(y, Math.floor(n / 31), n % 31 + 1);
  }
  function advent(y) { var x = at(y, 12, 25); return x - ((wd(x) || 7) + 21) * DAY; }
  function lunar(y, m, d, from, to) { // 음력 날짜가 양력으로 언제인지. 모르는 휴대폰이면 넘어가요
    try {
      var f = new Intl.DateTimeFormat('en-u-ca-dangi', { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
      for (var t = from; t <= to; t += DAY) {
        var p = {}; f.formatToParts(new Date(t)).forEach(function (x) { p[x.type] = x.value; });
        if (p.month === String(m) && p.day === String(d)) return t;
      }
    } catch (e) { /* 지원하지 않는 휴대폰 */ }
    return 0;
  }
  function year(y) {
    if (cache[y]) return cache[y];
    var E = easter(y), A = advent(y), out = [];
    function add(t, name, short, color, say) { if (t) out.push({ date: iso(t), name: name, short: short, color: C[color], say: say }); }
    add(nth(y, 1, 1), '신년주일', '신년', 'gold', '새해 첫 주일을 하나님께 드립니다.');
    add(at(y, 1, 6), '주현절', '주현절', 'gold', '예수님이 온 세상에 나타나심을 기념합니다.');
    var bap = at(y, 1, 7); while (wd(bap)) bap += DAY;
    add(bap, '주님의 수세주일', '수세', 'gold', '예수님이 세례 받으심을 기념합니다.');
    add(E - 49 * DAY, '산상변모주일', '변모', 'gold', '산 위에서 빛나신 예수님을 기억합니다.');
    add(E - 46 * DAY, '재의 수요일', '사순절', 'purple', '부활절까지 주일을 뺀 40일, 사순절이 시작됩니다.');
    for (var i = 1; i < 6; i++) add(E - (49 - i * 7) * DAY, '사순절 ' + ['첫째', '둘째', '셋째', '넷째', '다섯째'][i - 1] + ' 주일', '사순 ' + i, 'purple', '예수님의 고난을 묵상하며 회개합니다.');
    add(E - 7 * DAY, '종려주일', '종려', 'purple', '예수님이 예루살렘에 들어가심을 기억하며 고난주간을 시작합니다.');
    add(E - 3 * DAY, '성목요일', '성목', 'purple', '제자들과 나누신 마지막 만찬을 기억합니다.');
    add(E - 2 * DAY, '성금요일', '성금', 'purple', '예수님의 십자가 고난과 죽으심을 기억합니다.');
    add(E, '부활주일', '부활절', 'gold', '예수님의 부활을 기뻐합니다.');
    add(nth(y, 5, 1), '어린이주일', '어린이', 'green', '어린이를 축복하며 예배드립니다.');
    add(nth(y, 5, 2), '어버이주일', '어버이', 'green', '부모님의 사랑에 감사드립니다.');
    add(E + 42 * DAY, '승천주일', '승천', 'gold', '예수님이 하늘에 오르심을 기념합니다.');
    add(E + 49 * DAY, '성령강림주일', '성령', 'red', '성령이 오셔서 교회가 시작된 날을 기념합니다.');
    add(E + 56 * DAY, '삼위일체주일', '삼위', 'green', '성부, 성자, 성령 하나님을 찬양합니다.');
    add(nth(y, 7, 1), '맥추감사주일', '맥추', 'green', '첫 열매와 상반기의 은혜에 감사드립니다.');
    add(nth(y, 9, 1), '창조절 첫째 주일', '창조절', 'green', '하나님의 창조를 찬양하는 절기가 시작됩니다.');
    var ref = at(y, 10, 31); while (wd(ref)) ref -= DAY;
    add(ref, '종교개혁주일', '종교개혁', 'red', '말씀으로 돌아간 종교개혁을 기념합니다.');
    add(nth(y, 11, 3), '추수감사주일', '추수감사', 'gold', '한 해의 열매와 은혜에 감사드립니다.');
    for (i = 0; i < 4; i++) add(A + i * 7 * DAY, '대림절 ' + ['첫째', '둘째', '셋째', '넷째'][i] + ' 주일', '대림 ' + (i + 1), 'purple', '예수님이 오심을 기다립니다.');
    add(at(y, 12, 25), '성탄절', '성탄절', 'gold', '예수님이 태어나심을 기뻐합니다.');
    add(lunar(y, 1, 1, at(y, 1, 20), at(y, 2, 22)), '설날', '설날', 'gray', '');
    add(lunar(y, 8, 15, at(y, 9, 5), at(y, 10, 10)), '추석', '추석', 'gray', '');
    return (cache[y] = out);
  }
  /** 그날이 속한 절기 */
  function season(date) {
    var y = +date.slice(0, 4), t = Date.parse(date + 'T00:00:00Z'), E = easter(y);
    if (t < at(y, 1, 6)) return ['성탄절기', C.gold];
    if (t < E - 46 * DAY) return ['주현절기', C.green];
    if (t < E - 7 * DAY) return ['사순절', C.purple];
    if (t < E) return ['고난주간', C.purple];
    if (t < E + 49 * DAY) return ['부활절기', C.gold];
    if (t < nth(y, 9, 1)) return ['성령강림절기', C.green];
    if (t < advent(y)) return ['창조절', C.green];
    if (t < at(y, 12, 25)) return ['대림절', C.purple];
    return ['성탄절기', C.gold];
  }
  window.CHURCH_YEAR = { year: year, season: season, gold: C.gold };
})();
