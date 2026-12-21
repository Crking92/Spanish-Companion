"""Optional local Qwen evaluation. Purely synthetic text, no real user state."""
import os,threading,tempfile,http.server,time
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw,tempfile.TemporaryDirectory() as d:
 for offline in (False,True):
  ctx=pw.chromium.launch_persistent_context(d,executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),offline=offline,args=['--enable-unsafe-webgpu','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader'])
  p=ctx.pages[0];p.goto(url)
  p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
  gpu=p.evaluate("""async()=>{let a=await navigator.gpu?.requestAdapter();return a?[a.info?.vendor,a.features.has('shader-f16')]:null}""")
  print('Software test adapter, FP16',gpu,flush=True)
  if not gpu or not gpu[1]:print('SKIP unsupported adapter');ctx.close();break
  p.click('#load')
  p.wait_for_function("!document.getElementById('load').disabled||document.getElementById('status').textContent.startsWith('Ready')",timeout=105000)
  status=p.inner_text('#status')
  print('Qwen',offline,status.split('https:')[0][:130],flush=True)
  if not status.startswith('Ready'):ctx.close();break
  for q in (['I lost my keys and I feel worried.','What should I try first?','How do I ask a cashier for a bag?'] if offline else []):
   p.fill('#input',q);start=time.monotonic();p.click('#send')
   p.wait_for_function("!document.getElementById('send').disabled",timeout=55000)
   print('Synthetic',round(time.monotonic()-start,2),p.inner_text('#learning'),p.inner_text('#reply')[:160],p.inner_text('#meaning')[:160],flush=True)
  ctx.close()
  if not offline:server.shutdown();server.server_close()
