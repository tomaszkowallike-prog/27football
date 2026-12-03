// 27 FOOTBALL: the free version, the full version for 4,99 zł and the ads between games.
// Works only in the Android app (Capacitor). In the browser everything is open and there are no ads.
// localStorage 'monet_test' = '1' makes the browser behave like the free app (for tests; no real ads or purchases).
(() => {
  'use strict';
  const CFG = {
    ON: true,                                     // false = the app behaves like before: everything open, no ads
    PRODUCT: 'full_version',                      // the in-app product ID created in Play Console
    // AdMob ad unit for the ad between games. Google's test unit until the real one is pasted here.
    AD_UNIT: 'ca-app-pub-3940256099942544/1033173712',
    FREE_STAGES: 10,                              // tournament stages open in the free version
    FREE_BOARDS: 3,                               // Pixel Cup boards open in the free version
    AD_GAP: 150,                                  // at least this many seconds between two ads
  };
  const TEST_UNIT = CFG.AD_UNIT.startsWith('ca-app-pub-3940256099942544/');
  const cap = window.Capacitor, NATIVE = !!cap?.isNativePlatform?.();
  const SIM = (() => { try { return localStorage.getItem('monet_test') === '1'; } catch (e) { return false; } })();
  const ACTIVE = CFG.ON && (NATIVE || SIM);
  const plug = (n) => { try { return cap?.Plugins?.[n] || cap?.registerPlugin?.(n); } catch (e) { return null; } };
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const EN = () => window.LANG === 'en', T = (pl, en) => (EN() ? en : pl);
  const fx = (k) => { try { window.SZFX?.[k]?.(); } catch (e) {} };

  let full = ls.get('full') === '1', price = '4,99 zł', lastAd = Date.now(), played = 0, adReady = false, adBusy = false, adsOk = false;
  const isFull = () => !ACTIVE || full;
  const setFull = (v) => { full = !!v; ls.set('full', full ? '1' : '0'); document.documentElement.classList.toggle('fullver', isFull()); window.MONET_CHANGED?.(); markAll(); };

  // ---------- the window: buy the full version / age / messages ----------
  const css = document.createElement('style');
  css.textContent = `
  #mnov { position: fixed; inset: 0; z-index: 9000; display: grid; place-items: center; background: #090d19d9; padding: 10px; }
  #mnov[hidden] { display: none; }
  #mnov .mp { position: relative; width: min(94vw, 520px); max-height: 94vh; overflow: auto; padding: 22px 20px 18px; text-align: center; color: #3a1270;
    background: repeating-linear-gradient(135deg, #fff4a8 0 14px, #ffe97a 14px 28px); background-size: 39.6px 39.6px; animation: mnslide 3s linear infinite, mnin .25s steps(4) both;
    box-shadow: inset 0 0 0 4px #ff5aa0, inset 0 0 0 8px #3a1270, inset 0 0 0 11px #5be36e; font: 500 15px "Pixelify Sans", monospace; }
  #mnov .mp.age { background: repeating-linear-gradient(135deg, #d8f6ff 0 14px, #bdeeff 14px 28px); background-size: 39.6px 39.6px; }
  @keyframes mnslide { to { background-position: -39.6px 0; } } @keyframes mnin { from { transform: scale(.4); } }
  #mnov h2 { margin: 4px 34px 12px; font: 400 clamp(13px, 2.4vw, 18px) "Press Start 2P", monospace; color: #8a2ad8; text-shadow: 2px 2px 0 #fff; line-height: 1.4; }
  #mnov ul { list-style: none; padding: 0; margin: 6px 0 12px; text-align: left; display: inline-block; }
  #mnov li { margin: 6px 0; font-size: 16px; } #mnov li::before { content: '★ '; color: #ff5aa0; }
  #mnov p { margin: 6px 0 10px; color: #4a1a7a; } #mnov small { color: #6a3a9a; display: block; margin-top: 8px; }
  #mnov button { margin: 5px; padding: 12px 16px 10px; border: 0; cursor: pointer; font: 400 clamp(10px, 1.6vw, 13px) "Press Start 2P", monospace; color: #1a1030; background: var(--b, #5be36e);
    box-shadow: inset 0 0 0 3px #1a1030, inset 0 -5px 0 3px rgba(0,0,0,.22), inset 0 3px 0 3px rgba(255,255,255,.4); }
  #mnov button.big { --b: #5be36e; font-size: clamp(12px, 2vw, 16px); padding: 16px 22px 13px; }
  #mnov button.alt { --b: #4aa8ff; } #mnov button.pink { --b: #ff8ab8; } #mnov button:disabled { filter: grayscale(1) opacity(.6); }
  #mnov button:active { transform: translateY(3px); }
  #mnov .mx { position: absolute; right: 16px; top: 16px; margin: 0; width: 32px; height: 32px; padding: 0; --b: #ff4a4a; color: #fff; font-size: 12px; text-shadow: 1px 1px 0 #7a0a0a; }
  .mnpaid { position: relative; } .mnpaid::after { content: '★ FULL'; position: absolute; right: 3px; top: 3px; padding: 3px 4px 2px; font: 400 8px "Press Start 2P", monospace;
    color: #1a1030; background: #ffd21a; box-shadow: 0 0 0 2px #1a1030; pointer-events: none; z-index: 2; }
  html[lang="pl"] .mnpaid::after { content: '★ PEŁNA'; }
  .mnpaid img { filter: grayscale(.85) brightness(.75); }
  #mnad { position: fixed; inset: 0; z-index: 8999; display: grid; place-items: center; background: #120a24; color: #ffe14a; font: 400 14px "Press Start 2P", monospace; }
  #mnad[hidden] { display: none; }`;
  document.head.appendChild(css);
  const ov = document.createElement('div'); ov.id = 'mnov'; ov.hidden = true; document.body.appendChild(ov);
  const adCover = document.createElement('div'); adCover.id = 'mnad'; adCover.hidden = true; document.body.appendChild(adCover);
  const close = () => { ov.hidden = true; ov.innerHTML = ''; };
  ov.addEventListener('pointerdown', (e) => { if (e.target === ov) close(); });
  const panel = (html, cls = '', x = true) => { ov.innerHTML = `<div class="mp ${cls}">${x ? '<button class="mx" aria-label="X">✕</button>' : ''}${html}</div>`; ov.hidden = false; const b = ov.querySelector('.mx'); if (b) b.onclick = () => { fx('press'); close(); }; return ov.querySelector('.mp'); };

  const buy = (why) => {
    if (isFull()) return;
    const p = panel(`<h2>${T('PEŁNA WERSJA', 'FULL VERSION')}</h2>
      ${why ? `<p>${why}</p>` : ''}
      <ul><li>${T('wszystkie 57 aren w turnieju', 'all 57 tournament arenas')}</li><li>${T('wszystkie plansze w Pixel Cup', 'every Pixel Cup board')}</li><li>${T('bez reklam, na zawsze', 'no ads, forever')}</li><li>${T('jedna opłata, bez subskrypcji', 'one payment, no subscription')}</li></ul><br>
      <button class="big" id="mnbuy">${T('KUP ZA', 'BUY FOR')} ${price}</button><br>
      <button class="alt" id="mnrest">${T('PRZYWRÓĆ ZAKUP', 'RESTORE PURCHASE')}</button>
      <small id="mnmsg">${T('Płatność przez Google Play.', 'Payment through Google Play.')}</small>`);
    const msg = (t) => { p.querySelector('#mnmsg').textContent = t; };
    p.querySelector('#mnbuy').onclick = async (e) => { fx('press'); const b = e.currentTarget; b.disabled = true; msg(T('Łączę z Google Play…', 'Connecting to Google Play…'));
      try { const ok = await purchase(); if (ok) { thanks(); return; } msg(T('Zakup przerwany.', 'Purchase cancelled.')); } catch (err) { msg(T('Nie udało się. Sprawdź internet i spróbuj jeszcze raz.', 'It did not work. Check the internet and try again.')); }
      b.disabled = false; };
    p.querySelector('#mnrest').onclick = async (e) => { fx('press'); const b = e.currentTarget; b.disabled = true; msg(T('Sprawdzam zakupy…', 'Checking purchases…'));
      const ok = await restore(true); if (ok) { thanks(); return; } msg(T('Nie znalazłem zakupu na tym koncie Google.', 'No purchase found on this Google account.')); b.disabled = false; };
  };
  const thanks = () => { fx('shop'); panel(`<h2>${T('DZIĘKUJEMY!', 'THANK YOU!')}</h2><p>${T('Pełna wersja jest Twoja. Wszystko otwarte, reklam już nie ma.', 'The full version is yours. Everything is open and the ads are gone.')}</p><button class="big" id="mnok">OK</button>`);
    ov.querySelector('#mnok').onclick = () => { fx('press'); close(); }; };

  // ---------- Google Play purchase ----------
  const NP = () => plug('NativePurchases');
  const owns = (list) => (list || []).some((t) => t.productIdentifier === CFG.PRODUCT && (t.purchaseState === undefined || String(t.purchaseState) === '1' || t.purchaseState === 'PURCHASED'));
  const loadPrice = async () => { if (!NATIVE) return; try { const r = await NP()?.getProducts({ productIdentifiers: [CFG.PRODUCT], productType: 'inapp' }); const pr = r?.products?.[0]; if (pr?.priceString) price = pr.priceString; } catch (e) {} };
  const restore = async (loud) => { if (!NATIVE) return false; try { if (loud) await NP()?.restorePurchases?.(); const r = await NP()?.getPurchases({ productType: 'inapp' }); if (owns(r?.purchases)) { setFull(true); return true; } } catch (e) {} return false; };
  const purchase = async () => { if (SIM && !NATIVE) { setFull(true); return true; }
    const t = await NP()?.purchaseProduct({ productIdentifier: CFG.PRODUCT, productType: 'inapp', quantity: 1 }); if (t && (t.productIdentifier === CFG.PRODUCT || t.transactionId)) { setFull(true); return true; } return restore(false); };

  // ---------- age and ad consent (asked once) ----------
  // under 13: ads for children only; 13-15: no personalised ads; 16+: Google's consent window (GDPR) decides
  const AGE = () => ls.get('age_band');
  const askAge = () => new Promise((res) => { const p = panel(`<h2>${T('ILE MASZ LAT?', 'HOW OLD ARE YOU?')}</h2>
      <p>${T('Potrzebujemy tego, żeby pokazywać reklamy odpowiednie do wieku.', 'We need this to show ads that fit your age.')}</p>
      <button data-b="k">${T('MNIEJ NIŻ 13', 'UNDER 13')}</button><button class="alt" data-b="t">13–15</button><button class="pink" data-b="a">${T('16 LUB WIĘCEJ', '16 OR OLDER')}</button>`, 'age', false);
    p.querySelectorAll('button[data-b]').forEach((b) => { b.onclick = () => { fx('press'); ls.set('age_band', b.dataset.b); close(); res(b.dataset.b); }; }); });
  const AM = () => plug('AdMob');
  const initAds = async () => { if (!NATIVE || isFull()) return;
    const band = AGE() || await askAge(); const kid = band === 'k', teen = band === 't';
    try {
      await AM()?.initialize({ initializeForTesting: TEST_UNIT, tagForChildDirectedTreatment: kid, tagForUnderAgeOfConsent: kid || teen, maxAdContentRating: kid || teen ? 'General' : 'ParentalGuidance' });
      if (!kid && !teen) { let c = await AM()?.requestConsentInfo({ tagForUnderAgeOfConsent: false }); if (c && c.isConsentFormAvailable && c.status === 'REQUIRED') c = await AM()?.showConsentForm(); adsOk = !c || c.canRequestAds !== false; }
      else adsOk = true;
      if (adsOk) prepare();
    } catch (e) { adsOk = false; } };
  const npa = () => AGE() !== 'a';
  const prepare = async () => { if (!NATIVE || isFull() || !adsOk || adReady || adBusy) return; adBusy = true;
    try { await AM()?.prepareInterstitial({ adId: CFG.AD_UNIT, isTesting: TEST_UNIT, npa: npa(), immersiveMode: true }); adReady = true; } catch (e) { adReady = false; setTimeout(prepare, 60000); } adBusy = false; };
  const privacy = async () => { if (!NATIVE) return; try { await AM()?.showPrivacyOptionsForm(); } catch (e) { panel(`<h2>${T('PRYWATNOŚĆ', 'PRIVACY')}</h2><p>${T('Ustawienia reklam nie są teraz dostępne. Spróbuj z internetem.', 'Ad settings are not available right now. Try with the internet on.')}</p>`); } };

  // ---------- the ad between games ----------
  const due = () => ACTIVE && !isFull() && played > 0 && (Date.now() - lastAd) / 1000 >= CFG.AD_GAP && (SIM && !NATIVE ? true : adReady);
  // show an ad (if one is due) and then go on; without an ad: go on at once
  const between = (then) => { if (!due()) { then?.(); return; }
    played = 0; lastAd = Date.now(); adCover.textContent = T('REKLAMA…', 'AD…'); adCover.hidden = false; try { window.MV?.duck?.(true); } catch (e) {}
    const done = () => { adCover.hidden = true; try { window.MV?.duck?.(false); } catch (e) {} adReady = false; setTimeout(prepare, 1000); then?.(); };
    if (SIM && !NATIVE) { setTimeout(done, 900); return; }
    let fin = false; const once = () => { if (fin) return; fin = true; done(); };
    try { AM()?.addListener?.('interstitialAdDismissed', once); AM()?.addListener?.('interstitialAdFailedToShow', once); } catch (e) {}
    Promise.resolve(AM()?.showInterstitial()).catch(once); setTimeout(once, 60000); };
  // a game (match or mini-game) has started: from now on an ad may come before the next one
  const game = () => { if (ACTIVE) played++; };
  // hook a button: before its own click handler runs, an ad may be shown
  const gate = (el) => { if (!el || el._mng) return; el._mng = 1;
    el.addEventListener('click', (e) => { if (el._mnpass) { el._mnpass = 0; game(); return; } if (!due()) { game(); return; } e.stopImmediatePropagation(); e.preventDefault(); between(() => { el._mnpass = 1; el.click(); }); }, true); };

  // ---------- locks in the free version ----------
  const markAll = () => { const lock = !isFull();
    document.querySelectorAll('#tourgrid button').forEach((b) => b.classList.toggle('mnpaid', lock && +b.dataset.i >= CFG.FREE_STAGES));
    const ids = (window.TOURLIST?.() || []).map((a) => a.id);
    document.querySelectorAll('#arenagrid button').forEach((b) => { const i = ids.indexOf(b.dataset.a); b.classList.toggle('mnpaid', lock && i >= CFG.FREE_STAGES); });
    const row = document.getElementById('fullrow'); if (row) { row.hidden = !ACTIVE; const v = document.getElementById('fullbtn'); if (v) v.textContent = full ? T('KUPIONA ✔', 'OWNED ✔') : T('ZOBACZ', 'SEE'); }
    const pr = document.getElementById('adprivrow'); if (pr) pr.hidden = !NATIVE || full; };
  const why = () => T('Ta arena jest w pełnej wersji.', 'This arena is in the full version.');
  const guardGrid = (id) => { const g = document.getElementById(id); if (!g || g._mng) return; g._mng = 1;
    g.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('mnpaid')) { e.stopImmediatePropagation(); e.preventDefault(); fx('press'); buy(why()); return; }
      if (b.classList.contains('lock')) return;
      // on a phone a tap on an arena starts the match at once, so the ad (if due) comes first
      if (b._mnpass) { b._mnpass = 0; game(); return; } if (!due()) { game(); return; }
      e.stopImmediatePropagation(); e.preventDefault(); between(() => { b._mnpass = 1; b.click(); }); }, true); };
  // the "next stage" button at the end of a match: the next stage may be paid
  const guardNext = () => { const b = document.getElementById('tnext'); if (!b || b._mnn) return; b._mnn = 1;
    b.addEventListener('click', (e) => { const T0 = window.TOUR; const n = T0 ? T0.i + 1 : 0; if (!isFull() && n >= CFG.FREE_STAGES) { e.stopImmediatePropagation(); e.preventDefault(); buy(why()); } }, true); };

  const wire = () => {
    guardGrid('tourgrid'); guardGrid('arenagrid'); guardNext();
    ['again', 'tnext', 'play'].forEach((id) => gate(document.getElementById(id)));
    document.querySelectorAll('#modes .mb').forEach((b) => { if (b.dataset.m !== 'match') gate(b); });
    new MutationObserver(markAll).observe(document.getElementById('arenapick') || document.body, { attributes: true, attributeFilter: ['hidden'] });
    const fb = document.getElementById('fullbtn'); if (fb) fb.onclick = () => { fx('press'); if (full) panel(`<h2>${T('PEŁNA WERSJA', 'FULL VERSION')}</h2><p>${T('Masz pełną wersję. Dziękujemy!', 'You own the full version. Thank you!')}</p>`); else buy(); };
    const pb = document.getElementById('adprivbtn'); if (pb) pb.onclick = () => { fx('press'); privacy(); };
    markAll(); };

  window.MONET = { full: isFull, buy: (w) => buy(w), between, game, due, gate, FREE_BOARDS: CFG.FREE_BOARDS, FREE_STAGES: CFG.FREE_STAGES, active: ACTIVE, refresh: markAll };
  document.documentElement.classList.toggle('fullver', isFull());
  const start = () => { wire(); if (!ACTIVE) return; loadPrice(); restore(false).then(() => { if (isFull()) return; const wait = () => { const busy = ['obg', 'intro', 'langpick'].some((id) => { const el = document.getElementById(id); return el && !el.hidden && el.getClientRects().length; }); if (busy) setTimeout(wait, 1000); else setTimeout(initAds, 800); }; wait(); });
    try { NP()?.addListener?.('transactionUpdated', (t) => { if (owns([t])) setFull(true); }); } catch (e) {} };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
