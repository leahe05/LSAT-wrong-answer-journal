const $ = id => document.getElementById(id), store = chrome.storage.local;
let tab, host = '', law = false;
// Chrome writes ⌥⇧S on a Mac and Alt+Shift+S on Windows, so spell it out
const keys = k => /[⌃⌥⇧⌘]/.test(k) ? [...k].map(c => ({ '⌃': 'Control', '⌥': 'Option', '⇧': 'Shift', '⌘': 'Command' })[c] || c).filter(c => c !== '+').join(' + ') : k.split('+').map(c => /Mac/.test(navigator.platform) && c === 'Alt' ? 'Option' : c).join(' + ');
const call = async m => { const r = await chrome.runtime.sendMessage(m); if (r?.err) throw Error(r.err); return r; };
const fail = e => { $('er').textContent = e.message || 'That didn’t work. Reload the page and try again.'; $('er').hidden = false; };
async function draw() {
  const { shots = [], areas = {} } = await store.get(['shots', 'areas']), n = shots.length, own = areas[host], mac = /Mac/.test(navigator.platform);
  $('a').hidden = $('box').hidden = $('k').hidden = !host;
  $('m').textContent = !host ? (n ? 'Your pictures are ready to send.' : 'Open a question on LawHub, then click me again. I work on 7Sage and other sites too, but LawHub works best.')
    : n ? 'Long question? Scroll down and take another picture.'
    : 'Scroll the text and the answers to the top first, so nothing gets cut off.';
  $('m2').hidden = !host || law || !!n;
  $('m2').textContent = own ? 'I’ll only take the part inside the box you drew.' : 'Menus or comments in the way? Draw a box around just the question. You only do it once for this site. After that, just press Take a picture.';
  $('a').textContent = n ? 'Take another picture' : 'Take a picture'; $('a').onclick = shoot;
  $('box').textContent = own ? 'Change my box' : 'Draw a box'; $('whole').hidden = !host || !own;
  $('z').hidden = !host || law; $('z').textContent = `I work best on LawHub, so check for typos here. I zoom out by myself. Still too big? Press ${mac ? 'Cmd' : 'Ctrl'} and − to zoom out more, and ${mac ? 'Cmd' : 'Ctrl'} and 0 to go back.` + (own ? ' Then change your box.' : '');
  $('th').hidden = !n; $('send').hidden = !n; $('send').textContent = n > 1 ? `Send ${n} pictures to my journal` : 'Send to my journal';
  $('send').className = !host ? 'p' : '';
  $('th').replaceChildren(...shots.map((s, i) => { const d = document.createElement('div'), im = new Image(), b = document.createElement('button'); im.src = s; im.alt = `Picture ${i + 1}`; b.textContent = '✕'; b.setAttribute('aria-label', `Remove picture ${i + 1}`); b.onclick = async () => { const c = (await store.get('shots')).shots || []; c.splice(i, 1); await store.set({ shots: c }); draw(); }; d.append(im, b); return d; }));
}
async function shoot() { $('er').hidden = true; $('a').disabled = true; try { const r = await call({ do: 'snap', tab }); if (r?.v?.low) fail({ message: 'You were scrolled down, so the top might be missing. Remove this picture, scroll both sides to the top, and take it again.' }); } catch (e) { fail(e); } $('a').disabled = false; draw(); }
async function choose() { try { await call({ do: 'pick', tab }); close(); } catch (e) { fail(e); } }
$('box').onclick = choose;
$('whole').onclick = async () => { const { areas = {} } = await store.get('areas'); delete areas[host]; await store.set({ areas }); draw(); };
$('send').onclick = async () => { try { await call({ do: 'send' }); close(); } catch (e) { fail(e); } };
(async () => {
  const t = (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  try { const u = new URL(t.url); if (/^https?:$/.test(u.protocol) && !t.url.startsWith('https://leahe05.github.io/')) host = u.hostname; } catch { }
  tab = t && { id: t.id, windowId: t.windowId, url: t.url }; law = /(^|\.)lawhub\.org$/.test(host);
  const k = (await chrome.commands.getAll()).find(c => c.name === 'snap')?.shortcut; await draw();
  if (k && host) $('k').textContent = `Shortcut: ${keys(k)}`; else $('k').hidden = true;
})();
