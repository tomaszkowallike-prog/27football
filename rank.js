// Online ranking (RANKING): after a training the player can sign the score with three letters, arcade style,
// and see the top list. Scores live in a Supabase table (pixels_scores) that only takes three capital letters
// and a sane score; the publishable key below can read and add scores, nothing else.
(() => {
  const URL_ = 'https://vcqvzwdmxzgmtsrmxkez.supabase.co/rest/v1', KEY = 'sb_publishable_3sza0pzxfYY6ke5FhcT2QQ_TRtK1Jh9';
  const $ = (id) => document.getElementById(id), EN = () => window.LANG === 'en', T = (pl, en) => (EN() ? en : pl);
  const BAD = ['KUR', 'CHJ', 'HUJ', 'HUY', 'JEB', 'JBC', 'CIP', 'PIZ', 'PZD', 'FUK', 'FCK', 'FUC', 'SEX', 'ASS', 'DIK', 'KKK', 'NAZ', 'CUM', 'FAG', 'NIG', 'WTF', 'SSS', 'KUT', 'DUP', 'CWL', 'SUK', 'GEJ', 'PED', 'ZYD'];
  // name, unit; bieg is a time in hundredths of a second, lower is better
  const GAMES = { kapki: ['KAPKI', 'KEEPY-UPS', 'kapek', 'touches'], bieg1: ['BIEG · 1 OKR.', 'RACE · 1 LAP', 's', 's'], bieg3: ['BIEG · 3 OKR.', 'RACE · 3 LAPS', 's', 's'],
    bieg5: ['BIEG · 5 OKR.', 'RACE · 5 LAPS', 's', 's'], karne: ['KARNE', 'PENALTIES', 'goli', 'goals'], paluchy: ['PALUCHY', 'FINGERS', 'rund', 'rounds'] };
  const TABS = [['kapki', 'KAPKI', 'KEEPY-UPS'], ['bieg3', 'BIEG', 'RACE'], ['karne', 'KARNE', 'PENALTIES'], ['paluchy', 'PALUCHY', 'FINGERS']];
  const low = (g) => g.startsWith('bieg'), fmt = (g, v) => (low(g) ? (v / 100).toFixed(2) : String(v));
  const best = (g) => { try { return +localStorage.getItem('rank_best_' + g) || 0; } catch (e) { return 0; } };
  const better = (g, v) => { const b = best(g); return !b || (low(g) ? v < b : v > b); };
  // the preview inside Claude blocks connections to other servers, so the ranking cannot work there (it works in the app and on the web page)
  const PREVIEW = (() => { try { return /claude\.ai|claudeusercontent|anthropic/.test(location.hostname + ' ' + document.referrer + ' ' + [...(location.ancestorOrigins || [])].join(' ')); } catch (e) { return false; } })();
  const NOPE = () => T('Ranking online nie działa w podglądzie gry w Claude. Zadziała w aplikacji na telefonie i na stronie gry.', 'The online ranking does not work in the game preview in Claude. It works in the phone app and on the game web page.');
  const H = { apikey: KEY, 'Content-Type': 'application/json' };
  const api = (path, body, extra = {}) => fetch(URL_ + path, { method: 'POST', headers: { ...H, ...extra }, body: JSON.stringify(body) })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.status === 201 || r.status === 204 ? null : r.json(); });
  const top = (g) => api('/rpc/pixels_top', { g, lim: 20 });
  const send = (nick, game, score) => api('/pixels_scores', { nick, game, score }, { Prefer: 'return=minimal' });
  // no internet: the score waits in a queue on the phone and goes out by itself once the connection is back
  const QK = 'rank_queue', qGet = () => { try { return JSON.parse(localStorage.getItem(QK) || '[]'); } catch (e) { return []; } },
    qSet = (q) => { try { localStorage.setItem(QK, JSON.stringify(q.slice(-30))); } catch (e) {} };
  const queue = (nick, game, score) => { const q = qGet(); q.push({ nick, game, score }); qSet(q); };
  let flushing = false;
  const flush = () => { if (flushing || navigator.onLine === false) return; const q = qGet(); if (!q.length) return; flushing = true;
    const one = () => { const q2 = qGet(); if (!q2.length) { flushing = false; return; } const it = q2[0];
      send(it.nick, it.game, it.score).then(() => { qSet(qGet().slice(1)); one(); }).catch(() => { flushing = false; }); };
    one(); };
  addEventListener('online', flush); setTimeout(flush, 4000); setInterval(flush, 60000);

  const css = document.createElement('style'); css.textContent = `
  #rank { position: fixed; inset: 0; z-index: 70; display: grid; place-items: center; background: rgba(6,4,18,.72); font-family: "Press Start 2P", monospace; color: #fff; }
  #rank[hidden] { display: none; }
  #rank .rb { position: relative; width: min(94vw, 600px); height: min(90vh, 560px); display: flex; flex-direction: column; overflow: hidden; padding: 20px 20px 16px; text-align: center; color: #2a1060;
    background: repeating-linear-gradient(135deg, #d8f3ff 0 14px, #bfe9ff 14px 28px) 0 0 / 39.6px 39.6px; animation: rkslide 3s linear infinite;
    box-shadow: inset 0 0 0 4px #4aa8ff, inset 0 0 0 8px #2a1060, inset 0 0 0 11px #ffd21a, 8px 8px 0 0 #1a1030; }
  @keyframes rkslide { to { background-position: -39.6px 0; } }
  #rank .rb.ask { height: auto; max-height: 94vh; width: min(96vw, 760px); overflow: hidden; }
  /* the initials window: letters on the left, buttons on the right, so it fits a low phone screen without scrolling */
  #rank .acols { display: flex; align-items: center; justify-content: center; gap: 18px; flex-wrap: wrap; }
  #rank .abtn { display: flex; flex-direction: column; align-items: stretch; gap: 8px; min-width: 200px; max-width: 280px; } #rank .abtn .go { margin: 0; }
  #rank .abtn .msg { margin: 0; min-height: 0; } #rank .abtn .msg:empty { display: none; }
  @media (max-height: 520px) { #rank .rb.ask { padding: 14px 18px 20px; } #rank .rb.ask h3 { margin-bottom: 2px; } #rank .rb.ask .sub { margin-bottom: 4px; } #rank .score { margin-bottom: 6px; }
    #rank .slot b { height: 48px; font-size: 26px; } #rank .slot button { height: 28px; } #rank .slots { margin: 2px 0 4px; } #rank .abtn .go { padding: 9px 12px; } }
  #rank .rb ol { flex: 1; min-height: 0; overflow-y: auto; }
  #rank h3 { margin: 2px 40px 8px; font-size: clamp(13px, 2.6vw, 20px); color: #8a2ad8; text-shadow: 2px 2px 0 #fff; letter-spacing: .08em; } #rank .sub { font-size: clamp(7px, 1.4vw, 10px); color: #4a2a8a; line-height: 1.8; margin: 0 0 8px; }
  #rank .rx { position: absolute; right: 16px; top: 16px; width: 34px; height: 34px; font: 12px "Press Start 2P", monospace; color: #fff; background: #e8302a; border: 3px solid #000; cursor: pointer; }
  #rank .slots { display: flex; justify-content: center; gap: 14px; margin: 6px 0 14px; }
  #rank .slot { display: flex; flex-direction: column; align-items: center; gap: 6px; }
  #rank .slot button { width: 52px; height: 34px; font: 14px "Press Start 2P", monospace; color: #1a1030; background: #3ce6c8; border: 3px solid #000; box-shadow: 0 3px 0 #000; cursor: pointer; }
  #rank .slot b { display: grid; place-items: center; width: 52px; height: 62px; font-size: 34px; color: #ffe14a; background: #1a1540; border: 3px solid #7a6ad8; }
  #rank .slot.on b { border-color: #ff4fb8; box-shadow: 0 0 0 3px #ff4fb8; }
  #rank .score { font-size: clamp(9px, 1.8vw, 13px); margin: 0 0 12px; } #rank .score em { font-style: normal; color: #8a2ad8; }
  #rank .go { font: clamp(10px, 1.8vw, 13px) "Press Start 2P", monospace; padding: 12px 18px; margin: 4px; color: #1a1030; background: #6ee05a; border: 3px solid #000; box-shadow: 0 4px 0 #000; cursor: pointer; }
  #rank .go.ghost { background: #d8d4e8; } #rank .go:disabled { opacity: .5; }
  #rank ol { list-style: none; margin: 0 0 12px; padding: 0; font-size: clamp(8px, 1.6vw, 12px); text-align: left; }
  #rank li { display: grid; grid-template-columns: 3.2em 1fr auto; gap: 8px; padding: 7px 8px; margin: 0 0 4px; background: #ffffffb0; box-shadow: inset 0 0 0 2px #2a1060; }
  #rank li:nth-child(1) span:first-child { color: #d89a00; } #rank li:nth-child(2) span:first-child { color: #7a7a90; } #rank li:nth-child(3) span:first-child { color: #c0602a; }
  #rank li.me { background: #ff4fb8; color: #1a1030; } #rank li.me span { color: #1a1030 !important; } #rank li span:last-child { color: #8a2ad8; } #rank li.me span:last-child { color: #1a1030; }
  #rank .tabs { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 0 0 8px; } #rank .tabs button, #rank .laps button { font: clamp(7px, 1.4vw, 10px) "Press Start 2P", monospace; padding: 8px 9px; color: #1a1030; background: #fff; border: 3px solid #2a1060; box-shadow: 0 3px 0 #2a1060; cursor: pointer; }
  #rank .tabs button:nth-child(4n+1) { background: #ff8ab8; } #rank .tabs button:nth-child(4n+2) { background: #5be36e; } #rank .tabs button:nth-child(4n+3) { background: #ffb04a; } #rank .tabs button:nth-child(4n+4) { background: #c8a8ff; } #rank .laps button { background: #9fe0ff; }
  #rank .laps.off { visibility: hidden; }
  #rank .tabs button.on, #rank .laps button.on { color: #1a1030; background: #ffe14a !important; border-color: #000; box-shadow: 0 0 0 3px #fff, 0 3px 0 3px #2a1060; } #rank .laps { display: flex; justify-content: center; gap: 6px; margin: 0 0 8px; }
  #rank .msg { font-size: clamp(8px, 1.5vw, 11px); color: #d82a5a; line-height: 1.8; min-height: 1em; margin: 0 0 10px; }`;
  document.head.appendChild(css);
  const ov = document.createElement('div'); ov.id = 'rank'; ov.hidden = true; ov.innerHTML = '<div class="rb"></div>'; document.body.appendChild(ov);
  const box = ov.querySelector('.rb'), close = () => { ov.hidden = true; };
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); e.stopPropagation(); });
  // the games under the dialog listen for taps too: keep them out
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach((t) => ov.addEventListener(t, (e) => e.stopPropagation()));

  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let nick = ['A', 'A', 'A'], at = 0, pending = null, sent = false;
  try { const s = localStorage.getItem('rank_nick'); if (/^[A-Z]{3}$/.test(s)) nick = [...s]; } catch (e) {}
  const beep = () => window.SZFX?.drip?.();
  const slots = () => box.querySelector('.slots').innerHTML = nick.map((c, i) => `<div class="slot${i === at ? ' on' : ''}" data-i="${i}"><button data-d="-1" aria-label="up">▲</button><b>${c}</b><button data-d="1" aria-label="down">▼</button></div>`).join('');
  const roll = (i, d) => { nick[i] = A[(A.indexOf(nick[i]) + d + 26) % 26]; at = i; beep(); slots(); };

  // sign the score: three letters picked with the arrows (or typed), then send
  const ask = (game, score) => { pending = { game, score }; sent = false; at = 0; const G = GAMES[game];
    box.classList.add('ask'); box.innerHTML = `<button class="rx">✕</button><h3>${T('WPISZ SWOJE INICJAŁY', 'ENTER YOUR INITIALS')}</h3><p class="sub">${T('3 litery. Twój wynik trafi do rankingu online.', '3 letters. Your score goes to the online ranking.')}</p>
      <div class="acols"><div><p class="score">${T(G[0], G[1])}: <em>${fmt(game, score)}</em> ${T(G[2], G[3])}</p><div class="slots"></div></div>
      <div class="abtn"><p class="msg"></p><button class="go" id="rsend">${T('ZAPISZ', 'SAVE')}</button><button class="go ghost" id="rlist">${T('RANKING', 'RANKING')}</button><button class="go ghost" id="rskip">${T('NIE, DZIĘKI', 'NO, THANKS')}</button></div></div>`;
    slots(); ov.hidden = false;
    box.querySelector('.rx').onclick = close;
    box.querySelector('.slots').onclick = (e) => { const s = e.target.closest('.slot'); if (!s) return; const b = e.target.closest('button'); if (b) roll(+s.dataset.i, +b.dataset.d); else { at = +s.dataset.i; slots(); } };
    $('rlist').onclick = () => show(game); $('rskip').onclick = close;
    $('rsend').onclick = () => { const n = nick.join(''), m = box.querySelector('.msg');
      if (BAD.includes(n)) { m.textContent = T('Wybierz inne litery.', 'Pick other letters.'); return; }
      if (sent) return; $('rsend').disabled = true; m.style.color = '#4a2a8a'; m.textContent = T('Wysyłam...', 'Sending...');
      try { localStorage.setItem('rank_nick', n); } catch (e) {}
      send(n, game, score).then(() => { sent = true; if (better(game, score)) try { localStorage.setItem('rank_best_' + game, score); } catch (e) {} window.SZFX?.coin?.(); show(game, { nick: n, score, game }); })
        .catch(() => { sent = true; queue(n, game, score); if (better(game, score)) try { localStorage.setItem('rank_best_' + game, score); } catch (e) {}
          m.style.color = '#1a7a2a'; m.textContent = PREVIEW ? NOPE() : T('Brak internetu. Wynik zapisany w telefonie, wyślę go sam, gdy wróci połączenie.', 'No internet. Score saved on the phone, it will be sent when you are back online.'); }); }; };

  // the top 20, best score per three letters; your own line lights up pink
  const show = (game = 'kapki', me) => { const G = GAMES[game] || GAMES.kapki;
    const tabs = TABS.map(([g, pl, en]) => `<button data-g="${g}" class="${(low(g) ? low(game) : g === game) ? 'on' : ''}">${T(pl, en)}</button>`).join('');
    const laps = `<div class="laps${low(game) ? '' : ' off'}">${[1, 3, 5].map((n) => `<button data-g="bieg${n}" class="${game === 'bieg' + n ? 'on' : ''}">${n} ${T(n === 1 ? 'OKRĄŻENIE' : n === 3 ? 'OKRĄŻENIA' : 'OKRĄŻEŃ', n === 1 ? 'LAP' : 'LAPS')}</button>`).join('')}</div>`;
    box.classList.remove('ask'); box.innerHTML = `<button class="rx">✕</button><h3>${T('RANKING', 'RANKING')}</h3><div class="tabs">${tabs}</div>${laps}<p class="sub">${T('Najlepsi gracze na świecie', 'Best players in the world')}${low(game) ? T(' · najszybsze czasy', ' · fastest times') : ''}</p><ol><li><span></span><span>${T('Ładuję...', 'Loading...')}</span><span></span></li></ol>
      ${pending && !sent ? `<button class="go ghost" id="rback">${T('◀ WRÓĆ', '◀ BACK')}</button>` : ''}`;
    ov.hidden = false; box.querySelector('.rx').onclick = close;
    box.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => { window.SZFX?.drip?.(); show(b.dataset.g, me); }));
    const rbk = $('rback'); if (rbk) rbk.onclick = () => ask(pending.game, pending.score);
    top(game).then((rows) => { const ol = box.querySelector('ol'); if (!ol) return; if (!rows || !rows.length) { ol.innerHTML = `<li><span></span><span>${T('Jeszcze nikt. Bądź pierwszy!', 'Nobody yet. Be the first!')}</span><span></span></li>`; return; }
      ol.innerHTML = ''; rows.forEach((r, i) => { const li = document.createElement('li'); if (me && r.nick === me.nick && game === me.game) li.className = 'me';
        ['#' + (i + 1), r.nick, fmt(game, r.score) + (low(game) ? ' s' : '')].forEach((v) => { const s = document.createElement('span'); s.textContent = v; li.appendChild(s); }); ol.appendChild(li); }); })
      .catch(() => { const ol = box.querySelector('ol'); if (ol) ol.innerHTML = `<li><span></span><span>${PREVIEW ? NOPE() : T('Brak połączenia z rankingiem. Sprawdź internet.', 'No connection to the ranking. Check the internet.')}</span><span></span></li>`; }); };

  // after bieg / karne / paluchy: offer to sign the score when it beats your own best sent so far
  const offer = (game, score) => { if (!(score > 0) || !GAMES[game] || !better(game, score)) return; setTimeout(() => { if (ov.hidden) ask(game, score); }, 1600); };

  addEventListener('keydown', (e) => { if (ov.hidden) return; e.stopPropagation(); const k = e.key.toUpperCase();
    if (e.key === 'Escape') { close(); return; } if (!box.querySelector('.slots')) return;
    if (/^[A-Z]$/.test(k)) { nick[at] = k; at = Math.min(2, at + 1); beep(); slots(); }
    else if (e.key === 'ArrowLeft') { at = Math.max(0, at - 1); slots(); } else if (e.key === 'ArrowRight') { at = Math.min(2, at + 1); slots(); }
    else if (e.key === 'ArrowUp') roll(at, -1); else if (e.key === 'ArrowDown') roll(at, 1); else if (e.key === 'Enter') $('rsend')?.click(); }, true);

  window.RANK = { ask, show, offer, flush };
})();
