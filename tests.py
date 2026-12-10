from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
import json,os,sys
from PIL import Image
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parent
headers=json.loads((root/'vercel.json').read_text())['headers'][0]['headers']
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
 def end_headers(self):
  for x in headers:self.send_header(x['key'],x['value'])
  super().end_headers()
pict=BytesIO();Image.new('RGB',(150,110),'#285236').save(pict,format='PNG')
with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=root)) as server:
 Thread(target=server.serve_forever,daemon=True).start()
 origin=f'http://127.0.0.1:{server.server_port}'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),headless=True)
  for width in (390,1280):
   page=b.new_page(viewport={'width':width,'height':900});req,err=[],[]
   page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
   page.goto(origin);assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
   page.locator('#material').select_option('Battery or electronics')
   page.locator('#check').click()
   expect(page.locator('#result')).to_contain_text('Do not place batteries in regular recycling')
   page.locator('#save').click();page.locator('#save').click()
   expect(page.locator('#saved li')).to_have_count(1)
   expect(page.locator('#status')).to_have_text('Already in your checklist.')
   page.locator('#material').select_option('Paper and cardboard')
   expect(page.locator('#save')).to_be_hidden()
   page.locator('#condition').select_option('Dirty or has contents')
   page.locator('#photo').set_input_files({'name':'synthetic.png','mimeType':'image/png','buffer':pict.getvalue()})
   expect(page.locator('#preview')).to_be_visible()
   assert page.locator('#preview').evaluate('(x)=>x.naturalWidth>0')
   page.locator('#check').click()
   expect(page.locator('#result')).to_contain_text('Check the packaging condition')
   page.locator('#save').click()
   expect(page.locator('#saved li')).to_have_count(2)
   assert page.evaluate("!localStorage.getItem('greensort-guide-v1').includes('data:image')")
   if len(sys.argv)>1:page.screenshot(path=sys.argv[1]+f'/interface-{width}.png',full_page=True)
   page.reload()
   expect(page.locator('#preview')).to_be_hidden()
   expect(page.locator('#saved li')).to_have_count(2)
   page.get_by_role('button',name='Remove Paper and cardboard Dirty or has contents').click()
   expect(page.locator('#saved li')).to_have_count(1)
   page.locator('#photo').set_input_files({'name':'bad.png','mimeType':'image/png','buffer':b'broken'})
   expect(page.locator('#status')).to_have_text('The photo could not be opened.')
   assert not err and all(x.startswith(origin) or x.startswith('data:image/jpeg') for x in req)
   print(f'PASS {width}px: material rules, optional image, no stored photo, duplicate protection, checklist and persistence')
   page.close()
  b.close()
