#!/usr/bin/env python3
"""產生穿線檢索表圖檔：從 patterns/index.html 的 TREE 畫出 patterns/stringing-index.png
用法（在 repo 根目錄）：python3 patterns/tools/chart.py [日期，例如 2026.12.27]"""
import json, re, subprocess, sys, os, datetime
import qrcode, base64
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL='https://es8930309-dotcom.github.io/expertfriendsport/patterns/'
date=sys.argv[1] if len(sys.argv)>1 else datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).strftime('%Y.%m.%d')
src=open(os.path.join(ROOT,'index.html'),encoding='utf-8').read()
js=src[src.index('const TREE='):src.index('const EXTRA')]
tree=subprocess.run(['node','-e',js+'console.log(JSON.stringify(TREE))'],capture_output=True,text=True,check=True).stdout
q=qrcode.QRCode(border=0,error_correction=qrcode.constants.ERROR_CORRECT_M); q.add_data(URL); q.make(fit=True)
m=q.get_matrix(); n=len(m)
path=''.join(f'M{x} {y}h1v1h-1z' for y,r in enumerate(m) for x,v in enumerate(r) if v)
h=open(os.path.join(ROOT,'tools','chart_template.html'),encoding='utf-8').read()
h=h.replace('__TREE__',tree).replace('__FOOT__',f'{date} 張宏旗 製').replace('__QRPATH__',json.dumps(path)).replace('__QRN__',str(n))
lg=os.path.join(ROOT,'logo-mark.png'); ar=Image.open(lg).size; ar=ar[0]/ar[1]
h=h.replace('__LOGO__','data:image/png;base64,'+base64.b64encode(open(lg,'rb').read()).decode()).replace('__LOGOAR__',f'{ar:.4f}')
tmp='/tmp/_chart.html'; open(tmp,'w',encoding='utf-8').write(h)
out=os.path.join(ROOT,'stringing-index.png')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=b.new_page(device_scale_factor=2); pg.goto('file://'+tmp); pg.wait_for_timeout(800)
    W,H=map(int,pg.title().split('x')); pg.set_viewport_size({'width':W,'height':H}); pg.wait_for_timeout(200)
    pg.locator('#s').screenshot(path=out); b.close()
print('寫入',out,date)
