// Takes a picture of the visible tab, only when you click or press the shortcut.
// It never scrolls, never reads the text of the page and never runs by itself.
const JOURNAL = 'https://leahe05.github.io/LSAT-wrong-answer-journal/';
const store = chrome.storage.local;
const isLawhub = h => /(^|\.)lawhub\.org$/.test(h);
const hostOf = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.hostname : ''; } catch { return ''; } };
const wait = ms => new Promise(r => setTimeout(r, ms));

async function badge() {
  const { shots = [] } = await store.get('shots');
  await chrome.action.setBadgeBackgroundColor({ color: '#a93a40' });
  await chrome.action.setBadgeTextColor({ color: '#ffffff' });
  await chrome.action.setBadgeText({ text: shots.length ? String(shots.length) : '' });
}
store.onChanged.addListener(c => c.shots && badge());
chrome.runtime.onStartup.addListener(badge);
chrome.runtime.onInstalled.addListener(badge);

const toUrl = async blob => {
  const b = new Uint8Array(await blob.arrayBuffer()); let s = '';
  for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return 'data:image/png;base64,' + btoa(s);
};

// LawHub has a dark menu on the left. Find where it ends so it can be cut off.
function menuEdge(x, w, h) {
  const max = Math.floor(w * .35), y0 = Math.floor(h * .3), rows = Math.floor(h * .6), d = x.getImageData(0, y0, max, rows).data;
  let edge = 0;
  for (let c = 0; c < max; c++) {
    let k = 0, n = 0;
    for (let y = 0; y < rows; y += 4) { const i = (y * max + c) * 4; n++; if (Math.max(d[i], d[i + 1], d[i + 2]) < 90) k++; }
    if (k / n > .45) edge = c + 1; else if (c - edge > 40) break;
  }
  return edge > w * .03 ? edge + 1 : 0;
}

// Find the biggest zoom where nothing has to scroll, so the whole question fits in one picture.
// This only looks at how tall the boxes on the page are, never at what they say.
async function fitZoom(id, old, hub) {
  const look = async () => (await page(id, () => {
    const o = { inner: false, whole: false, moved: false, dpr: devicePixelRatio }, root = document.scrollingElement;
    for (const e of [root, ...document.querySelectorAll('body *')]) {
      if (!e || e.scrollHeight - e.clientHeight < 12 || e.clientHeight < innerHeight * .2 || e.clientWidth < innerWidth * .25) continue;
      if (e === root) o.whole = true; else if (/auto|scroll/.test(getComputedStyle(e).overflowY)) o.inner = true; else continue;
      if (e.scrollTop > 8 && (e !== root || o.inner)) o.moved = true;
      if (e === root && e.scrollTop > 8) o.down = true;
    }
    return o;
  }))?.[0]?.result;
  const now = await look(), over = o => !!o && (o.inner || hub && o.whole);
  if (!now) return { zoom: old, fits: true };
  const moved = now.moved || hub && now.down;
  if (now.dpr / old < 1.5) return { zoom: old, fits: !over(now) && !now.whole, moved }; // small text is too blurry on ordinary screens
  if (moved) return { zoom: Math.min(old, .67), fits: false, moved }; // you scrolled on purpose: this is the next part
  // other sites often have comments under the question, so the page itself may never fit
  if (!over(now)) return now.whole ? { zoom: Math.min(old, .67), fits: false } : { zoom: old, fits: true };
  for (const z of hub ? [.9, .8, .67, .5, .4, .33] : [.9, .8, .67, .5]) {
    if (z >= old) continue;
    await chrome.tabs.setZoom(id, z); await wait(250);
    const o = await look(); if (!over(o)) return { zoom: z, fits: !o?.whole };
  }
  return { zoom: Math.min(old, .67), fits: false };
}
// The zoom you had before drawing a box, so it can be put back after.
const before = { async get(id) { return (await chrome.storage.session.get('z' + id))['z' + id]; }, set: (id, v) => chrome.storage.session.set({ ['z' + id]: v }), drop: id => chrome.storage.session.remove('z' + id) };
async function unzoom(id) { const z = await before.get(id); await before.drop(id); if (z) await chrome.tabs.setZoom(id, z).catch(() => {}); }

async function take(tab) {
  const host = hostOf(tab.url);
  if (!host) throw Error('This page can’t be pictured. Open a question first.');
  const { areas = {}, shots = [] } = await store.get(['areas', 'shots']);
  await page(tab.id, () => document.getElementById('lsat-clip-note')?.remove());
  await wait(80);
  const a = areas[host], hub = isLawhub(host), old = await before.get(tab.id) || await chrome.tabs.getZoom(tab.id);
  let url, fits = true, low = false; // low: the first picture was taken while scrolled down
  try {
    const f = a ? { zoom: a.z || old, fits: hub } : await fitZoom(tab.id, old, hub); fits = f.fits; low = hub && !!f.moved && !shots.length;
    if (Math.abs(f.zoom - await chrome.tabs.getZoom(tab.id)) > .01) await chrome.tabs.setZoom(tab.id, f.zoom);
    if (Math.abs(f.zoom - old) > .01) await wait(450);
    url = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  } finally { await before.drop(tab.id); if (Math.abs(await chrome.tabs.getZoom(tab.id) - old) > .01) await chrome.tabs.setZoom(tab.id, old).catch(() => {}); }
  const b = await createImageBitmap(await (await fetch(url)).blob());
  let x0 = 0, y0 = 0, x1 = b.width, y1 = b.height;
  if (a) { x0 = Math.round(a.x * b.width); y0 = Math.round(a.y * b.height); x1 = Math.round((a.x + a.w) * b.width); y1 = Math.round((a.y + a.h) * b.height); }
  else if (hub) { const c = new OffscreenCanvas(b.width, b.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); x0 = menuEdge(x, b.width, b.height); }
  const c = new OffscreenCanvas(x1 - x0, y1 - y0);
  c.getContext('2d').drawImage(b, -x0, -y0);
  shots.push(await toUrl(await c.convertToBlob({ type: 'image/png' })));
  await store.set({ shots });
  await page(tab.id, note, [shots.length, fits, low]);
  return { n: shots.length, low };
}
const page = (tabId, func, args = []) => chrome.scripting.executeScript({ target: { tabId }, func, args }).catch(() => {});
function note(n, fits, low) {
  document.getElementById('lsat-clip-note')?.remove();
  const d = document.createElement('div'); d.id = 'lsat-clip-note'; d.setAttribute('role', 'status');
  d.textContent = `Picture ${n} saved. ` + (low ? 'But you were scrolled down, so the top might be missing. Scroll both sides to the top and take it again.' : fits ? 'Click the cat to send it.' : 'If something got cut off, scroll down and take another. If not, click the cat to send it.');
  d.style.cssText = 'all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483647;background:#2c2e35;color:#fcfbf8;font:600 15px/1.4 system-ui,sans-serif;padding:12px 16px;border-radius:10px;max-width:300px;box-shadow:0 6px 20px #0004';
  document.documentElement.append(d); setTimeout(() => d.remove(), low ? 6000 : 2600);
}

// one picture at a time, so fast clicks don't overwrite each other
let line = Promise.resolve();
const snap = tab => { const p = line.then(() => take(tab)); line = p.catch(() => {}); return p; };
// zoom out first, then draw, so the box goes around the whole question
async function pick(tab) {
  const old = await before.get(tab.id) || await chrome.tabs.getZoom(tab.id);
  await before.set(tab.id, old);
  try {
    const f = await fitZoom(tab.id, old, isLawhub(hostOf(tab.url)));
    if (Math.abs(f.zoom - await chrome.tabs.getZoom(tab.id)) > .01) { await chrome.tabs.setZoom(tab.id, f.zoom); await wait(250); }
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['picker.js'] });
  } catch (e) { await unzoom(tab.id); throw e; }
}

async function send() {
  await store.set({ send: Date.now() });
  // journal tabs from before the extension was added can't hear us, so try each one
  for (const t of (await chrome.tabs.query({ url: JOURNAL + '*' })).sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))) {
    if (!await chrome.tabs.sendMessage(t.id, { go: 1 }).then(() => true, () => false)) continue;
    await chrome.tabs.update(t.id, { active: true });
    await chrome.windows.update(t.windowId, { focused: true });
    return;
  }
  await chrome.tabs.create({ url: JOURNAL + '#journal' });
}

chrome.runtime.onMessage.addListener((m, from, reply) => {
  const act = { snap: () => snap(m.tab || from.tab), pick: () => pick(m.tab), zoom: () => chrome.tabs.getZoom(from.tab.id), unzoom: () => unzoom(from.tab.id), send }[m.do];
  if (!act) return;
  act().then(v => reply({ ok: 1, v }), e => reply({ err: e.message }));
  return true;
});
chrome.commands.onCommand.addListener(async (c, tab) => {
  if (c !== 'snap' || !tab) return;
  if (hostOf(tab.url) && !tab.url.startsWith(JOURNAL)) snap(tab).catch(() => {});
});
