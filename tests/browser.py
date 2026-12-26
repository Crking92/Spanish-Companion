"""Optional local Playwright smoke. No request for AI weights or real microphone."""
import http.server,threading,tempfile,os,statistics
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw,tempfile.TemporaryDirectory() as d:
 times=[]
 for i in range(4):
  ctx=pw.chromium.launch_persistent_context(d,executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),viewport={'width':390 if i%2==0 else 820,'height':840})
  p=ctx.pages[0]; errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url);p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
  p.wait_for_function('navigator.serviceWorker.controller!==null')
  times.append(p.evaluate("performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd"))
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.fill('#input','Tengo sed');p.click('#send');p.wait_for_selector('#reply:text("agua")')
  assert not errors,errors
  ctx.close()
 print('DOMContentLoaded ms',times,'warm median',statistics.median(times[1:]))
 server.shutdown();server.server_close()
 ctx=pw.chromium.launch_persistent_context(d,executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),offline=True)
 p=ctx.pages[0];p.goto(url+'index.html?offline=1',timeout=10000)
 print('offline',p.title(),p.evaluate("""async()=>[typeof (await import('./vendor/webllm.mjs')).CreateMLCEngine,
 typeof (await import('./vendor/fsrs.mjs')).review,(await Promise.all(Array.from({length:10},(_,i)=>fetch('./data/corpus-0'+i+'.json').then(r=>r.json())))).flat().length,!!(await navigator.gpu?.requestAdapter())]"""))
 p.fill('#input','Hola');p.click('#send');p.wait_for_selector('#reply:text("Hola")')
 ctx.close()

# Additional synthetic UI checks run only against the candidate.
if os.path.exists('tests/audit.cjs'):
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%s/'%server.server_port
 with sync_playwright() as pw,tempfile.TemporaryDirectory() as d:
  def launch(offline=False):
   return pw.chromium.launch_persistent_context(d,executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),offline=offline)
  ctx=launch()
  p=ctx.pages[0]; p.goto(url)
  p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
  p.wait_for_function('navigator.serviceWorker.controller!==null')
  def send(question):
   p.fill('#input',question)
   p.click('#send')
   return p.inner_text('#reply')
  assert 'español' in send('Practice beginner lesson: Food')
  assert 'tacos' not in p.inner_text('#reply')
  assert 'Muy bien' in send('Quiero dos tacos, por favor')
  send('My name is Mira')
  assert 'Mira' in send('What is my name?')
  p.on('dialog',lambda dialog:dialog.accept())
  p.evaluate("document.getElementById('clearConversation').click()")
  assert 'Mira' not in p.evaluate('JSON.stringify(localStorage)')
  assert not p.inner_text('#reply')
  p.evaluate("localStorage.setItem('spanish-phrases-v1','null')")
  p.reload()
  assert 'Hola' in send('Hello')
  assert 'null'==p.evaluate("localStorage.getItem('spanish-phrases-v1')")
  print('PASS browser recall, privacy reset and malformed storage')
  ctx.close()
 server.shutdown();server.server_close()

# No device resources or real microphones are required for these checks.
if os.path.exists('tests/context.cjs'):
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%s/'%server.server_port
 with sync_playwright() as pw,tempfile.TemporaryDirectory() as d:
  for offline,width in [(False,390),(True,820)]:
   ctx=pw.chromium.launch_persistent_context(d,executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),offline=offline,viewport={'width':width,'height':880})
   p=ctx.pages[0];errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.goto(url)
   p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
   p.wait_for_function('navigator.serviceWorker.controller!==null')
   p.evaluate("""() => {for (const id of ['extras','voiceOptions']) document.getElementById(id).open=true}""")
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert p.locator('#voiceES').is_visible() and p.locator('#voiceEN').is_visible()
   p.fill('#input','I am thirsty');p.click('#send')
   assert 'agua' in p.inner_text('#reply')
   p.fill('#input','How do I say that in Spanish?');p.click('#send')
   assert 'Tengo sed' in p.inner_text('#reply')
   p.fill('#input','What does that mean?');p.click('#send')
   assert 'thirsty' in p.inner_text('#meaning')
   assert not errors,errors
   ctx.close()
   if not offline:server.shutdown();server.server_close()
 print('PASS local voice controls, contextual replies, online and cold offline')
