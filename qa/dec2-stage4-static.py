from pathlib import Path
from html.parser import HTMLParser
import re,subprocess,json,urllib.request,concurrent.futures
BASE='bbd5d679a3631c987711ecd9e99e694c1111db64'
class Doc(HTMLParser):
 def __init__(self,text):
  super().__init__();self.links=[];self.pre=[];self.inpre=False;self.scripts=[];self.inscript=False;self.current=[];self.feed(text)
 def handle_starttag(self,t,a):
  d=dict(a)
  if t=='a' and d.get('href'):self.links.append(d)
  if t=='pre':self.inpre=True
  if t=='script':self.inscript=not d.get('src') and d.get('type','') not in ('application/ld+json','application/json');self.current=[]
 def handle_data(self,s):
  if self.inpre:self.pre.append(s)
  if self.inscript:self.current.append(s)
 def handle_endtag(self,t):
  if t=='pre':self.inpre=False
  if t=='script' and self.inscript:self.scripts.append(''.join(self.current));self.inscript=False
old=subprocess.check_output(['git','show',BASE+':chart.html']).decode();new=Path('chart.html').read_text()
a,b=Doc(old),Doc(new)
assert a.pre==b.pre,'MIT License original text remains byte-identical'
start=old.index('<div id="chart">');end=old.index('<p class="source-note chart-reference">')
assert old[start:end]==new[new.index('<div id="chart">'):new.index('<section id="chartInformation"')],'Entire chart markup and measured geometry unchanged'
assert 'No endorsement by the International Phonetic Association is implied.' in new
for f in ['LICENSE-MIT.txt','third_party/lucide/LICENSE','fonts/OFL-DoulosSIL.txt','fonts/OFL-Andika.txt','fonts/OFL-NotoSansJP.txt']:
 assert Path(f).read_bytes()==subprocess.check_output(['git','show',BASE+':'+f]),f
urls=set();link_count=0
for filename in ['index.html','chart.html']:
 doc=Doc(Path(filename).read_text())
 for l in doc.links:
  href=l['href']
  if href.startswith(('http://','https://')):
   assert l.get('target')=='_blank' and {'noopener','noreferrer'}<=set(l.get('rel','').split()),l
   urls.add(href);link_count+=1
  elif not href.startswith(('#','javascript:')):assert Path(href).is_file(),href
 for i,s in enumerate(doc.scripts):
  result=subprocess.run(['node','--check'],input=s,text=True,capture_output=True)
  assert result.returncode==0,(filename,i,result.stderr)
for l in b.links:
 if l['href']=='https://creativecommons.org/licenses/by-sa/4.0/':assert 'license' in l['rel'].split()
assert 'rel="license noopener noreferrer"' in new
Path('qa-production').mkdir(exist_ok=True)
print('PASS static: chart markup and MIT/OFL/Lucide notices unchanged; inline JS syntax; external attributes; local licenses')
def check(u):
 try:
  q=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (link validation)'})
  with urllib.request.urlopen(q,timeout=30) as r:return {'url':u,'status':r.status,'final':r.url,'ok':200<=r.status<400}
 except Exception as e:return {'url':u,'error':str(e),'ok':False}
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:results=list(pool.map(check,sorted(urls)))
Path('qa-production/dec2-stage4-links.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
print(json.dumps({'external_anchor_count':link_count,'url_checks':results},ensure_ascii=False))
# Network failures are evidence to report, not silently treated as valid links.
