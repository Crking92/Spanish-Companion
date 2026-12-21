"""Optional dependency probe in a disposable profile. No real audio, no chat data."""
from playwright.sync_api import sync_playwright
import http.server,threading,tempfile,os,urllib.parse,time
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw,tempfile.TemporaryDirectory() as d:
 for offline in (False,True):
  ctx=pw.chromium.launch_persistent_context(d,executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),offline=offline)
  p=ctx.pages[0]
  def report(r):
   u=urllib.parse.urlparse(r.url)
   if u.hostname in ('cdn.jsdelivr.net','huggingface.co','raw.githubusercontent.com'):
    print(r.status,u.hostname,u.path[:150])
  p.on('response',report)
  p.goto(url)
  p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
  p.wait_for_function('navigator.serviceWorker.controller!==null')
  print('GPU adapter',p.evaluate('async()=>!!(await navigator.gpu?.requestAdapter())'))
  start=time.monotonic()
  p.click('#mic')
  p.wait_for_function("!document.getElementById('mic').disabled",timeout=110000)
  ready='Start speaking'==p.inner_text('#mic')
  print('Whisper initialized',ready,'offline',offline,'elapsed',round(time.monotonic()-start,3))
  if not ready:print('Failure class',p.inner_text('#micStatus').split('https:')[0][:90])
  ctx.close()
  if not offline:server.shutdown();server.server_close()
  assert ready
