import urllib.request
from playwright.sync_api import sync_playwright as P
U='https://cncc1944.github.io/church/'
import os;os.makedirs('shots',exist_ok=True)
S={'home':'#/','live':'#/live','video':'#/video','sermon':'#/sermon','talks':'#/talks','wed':'#/wed','wed1':'#/wed/2026-12-30','praise':'#/praise','community':'#/community','kids':'#/community/O02','kids_t':'#/community/O02/talent','y_home':'#/community/O03','y_notice':'#/community/O03/notice','y_paper':'#/community/O03/paper','y_note':'#/community/O03/note','y_talent':'#/community/O03/talent','all':'#/all','love':'#/love','note':'#/note','bulletin':'#/bulletin'}
with P() as p:
  b=p.chromium.launch()
  c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=3,locale='ko-KR',timezone_id='Asia/Seoul',is_mobile=True,has_touch=True,service_workers='block')
  for n,h in S.items():
    q=c.new_page()
    try:
      q.goto(U+'?shot=1'+h);q.wait_for_timeout(7000)
      H=q.evaluate('document.documentElement.scrollHeight')
      for y in range(0,min(H,9000),500):q.evaluate(f'scrollTo(0,{y})');q.wait_for_timeout(150)
      q.evaluate('scrollTo(0,0)');q.wait_for_timeout(1500)
      q.screenshot(path=f'shots/{n}.png')
      q.add_style_tag(content='#nav{display:none!important}')
      q.wait_for_timeout(300);q.screenshot(path=f'shots/{n}_full.jpg',full_page=True,type='jpeg',quality=86,clip={'x':0,'y':0,'width':390,'height':min(H,5200)})
      print(n,H,q.title())
    except Exception as e:print(n,'ERR',str(e)[:300])
    q.close()
  b.close()
for v in ('NbXWO_ze7hI',):
  urllib.request.urlretrieve(f'https://i.ytimg.com/vi/{v}/hqdefault.jpg',f'shots/yt_{v}.jpg')
