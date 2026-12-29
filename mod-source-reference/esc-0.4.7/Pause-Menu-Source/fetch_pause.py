import urllib.request,json,pathlib,concurrent.futures,hashlib,time
d={v['id']:v for v in json.load(open('manifest-pause.json'))['versions']}
def download(url,path,expected=None):
 if path.exists() and (not expected or hashlib.sha1(path.read_bytes()).hexdigest()==expected):return
 for i in range(3):
  try:
   with urllib.request.urlopen(url,timeout=60) as r: b=r.read()
   if expected and hashlib.sha1(b).hexdigest()!=expected:raise ValueError('digest mismatch')
   path.write_bytes(b);return
  except Exception as e:
   if i==2:raise
def job(v):
 p=pathlib.Path('deps')/v;p.mkdir(parents=True,exist_ok=True)
 j=json.load(urllib.request.urlopen(d[v]['url'],timeout=30))['downloads']
 download(j['client']['url'],p/'client.jar',j['client']['sha1'])
 if not v.startswith('26.'):
  download('https://maven.fabricmc.net/net/fabricmc/intermediary/'+v+'/intermediary-'+v+'-v2.jar',p/'intermediary.jar')
  download(j['client_mappings']['url'],p/'mapping.txt',j['client_mappings']['sha1'])
 print(v,'validated',flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
 list(pool.map(job,sorted(p.name for p in pathlib.Path('out/Fabric').iterdir())))
