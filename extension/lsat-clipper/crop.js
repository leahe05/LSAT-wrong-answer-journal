// Shows the picture you just took, so you can draw a box on it and keep only that part.
(async () => {
  const $ = id => document.getElementById(id), store = chrome.storage.local, { crop } = await store.get('crop');
  const say = t => $('m').textContent = t;
  let a = null, box = null; // box is in parts of the picture, from 0 to 1
  const leave = async () => {
    if (crop) await chrome.tabs.update(crop.tab, { active: true }).catch(() => {});
    const t = await chrome.tabs.getCurrent(); chrome.tabs.remove(t.id);
  };
  const mine = crop && crop.id === location.search.slice(1), drop = async () => { if ((await store.get('crop')).crop?.id === crop?.id) await store.remove('crop'); };
  $('x').onclick = async () => { if (mine) await drop(); leave(); };
  if (!mine) { $('w').hidden = true; $('more').hidden = $('send').hidden = true; $('x').textContent = 'Close'; say('This picture is gone. Go back to your question and press Draw a box again.'); return; }
  const im = $('i'), w = $('w'); im.src = crop.url; await im.decode();
  const fit = () => { const m = document.querySelector('main'), k = Math.min((m.clientWidth - 40) / im.naturalWidth, (m.clientHeight - 40) / im.naturalHeight); w.style.width = im.naturalWidth * k + 'px'; w.style.height = im.naturalHeight * k + 'px'; };
  fit(); addEventListener('resize', fit);
  const at = e => { const r = w.getBoundingClientRect(), c = v => Math.max(0, Math.min(1, v)); return [c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height)]; };
  const ready = on => { $('more').disabled = $('send').disabled = !on; };
  const move = e => {
    if (!a) return; const p = at(e);
    box = { x: Math.min(a[0], p[0]), y: Math.min(a[1], p[1]), w: Math.abs(a[0] - p[0]), h: Math.abs(a[1] - p[1]) };
    Object.assign($('b').style, { left: box.x * 100 + '%', top: box.y * 100 + '%', width: box.w * 100 + '%', height: box.h * 100 + '%' });
  };
  // you can start or end the box outside the picture, it just stops at the edge
  const area = document.querySelector('main'); area.style.touchAction = 'none';
  area.onpointerdown = e => { if (e.button) return; e.preventDefault(); a = at(e); area.setPointerCapture(e.pointerId); ready(false); $('b').hidden = false; move(e); };
  area.onpointermove = move;
  area.onpointercancel = () => { a = null; $('b').hidden = true; };
  area.onpointerup = () => {
    if (!a) return; a = null;
    if (box.w < .08 || box.h < .08) { $('b').hidden = true; say('That box was too small. Try again.'); return; }
    ready(true); say('Looks good? Draw again to change it.');
  };
  const keep = async () => {
    ready(false);
    const x = Math.round(box.x * im.naturalWidth), y = Math.round(box.y * im.naturalHeight), c = document.createElement('canvas');
    c.width = Math.min(im.naturalWidth - x, Math.round(box.w * im.naturalWidth)); c.height = Math.min(im.naturalHeight - y, Math.round(box.h * im.naturalHeight));
    c.getContext('2d').drawImage(im, -x, -y);
    const { shots = [] } = await store.get('shots'); shots.push(c.toDataURL('image/png'));
    await store.set({ shots }); await drop();
  };
  const bad = () => { say('That didn’t save. Try again.'); ready(true); };
  $('more').onclick = async () => { try { await keep(); leave(); } catch { bad(); } };
  $('send').onclick = async () => {
    try { await keep(); } catch { return bad(); }
    const r = await chrome.runtime.sendMessage({ do: 'send' }).catch(() => null);
    if (!r?.ok) return say('Saved. Click the cat to send it to your journal.');
    const t = await chrome.tabs.getCurrent(); chrome.tabs.remove(t.id);
  };
  addEventListener('keydown', e => { if (e.key === 'Escape') $('x').click(); });
})();
