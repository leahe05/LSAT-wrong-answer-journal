// Lets you draw a box around the question. Saved once per website.
(() => {
  document.getElementById('lsat-clip-pick')?.remove();
  const el = document.createElement('div'); el.id = 'lsat-clip-pick'; el.popover = 'manual';
  el.style.cssText = 'all:initial;position:fixed;inset:0;width:100vw;height:100vh;margin:0;padding:0;border:0;background:transparent;z-index:2147483647;display:block';
  const r = el.attachShadow({ mode: 'closed' });
  r.innerHTML = `<style>
    *{box-sizing:border-box}.s{position:absolute;inset:0;background:#2c2e3566;cursor:crosshair;touch-action:none}
    .b{position:absolute;border:3px solid #a93a40;box-shadow:0 0 0 9999px #2c2e3566;pointer-events:none}
    .t{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);background:#fcfbf8;color:#2c2e35;font:600 16px/1.4 system-ui,sans-serif;padding:12px 16px;border-radius:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;box-shadow:0 6px 24px #0005;max-width:90vw}
    button{font:600 15px system-ui,sans-serif;min-height:44px;padding:0 16px;border-radius:9px;border:1.5px solid #2c2e35;background:none;color:#2c2e35;cursor:pointer}
    .p{background:#34558b;border-color:#34558b;color:#fff}button:focus-visible{outline:3px solid #a93a40;outline-offset:2px}[hidden]{display:none!important}</style>
    <div class="s"></div><div class="b" hidden></div>
    <div class="t"><span>Draw a box around the question and all its answers.</span><button class="p" hidden>Take picture</button><button class="x">Cancel</button></div>`;
  const q = s => r.querySelector(s), sh = q('.s'), bx = q('.b'), ok = q('.p'), tx = q('span');
  let a = null, box = null;
  const end = () => { el.remove(); removeEventListener('keydown', key, true); };
  const cancel = () => { end(); chrome.runtime.sendMessage({ do: 'unzoom' }); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); cancel(); } };
  sh.onpointerdown = e => { a = [e.clientX, e.clientY]; sh.setPointerCapture(e.pointerId); ok.hidden = true; sh.style.background = 'transparent'; bx.hidden = false; move(e); };
  const move = e => { if (!a) return; const x = Math.max(0, Math.min(a[0], e.clientX)), y = Math.max(0, Math.min(a[1], e.clientY)); box = { x, y, w: Math.min(innerWidth, Math.max(a[0], e.clientX)) - x, h: Math.min(innerHeight, Math.max(a[1], e.clientY)) - y }; Object.assign(bx.style, { left: x + 'px', top: y + 'px', width: box.w + 'px', height: box.h + 'px' }); };
  sh.onpointermove = move;
  sh.onpointerup = () => { a = null; if (box.w < 120 || box.h < 80) { bx.hidden = true; sh.style.background = ''; tx.textContent = 'That box was too small. Try again.'; return; } tx.textContent = 'Looks good? Draw again to change it.'; ok.hidden = false; ok.focus(); };
  q('.x').onclick = cancel;
  ok.onclick = async () => {
    const z = (await chrome.runtime.sendMessage({ do: 'zoom' }))?.v; // so the box still lines up if you zoom later
    const { areas = {} } = await chrome.storage.local.get('areas');
    areas[location.hostname] = { x: box.x / innerWidth, y: box.y / innerHeight, w: box.w / innerWidth, h: box.h / innerHeight, z };
    await chrome.storage.local.set({ areas }); end();
    requestAnimationFrame(() => requestAnimationFrame(() => chrome.runtime.sendMessage({ do: 'snap' })));
  };
  // keep these buttons normal size while the page is zoomed out
  chrome.runtime.sendMessage({ do: 'zoom' }).then(z => { if (z?.v < 1) q('.t').style.zoom = 1 / z.v; });
  addEventListener('keydown', key, true);
  document.documentElement.append(el); el.showPopover?.();
})();
