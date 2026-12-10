import concurrent.futures, re
from urllib.parse import urljoin
import requests
from bs4 import BeautifulSoup
base='https://support.chess.com'
def read(u):
 try:
  r=requests.get(u,timeout=12); soup=BeautifulSoup(r.text,'html.parser')
  main=soup.select_one('article') or soup.select_one('main') or soup
  links=[(a.get_text(' ',strip=True),urljoin(r.url,a['href'])) for a in soup.select('a[href]')]
  title=soup.title.get_text(' ',strip=True) if soup.title else ''
  return (r.status_code,r.url,title,' '.join(main.stripped_strings),links)
 except Exception as e:return (0,u,'',str(e),[])
roots=[base+'/en/?q=game+review',base+'/en/?q=accuracy',base+'/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-etc','https://www.chess.com/analysis','https://www.chess.com/membership','https://www.chess.com/features/game-review','https://www.chess.com/terms/chess-game-review','https://apps.apple.com/us/app/chess-play-learn/id329218549','https://play.google.com/store/apps/details?id=com.chess']
with concurrent.futures.ThreadPoolExecutor(6) as ex: roots_data=list(ex.map(read,roots))
urls=set()
for code,u,title,body,links in roots_data:
 print('ROOT',code,u,title,flush=True)
 if 'membership' in u or 'app' in u or 'features' in u:
  for m in list(re.finditer(r'game review|coach explanation',body,re.I))[:5]:print('SNIP',body[max(m.start()-180,0):m.end()+230])
 for name,link in links:
  if link.startswith(base) and '/articles/' in link and re.search(r'review|analy|move.class|accuracy|brilliant',name,re.I):urls.add(link.split('?')[0])
urls.add(roots[2])
with concurrent.futures.ThreadPoolExecutor(6) as ex:
 for code,u,title,body,_ in ex.map(read,sorted(urls)[:35]):
  print('ARTICLE',code,u,title,body[:9000],flush=True)
