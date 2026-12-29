# Ebeveyn senaryoları: iPhone boyutunda tarayıcı, gerçek eşitleme sunucusu, iki ayrı telefon.
import asyncio, sys, subprocess, json, os, re
from playwright.async_api import async_playwright
KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P,SP=8766,4320; AX=os.environ.get('AXE'); R=[]
def T(ad,ok,not_=''): R.append((ad,bool(ok),not_)); print(('GEÇTİ ' if ok else 'KALDI ')+ad+(' | '+str(not_) if not_ else ''))
async def main():
    web=subprocess.Popen([sys.executable,'-m','http.server',str(P),'-d',KOK+'/app/www'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    srv=subprocess.Popen(['node',KOK+'/server/sunucu.js'],env={**os.environ,'PORT':str(SP)},stdout=subprocess.DEVNULL)
    await asyncio.sleep(1.2); errs=[]
    try:
      async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        async def phone(lang='tr-TR',tz='Europe/Istanbul',w=390,h=844,now='2026-12-28T12:10:00',dark=False):
            c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,locale=lang,timezone_id=tz,has_touch=True,is_mobile=True,bypass_csp=True,color_scheme='dark' if dark else 'light',permissions=['clipboard-read','clipboard-write'])
            await c.add_init_script(f'window.PF_API="http://localhost:{SP}"'); g=await c.new_page(); g.on('pageerror',lambda e: errs.append(str(e))); g.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
            if now: await g.clock.install(time=__import__('datetime').datetime.fromisoformat(now+'+03:00' if tz=='Europe/Istanbul' else now+'+01:00')); 
            await g.goto(f'http://localhost:{P}/'); await g.wait_for_selector('#obn'); return g
        W=lambda g,ms=350: g.clock.run_for(ms)
        async def tap(g,s): await g.click(s); await W(g)
        async def paste(g,x):
            if not await g.query_selector('#ct'): await tap(g,'[data-a=cap]')
            await g.fill('#ct',x); await W(g,400)
        txt=lambda g,s='#view': g.inner_text(s)
        # 1. İlk değer
        A=await phone(); taps=0
        await A.focus('#obn'); await A.keyboard.type('Ayşe'); await A.keyboard.press('Enter'); await A.keyboard.type('Mert'); await A.keyboard.press('Enter'); await A.keyboard.type('Deniz'); await A.keyboard.press('Enter'); await W(A); T('Klavyedeki “ileri” kutudan kutuya geçer, çocuk eklenir',await A.locator('.kids .chip').count()==1); await tap(A,'button[type=submit]')
        await tap(A,'[data-a=cap]'); await paste(A,'Sayın velilerimiz, 7 Ocak Perşembe günü müze gezimiz var, otobüs 08.45’te kalkacak. Çocuklarımızın yanında su ve şapka getirmesini rica ederiz. Gezi ücreti 150 TL, 5 Ocak’a kadar lütfen.')
        n=await A.locator('.dr').count(); T('Okul mesajı tek seferde 1 plan ve 2 işe ayrılır',n==3,f'{n} kalem'); await tap(A,'[data-a=addall]')
        v=await txt(A); T('Eklenen plan hemen ana ekranda görünür','Müze gezimiz' in v and '08:45' in v); d=await A.evaluate('PF.db()'); ev=d['events'][0]; T('Tarih, saat ve çocuk doğru',ev['start']=='2027-01-07T08:45' and ev.get('child')==[d['children'][0]['id']],ev['start'])
        T('Üç kalemin de bir sorumlusu var',all(x.get('owner') for x in d['events']+d['tasks'])); own=[x['owner'] for x in d['events']+d['tasks']]; T('Yük iki ebeveyne dağıtılmış',len(set(own))==2)
        # 2. yanlışı düzeltmek
        await paste(A,'Yarın Ela’nın doğum günü 15:00'); await A.fill('.dr input[type=date]','2027-01-02'); await W(A); await tap(A,'[data-a=addall]'); T('Taslakta tarih değiştirilebilir',any(e['start']=='2027-01-02T15:00' for e in (await A.evaluate('PF.db()'))['events']))
        # 3. tekrar
        await paste(A,'Her salı ve perşembe 17:00-18:00 Deniz yüzme'); await tap(A,'[data-a=addall]'); await tap(A,'nav [data-k=week]'); await tap(A,'[data-a=mv][data-n="1"]'); v=await txt(A); T('Haftalık yüzme gelecek hafta da takvimde',v.count('Yüzme')==2,v.count('Yüzme'))
        await tap(A,'#d2027-01-05 ~ .row >> nth=0'); await tap(A,'[data-a=delrec]'); await tap(A,'[data-a=del1]'); v=await txt(A); T('Yalnızca o günkü ders silinir',v.count('Yüzme')==1); await tap(A,'[data-a=undo]'); T('Silme geri alınır',(await txt(A)).count('Yüzme')==2)
        # 4. iptal ve erteleme mesajı
        await paste(A,'Yarınki yüzme dersi iptal oldu'); m=await txt(A,'#cb'); T('İptal mesajı takvimdeki dersi bulur','Yüzme' in m and 'iptal mi oldu' in m); await tap(A,'[data-a=docancel]'); y=(await A.evaluate('PF.db()'))['events']; T('Yalnızca yarınki ders kalkar',any(e.get('skip')==['2026-12-29'] for e in y))
        await paste(A,'Müze gezisi 14 Ocak Perşembe gününe ertelendi'); await tap(A,'[data-a=domove]'); T('Erteleme mesajı planı yeni güne taşır, saati korur',any(e['start']=='2027-01-14T08:45' for e in (await A.evaluate('PF.db()'))['events']))
        # 5. sorular
        for q,w in [('Yüzme ne zaman?','17:00'),('Bu hafta ne var?','Bu hafta'),('Ne alacağız?','Liste boş')]:
            await paste(A,q); T(f'Soru: {q}',w in await txt(A,'#cb'),(await txt(A,'#cb')).split('\n')[0]); await tap(A,'.sh [data-a=shut]')
        # 6. alışveriş ve iş
        await paste(A,'süt, ekmek ve bez al'); await tap(A,'[data-a=addall]'); T('Alışveriş listesine üç kalem düşer',await A.locator('[data-a=delitem]').count()==3); await tap(A,'.ck >> nth=0'); await tap(A,'[data-a=clearshop]'); T('Alınan ürün temizlenir',await A.locator('[data-a=delitem]').count()==2)
        # 6b. yemek listesi
        await paste(A,'canım pilav istiyor'); m=await txt(A,'#cb'); T('“Canım pilav istiyor” bugünün yemeği olur','Bugün' in m and await A.input_value('.dr input')=='Pilav'); await A.fill('[data-ing="0"]','pirinç, tereyağı, ekmek, tuz'); await A.press('[data-ing="0"]','Enter'); await W(A,300); T('Listede olan malzeme ikinci kez eklenmez, tuz işaretsiz gelir','Ekmek: zaten listede' in await txt(A,'#cb') and await A.locator('.tk[aria-checked=true]').count()==2)
        await tap(A,'[data-a=addall]'); y=await A.evaluate('PF.db()'); T('Yemek listeye, malzemeler alışverişe gider',[z['title'] for z in y['meals']]==['Pilav'] and sorted(i['title'] for i in y['items'] if not i.get('done'))==['Bez','Ekmek','Pirinç','Tereyağı'])
        await paste(A,'Pirinci ve tereyağını aldım'); await tap(A,'[data-a=addall]'); y=await A.evaluate('PF.db()'); T('“Aldım” yazınca ürünler işaretlenir, iş eklenmez',sorted(i['title'] for i in y['items'] if i.get('done'))==['Pirinç','Tereyağı'] and not any('ald' in k['title'] for k in y['tasks']))
        await paste(A,'Perşembe tavuk, pilav yapalım'); await tap(A,'[data-a=addall]') if await A.locator('.tk').count() else T('Pilavın malzemesi hatırlanır',False); y=await A.evaluate('PF.db()'); T('Hatırlanan malzeme yeniden sorulmadan alışverişe girer',any(z['date']=='2026-12-31' for z in y['meals']) and 'Pirinç' in [i['title'] for i in y['items'] if not i.get('done')])
        await paste(A,'Bu akşam ne yiyoruz?'); T('Soru: Bu akşam ne yiyoruz?','Pilav' in await txt(A,'#cb')); await tap(A,'.sh [data-a=shut]')
        await tap(A,'nav [data-k=tasks]'); await tap(A,'[data-a=seg][data-k=meal]'); await tap(A,'[data-a=addmeal] >> nth=1'); await A.fill('#ft','Makarna'); await A.fill('#fi','domates sosu'); await tap(A,'[data-a=saverec]'); y=await A.evaluate('PF.db()'); T('Yemek elle eklenir; kutuda kalan malzeme kaybolmaz',any(z['title']=='Makarna' for z in y['meals']) and any(i['title']=='Domates sosu' for i in y['items'])); await tap(A,'.md [data-a=open]:has-text("Makarna")'); await tap(A,'[data-a=delrec]'); T('Yemek silinir',not any(z['title']=='Makarna' for z in (await A.evaluate('PF.db()'))['meals'])); await tap(A,'.sh [data-a=shut]') if await A.locator('.sh').count() else None
        await tap(A,'nav [data-k=tasks]'); await tap(A,'[data-a=seg][data-k=todo]'); c0=len([k for k in (await A.evaluate('PF.db()'))['tasks'] if not k.get('done')]); await tap(A,'.ck >> nth=0'); await tap(A,'[data-a=undo]'); c1=len([k for k in (await A.evaluate('PF.db()'))['tasks'] if not k.get('done')]); T('Yanlışlıkla bitirilen iş geri alınır',c0==c1)
        # 7. kapat aç
        await W(A,400); await A.reload(); await A.wait_for_selector('nav'); T('Kapatıp açınca her şey yerinde',len((await A.evaluate('PF.db()'))['events'])==3)
        # 8. eşle paylaşma
        await tap(A,'nav [data-k=family]'); await tap(A,'[data-a=invite]'); await A.wait_for_selector('.code',timeout=15000); code=await txt(A,'.code'); await tap(A,'[data-a=sharecode]')
        M=await phone(lang='tr-TR'); await tap(M,'[data-a=joinsheet]'); await M.fill('#jc','ABCD-EFGH'); await tap(M,'[data-a=join]'); T('Eksik kod anlaşılır biçimde söylenir','12 karakter' in await txt(M,'#sheet'))
        await M.fill('#jc','2345-6789-ABCD'); await M.click('[data-a=join]'); await M.wait_for_selector('.sh .bad:has-text("bulunamadı")',timeout=15000); T('Yanlış kod ne yapılacağını söyler','yeni kod iste' in await txt(M,'#sheet'))
        await M.fill('#jc',f'Ailemizin planları… Kod: {code} (48 saat)'); await M.click('[data-a=join]'); await M.wait_for_selector('[data-a=iam]',timeout=15000); await tap(M,'[data-a=iam]:has-text("Mert")'); dm=await M.evaluate('PF.db()'); T('Eş kayıt olmadan katılır, aynı planları görür',len(dm['events'])==3 and len(dm['members'])==2 and 'Müze' in await txt(M) or 'Pazartesi' in await txt(M),f"{len(dm['events'])} plan"); T('Katılan kişi Mert olarak tanınır',any(m['id']==dm['me'] and m['name']=='Mert' for m in dm['members']))
        async def sync(*gs):
            for g in gs: await g.evaluate('PF.S.sync()'); await asyncio.sleep(.25); await W(g,100)
        ya=await A.evaluate('PF.db()'); T('Eş yemek listesini ve hatırlanan malzemeleri de görür',len(dm['meals'])==len(ya['meals'])>1 and [z['items'] for z in dm['dishes']]==[z['items'] for z in ya['dishes']])
        await paste(M,'Cuma 18:00 veli toplantısı'); await tap(M,'[data-a=addall]'); await sync(M,A); T('Eş katılınca davet ekranı kapanıp haber verir',await A.locator('.sh').count()==0 and 'Eşin katıldı' in await txt(A,'#toast')); T('Eşin eklediği plan diğer telefonda',any('Veli' in e['title'] for e in (await A.evaluate('PF.db()'))['events']))
        await M.context.set_offline(True); await paste(M,'Yarın çöp poşeti almayı unutma'); await tap(M,'[data-a=addall]'); await sync(M); n1=len((await M.evaluate('PF.db()'))['tasks']); await M.context.set_offline(False); await sync(M,A); T('İnternetsiz eklenen iş, bağlantı gelince karşıya geçer',len((await A.evaluate('PF.db()'))['tasks'])==n1,f'{n1} iş')
        # 9. denge
        for i in range(4): await A.evaluate(f"PF.D.put({{id:'t_yuk{i}x',k:'task',title:'İş {i}',due:'2026-12-30',owner:PF.D.getMe()}})")
        await tap(A,'nav [data-k=today]'); T('Yük bir taraftaysa söylenir','Ayşe tarafında' in await txt(A)); await tap(A,'[data-a=balance]'); await tap(A,'[data-a=give] >> nth=0'); await tap(A,'.sh [data-a=shut]'); await sync(A,M); T('Devredilen iş eşin telefonunda onun üstünde',any(t['id'].startswith('t_yuk') and t['owner']==dm['me'] for t in (await M.evaluate('PF.db()'))['tasks']))
        # 10. takvim dosyası
        x=await A.evaluate("import('./js/ics.js').then(m=>m.toIcs(PF.db().events,'x'))"); T('Takvim .ics olarak dışa aktarılır',x.count('BEGIN:VEVENT')==len((await A.evaluate('PF.db()'))['events']))
        # 11. zararlı metin
        await paste(A,'<img src=x onerror="window.KOTU=1"> yarın 10:00'); await tap(A,'[data-a=addall]'); await tap(A,'nav [data-k=week]'); T('Mesajdaki kod parçası çalışmaz',not await A.evaluate('window.KOTU'))
        # 12. bildirim planı
        nx=await A.evaluate("import('./js/bildirim.js').then(m=>m.plan(PF.db(),PF.D.set,'2026-12-28T12:10'))"); T('Yarın için akşam özeti hazır',any(z['at']=='2026-12-28T20:00' for z in nx),nx[0]['title'] if nx else '')
        # 13. telefonu ayır, her şeyi sil
        await tap(A,'nav [data-k=family]'); await tap(A,'[data-a=wipe]'); await A.click('[data-a=wipe2]'); await A.wait_for_selector('#obn',timeout=8000); await sync(M); T('Hesap ve veriler uygulamadan silinir; eşin telefonu anlaşılır uyarı alır',(await M.evaluate('PF.S.state.err'))=='e_out')
        # 14. tek ebeveyn
        S=await phone(); await S.fill('#obn','Can'); await tap(S,'button[type=submit]'); await paste(S,'yarın 9’da diş hekimi'); T('Tek ebeveyne “kim” sorusu sorulmaz',await S.locator('.whos').count()==0); await tap(S,'[data-a=addall]'); await S.screenshot(path='/tmp/tek.png')
        await paste(S,'Yarın bale yok, hoca hasta'); m=await txt(S,'#cb'); T('Takvimde olmayan bir “yok” haberi kaybolmaz, taslak olur',await S.locator('.dr').count()==1 and 'yok' in await S.input_value('.dr input') and 'iptal' not in m,m[:60].replace(chr(10),' ')); await tap(S,'.sh [data-a=shut]')
        await S.evaluate("PF.D.put({id:'e_bale',k:'event',title:'Bale',concept:'dance',start:'2026-12-29T16:00',owner:null})"); await paste(S,'Yarın bale yok, hoca hasta'); T('Takvimde varsa kaldırmayı önerir','iptal mi oldu' in await txt(S,'#cb')); await tap(S,'.sh [data-a=shut]')
        await paste(S,'Geçen cumaki gezi fotoğraflarını gruba yükledim'); T('Olmuş bitmiş bir şey plan sanılmaz',await S.locator('.dr').count()==0); await tap(S,'.sh [data-a=shut]')
        await paste(S,'Her salı 5 Ocak’a kadar mayoyu hazırla'); T('Tekrarın son günü ekranda yazar','→ 5 Oca' in await txt(S,'#cb'),(await txt(S,'.dr .chips')).replace(chr(10),' ')[:90]); await tap(S,'[data-a=addall]'); await tap(S,'nav [data-k=tasks]')
        k=lambda: S.evaluate("PF.db().tasks.find(k=>/mayo/i.test(k.title))"); c=".row:has-text('ayoyu') .ck"; await tap(S,c); k1=await k(); await tap(S,c); k2=await k(); T('Tekrarlı iş son gününden sonra biter',k1.get('due')=='2027-01-05' and not k1.get('done') and bool(k2.get('done')),f"{k1.get('due')} → {k2.get('done')}")
        # 15. diller, küçük ekran, büyük yazı, gece, erişilebilirlik
        bad=[]; ax=[]
        for lang,tz,w,dark,fs,msg,ye,mz in [('tr-TR','Europe/Istanbul',320,False,16,'Perşembe 10:00 veli toplantısı. Yanlarında su getirsinler.','canım zeytinyağlı taze fasulye istiyor','taze fasulye, domates, soğan, tuz'),('es-ES','Europe/Madrid',390,True,16,'El jueves a las 10:00 reunión de padres. Traed agua.','Me apetece tortilla de patatas','patatas, huevos, cebolla, sal'),('en-GB','Europe/London',320,True,21,'Parents evening Thursday 10:00. Please bring water.','I fancy spaghetti bolognese tonight','spaghetti, minced beef, chopped tomatoes, salt')]:
            g=await phone(lang,tz,w,700,dark=dark); await g.add_style_tag(content=f'html{{font-size:{fs}px!important}}'); 
            async def chk(ad):
                o=await g.evaluate('''()=>{const W=innerWidth,r=[];if(document.documentElement.scrollWidth>W+1)r.push('sayfa '+document.documentElement.scrollWidth);for(const e of document.querySelectorAll('button,label,h1,h2,input,select')){const b=e.getBoundingClientRect();if(!b.width||e.closest('.tools,.fil,.scene')||getComputedStyle(e).opacity=='0')continue;if(b.right>W+1||b.left<-1)r.push((e.innerText||e.id).slice(0,20)+' '+Math.round(b.left)+'-'+Math.round(b.right));if(e.tagName=='BUTTON'&&(b.height<40||b.width<36))r.push('küçük '+(e.innerText||e.dataset.a).slice(0,20)+' '+Math.round(b.width)+'x'+Math.round(b.height))}return r}''')
                if o: bad.append((lang,ad,o[:3]))
                if AX:
                    await g.evaluate("document.querySelectorAll('.veil,.sh,#toast div').forEach(e=>e.style.animation='none')"); await g.evaluate(open(AX).read()); r=await g.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa']}).then(r=>r.violations.map(v=>[v.id,v.nodes.length,v.nodes[0].html.slice(0,90),v.nodes[0].failureSummary.split('\\n')[1]]))")
                    if r: ax.append((lang,ad,r))
            await chk('karşılama'); await g.fill('#obn','Alejandra'); await g.fill('#obp','Maximiliano'); await g.fill('#obk','Deniz'); await tap(g,'[data-a=obkid]'); await tap(g,'button[type=submit]'); await paste(g,msg); T(f'{lang}: mesaj 1 plan 1 iş verir',await g.locator('.dr').count()==2,await g.locator('.dr').count()); await chk('yakalama'); await tap(g,'[data-a=addall]'); await chk('bugün')
            await g.screenshot(path=f'/tmp/dil-{lang}.png')
            for k in ['week','tasks','family']: await tap(g,f'nav [data-k={k}]'); await chk(k)
            await tap(g,'nav [data-k=today]'); await paste(g,ye); await g.fill('[data-ing="0"]',mz); await g.press('[data-ing="0"]','Enter'); await W(g,300); T(f'{lang}: yemek isteği ve malzemeleri okunur',await g.locator('.tk').count()==4 and await g.locator('.tk[aria-checked=true]').count()==3); await chk('yemek taslağı'); await tap(g,'[data-a=addall]'); await chk('yemek listesi'); await g.screenshot(path=f'/tmp/yemek-{lang}.png'); await tap(g,'.md [data-a=open] >> nth=0'); await chk('yemek formu'); await g.screenshot(path=f'/tmp/yemekform-{lang}.png'); await tap(g,'.sh [data-a=shut]')
            await tap(g,'nav [data-k=week]'); await tap(g,'[data-k=month]'); await chk('ay'); await tap(g,'[data-k=week][data-a=cal]'); await tap(g,'#view .row >> nth=0'); await chk('düzenleme'); await g.screenshot(path=f'/tmp/duz-{lang}.png')
        T('Üç dilde, 320 px ekranda ve büyük yazıda taşma ya da küçük düğme yok',not bad,json.dumps(bad[:4],ensure_ascii=False)); 
        if AX: T('Erişilebilirlik denetimi (WCAG 2.1 AA) temiz',not ax,json.dumps(ax[:5],ensure_ascii=False)[:1500])
        T('Hiç yazılım hatası oluşmadı',not errs,errs[:3]); await b.close()
    finally: web.kill(); srv.kill()
    ok=sum(r[1] for r in R); print(f'\n{ok}/{len(R)} geçti'); sys.exit(ok!=len(R))
asyncio.run(main())
