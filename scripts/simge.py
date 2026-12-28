# Simge ve açılış görselini sahne çiziminden üretir (Chrome gerekir).
import asyncio, os, sys
from playwright.async_api import async_playwright
from PIL import Image
K=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src=open(K+'/app/www/js/sahne.js').read()
def page(kind): return '''<body style="margin:0"><div id=o></div><script type=module>'''+src.replace('export ','')+f'''
const kind={kind!r}, big=hog('#C4472B'), sm=hog('#2A6FA8');
const pair=`<g transform="translate(6 330) scale(4.85)">${{big}}</g><g transform="translate(1018 330) scale(-4.85 4.85)">${{sm}}</g>`;
const apple=`<g transform="translate(512 762) scale(8.2)"><circle r="8" fill="#e2503a"/><circle cx="-2.6" cy="-2.6" r="2.2" fill="#fff" opacity=".45"/><path d="M0-7q1-4 5-4" stroke="#5a3a22" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M2-10q5-4 8 0q-4 3-8 0" fill="#6fb04a"/></g>`;
document.getElementById('o').innerHTML = kind==='icon' ? `<svg width="1024" height="1024" viewBox="0 0 1024 1024" style="display:block"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b6d85"/><stop offset="1" stop-color="#a9d8d0"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#g)"/><circle cx="512" cy="316" r="200" fill="#ffd166"/><path d="M0 742q512-120 1024 0v282H0z" fill="#2c7a61"/><path d="M0 846q512-90 1024 0v178H0z" fill="#236650"/><g>${{pair}}</g>${{apple}}</svg>` : `<svg width="960" height="960" viewBox="0 0 1024 1024" style="display:block"><circle cx="512" cy="440" r="176" fill="#ffd166"/>${{pair}}<g transform="translate(0 -26)">${{apple}}</g></svg>`;
</script>'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for k,n in (('icon',1024),('splash',960)):
            g=await b.new_page(viewport={'width':n,'height':n}); await g.set_content(page(k)); await g.wait_for_selector('svg'); await g.screenshot(path=f'{K}/app/resources/{k}.png',omit_background=(k=='splash'))
        await b.close()
asyncio.run(main())
X=K+'/app/ios/App/App/Assets.xcassets/'; Image.open(K+'/app/resources/icon.png').convert('RGB').save(X+'AppIcon.appiconset/AppIcon.png'); s=Image.open(K+'/app/resources/splash.png')
for k,n in ((1,320),(2,640),(3,960)): s.resize((n,n),Image.LANCZOS).save(X+f'Splash.imageset/splash@{k}x.png')
