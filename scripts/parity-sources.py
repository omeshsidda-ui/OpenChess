import requests,base64
for n in (1,2,3):
 u=f'https://i.ytimg.com/vi/cWfYWRwr6wg/{n}.jpg'
 r=requests.get(u,timeout=15)
 print('FRAME',n,r.status_code,base64.b64encode(r.content).decode() if r.status_code==200 else '')
