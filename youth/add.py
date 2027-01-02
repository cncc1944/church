"""youth/날짜.json을 검사하고 apps-script/YouthPost.gs를 만들어요.

python3 youth/add.py 2027-01-03

이미 올린 날짜를 고쳐서 다시 돌리면, 관리자가 앱에서 손대지 않은 칸만 새 내용으로 바뀌어요.
"""
import json, pathlib, re, subprocess, sys
from datetime import date, datetime

root = pathlib.Path(__file__).resolve().parent.parent; day = sys.argv[1]; bad = []
CAP = {'제목': 80, '본문': 5000}
ID = 'cdefghjklmnopqrstuvwxyz'  # a 주보, b 묵상 노트, i 예배위원

def rows(d):
    k = d['date'].replace('-', ''); out = []
    def add(c, kind, title, body, pics='', pin=False):
        out.append({'기관소식ID': 'D' + k + c, '기관ID': 'O03', '구분': kind, '제목': title.strip(), '날짜': d['date'], '본문': body.strip(), '자료사진': pics, '상단고정': '예' if pin else '아니오'})
    if d.get('duty'): add('i', '예배위원', d['duty']['title'], d['duty']['body'])
    add('a', '온라인 주보', d['title'], d.get('order', ''), ','.join('repo-' + p for p in d['pages']))
    if d.get('note'): add('b', '묵상 노트', d['note']['title'], d['note']['body'])
    for c, n in zip(ID, d.get('news', [])): add(c, '공지', n['title'], n['body'], '', n.get('pin'))
    return out

p = root / 'youth' / (day + '.json'); d = json.loads(p.read_text()); R = rows(d)
if d['date'] != day: bad.append('파일 이름과 date가 달라요.')
if date.fromisoformat(day).weekday() != 6: print('알림: 주일이 아닌 날짜예요.')
if len(d.get('news', [])) > len(ID): bad.append('공지가 너무 많아요.')
if not d['pages']: bad.append('주보 쪽이 없어요.')
for x in d['pages']:
    if not re.fullmatch(r'youth-\d{8}-p\d+', x) or not (root / 'img/dept' / (x + '.jpg')).exists(): bad.append('그림이 없어요: ' + x)
for r in R:
    for k, n in CAP.items():
        if len(r[k]) > n: bad.append('%s %s: %d자를 넘어요.' % (r['기관소식ID'], k, n))
    if not r['제목']: bad.append(r['기관소식ID'] + ' 제목이 비었어요.')
    if re.search(r'01[016-9][-. ]?\d{3,4}[-. ]?\d{4}', r['제목'] + r['본문']): bad.append(r['기관소식ID'] + '에 휴대폰 번호가 있어요. 빼 주세요.')
if d.get('note') and not re.search(r'\[\s*\]|\[\s*적기\s*\]', d['note']['body']): bad.append('묵상 노트에 [ ] 빈칸이나 [적기] 줄이 없어요.')
if d.get('note') and len(re.findall(r'\[\s*\]|^\s*\[\s*적기\s*\]\s*$', d['note']['body'], re.M)) > 30: bad.append('묵상 노트 칸은 30개까지예요.')
if d.get('note'):
    B = d['note']['body']
    if re.search(r'^[\s\[(<|]*(봉헌|헌금|결단|파송) ?(찬양|찬송|특송)', B, re.M): bad.append('묵상 노트에 봉헌 찬양이 있어요. 제목과 가사를 모두 빼 주세요.')
    for q in re.split(r'^(?=\d{1,2}\. )', B, flags=re.M):
        if re.match(r'\d', q) and not re.search(r'\[\s*\]|^\s*\[\s*적기\s*\]\s*$', q, re.M): bad.append('묵상 노트 %s번에 답 쓸 칸이 없어요. 서술형이면 [적기] 줄을 넣어 주세요.' % q.split('.')[0])
if d.get('duty'):
    L = [l.split('|') for l in d['duty']['body'].split('\n') if l.strip()]
    if any(len(l) != len(L[0]) for l in L): bad.append('예배위원 표의 칸 수가 줄마다 달라요. 합친 칸은 비워 두고 | 는 그대로 적어요.')
if bad: sys.exit('\n'.join(bad))

swap = {}
old = subprocess.run(['git', '-C', str(root), 'show', 'HEAD:youth/%s.json' % day], capture_output=True, text=True)
if old.returncode == 0:
    was = {r['기관소식ID']: r for r in rows(json.loads(old.stdout))}
    for r in R:
        ch = {k: [was[r['기관소식ID']][k], v] for k, v in r.items() if r['기관소식ID'] in was and was[r['기관소식ID']][k] != v}
        if ch: swap[r['기관소식ID']] = ch
J = lambda o: json.dumps(o, ensure_ascii=False, indent=1).replace('\u2028', ' ').replace('\u2029', ' ')
(root / 'apps-script/YouthPost.gs').write_text('''/**
 * 청소년부 주보에서 옮긴 내용. youth/add.py가 만드는 파일이에요. 직접 고치지 마세요.
 * 앱이 처음 열릴 때 Post.gs의 applyPost_()가 시트에 한 번만 적어요.
 */
var YOUTH_POST = {
  key: '%s',
  swap: { '기관소식': %s },
  rows: { '기관소식': %s }
};
''' % (day + '-' + datetime.now().strftime('%m%d%H%M%S'), J(swap), J(R)))
print('준비했어요: 주보 %d쪽, 공지 %d건, 묵상 노트 %s, 예배위원 %s%s' % (len(d['pages']), len(d.get('news', [])), '있음' if d.get('note') else '없음', '있음' if d.get('duty') else '없음', ', 고친 글 %d건' % len(swap) if swap else ''))
