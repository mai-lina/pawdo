// Pawdo – Wochenliste Mo–So.
// Aktuelle Woche: heute bis Sonntag. Offene Todos vergangener Tage rutschen auf heute
// (mit kleinem „seit Mi“), erledigte bleiben an ihrem Tag (sichtbar beim Zurückblättern).
// Wiederkehrende Todos gelten jede Woche am selben Wochentag.
const KEY = 'todo-katze', KEY_SERIES = 'todo-katze-series', KEY_CARRY = 'todo-katze-carry';
const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const DELETE_MS = 3000;
const MEOWS = ['pixabay']; // weitere Dateien assets/sounds/meow-<name>.ogg hier eintragen
const MEOW = 'pixabay'; // einer aus MEOWS oder 'zufall'
const ICON = {
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  repeat: '<svg viewBox="0 0 24 24"><path d="M17 3l3 3-3 3"/><path d="M4 12V10a4 4 0 0 1 4-4h12"/><path d="M7 21l-3-3 3-3"/><path d="M20 12v2a4 4 0 0 1-4 4H4"/></svg>',
};

// todos:  {id, date:'YYYY-MM-DD', text, done, from?}  (from = ursprünglicher Tag, falls mitgewandert)
// series: {id, wd:0..6 (Mo=0), text, start, end?, skip:[dates], done:[dates]}
let todos = JSON.parse(localStorage.getItem(KEY) || '[]');
let series = JSON.parse(localStorage.getItem(KEY_SERIES) || '[]');
let lastCarry = localStorage.getItem(KEY_CARRY);
let adding = null;      // Datum, an dem gerade ein Eingabefeld offen ist
let addRepeat = false;  // „jede Woche“ beim Anlegen angehakt
let offset = 0;         // 0 = diese Woche, -1 = letzte, +1 = nächste …
let justChecked = null; // für die Abhak-Animation
let dragItem = null;
const pending = new Map(); // id -> {start, timer}  (Lösch-Countdown)
let byId = new Map();

const save = () => {
  localStorage.setItem(KEY, JSON.stringify(todos));
  localStorage.setItem(KEY_SERIES, JSON.stringify(series));
  if (lastCarry) localStorage.setItem(KEY_CARRY, lastCarry);
};
const dkey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return dkey(d); };
const wdOf = (k) => (parse(k).getDay() + 6) % 7;
const fmt = (d) => `${d.getDate()}.${d.getMonth() + 1}.`;
const $ = (id) => document.getElementById(id);
const uid = () => Date.now() + Math.floor(Math.random() * 1000);
function todayKey() { return dkey(new Date()); }

// Alle Einträge eines Tages, Serien und einzelne Todos gemeinsam
function items(key) {
  const wd = wdOf(key);
  const fromSeries = series
    .filter((s) => s.wd === wd && key >= s.start && (!s.end || key < s.end) && !s.skip.includes(key))
    .map((s) => ({ kind: 's', id: `s${s.id}_${key}`, ref: s, date: key, text: s.text, done: s.done.includes(key) }));
  const single = todos.filter((x) => x.date === key)
    .map((td) => ({ kind: 't', id: `t${td.id}`, ref: td, date: key, text: td.text, done: td.done, from: td.from }));
  const ord = (it) => it.ref.order ?? it.ref.id;
  return [...fromSeries, ...single].sort((a, b) => (a.done - b.done) || (ord(a) - ord(b)));
}

// Offene Todos (auch aus Serien) von vergangenen Tagen auf heute mitnehmen
function carryOver() {
  const t = todayKey();
  let changed = false;
  todos.forEach((x) => { if (!x.done && x.date < t) { if (!x.from) x.from = x.date; x.date = t; changed = true; } });
  if (!lastCarry) { lastCarry = t; changed = true; }
  let d = lastCarry < addDays(t, -60) ? addDays(t, -60) : lastCarry;
  for (; d < t; d = addDays(d, 1)) {
    items(d).filter((it) => it.kind === 's' && !it.done).forEach((it) => {
      it.ref.skip.push(d);
      todos.push({ id: uid(), date: t, text: it.text, done: false, from: d });
      changed = true;
    });
  }
  if (lastCarry !== t) { lastCarry = t; changed = true; }
  if (changed) save();
}

// ---- Aktionen ----
function toggleDone(it) {
  if (it.kind === 't') it.ref.done = !it.ref.done;
  else it.ref.done = it.done ? it.ref.done.filter((k) => k !== it.date) : [...it.ref.done, it.date];
  save();
}
function removeItem(it) {
  if (it.kind === 't') todos = todos.filter((x) => x !== it.ref);
  else it.ref.skip.push(it.date); // nur dieses eine Mal
  save();
}
function setText(it, v) { it.ref.text = v; save(); } // bei Serien: für alle Wochen
function moveTo(it, key) {
  if (key === it.date) return it.ref;
  let ref = it.ref;
  if (it.kind === 't') { ref.date = key; delete ref.from; }
  else { it.ref.skip.push(it.date); ref = { id: uid(), date: key, text: it.text, done: it.done }; todos.push(ref); }
  save();
  return ref;
}
// Ziehen: an einen Tag (ans Ende) oder vor/nach ein anderes Todo
function dropAt(it, key, target = null, after = false) {
  const ref = moveTo(it, key);
  const list = items(key).filter((x) => x.ref !== ref);
  let idx = list.length;
  if (target && target.ref !== ref) { idx = list.findIndex((x) => x.ref === target.ref); if (idx < 0) idx = list.length; else if (after) idx++; }
  const refs = list.map((x) => x.ref);
  refs.splice(idx, 0, ref);
  refs.forEach((r, i) => { r.order = i; });
  save();
}
function stopRepeat(it) { it.ref.end = addDays(it.date, 1); save(); } // diese Woche bleibt, danach nicht mehr

function weekDays(off) {
  const t = todayKey();
  const monday = addDays(t, -wdOf(t) + off * 7);
  return DAYS.map((name, i) => { const key = addDays(monday, i); return { name, key, d: parse(key) }; });
}

function sinceLabel(from) {
  const diff = Math.round((parse(todayKey()) - parse(from)) / 864e5);
  return diff <= 6 ? `seit ${SHORT[wdOf(from)]}` : `seit ${fmt(parse(from))}`;
}

function render() {
  carryOver();
  const t = todayKey();
  const days = weekDays(offset);
  $('title').textContent = offset === 0 ? 'Meine Woche' : offset === 1 ? 'Nächste Woche' : offset === -1 ? 'Letzte Woche' : 'Woche';
  $('range').textContent = `${fmt(days[0].d)} – ${fmt(days[6].d)}`;
  $('title-wrap').classList.toggle('away', offset !== 0);

  byId = new Map();
  const box = $('days');
  box.innerHTML = '';
  // aktuelle Woche: nur heute bis Sonntag; vergangene Tage nur, wenn dort etwas steht
  const shown = days.filter((x) => (offset !== 0 || x.key >= t) && (x.key >= t || items(x.key).length));
  if (!shown.length) box.innerHTML = '<div class="empty center">in dieser Woche war nichts</div>';

  shown.forEach(({ name, d, key }) => {
    const isToday = key === t, past = key < t, weekend = wdOf(key) >= 5;
    const sec = document.createElement('section');
    sec.className = 'day' + (isToday ? ' today' : '') + (past ? ' past' : '') + (weekend ? ' weekend' : '');
    const all = items(key), nDone = all.filter((x) => x.done).length;
    const progress = isToday && all.length ? `<small class="progress">${nDone}/${all.length}</small>` : '';
    sec.innerHTML = `<div class="day-head"><span class="day-name">${isToday ? 'Heute' : name}<small>${fmt(d)}</small>${progress}</span>
      ${past ? '' : `<button class="add" title="Todo hinzufügen">${ICON.plus}</button>`}</div>`;
    const add = sec.querySelector('.add');
    if (add) add.onclick = () => { adding = adding === key ? null : key; addRepeat = false; render(); };

    // Drag & Drop: auf einen anderen Tag ziehen
    if (!past) {
      sec.addEventListener('dragover', (e) => { if (dragItem) { e.preventDefault(); sec.classList.add('drop'); } });
      sec.addEventListener('dragleave', (e) => { if (!sec.contains(e.relatedTarget)) sec.classList.remove('drop'); });
      sec.addEventListener('drop', (e) => { e.preventDefault(); if (dragItem) { dropAt(dragItem, key); dragItem = null; render(); } });
    }

    const list = items(key);
    list.forEach((it) => { byId.set(it.id, it); sec.appendChild(renderRow(it, t)); });

    if (adding === key) {
      const wrap = document.createElement('div');
      wrap.className = 'add-wrap';
      wrap.innerHTML = `<div class="input-box"><input class="input" placeholder="Neues Todo …"><button class="save" title="Speichern">${ICON.check}</button></div>
        <button class="repeat-toggle${addRepeat ? ' on' : ''}" title="Jede Woche am ${name}">${ICON.repeat}<span>jede Woche</span></button>`;
      const inp = wrap.querySelector('input'), rep = wrap.querySelector('.repeat-toggle'), sav = wrap.querySelector('.save');
      rep.onmousedown = (e) => e.preventDefault(); // Fokus im Eingabefeld lassen
      rep.onclick = () => { addRepeat = !addRepeat; rep.classList.toggle('on', addRepeat); inp.focus(); };
      const commit = () => {
        const text = inp.value.trim();
        if (!text) return;
        if (addRepeat) series.push({ id: uid(), wd: wdOf(key), text, start: key, skip: [], done: [] });
        else todos.push({ id: uid(), date: key, text, done: false });
        save(); render(); // Feld bleibt offen für das nächste Todo
      };
      const sync = () => sav.classList.toggle('ready', !!inp.value.trim());
      inp.oninput = sync;
      sav.onmousedown = (e) => e.preventDefault();
      sav.onclick = commit;
      inp.onkeydown = (e) => {
        if (e.key === 'Enter') commit();
        else if (e.key === 'Escape') { adding = null; render(); }
      };
      inp.onblur = () => setTimeout(() => { if (adding === key && !inp.value.trim() && document.activeElement !== inp) { adding = null; render(); } }, 150);
      sec.appendChild(wrap);
      setTimeout(() => inp.focus(), 0);
    } else if (!list.length) {
      const e = document.createElement('div'); e.className = 'empty'; e.textContent = 'nichts :)';
      sec.appendChild(e);
    }
    box.appendChild(sec);
  });
  justChecked = null;
  updateBadge();
  setMood();
}

function renderRow(it, t) {
  const row = document.createElement('div');
  const del = pending.get(it.id);
  row.className = 'todo' + (it.done ? ' done' : '') + (it.id === justChecked ? ' just' : '') + (del ? ' deleting' : '');
  row.dataset.id = it.id;
  row.innerHTML = `<span class="text"><span class="t"></span></span>`;
  row.querySelector('.t').textContent = it.text;
  const txt = row.querySelector('.text');

  if (it.kind === 's') {
    const r = document.createElement('button');
    r.className = 'rep'; r.innerHTML = ICON.repeat;
    r.title = 'Jede Woche · Klicken beendet die Wiederholung nach dieser Woche';
    r.onclick = () => { stopRepeat(it); render(); };
    txt.appendChild(r);
  }
  if (it.from && !it.done && it.date === t) {
    const s = document.createElement('small'); s.className = 'since'; s.textContent = sinceLabel(it.from);
    txt.appendChild(s);
  }

  if (del) {
    // kleiner Countdown statt ×, Klick bricht das Löschen ab
    const left = Math.max(0, DELETE_MS - (Date.now() - del.start));
    const cd = document.createElement('button');
    cd.className = 'countdown'; cd.title = 'Doch nicht löschen';
    cd.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></svg><b>${Math.ceil(left / 1000)}</b>`;
    cd.querySelector('circle').style.animationDelay = `${-(DELETE_MS - left)}ms`; // per JS, weil die CSP style-Attribute blockt
    cd.onclick = () => { clearTimeout(del.timer); pending.delete(it.id); render(); };
    row.appendChild(cd);
    return row;
  }

  txt.title = 'Doppelklick zum Bearbeiten · ziehen zum Verschieben';
  txt.ondblclick = () => editTodo(row, txt, it);
  row.draggable = true;
  row.addEventListener('dragstart', (e) => { dragItem = it; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', it.id); setTimeout(() => row.classList.add('dragging'), 0); });
  row.addEventListener('dragend', () => { dragItem = null; clearDropMarks(); row.classList.remove('dragging'); });
  if (it.date >= t) {
    const after = (e) => e.clientY > row.getBoundingClientRect().top + row.offsetHeight / 2;
    row.addEventListener('dragover', (e) => {
      if (!dragItem || dragItem.id === it.id) return;
      e.preventDefault(); e.stopPropagation();
      clearDropMarks(); row.classList.add(after(e) ? 'drop-after' : 'drop-before');
    });
    row.addEventListener('drop', (e) => {
      if (!dragItem) return;
      e.preventDefault(); e.stopPropagation();
      if (dragItem.id !== it.id) dropAt(dragItem, it.date, it, after(e));
      dragItem = null; render();
    });
  }

  const delBtn = document.createElement('button');
  delBtn.className = 'del'; delBtn.title = 'Löschen'; delBtn.innerHTML = ICON.x;
  delBtn.onclick = () => startDelete(it);
  const check = document.createElement('button');
  check.className = 'check'; check.innerHTML = ICON.check;
  check.onclick = () => {
    toggleDone(it);
    if (!it.done) {
      justChecked = it.id; sound.plop();
      // letztes Todo von heute erledigt -> Katze winkt kurz, dann schläft sie
      if (it.date === t && !items(t).some((x) => !x.done)) celebrate();
    } else sound.unplop();
    render();
  };
  row.append(delBtn, check);
  return row;
}

function clearDropMarks() { document.querySelectorAll('.drop, .drop-before, .drop-after').forEach((n) => n.classList.remove('drop', 'drop-before', 'drop-after')); }

// ---- Löschen: 3 s Countdown, dann verpuffen ----
function startDelete(it) {
  const timer = setTimeout(() => puff(it.id), DELETE_MS);
  pending.set(it.id, { start: Date.now(), timer });
  render();
}
function puff(id) {
  const it = byId.get(id);
  pending.delete(id);
  const row = document.querySelector(`.todo[data-id="${CSS.escape(id)}"]`);
  if (!it) { render(); return; }
  if (!row) { removeItem(it); render(); return; }
  // Zerbröseln: die Schrift zerfällt von links nach rechts in feine Krümel, die davonwehen
  crumble(row);
  sound.poof();
  setTimeout(() => { removeItem(it); render(); }, 1150);
}
function crumble(row) {
  const t = row.querySelector('.t'), box = row.querySelector('.text');
  const r = box.getBoundingClientRect(), cs = getComputedStyle(t);
  const extraR = 70, extraT = 40, dpr = window.devicePixelRatio || 1;
  const W = Math.ceil(r.width + extraR), H = Math.ceil(r.height + extraT);
  const cv = document.createElement('canvas');
  cv.className = 'crumbs'; cv.width = W * dpr; cv.height = H * dpr;
  cv.style.cssText = `left:${r.left}px;top:${r.top - extraT}px;width:${W}px;height:${H}px`;
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  // Text so umbrechen wie im Todo und in den Canvas schreiben
  g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.textBaseline = 'middle';
  g.fillStyle = cs.color;
  const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3, lines = [];
  let line = '';
  t.textContent.split(' ').forEach((w) => {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > r.width && line) { lines.push(line); line = w; } else line = test;
  });
  lines.push(line);
  const top = extraT + (r.height - lines.length * lh) / 2;
  lines.forEach((l, i) => g.fillText(l, 0, top + lh * (i + 0.5)));
  // Pixel einsammeln -> Krümel
  const img = g.getImageData(0, 0, cv.width, cv.height).data, P = [];
  const snap = document.createElement('canvas'); snap.width = cv.width; snap.height = cv.height;
  snap.getContext('2d').drawImage(cv, 0, 0); // unversehrter Text bis zur Zerfalls-Kante
  const step = Math.max(1, Math.round(dpr));
  for (let y = 0; y < cv.height; y += step) for (let x = 0; x < cv.width; x += step) {
    if (img[(y * cv.width + x) * 4 + 3] > 110) P.push({ x: x / dpr, y: y / dpr, vx: 0.5 + Math.random() * 1.5, vy: -0.25 - Math.random() * 0.8, d: (x / dpr) / r.width * 420 + Math.random() * 140 });
  }
  document.body.appendChild(cv);
  row.classList.add('crumble');
  const ink = cs.color, dust = '#c9a596', st = performance.now();
  (function frame(now) {
    const e = now - st; g.clearRect(0, 0, W, H);
    const front = (e / 420) * r.width;
    if (front < r.width) {
      g.globalAlpha = 1;
      g.drawImage(snap, front * dpr, 0, cv.width - front * dpr, cv.height, front, 0, W - front, H);
    }
    let alive = 0;
    P.forEach((p) => {
      const k = Math.max(0, e - p.d) / 16, a = Math.max(0, 1 - k / 42);
      if (a <= 0) return; alive++;
      if (k <= 0) return; // noch nicht zerfallen: steckt im Text
      g.globalAlpha = a; g.fillStyle = k < 6 ? ink : dust;
      g.fillRect(p.x + p.vx * k + k * k * 0.01, p.y + p.vy * k - k * k * 0.004, 1.4, 1.4);
    });
    if (alive && e < 2000) requestAnimationFrame(frame); else cv.remove();
  })(st);
}

// Countdown-Zahl jede Viertelsekunde aktualisieren
setInterval(() => {
  pending.forEach((p, id) => {
    const b = document.querySelector(`.todo[data-id="${CSS.escape(id)}"] .countdown b`);
    if (b) b.textContent = Math.max(1, Math.ceil((DELETE_MS - (Date.now() - p.start)) / 1000));
  });
}, 250);

// ---- Katzen-Stimmung unten links ----
// nachdenken = beim Tippen, winken = beim Öffnen / alles erledigt, schlafen = heute nichts offen, sonst neutral
let waveUntil = 0, petUntil = 0;
function setMood() {
  let m;
  if (Date.now() < petUntil) m = 'neutral'; // beim Streicheln: das Original mit den Augen
  else if (document.activeElement?.classList.contains('input')) m = 'think';
  else if (Date.now() < waveUntil) m = 'wave';
  else m = items(todayKey()).some((x) => !x.done) ? 'neutral' : 'sleep';
  document.querySelectorAll('.mood').forEach((img) => img.classList.toggle('on', img.dataset.mood === m));
}
function celebrate(ms = 2400) { waveUntil = Date.now() + ms; setTimeout(setMood, ms + 50); }
document.addEventListener('focusin', () => setTimeout(setMood, 0));
document.addEventListener('focusout', () => setTimeout(setMood, 0));

// ---- Katze streicheln: Herz + Miau ----
$('pet').onclick = () => {
  sound.meow();
  petUntil = Date.now() + 1600; setTimeout(setMood, 1650); setMood();
  const h = document.createElement('div');
  h.className = 'heart';
  h.style.left = `${34 + Math.random() * 18}px`;
  h.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
  $('pet').parentElement.appendChild(h);
  setTimeout(() => h.remove(), 1200);
};

// Doppelklick: Text direkt in der Zeile bearbeiten
function editTodo(row, txt, it) {
  const inp = document.createElement('input');
  inp.className = 'input edit'; inp.value = it.text;
  row.draggable = false;
  let finished = false;
  const finish = (keep) => {
    if (finished) return; finished = true;
    if (keep && inp.value.trim()) setText(it, inp.value.trim());
    render();
  };
  inp.onkeydown = (e) => { if (e.key === 'Enter') finish(true); else if (e.key === 'Escape') finish(false); };
  inp.onblur = () => finish(true);
  row.replaceChild(inp, txt);
  inp.focus(); inp.select();
}

// Zahl am Knopf: heute noch offene Todos
function updateBadge() {
  const n = items(todayKey()).filter((x) => !x.done).length;
  const b = $('badge');
  b.textContent = n; b.classList.toggle('hidden', n === 0);
}

// ---- Töne (WebAudio, alles synthetisch) ----
const sound = (() => {
  let ctx = null, on = true;
  const ac = () => (ctx ||= new AudioContext());
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const tone = (f0, f1, dur, peak, delay) => {
    const c = ac(), t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.006, peak, dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  };
  return {
    set(v) { on = v; },
    // „Bläschen“ beim Abhaken: zwei schnelle, steigende Blub-Töne
    plop() {
      if (!on) return;
      tone(900, 1900, 0.06, 0.2, 0);
      tone(1400, 2400, 0.05, 0.1, 0.05);
    },
    // Wieder-Abhaken: das Bläschen rückwärts, zwei fallende Töne
    unplop() {
      if (!on) return;
      tone(2000, 1200, 0.05, 0.1, 0);
      tone(1500, 750, 0.07, 0.18, 0.045);
    },
    // „Wusch“ beim Löschen: Rauschen, dessen Filter nach oben streicht
    poof() {
      if (!on) return; const c = ac(), t = c.currentTime, len = 0.4;
      const buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2400, t + len);
      const g = c.createGain(); env(g, t, 0.02, 0.25, len - 0.03);
      src.connect(f).connect(g).connect(c.destination); src.start(t); src.stop(t + len);
    },
    // echtes Miau (frei nutzbare Aufnahme, siehe assets/sounds/QUELLEN.txt)
    meow() {
      if (!on) return;
      const name = MEOW === 'zufall' ? MEOWS[Math.floor(Math.random() * MEOWS.length)] : MEOW;
      const a = new Audio(`../assets/sounds/meow-${name}.ogg`); a.volume = 0.7; a.play().catch(() => {});
    },
  };
})();

// ---- Wochen blättern ----
$('prev').onclick = () => { offset--; adding = null; render(); };
$('next').onclick = () => { offset++; adding = null; render(); };
$('title-wrap').onclick = () => { if (offset !== 0) { offset = 0; adding = null; render(); } };

// ---- Ein-/Ausfahren (ein Knopf, immer an derselben Stelle) ----
const api = window.katze;
const isOpen = () => document.body.classList.contains('open');
async function openPanel() { await api?.open(); celebrate(); setMood(); requestAnimationFrame(() => document.body.classList.add('open')); }
function closePanel() {
  if (!isOpen()) return;
  document.body.classList.remove('open'); adding = null;
  setTimeout(() => { if (!isOpen()) { api?.close(); render(); } }, 260);
}
const toggle = () => (isOpen() ? closePanel() : openPanel());
// Ziehen mit gedrückter Maustaste verschiebt das Fenster (Knopf und Kopfzeile des Panels).
// Ein kurzer Klick ohne Bewegung bleibt ein normaler Klick.
const tab = $('tab');
let press = null, moveQueued = false, justDragged = false;
function draggable(el, onTap, skip = () => false) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || skip(e)) return;
    press = { x: e.screenX, y: e.screenY, moved: false, el };
    el.setPointerCapture(e.pointerId);
    api?.dragStart?.();
  });
  el.addEventListener('pointermove', (e) => {
    if (!press || press.el !== el) return;
    if (!press.moved && Math.hypot(e.screenX - press.x, e.screenY - press.y) > 4) { press.moved = true; document.body.classList.add('moving'); }
    if (press.moved && !moveQueued) { moveQueued = true; requestAnimationFrame(() => { moveQueued = false; api?.dragMove?.(); }); }
  });
  const end = (e) => {
    if (!press || press.el !== el) return;
    const p = press; press = null;
    document.body.classList.remove('moving');
    api?.dragEnd?.();
    if (p.moved) { justDragged = true; setTimeout(() => { justDragged = false; }, 0); }
    else if (e.type === 'pointerup' && onTap) onTap();
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}
// nach dem Ziehen keinen Klick auslösen (z. B. „zurück zur aktuellen Woche“)
document.addEventListener('click', (e) => { if (justDragged) { e.stopPropagation(); e.preventDefault(); } }, true);
draggable(tab, toggle);
const head = document.querySelector('#panel header');
draggable(head, null, (e) => !!e.target.closest('.nav'));
tab.onclick = (e) => { if (e.detail === 0) toggle(); }; // Tastatur (Enter/Leertaste)
api?.onToggle(toggle);
api?.onBlur(() => { if (!dragItem && !press) closePanel(); }); // woanders hingeklickt -> einfahren
api?.getSound?.().then((v) => sound.set(v)).catch(() => {});
api?.onSound?.((_e, v) => sound.set(v));

// Tageswechsel erkennen (z. B. nach Mitternacht)
let lastDay = todayKey();
setInterval(() => { const n = todayKey(); if (n !== lastDay) { lastDay = n; render(); } }, 60000);
render();
