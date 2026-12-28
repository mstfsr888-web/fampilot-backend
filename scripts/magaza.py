# App Store görselleri: uygulamanın kendi ekranlarından, üç dilde, 1320×2868 (6,9 inç iPhone).
import asyncio, os, subprocess, sys, json, base64, datetime
from playwright.async_api import async_playwright
K=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P=8770
D={'tr':dict(loc='tr-TR',ad=['Ayşe','Mert'],kid=['Deniz','Ela'],h=['Okul mesajını yapıştır, plan olsun','Yük kimde, bir bakışta gör','İki telefonda aynı plan','İptali ve ertelemeyi de anlar','Sor, takvimden yanıtlasın','Kayıt yok, reklam yok, mesajın telefonunda kalır'],
 m=['Her salı ve perşembe 17:00-18:00 Deniz yüzme','Yarın 16:30 Ela diş hekimi','Hafta içi her gün 08:15 okula bırak','Bugün 19:30 veli toplantısı','Cumaya kadar kütüphane kitabını iade et','Servis ücretini öde','Cumartesi 14:00 Efe’nin doğum günü'],shop='süt, ekmek, yumurta ve bez al',iptal='Merhaba, yarınki yüzme dersi iptal oldu, haftaya görüşürüz.',soru='Bu hafta ne var?',msg='Sayın velilerimiz, 7 Ocak Perşembe günü müze gezimiz var, otobüs 08.45’te kalkacak. Çocuklarımızın yanında su ve şapka getirmesini rica ederiz. Gezi ücreti 150 TL, 5 Ocak’a kadar lütfen.'),
 'es':dict(loc='es-ES',ad=['Lucía','Pablo'],kid=['Mateo','Vega'],h=['Pega el mensaje del cole y listo','Quién lleva la carga, de un vistazo','El mismo plan en dos móviles','También entiende cancelaciones','Pregunta y te responde','Sin registro, sin anuncios: tu mensaje no sale del móvil'],
 m=['Todos los martes y jueves natación de Mateo de 17:00 a 18:00','Mañana a las 16:30 Vega tiene dentista','De lunes a viernes a las 8:45 llevar al cole','Hoy a las 19:30 reunión de padres','Devolver el libro de la biblioteca antes del viernes','Pagar el comedor','El sábado a las 14:00 cumpleaños de Hugo'],shop='compra leche, pan, huevos y pañales',iptal='Hola, se cancela la clase de natación de mañana.',soru='¿Qué hay esta semana?',msg='Queridas familias: el jueves 7 de enero vamos de excursión al museo, el autobús sale a las 8:45. Traed agua y gorra. Hay que pagar 12 € antes del 5 de enero.'),
 'en':dict(loc='en-GB',ad=['Emma','James'],kid=['Noah','Mia'],h=['Paste the school message, get the plan','See who’s carrying the load','The same plan on both phones','It gets cancellations too','Ask, and it answers','No sign-up, no ads: your message stays on your phone'],
 m=['Noah has swimming every Tuesday and Thursday 5pm-6pm','Mia dentist tomorrow at 4:30pm','School drop-off every weekday at 8:45','Parents’ evening today at 7:30pm','Return the library book by Friday','Pay the lunch money','Oliver’s birthday party Saturday 2pm'],shop='buy milk, bread, eggs and nappies',iptal='Hi, tomorrow’s swimming lesson is cancelled, see you next week.',soru='What’s on this week?',msg='Dear parents, our museum trip is on Thursday 7 January, the coach leaves at 8:45am. Please bring water and a hat. Please pay the £12 by 5 January.')}
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server',str(P),'-d',K+'/app/www'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); await asyncio.sleep(.6)
    font=base64.b64encode(open(K+'/app/www/lib/gs-latin.woff2','rb').read()).decode(); font2=base64.b64encode(open(K+'/app/www/lib/gs-ext.woff2','rb').read()).decode()
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for L,d in D.items():
            out=f'{K}/store/{L}'; os.makedirs(out,exist_ok=True)
            c=await b.new_context(viewport={'width':440,'height':956},device_scale_factor=3,locale=d['loc'],timezone_id='Europe/Madrid',has_touch=True,is_mobile=True,reduced_motion='reduce',bypass_csp=True); g=await c.new_page(); await g.clock.install(time=datetime.datetime.fromisoformat('2026-12-28T10:20:00+01:00'))
            await g.goto(f'http://localhost:{P}/'); await g.add_style_tag(content=':root{--safe-t:34px!important;--safe-b:14px!important}#toast{display:none}'); W=lambda n=400: g.clock.run_for(n)
            await g.fill('#obn',d['ad'][0]); await g.fill('#obp',d['ad'][1])
            for k in d['kid']: await g.fill('#obk',k); await g.click('[data-a=obkid]')
            await g.click('button[type=submit]'); await W(); S={}
            async def cap(t,add=True):
                await g.evaluate('PF.capture(%s)'%json.dumps(t)); await W(200)
                if add: await g.click('[data-a=addall]'); await W(700)
            async def shot(n): S[n]=base64.b64encode(await g.screenshot()).decode()
            await cap(d['msg'],False); await shot(0); await g.click('.sh [data-a=shut]')
            for t in d['m']: await cap(t)
            await g.evaluate("(()=>{const d=PF.db(),[a,m]=d.members;const own=['m','a','a','m'];PF.D.put(...d.tasks.map(t=>({...t,owner:a.id})),...d.events.map(e=>({...e,owner:e.recur&&e.recur.d.length>2?a.id:e.recur?m.id:/19:30/.test(e.start)?m.id:a.id})))})()")
            await g.click('nav [data-k=today]'); await W(1500); await shot(1)
            await g.click('nav [data-k=week]'); await W(); await shot(2)
            await cap(d['iptal'],False); await shot(3); await g.click('.sh [data-a=shut]')
            await cap(d['soru'],False); await shot(4); await g.click('.sh [data-a=shut]')
            await cap(d['msg']); await cap(d['shop']); await g.click('[data-a=seg][data-k=todo]'); await W(); await shot(5)
            for i,h in enumerate(d['h']):
                bg=[('#1b6d85','#a9d8d0'),('#0b3146','#1f6b7a'),('#236650','#8cc7a5'),('#7a3b2c','#f0a187'),('#1b4a66','#8ec9c6'),('#0b3146','#24708a')][i]
                q=await b.new_page(viewport={'width':1320,'height':2868}); await q.set_content(f'''<style>@font-face{{font-family:G;src:url(data:font/woff2;base64,{font2});unicode-range:U+0100-02BA,U+1E00-1E9F}}@font-face{{font-family:G;src:url(data:font/woff2;base64,{font});unicode-range:U+0000-00FF,U+0131,U+2000-206F}}body{{margin:0;height:2868px;overflow:hidden;background:linear-gradient({bg[0]},{bg[1]});display:flex;flex-direction:column;align-items:center}}h1{{font:700 122px/1.06 G;color:#fdf1d8;text-align:center;margin:0;height:560px;padding:60px 80px 0;display:grid;place-items:center;text-wrap:balance;box-sizing:border-box}}img{{width:1090px;border-radius:92px;border:16px solid #06202e;margin-top:46px;box-shadow:0 40px 90px #04121b66}}</style><h1>{h}</h1><img src="data:image/png;base64,{S[i]}">'''); await q.evaluate('document.fonts.ready'); await q.wait_for_timeout(150); await q.screenshot(path=f'{out}/{i+1}.jpg',type='jpeg',quality=90); await q.close()
            await c.close()
        await b.close()
    srv.kill()
asyncio.run(main())
