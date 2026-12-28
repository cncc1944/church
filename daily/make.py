#!/usr/bin/env python3
"""오늘의 말씀과 추천 찬양을 받아 둔다. GitHub Actions가 매일 실행한다. 열쇠(키)가 필요 없는 공개 API만 쓴다.

말씀: 어느 구절인지는 Midvash(api.midvash.com)와 OurManna(ourmanna.com)의 '오늘의 구절'을 따르고,
      본문은 bolls.life의 성경전서 개역한글판을 고치지 않고 가져온다.
찬양: 아래 채널의 인기 영상 목록(유튜브 공개 피드).
하나가 응답하지 않으면 그 부분은 전날 것을 그대로 두고, 앱은 js/words.js의 말씀을 대신 보여 준다."""
import datetime, html, json, pathlib, re, sys, urllib.parse, urllib.request
here = pathlib.Path(__file__).resolve().parent
KEEP, PER_DAY = 60, 2
KO = '창세기 출애굽기 레위기 민수기 신명기 여호수아 사사기 룻기 사무엘상 사무엘하 열왕기상 열왕기하 역대상 역대하 에스라 느헤미야 에스더 욥기 시편 잠언 전도서 아가 이사야 예레미야 예레미야애가 에스겔 다니엘 호세아 요엘 아모스 오바댜 요나 미가 나훔 하박국 스바냐 학개 스가랴 말라기 마태복음 마가복음 누가복음 요한복음 사도행전 로마서 고린도전서 고린도후서 갈라디아서 에베소서 빌립보서 골로새서 데살로니가전서 데살로니가후서 디모데전서 디모데후서 디도서 빌레몬서 히브리서 야고보서 베드로전서 베드로후서 요한일서 요한이서 요한삼서 유다서 요한계시록'.split()
EN = 'Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,Ruth,1 Samuel,2 Samuel,1 Kings,2 Kings,1 Chronicles,2 Chronicles,Ezra,Nehemiah,Esther,Job,Psalm,Proverbs,Ecclesiastes,Song of Solomon,Isaiah,Jeremiah,Lamentations,Ezekiel,Daniel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Matthew,Mark,Luke,John,Acts,Romans,1 Corinthians,2 Corinthians,Galatians,Ephesians,Philippians,Colossians,1 Thessalonians,2 Thessalonians,1 Timothy,2 Timothy,Titus,Philemon,Hebrews,James,1 Peter,2 Peter,1 John,2 John,3 John,Jude,Revelation'.split(',')
BOOK = {**{n: i for i, n in enumerate(KO, 1)}, **{n: i for i, n in enumerate(EN, 1)}, 'Psalms': 19, 'Song of Songs': 22}
SONGS = [('마커스워십', 'rnxDS-QclED-ej-MFxr8tA'), ('마음과마음 찬송가', '6gnVjSCrHZ9v3NKIT6VoKg'), ('어노인팅', 'qZ6R9Js2HG-6ZNP71soeUg'), ('예수전도단 화요모임', 'n5qdSP9lz6BIl4bPwM41qg'),
         ('제이어스', 'vD9bnpjlzv2gVA_cQ1ESNg'), ('위러브', 'P7ZxuXP4w6TODC_np5Q_IA'), ('아이자야씩스티원', 'CJMY5J7tSmopE6kuRNs1Zw'), ('팀룩워십', 's8bogrlfyKhAOTywkR9o6w')]

def get(url):
    r = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (cncc1944.github.io/church)'})
    with urllib.request.urlopen(r, timeout=40) as f: return f.read().decode('utf-8')
def safe(f, *a):
    try: return f(*a)
    except Exception as e: print('받지 못함:', f.__name__, a[:1], repr(e)[:160]); return None
def load(name, empty):
    p = here / name
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else empty
def save(name, d): (here / name).write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

def midvash():
    d = json.loads(get('https://api.midvash.com/v1/votd?language=ko'))
    return d['reference']
def manna(order):
    return json.loads(get('https://beta.ourmanna.com/api/v1/get?format=json&order=' + order))['verse']['details']['reference']
def verse(ref):
    """'빌립보서 4:6-7'이나 'Philippians 4:6-7' → (본문, 한글 장절)"""
    m = re.fullmatch(r'\s*(.+?)\s+(\d+):(\d+)(?:\s*[-–~]\s*(\d+))?\s*', ref)
    if not m or m[1] not in BOOK: raise ValueError('장절을 읽지 못함 ' + ref)
    b, ch, a = BOOK[m[1]], int(m[2]), int(m[3]); z = int(m[4] or a)
    if not a <= z <= a + 3: raise ValueError('너무 긴 구절 ' + ref)
    out = []
    for v in range(a, z + 1):
        t = json.loads(get(f'https://bolls.life/get-verse/KRV/{b}/{ch}/{v}/'))['text']
        out.append(re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', t))).strip())
    t = ' '.join(out)
    if not 12 <= len(t) <= 220 or not re.search('[가-힣]', t): raise ValueError('길이가 맞지 않음 ' + ref)
    return [t, f'{KO[b-1]} {ch}:{a}' + (f'~{z}' if z > a else '')]

def words():
    """오늘과 내일 것을 미리 채워서 자정이 지나면 바로 새 말씀이 보이게 한다."""
    d = load('words.json', {})
    today = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).date()
    for day in (str(today), str(today + datetime.timedelta(days=1))):
        got = d.get(day, [])
        for src in ((midvash,), (manna, 'daily')) + ((manna, 'random'),) * 8:
            if len(got) >= PER_DAY: break
            ref = safe(*src); v = ref and safe(verse, ref)
            used = {w[1] for k in d for w in d[k]} | {w[1] for w in got}
            if v and v[1] not in used: got.append(v)
        if got: d[day] = got
    save('words.json', {k: d[k] for k in sorted(d)[-KEEP:]})

def title(t):
    t = html.unescape(html.unescape(t))
    t = re.split(r'\s*[|ㅣ]\s*(?!\s*$)', re.sub(r'^WELOVE\s*[-|]\s*', '', t))[0]
    t = re.sub(r'^\s*\[[^\]]*\]\s*(?=[^\s(])', '', t)
    t = re.sub(r'^\s*(Track\s*)?\d{1,2}[_\s]+(?=\D)', '', t)
    t = re.sub(r'\s*/\s*예수전도단.*$|\s*[-/]\s*(찬양/)?마음과마음.*$|-찬양$|\s*-\s*(마커스워십|소진영 인도|[가-힣]{3} 인도).*$', '', t)
    t = re.sub(r'\s*\((Official|Live|Lyrics?|ENG|Eng)[^)]*\)', '', t)
    return re.sub(r'\s+', ' ', t).strip(' -/')
def channel(by, cid):
    x = get('https://www.youtube.com/feeds/videos.xml?playlist_id=UULP' + cid)
    out = []
    for e in re.findall(r'<entry>(.*?)</entry>', x, re.S):
        i, t = re.search(r'<yt:videoId>([\w-]{11})<', e), re.search(r'<title>(.*?)</title>', e, re.S)
        if i and t and re.search('[가-힣]', t[1]) and title(t[1]): out.append({'id': i[1], 'title': title(t[1]), 'by': by})
    if not out: raise ValueError('목록이 비어 있음')
    return out
def songs():
    old = {}
    for s in load('songs.json', []): old.setdefault(s['by'], []).append(s)
    save('songs.json', [s for by, cid in SONGS for s in (safe(channel, by, cid) or old.get(by, []))])

if __name__ == '__main__':
    words(); songs()
    w, s = load('words.json', {}), load('songs.json', [])
    print('말씀', {k: [x[1] for x in v] for k, v in list(w.items())[-3:]}, '찬양', len(s), '곡')
    if not w and not s: sys.exit('아무것도 받지 못했습니다.')
