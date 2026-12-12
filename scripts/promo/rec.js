// Nimmt die Pawdo-App offscreen auf: Rohvideo (mit Alpha) + Standbilder + Zeitmarken für Untertitel
const { app, BrowserWindow, ipcMain } = require('electron');
ipcMain.handle('panel:open', () => {}); ipcMain.handle('panel:close', () => {}); ipcMain.handle('sound:get', () => false);
const path = require('path'); const fs = require('fs'); const { spawn } = require('child_process');
const [root, out, ffmpeg] = process.argv.slice(-3);
const Z = 1.8, W = 336, H = 546, FPS = 30;
app.commandLine.appendSwitch('force-device-scale-factor', '1');
process.on('unhandledRejection',e=>{console.log('ERR',e);app.exit(1)});
app.whenReady().then(async () => { console.log('ready');
  const w = new BrowserWindow({ width: Math.round(W * Z), height: Math.round(H * Z), show: false, frame: false, transparent: true,
    webPreferences: { offscreen: true, backgroundThrottling: false, zoomFactor: Z, contextIsolation: false, preload: path.join(__dirname, 'pre.js') } });
  w.webContents.setFrameRate(FPS);
  let last = null;
  w.webContents.on('paint', (e, dirty, img) => { last = img; });
  await w.loadFile(path.join(root, 'src', 'index.html'));
  // Zoom so einstellen, dass die Seite genau 336 CSS-Pixel breit ist (wie das echte Fenster)
  for (let i = 0; i < 3; i++) {
    const vw = await w.webContents.executeJavaScript('innerWidth');
    if (Math.abs(vw - W) < 1) break;
    w.webContents.setZoomFactor(w.webContents.getZoomFactor() * vw / W);
    await new Promise((r) => setTimeout(r, 300));
  }
  await w.webContents.insertCSS(`
    html,body,*{cursor:none!important}
    #fakeCursor{position:fixed;left:0;top:0;width:32px;height:32px;z-index:999;pointer-events:none;transition:transform .55s cubic-bezier(.45,.05,.3,1)}
    #fakeCursor.press{scale:.85}`);
  const js = (c) => w.webContents.executeJavaScript(c);
  await js(`window.cur=document.createElement('img');cur.id='fakeCursor';cur.src='../assets/cursor-paw@2x.png';document.body.appendChild(cur);
    cur.style.transform='translate(250px,600px)';
    window.ctr=(sel,dx=0,dy=0)=>{const el=typeof sel==='string'?document.querySelector(sel):sel;const r=el.getBoundingClientRect();return [r.left+r.width/2+dx,r.top+r.height/2+dy]};
    window.moveTo=(sel,dx,dy)=>{const [x,y]=ctr(sel,dx,dy);cur.style.transform='translate('+(x-2)+'px,'+(y-2)+'px)';
      const pet=document.getElementById('pet').getBoundingClientRect();const isPet=x>pet.left&&x<pet.right&&y>pet.top&&y<pet.bottom;
      cur.src=isPet?'../assets/cursor-pet@2x.png':'../assets/cursor-paw@2x.png'};
    window.tapAnim=()=>{cur.classList.add('press');setTimeout(()=>cur.classList.remove('press'),140)};
    1`);

  // Rohvideo mit Alpha
  const raw = path.join(out, 'raw.mkv');
  const ff = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', `${Math.round(W * Z)}x${Math.round(H * Z)}`, '-r', String(FPS), '-i', '-', '-c:v', 'ffv1', '-pix_fmt', 'bgra', raw]);
  let rec = false, frames = 0, t0 = 0;
  const marks = [];
  const timer = setInterval(() => {
    if (!rec || !last) return;
    const sz = last.getSize();
    if (sz.width !== Math.round(W * Z) || sz.height !== Math.round(H * Z)) return;
    const buf = last.toBitmap(), want = Math.floor((Date.now() - t0) / 1000 * FPS);
    while (frames < want) { ff.stdin.write(buf); frames++; } // Zeit-genau: fehlende Frames auffüllen
  }, 1000 / FPS);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shot = async (name) => { console.log('shot',name); await wait(80); fs.writeFileSync(path.join(out, `shot-${name}.png`), last.toPNG()); };
  const caption = (text) => marks.push({ t: frames / FPS, text });
  const move = async (sel, dx = 0, dy = 0, ms = 650) => { await js(`moveTo(${JSON.stringify(sel)},${dx},${dy});1`); await wait(ms); };
  const click = async (sel, dx, dy) => { await move(sel, dx, dy); await js(`tapAnim();1`); await wait(120); await js(`document.querySelector(${JSON.stringify(sel)}).click();1`); };

  console.log('loaded'); await wait(800);
  // ---- Szene: zu ----
  t0 = Date.now(); rec = true;
  caption('Wohnt unten rechts über der Taskleiste');
  await wait(1400); await shot('01-zu');
  await move('#tab', 0, 0, 800);
  caption('Ein Klick – die Woche fährt aus');
  await click('#tab'); await wait(1500); await shot('02-woche');
  await move('.day.today .todo .text', 20, 0, 900); await wait(900);
  // ---- Todo hinzufügen ----
  caption('Neues Todo, auf Wunsch jede Woche');
  await click('.day.today .add'); await wait(400);
  const word = 'Geschenke einpacken';
  for (let i = 1; i <= word.length; i++) { await js(`(()=>{const i=document.querySelector('.input');i.value=${JSON.stringify(word)}.slice(0,${i});i.dispatchEvent(new Event('input'))})()`); await wait(70); }
  await move('.repeat-toggle'); await js(`tapAnim();document.querySelector('.repeat-toggle').click();1`); await wait(500);
  await shot('03-neu'); await wait(200);
  await move('.save'); await js(`tapAnim();1`); await wait(100); await js(`document.querySelector('.save').click();1`); await wait(300);
  await js(`adding=null;render();1`); await wait(900);
  // ---- abhaken ----
  caption('Abhaken mit kleinem Bläschen-Plopp');
  const rowSel = (txt) => `[...document.querySelectorAll('.todo')].find(r=>r.textContent.includes(${JSON.stringify(txt)}))`;
  await js(`window.byTxt=(t)=>[...document.querySelectorAll('.todo')].find(r=>r.textContent.includes(t));1`);
  const clickIn = async (txt, sub) => {
    await js(`window._t=byTxt(${JSON.stringify(txt)}).querySelector(${JSON.stringify(sub)});moveTo(_t);1`); await wait(650);
    await js(`tapAnim();1`); await wait(120); await js(`_t.click();1`);
  };
  await clickIn('Mama anrufen', '.check'); await wait(260); await shot('04-abhaken'); await wait(1000);
  // ---- löschen ----
  caption('Löschen: 3 Sekunden Countdown, dann zerbröselt es');
  await js(`byTxt('Wäsche waschen').dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));1`);
  await clickIn('Wäsche waschen', '.del'); await wait(1400); await shot('05-countdown');
  await js(`cur.style.transform='translate(250px,330px)';1`);
  await wait(1700); await wait(180); await shot('06-zerbroeseln'); await wait(1400);
  // ---- streicheln ----
  caption('Katze streicheln: Herz und Miau');
  await move('#pet', 4, 6, 900); await js(`tapAnim();document.getElementById('pet').click();1`); await wait(280); await shot('07-streicheln');
  await wait(400); await js(`tapAnim();document.getElementById('pet').click();1`); await wait(1400);
  // ---- Wochen blättern ----
  caption('Wochen vor- und zurückblättern');
  await click('#next'); await wait(1300); await shot('08-naechste-woche');
  await move('#title', 0, 0, 700); await js(`tapAnim();1`); await wait(120); await js(`$('title-wrap').click();1`); await wait(1300);
  // ---- einfahren ----
  caption('Und wieder einfahren');
  await click('#tab'); await wait(1600);
  rec = false; clearInterval(timer); ff.stdin.end();
  await new Promise((r) => ff.on('close', r));

  // ---- weitere Standbilder ohne Video ----
  const still = async (name, code, ms = 500) => { await js(code + ';1'); await wait(ms); await shot(name); };
  await js(`openPanel();cur.style.display='none';1`); await wait(900);
  await still('09-bearbeiten', `byTxt('Steuererklärung').querySelector('.text').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))`);
  await still('10-verschieben', `document.activeElement.blur();render();const r=byTxt('Yoga');r.classList.add('dragging');byTxt('Steuererklärung').classList.add('drop-before');[...document.querySelectorAll('.day')][1].classList.add('drop')`);
  await still('11-alles-erledigt', `render();todos.forEach(t=>{if(t.date==='2026-12-09')t.done=true});series.forEach(x=>x.done.push('2026-12-09'));save();waveUntil=0;render()`, 700);
  fs.writeFileSync(path.join(out, 'marks.json'), JSON.stringify({ frames, fps: FPS, marks }, null, 1));
  console.log('frames', frames, 'secs', (frames / FPS).toFixed(1), 'wall', ((Date.now() - t0) / 1000).toFixed(1));
  app.quit();
});
