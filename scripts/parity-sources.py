import requests,re,json
from bs4 import BeautifulSoup
url='https://www.youtube.com/watch?v=cWfYWRwr6wg'
t=requests.get(url,timeout=12).text
m=re.search(r'ytInitialPlayerResponse\s*=\s*(\{.+?\});',t)
if m:
 j=json.loads(m[1]);v=j.get('videoDetails',{});print('VIDEO',v.get('author'),v.get('title'),v.get('shortDescription'))
 print('DETAIL',j.get('microformat',{}).get('playerMicroformatRenderer',{}).get('publishDate'))
 caps=j.get('captions',{}).get('playerCaptionsTracklistRenderer',{}).get('captionTracks',[])
 for x in caps:
  if x['languageCode']=='en':
   res=requests.get(x['baseUrl'],timeout=10)
   print('CAP',res.status_code,BeautifulSoup(res.content,'html.parser').get_text(' ',strip=True)[:6000]);break
else:print('NO PLAYER')
for q in ['Chess.com Game Review retry coach show moves membership official chess.com','Chess.com Game Review coach features key moments settings brilliant great moves']:
 soup=BeautifulSoup(requests.get('https://html.duckduckgo.com/html/',params={'q':q},timeout=12).text,'html.parser')
 print('SEARCH',[(x.get_text(' ',strip=True)[:700]) for x in soup.select('.result')[:8]])
