// Runs only on the LSAT journal. Hands your pictures to "Add a miss".
(() => {
  const store = chrome.storage.local; let t = null, n = 0, sent = false;
  const say = m => postMessage(m, location.origin);
  const stop = () => { clearInterval(t); t = null; };
  const ask = () => { if (++n > 400) return stop(); if (!sent) say({ lsatClip: 'ask' }); };
  async function go() {
    const { shots = [], send } = await store.get(['shots', 'send']);
    if (!send || !shots.length || t) return;
    n = 0; sent = false; t = setInterval(ask, 700); ask();
  }
  addEventListener('message', async e => {
    if (e.source !== window || e.origin !== location.origin || !t) return;
    const m = e.data?.lsatJournal;
    if (m === 'busy') { stop(); await store.remove('send'); }
    if (m === 'ok' && !sent) { sent = true; say({ lsatClip: 'pics', pics: (await store.get('shots')).shots || [] }); }
    if (m === 'got') { stop(); await store.remove(['shots', 'send']); }
  });
  chrome.runtime.onMessage.addListener((m, _, reply) => { if (m.go) { go(); reply(1); } });
  go();
})();
