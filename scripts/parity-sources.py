import concurrent.futures, requests, re, json
from bs4 import BeautifulSoup
urls=['https://www.youtube.com/@chesscom/search?query=game%20review','https://www.youtube.com/results?search_query=chess.com+game+review+chesscom','https://itunes.apple.com/lookup?id=329218549&country=us','https://play.google.com/store/apps/details?id=com.chess&hl=en&gl=US','https://apps.apple.com/us/app/chess-com-play-and-learn/id329218549','https://www.bing.com/search?format=rss&q=site%3Asupport.chess.com+game+review+coach+retry','https://www.chess.com/news/view/new-chesscom-game-review','https://lichess.org/page/accuracy','https://handbook.fide.com/chapter/E012023']
def go(u):
 try:
  r=requests.get(u,timeout=15); r.encoding='utf-8'
  soup=BeautifulSoup(r.text,'html.parser'); b=' '.join(soup.stripped_strings);o=[str(r.status_code)+' '+r.url]
  if 'youtube' in u:
   m=re.search('var ytInitialData = (.+?);</script>',r.text)
   def walk(x):
    if isinstance(x,list):
     for i in x:walk(i)
    elif isinstance(x,dict):
     v=x.get('videoRenderer')
     if v:o.append(str((v.get('videoId'),v.get('title'),v.get('ownerText'),v.get('publishedTimeText')))[:1100])
     for i in x.values():walk(i)
   if m:walk(json.loads(m.group(1)))
  elif 'itunes' in u:
   v=r.json()['results'][0];o+=[str(v.get(k,''))[:4000] for k in ['trackName','version','releaseNotes','description']]
  elif 'bing' in u:o.append(b[:6500])
  else:
   for m in list(re.finditer('coach|game review|analysis|review your games|accuracy|checkmate',b,re.I))[:38]:o.append(b[max(0,m.start()-100):m.end()+150])
  print('EVIDENCE '+'\n'.join(o[:50]),flush=True)
 except Exception as e:print('ERROR',u,e)
with concurrent.futures.ThreadPoolExecutor(7) as ex:list(ex.map(go,urls))
