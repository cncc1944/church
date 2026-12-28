#!/usr/bin/env python3
"""수요성경강해 자료 검사와 목록 만들기.  쓰는 법: python3 wed/check.py
wed/날짜.json 을 모두 검사하고 wed/index.json(앱이 읽는 목록)을 새로 만든다. 형식은 wed/README.md 참고."""
import json, pathlib, re, sys
here = pathlib.Path(__file__).resolve().parent
rows, bad = [], []
for f in sorted(here.glob('20*.json'), reverse=True):
    try: d = json.loads(f.read_text(encoding='utf-8'))
    except ValueError as e: bad.append(f'{f.name}: JSON 형식 오류 {e}'); continue
    if d.get('date') != f.stem or not re.fullmatch(r'\d{4}-\d\d-\d\d', f.stem): bad.append(f'{f.name}: 파일 이름과 date가 다름')
    for k in ('series', 'title', 'verse'):
        if not d.get(k): bad.append(f'{f.name}: {k} 없음')
    cards = d.get('cards') or []
    if len(cards) < 2: bad.append(f'{f.name}: cards가 너무 적음')
    for i, c in enumerate(cards, 1):
        if set(c) - {'tone', 'eyebrow', 'title', 'note', 'big', 'items'}: bad.append(f'{f.name} {i}번째: 모르는 항목 {set(c)}')
        if not (c.get('title') or c.get('big')): bad.append(f'{f.name} {i}번째: title이나 big이 필요함')
        for t in c.get('items', []):
            if not t.get('t') or set(t) - {'n', 'h', 't', 's'}: bad.append(f'{f.name} {i}번째: items 형식 오류')
    if re.search(r'01\d[-. ]?\d{3,4}[-. ]?\d{4}', f.read_text(encoding='utf-8')): bad.append(f'{f.name}: 전화번호가 들어 있음')
    rows.append({k: d.get(k, '') for k in ('date', 'series', 'title', 'verse')})
if bad: sys.exit('\n'.join(bad))
(here / 'index.json').write_text(json.dumps(rows, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(f'{len(rows)}개 확인, index.json을 만들었습니다.')
