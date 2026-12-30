// node test-provenienza-webinar.cjs con Playwright disponibile e Chromium installato.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const base = 'https://webinar.test';
const prima = '392015b010249d9a03c7d1f6b77c52dc1e57da84';
const casi = {
  ricerca: {google:'google.it www.google.com google.co.uk com.google.android.googlequicksearchbox',
    bing:'bing.com', duckduckgo:'duckduckgo.com', yahoo:'search.yahoo.com',
    ecosia:'ecosia.org', qwant:'qwant.com', brave:'search.brave.com'},
  ai: {chatgpt:'chatgpt.com chat.openai.com', perplexity:'perplexity.ai', gemini:'gemini.google.com',
    copilot:'copilot.microsoft.com', claude:'claude.ai'},
  social: {instagram:'instagram.com com.instagram.android', facebook:'facebook.com fb.me com.facebook.katana',
    tiktok:'tiktok.com', youtube:'youtube.com youtu.be', whatsapp:'whatsapp.com wa.me', x:'x.com twitter.com t.co'}
};

async function prova(browser) {
  const c = await browser.newContext({offline:true, serviceWorkers:'block', reducedMotion:'reduce'});
  let originale = false;
  const vecchi = new Map();
  await c.route('**/*', route => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.origin !== base || req.method() !== 'GET') return route.abort();
    const file = u.pathname === '/' ? 'index.html' :
      u.pathname.slice(1) + (/^\/workshop[^.]*$/.test(u.pathname) ? '.html' : '');
    if (!/^[\w./-]+$/.test(file) || file.includes('..') || file.endsWith('.mp4') ||
        !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
    if (originale && file.endsWith('.html')) {
      if (!vecchi.has(file)) vecchi.set(file, execFileSync('git',['show',prima+':'+file]));
      return route.fulfill({body:vecchi.get(file), contentType:'text/html; charset=utf-8'});
    }
    return route.fulfill({path:file});
  });
  await c.addInitScript(() => {
    window.fetch = () => new Promise(()=>{});
    navigator.sendBeacon = () => false;
    XMLHttpRequest.prototype.send = () => {};
    HTMLFormElement.prototype.submit = () => {};
    document.addEventListener('submit',e=>e.preventDefault(),true);
    Date.now = () => Date.parse('2026-12-30T12:00Z');
    Math.random = () => 0.25;
  });
  const p = await c.newPage();
  const google = 'https://www.google.it/';
  async function apri(path, ref = google) {
    await p.goto(base+path,{referer:ref,waitUntil:'load'});
    await p.waitForSelector('#utm_source',{state:'attached'});
  }
  async function campi(path) {
    await apri(path);
    return p.evaluate(() => {
      let payload;
      window.DCWorkshopExperiment = {submit(x){payload=x;return new Promise(()=>{});}};
      fieldName.value='PROVA';
      fieldEmail.value='prova@webinar.invalid';
      fieldPhone.value='000123456789';
      fieldPrivacy.checked=true;
      submitForm({preventDefault(){}});
      if (!payload) throw Error('Campi non ricevuti');
      return payload;
    });
  }
  const varianti = fs.readdirSync('.').filter(f => /^workshop.*\.html$/.test(f));
  for (const path of ['/','/?pagina=principale', ...varianti.map(f => '/'+f)]) {
    const dati = await campi(path);
    assert.deepEqual([dati.custom_70,dati.custom_71],['ricerca','google'],path);
  }
  for (const [fonte, canali] of Object.entries(casi)) {
    for (const [mezzo, domini] of Object.entries(canali)) {
      for (const dominio of domini.split(' ')) {
        const schema = dominio.startsWith('com.') ? 'android-app://' : 'https://';
        await verifica(schema+dominio+'/?q=abc',fonte,mezzo);
      }
    }
  }
  async function verifica(ref, fonte='', mezzo='') {
    await p.evaluate(ref => {
      Object.defineProperty(document,'referrer',{value:ref,configurable:true});
      // Ricalcola sulla stessa pagina senza alcun accesso al sito di origine.
    },ref);
    const valori = await p.evaluate(()=>{
      const q = new URLSearchParams();
      window.provenienzaWebinar(q);
      return [q.get('utm_source') || '', q.get('utm_medium') || ''];
    });
    assert.deepEqual(valori,[fonte,mezzo],ref);
  }
  await verifica('https://l.facebook.com/','social','facebook');
  for (const d of ['notgoogle.com','mail.google.com','www.www.google.it','notx.com','x.com.test','webinar.test','unknown.invalid','']) {
    await verifica(d && 'https://'+d);
  }
  for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','gclid','gbraid','wbraid','fbclid']) {
    for (const value of ['abc','']) {
      assert.equal(await p.evaluate(query=>{
        const q = new URLSearchParams(query);
        Object.defineProperty(document,'referrer',{value:'https://www.google.it/'});
        window.provenienzaWebinar(q);
        return q.toString();
      },key+'='+value),key+'='+value);
    }
  }
  console.log('Tabella ed esclusioni OK');
  for (const path of ['/','/workshop-ott-g','/?pagina=principale']) {
    for (const q of ['utm_source=abc&utm_medium=def&utm_campaign=ghi&utm_content=jkl','gclid=abc','fbclid=abc']) {
      const url = path+(path.includes('?')?'&':'?')+q;
      originale = true;
      const attesi = await campi(url);
      originale = false;
      assert.deepEqual(await campi(url),attesi,url);
    }
  }
  console.log('9 confronti dei campi OK');
  if (process.env.FOTO_R162) {
    for (const [width,height] of [[1440,900],[390,844]]) {
      await p.setViewportSize({width,height});
      for (const v of ['b','g']) {
        await apri('/workshop-ott-'+v);
        await p.waitForTimeout(800);
        const nome = process.env.FOTO_R162+'/r162-'+v+'-'+width+'-';
        const foto = await p.screenshot({path:nome+'dopo.png',fullPage:true,animations:'disabled'});
        assert(foto.equals(fs.readFileSync(nome+'prima.png')),nome);
        console.log(v,width,'identica');
      }
    }
  }
}
(async()=>{
  const browser = await chromium.launch({args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
  try { await prova(browser); } finally { await browser.close(); }
})();
