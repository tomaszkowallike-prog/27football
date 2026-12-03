// Dominik's club flat: a top-down flat you walk around (bed, computer, TV with the console, shower, fridge,
// wardrobe, trophies, gym). It keeps its own life stats: energy, freshness and food. Every real match uses them
// up, and when the energy runs low the next match is blocked until Dominik rests in the flat.
// The TV runs PIXEL CUP; each match won in the real game unlocks its next level.
(() => {
  const EN = () => window.LANG === 'en', T = (pl, en) => (EN() ? en : pl);
  const A = (n) => `mieszkanie/m${String(n).padStart(3, '0')}.webp?v=1`;
  const img = (s) => { const i = new Image(); i.src = s; return i; };
  const KEY = '27-apartment-v1', TIRED = 20;
  let S = { en: 100, hy: 100, hu: 100, str: 1, tv: false, pc: false };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} hud(); };
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));

  // ---- the overlay ----
  const css = document.createElement('style');
  css.textContent = `
  #flat { position: fixed; inset: 0; z-index: 30; background: #111522; color: #fff; font: 700 14px "Pixelify Sans", monospace; display: flex; flex-direction: column; align-items: center; overflow: hidden; user-select: none; }
  #flat[hidden], #flat [hidden] { display: none !important; }
  #flat .fh { width: 100%; display: flex; align-items: center; justify-content: flex-end; gap: 14px; padding: 4px 10px 4px 8px; min-height: 40px; background: repeating-linear-gradient(135deg, #2f1c64 0 14px, #26164f 14px 28px) 0 0 / 39.6px 39.6px; animation: fpstr 3s linear infinite; box-shadow: inset 0 -3px 0 #1a0f3a; flex-wrap: wrap; }
  #flat .fhud { position: relative; width: 460px; aspect-ratio: 2172 / 275; max-width: calc(100vw - 130px); height: auto; background: url(mieszkanie/hud_empty.webp?v=1) 0 0 / 100% 100%; image-rendering: pixelated; }
  #flat .fhud i { position: absolute; inset: 0; background: url(mieszkanie/hud_full.webp?v=1) 0 0 / 100% 100%; image-rendering: pixelated; transition: clip-path .4s steps(3); }
  @media (max-height: 420px) { #flat .fhud { width: 400px; } }
  #flat .fh .bar { width: 70px; height: 10px; background: #0b0e18; border: 2px solid #000; position: relative; }
  #flat .fh .bar i { position: absolute; inset: 0; right: auto; background: #4ad860; }
  #flat .fh .bar.low i { background: #ff4a3a; }
  #flat .fh > .fback { position: static; flex: none; display: flex; align-items: center; height: 30px; padding: 0 9px; border: 0; color: #fff; background: #2d4a33; box-shadow: inset 0 0 0 3px #b5c77a;
    font: clamp(7px, .9vw, 10px) "Press Start 2P", monospace; white-space: nowrap; }
  #flat .fh > .fback:active { transform: translateY(2px); }
  /* the info strip between LEAVE and Dominik's stats: clock, task of the day, coins, mail, ready-for-a-match */
  #flat .finfo { display: flex; align-items: center; gap: 6px; margin-right: auto; min-width: 0; flex-wrap: nowrap; }
  #flat .finfo > button { position: relative; display: flex; align-items: center; gap: 6px; height: 30px; padding: 0 8px; border: 0; color: #fff; background: #1a1040; box-shadow: inset 0 0 0 3px var(--b, #7a6ad8);
    font: clamp(7px, .9vw, 10px) "Press Start 2P", monospace; white-space: nowrap; cursor: pointer; transform: none; }
  #flat .finfo > button:active { transform: translateY(2px); }
  #flat .fclock { --b: #ffb21a; } #flat .fclock.moon { --b: #a46ef0; } #flat .fcoins { --b: #ffd21a; color: #ffe14a !important; } #flat .fmail { --b: #ff5aa0; } #flat .fready { --b: #5be36e; color: #6ee05a !important; }
  #flat .fready.no { --b: #ff4a4a; color: #ff8a8a !important; animation: frdy 1s steps(2) infinite; } @keyframes frdy { 50% { opacity: .55; } }
  #flat .ftask { --b: #3ce6c8; min-width: 0; flex-shrink: 1; font: 500 clamp(11px, 1.3vw, 14px) "Pixelify Sans", monospace !important; } #flat .ftask b { font: clamp(7px, .8vw, 9px) "Press Start 2P", monospace; color: #3ce6c8; } #flat .ftask em { font-style: normal; font: clamp(7px, .8vw, 9px) "Press Start 2P", monospace; color: #ffe14a; }
  #flat .ftask.done { --b: #ffd21a; } #flat .ftask .tx { overflow: hidden; text-overflow: ellipsis; }
  #flat .fcoin { width: 12px; height: 12px; flex: none; background: #ffd21a; box-shadow: inset -3px -3px 0 #c8900a, inset 3px 3px 0 #fff6a0, 0 0 0 2px #1a1030; }
  #flat .fbadge { position: absolute; top: -7px; right: -7px; background: #ff4a4a; color: #fff; font-size: 8px; padding: 3px 4px; box-shadow: 0 0 0 2px #1a1030; }
  #flat .finfo svg { flex: none; image-rendering: pixelated; }
  #flat .fh { flex-wrap: nowrap; } #flat .fhud { flex: none; } #flat .finfo { overflow: visible; }
  @media (max-width: 1000px) { #flat .ftask .tx, #flat .finfo > .fready, #flat .fclock .day { display: none; } #flat .finfo { gap: 4px; } #flat .finfo > button { padding: 0 6px; } }
  @media (max-width: 760px) { #flat .ftask b { display: none; } }
  #flat button { background: #294b35; color: #fff; border: 3px solid #b5c77a; box-shadow: 0 3px #101510; padding: 7px 10px; font: inherit; cursor: pointer; touch-action: none; }
  #flat button:active { transform: translateY(2px); box-shadow: none; }
  #flat .fstage { position: relative; flex: 1; width: 100%; display: grid; place-items: center; min-height: 0; overflow: hidden; background: url(side_a_black.png) 0 0 / 192px 192px repeat, #fff; image-rendering: pixelated; animation: side90up 8s linear infinite; }
  #flat .fstage::before { content: ''; position: absolute; inset: 0; background: url(side_b_black.png) 0 0 / 192px 192px repeat; image-rendering: pixelated; animation: side90up 8s linear infinite, side90blink .9s steps(1) infinite; pointer-events: none; }
  #flat canvas { box-shadow: 0 0 0 4px #111; }
  #flat canvas { image-rendering: pixelated; display: block; position: absolute; }
  #flat .fhint { position: absolute; top: 6px; left: 50%; translate: -50% 0; color: #ffe36a; background: #000a; padding: 3px 10px; white-space: nowrap; pointer-events: none; }
  #flat .fjoy { position: absolute; left: 12px; bottom: 12px; width: 120px; height: 120px; background: url(joy_base.png) center / 100% 100% no-repeat; image-rendering: pixelated; touch-action: none; z-index: 1; }
  #flat .fjoy i { position: absolute; left: 50%; top: 50%; width: 46%; height: 46%; margin: -23% 0 0 -23%; background: url(joy_knob.png) center / 100% 100% no-repeat; image-rendering: pixelated; }
  #flat .fact { z-index: 1; position: absolute; right: 16px; bottom: 18px; width: 96px; height: 96px; padding: 0 0 6px; border: 0; border-radius: 0; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' shape-rendering='crispEdges'%3E%3Crect x='8' y='1' width='8' height='1' fill='%23111'/%3E%3Crect x='6' y='2' width='3' height='1' fill='%23111'/%3E%3Crect x='9' y='2' width='6' height='1' fill='%23ffd040'/%3E%3Crect x='15' y='2' width='3' height='1' fill='%23111'/%3E%3Crect x='5' y='3' width='2' height='1' fill='%23111'/%3E%3Crect x='7' y='3' width='2' height='1' fill='%23ffd040'/%3E%3Crect x='9' y='3' width='6' height='1' fill='%23ffb21a'/%3E%3Crect x='15' y='3' width='2' height='1' fill='%23ffd040'/%3E%3Crect x='17' y='3' width='2' height='1' fill='%23111'/%3E%3Crect x='4' y='4' width='1' height='1' fill='%23111'/%3E%3Crect x='5' y='4' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='6' y='4' width='5' height='1' fill='%23ffe98a'/%3E%3Crect x='11' y='4' width='6' height='1' fill='%23ffb21a'/%3E%3Crect x='17' y='4' width='2' height='1' fill='%23ffd040'/%3E%3Crect x='19' y='4' width='1' height='1' fill='%23111'/%3E%3Crect x='3' y='5' width='1' height='1' fill='%23111'/%3E%3Crect x='4' y='5' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='5' y='5' width='3' height='1' fill='%23ffe98a'/%3E%3Crect x='8' y='5' width='1' height='1' fill='%23fff6c0'/%3E%3Crect x='9' y='5' width='3' height='1' fill='%23ffe98a'/%3E%3Crect x='12' y='5' width='6' height='1' fill='%23ffb21a'/%3E%3Crect x='18' y='5' width='2' height='1' fill='%23ffd040'/%3E%3Crect x='20' y='5' width='1' height='1' fill='%23111'/%3E%3Crect x='2' y='6' width='2' height='1' fill='%23111'/%3E%3Crect x='4' y='6' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='5' y='6' width='1' height='1' fill='%23ffe98a'/%3E%3Crect x='6' y='6' width='5' height='1' fill='%23fff6c0'/%3E%3Crect x='11' y='6' width='1' height='1' fill='%23ffe98a'/%3E%3Crect x='12' y='6' width='7' height='1' fill='%23ffb21a'/%3E%3Crect x='19' y='6' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='20' y='6' width='2' height='1' fill='%23111'/%3E%3Crect x='2' y='7' width='1' height='1' fill='%23111'/%3E%3Crect x='3' y='7' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='4' y='7' width='2' height='1' fill='%23ffe98a'/%3E%3Crect x='6' y='7' width='5' height='1' fill='%23fff6c0'/%3E%3Crect x='11' y='7' width='2' height='1' fill='%23ffe98a'/%3E%3Crect x='13' y='7' width='7' height='1' fill='%23ffb21a'/%3E%3Crect x='20' y='7' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='21' y='7' width='1' height='1' fill='%23111'/%3E%3Crect x='1' y='8' width='2' height='1' fill='%23111'/%3E%3Crect x='3' y='8' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='4' y='8' width='2' height='1' fill='%23ffe98a'/%3E%3Crect x='6' y='8' width='5' height='1' fill='%23fff6c0'/%3E%3Crect x='11' y='8' width='2' height='1' fill='%23ffe98a'/%3E%3Crect x='13' y='8' width='7' height='1' fill='%23ffb21a'/%3E%3Crect x='20' y='8' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='21' y='8' width='2' height='1' fill='%23111'/%3E%3Crect x='1' y='9' width='1' height='1' fill='%23111'/%3E%3Crect x='2' y='9' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='3' y='9' width='2' height='1' fill='%23ffb21a'/%3E%3Crect x='5' y='9' width='1' height='1' fill='%23ffe98a'/%3E%3Crect x='6' y='9' width='5' height='1' fill='%23fff6c0'/%3E%3Crect x='11' y='9' width='1' height='1' fill='%23ffe98a'/%3E%3Crect x='12' y='9' width='9' height='1' fill='%23ffb21a'/%3E%3Crect x='21' y='9' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='22' y='9' width='1' height='1' fill='%23111'/%3E%3Crect x='1' y='10' width='1' height='1' fill='%23111'/%3E%3Crect x='2' y='10' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='3' y='10' width='2' height='1' fill='%23ffb21a'/%3E%3Crect x='5' y='10' width='3' height='1' fill='%23ffe98a'/%3E%3Crect x='8' y='10' width='1' height='1' fill='%23fff6c0'/%3E%3Crect x='9' y='10' width='3' height='1' fill='%23ffe98a'/%3E%3Crect x='12' y='10' width='9' height='1' fill='%23ffb21a'/%3E%3Crect x='21' y='10' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='22' y='10' width='1' height='1' fill='%23111'/%3E%3Crect x='1' y='11' width='1' height='1' fill='%23111'/%3E%3Crect x='2' y='11' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='3' y='11' width='3' height='1' fill='%23ffb21a'/%3E%3Crect x='6' y='11' width='5' height='1' fill='%23ffe98a'/%3E%3Crect x='11' y='11' width='10' height='1' fill='%23ffb21a'/%3E%3Crect x='21' y='11' width='1' height='1' fill='%23ffd040'/%3E%3Crect x='22' y='11' width='1' height='1' fill='%23111'/%3E%3Crect x='1' y='12' width='1' height='1' fill='%23111'/%3E%3Crect x='2' y='12' width='1' height='1' fill='%23c8600a'/%3E%3Crect x='3' y='12' width='18' height='1' fill='%23ffb21a'/%3E%3Crect x='21' y='12' width='1' height='1' fill='%23c8600a'/%3E%3Crect x='22' y='12' width='1' height='1' fill='%23111'/%3E%3Crect x='1' y='13' width='1' height='1' fill='%23111'/%3E%3Crect x='2' y='13' width='1' height='1' fill='%23c8600a'/%3E%3Crect x='3' y='13' width='18' height='1' fill='%23ffb21a'/%3E%3Crect x='21' y='13' width='1' height='1' fill='%23c8600a'/%3E%3Crect x='22' y='13' width='1' height='1' fill='%23111'/%3E%3Crect x='1' y='14' width='1' height='1' fill='%23111'/%3E%3Crect x='2' y='14' width='1' height='1' fill='%23c8600a'/%3E%3Crect x='3' y='14' width='18' height='1' fill='%23ffb21a'/%3E%3Crect x='21' y='14' width='1' height='1' fill='%23c8600a'/%3E%3Crect x='22' y='14' width='1' height='1' fill='%23111'/%3E%3Crect x='1' y='15' width='2' height='1' fill='%23111'/%3E%3Crect x='3' y='15' width='1' height='1' fill='%23c8600a'/%3E%3Crect x='4' y='15' width='16' height='1' fill='%23ffb21a'/%3E%3Crect x='20' y='15' width='1' height='1' fill='%23c8600a'/%3E%3Crect x='21' y='15' width='2' height='1' fill='%23111'/%3E%3Crect x='2' y='16' width='1' height='1' fill='%23111'/%3E%3Crect x='3' y='16' width='1' height='1' fill='%23c8600a'/%3E%3Crect x='4' y='16' width='16' height='1' fill='%23ffb21a'/%3E%3Crect x='20' y='16' width='1' height='1' fill='%23c8600a'/%3E%3Crect x='21' y='16' width='1' height='1' fill='%23111'/%3E%3Crect x='2' y='17' width='2' height='1' fill='%23111'/%3E%3Crect x='4' y='17' width='1' height='1' fill='%23c8600a'/%3E%3Crect x='5' y='17' width='14' height='1' fill='%23ffb21a'/%3E%3Crect x='19' y='17' width='1' height='1' fill='%23c8600a'/%3E%3Crect x='20' y='17' width='2' height='1' fill='%23111'/%3E%3Crect x='3' y='18' width='1' height='1' fill='%23111'/%3E%3Crect x='4' y='18' width='16' height='1' fill='%23c8600a'/%3E%3Crect x='20' y='18' width='1' height='1' fill='%23111'/%3E%3Crect x='4' y='19' width='1' height='1' fill='%23111'/%3E%3Crect x='5' y='19' width='14' height='1' fill='%23c8600a'/%3E%3Crect x='19' y='19' width='1' height='1' fill='%23111'/%3E%3Crect x='5' y='20' width='2' height='1' fill='%23111'/%3E%3Crect x='7' y='20' width='10' height='1' fill='%23c8600a'/%3E%3Crect x='17' y='20' width='2' height='1' fill='%23111'/%3E%3Crect x='6' y='21' width='3' height='1' fill='%23111'/%3E%3Crect x='9' y='21' width='6' height='1' fill='%23c8600a'/%3E%3Crect x='15' y='21' width='3' height='1' fill='%23111'/%3E%3Crect x='8' y='22' width='8' height='1' fill='%23111'/%3E%3C/svg%3E") center / 100% 100% no-repeat; image-rendering: pixelated; filter: drop-shadow(0 4px 0 #111); font: 10px "Press Start 2P", monospace; color: #fff; text-shadow: 2px 0 0 #111, -2px 0 0 #111, 0 2px 0 #111, 0 -2px 0 #111, 2px 2px 0 #111; -webkit-font-smoothing: none; font-smooth: never; }
  #flat .fact:active, #flat .fact.down { transform: translateY(4px); filter: drop-shadow(0 0 0 #111); }
  #flat .fact.near { animation: actpulse .6s steps(2) infinite; } @keyframes actpulse { 50% { filter: drop-shadow(0 4px 0 #111) brightness(1.2); } }
  #flat .fmodal { position: absolute; inset: 0; background: #090d19d9; display: grid; place-items: center; padding: 10px; z-index: 2; }
  /* the action windows (eat, wash, sleep, gym...): light pink with diagonal stripes drifting left, a coloured pixel frame, a red X to close */
  #flat .fpanel { position: relative; width: min(94%, 480px); max-height: 94%; overflow: auto; padding: 18px 18px 16px; text-align: center; color: #3a1270; clip-path: var(--notch, none);
    background: repeating-linear-gradient(135deg, #ffe0f0 0 14px, #ffcfe7 14px 28px); background-size: 39.6px 39.6px; animation: fpslide 3s linear infinite, fpin .25s steps(4) both;
    box-shadow: inset 0 0 0 4px #ff5aa0, inset 0 0 0 8px #3a1270, inset 0 0 0 11px #ffd21a, inset 0 -12px 0 11px rgba(120,20,90,.12); font: 500 15px "Pixelify Sans", monospace; }
  @keyframes fpslide { to { background-position: -39.6px 0; } } @keyframes fpin { from { transform: scale(.4); } }
  #flat .fpanel h2 { margin: 6px 34px 12px; font: 400 clamp(12px, 2vw, 16px) "Press Start 2P", monospace; color: #8a2ad8; text-shadow: 2px 2px 0 #fff; line-height: 1.4; }
  #flat .fpanel button { margin: 5px; padding: 11px 14px 9px; border: 0; cursor: pointer; font: 400 clamp(9px, 1.4vw, 11px) "Press Start 2P", monospace; color: #1a1030; background: var(--b, #5be36e);
    box-shadow: inset 0 0 0 3px #1a1030, inset 0 -5px 0 3px rgba(0,0,0,.22), inset 0 3px 0 3px rgba(255,255,255,.4); }
  #flat .fpanel button:nth-of-type(4n+2) { --b: #4aa8ff; } #flat .fpanel button:nth-of-type(4n+3) { --b: #ffd21a; } #flat .fpanel button:nth-of-type(4n+4) { --b: #ff8ab8; }
  #flat .fpanel button:active { transform: translateY(3px); }
  #flat .fpanel .fpx { position: absolute; right: 16px; top: 16px; margin: 0; width: 30px; height: 30px; padding: 0; --b: #ff4a4a; color: #fff; font-size: 12px; text-shadow: 1px 1px 0 #7a0a0a; z-index: 2; }
  #flat .fpanel p, #flat .fpanel small { color: #4a1a7a; } #flat .fpanel #fcount { font: 400 13px "Press Start 2P", monospace; color: #8a2ad8; }
  #flat .fscene { position: relative; display: grid; place-items: center; background: #fff; min-height: 60px; font-size: 40px; margin: 0 0 8px; box-shadow: inset 0 0 0 3px #3a1270, 0 4px 0 rgba(58,18,112,.25); }
  #flat .fpanel.side { width: min(96%, 820px); display: grid; grid-template-columns: 1.2fr 1fr; column-gap: 16px; align-items: center; align-content: center; }
  #flat .fpanel.side > * { grid-column: 2; } #flat .fpanel.side > .fscene { grid-column: 1; grid-row: 1 / span 30; margin: 0; align-self: stretch; }
  #flat .fpanel.side > h2 { margin: 6px 30px 10px; } #flat .fpanel.side > button:not(.fpx) { justify-self: center; }
  #flat .fpanel.side .fscene img { max-height: 70vh; } #flat .fpanel.side .fscene { background: #0e0a26; }
  #flat .fscene img { max-width: 100%; max-height: 42vh; image-rendering: pixelated; display: block; }
  #flat .fstat { display: grid; grid-template-columns: auto 1fr auto; gap: 6px 10px; align-items: center; text-align: left; margin: 6px 0; padding: 10px 12px; background: #fff8; box-shadow: inset 0 0 0 2px #ff9ac8; }
  #flat .fcoinbig { display: flex; justify-content: center; align-items: center; gap: 10px; margin: 0 0 8px; font: 400 22px "Press Start 2P", monospace; color: #b07800; text-shadow: 2px 2px 0 #fff; } #flat .fcoinbig .fcoin { width: 18px; height: 18px; }
  #flat .fchart { display: flex; gap: 6px; justify-content: center; align-items: flex-end; height: 90px; margin: 10px 0 4px; padding: 8px 10px 4px; background: #fff8; box-shadow: inset 0 0 0 2px #ff9ac8; }
  #flat .fcd { display: flex; flex-direction: column; align-items: center; gap: 3px; height: 100%; } #flat .fcd b { font: 400 7px "Press Start 2P", monospace; color: #8a2ad8; }
  #flat .fcb { flex: 1; display: flex; align-items: flex-end; gap: 2px; } #flat .fcb i { width: 9px; min-height: 2px; background: #2fbf4a; box-shadow: inset 0 0 0 2px #1a6a2a; } #flat .fcb i.sp { background: #ff5a8a; box-shadow: inset 0 0 0 2px #a01a4a; }
  #flat .fchart { position: relative; } #flat .fleg { position: absolute; left: 8px; top: 6px; text-align: left; font-size: 11px; line-height: 1.35; color: #6a3a9a; }
  #flat .fstat span:nth-child(3n) { font: 400 11px "Press Start 2P", monospace; color: #8a2ad8; }
  #flatpick, #flattired { position: fixed; inset: 0; z-index: 45; background: #090d19e0; display: grid; place-items: center; font: 700 16px "Pixelify Sans", monospace; color: #fff; }
  #flatpick[hidden], #flattired[hidden], #pcwin[hidden] { display: none; }
  #flatpick .fp, #flattired .fp { position: relative; width: min(92%, 440px); padding: 22px 22px 18px; text-align: center; clip-path: var(--notch, none);
    background: repeating-linear-gradient(135deg, rgba(255,255,255,.09) 0 14px, transparent 14px 28px) 0 0 / 39.6px 39.6px, linear-gradient(#3a1f7a, #1c1450 60%, #120d36);
    box-shadow: inset 0 0 0 4px #ffd21a, inset 0 0 0 8px #1a1030, inset 0 0 0 11px #ff5aa0, inset 0 -14px 0 11px rgba(0,0,0,.25); animation: fpin .3s steps(5) both, fpstr 3s linear infinite; }
  @keyframes fpstr { to { background-position: -39.6px 0, 0 0; } }
  @keyframes fpin { from { transform: scale(.3); } }
  #flattired p { font: 400 15px 'Pixelify Sans', monospace; color: #f4ecff; line-height: 1.4; margin: 0 0 6px; }
  #flatpick h2, #flattired h2 { margin: 4px 0 16px; font: 400 clamp(14px, 2.6vw, 20px) "Press Start 2P", monospace; color: #ffd21a; text-shadow: 3px 3px 0 #1a1030; letter-spacing: 1px; }
  #flatpick button, #flattired button { display: block; width: 100%; margin: 10px 0; padding: 14px 12px 12px; border: 0; clip-path: var(--notch, none); cursor: pointer; font: 400 clamp(10px, 1.7vw, 13px) "Press Start 2P", monospace; color: #1a1030;
    background: var(--b, #5be36e); box-shadow: inset 0 0 0 3px #1a1030, inset 0 -7px 0 3px rgba(0,0,0,.28), inset 0 4px 0 3px rgba(255,255,255,.35); }
  #flatpick button:active, #flattired button:active { transform: translateY(3px); }
  #flatpick button.alt, #flattired button.alt { --b: #4aa8ff; } #flatpick button.stay, #flattired button.stay { --b: #ff8ab8; }
  #pcnew { margin: 10px auto 4px; text-align: center; font: 13px "Press Start 2P", monospace; line-height: 1.7; }
  #pcnew b { display: inline-block; animation: pcj .9s steps(2) infinite; text-shadow: 2px 2px 0 #000; }
  #pcnew .pn { display: inline-block; margin-top: 6px; padding: 4px 10px; background: #ffe14a; color: #1a1030; border: 3px solid #000; box-shadow: 3px 3px 0 #000; font-size: 11px; }
  @keyframes pcj { 50% { transform: translateY(-4px); } }
  #pcwin .up { position: relative; background: #17182c; border: 6px solid #000; outline: 4px solid #ffe14a; box-shadow: 10px 10px 0 #000; padding: 18px 22px; text-align: center; max-width: 92vw; animation: upin .4s steps(4); }
  @keyframes upin { from { transform: scale(.3); } }
  #pcwin .upstar { display: grid; grid-template-columns: repeat(9, 9px); gap: 0; width: 81px; margin: 0 auto 10px; animation: upspin 1.2s steps(6) infinite; }
  #pcwin .upstar i { width: 9px; height: 9px; } #pcwin .upstar i.on { background: #ffe14a; box-shadow: inset -2px -2px 0 #e08a00, inset 2px 2px 0 #fff6b0; }
  @keyframes upspin { 50% { transform: scale(1.18) rotate(8deg); filter: drop-shadow(0 0 6px #ffe14a); } }
  #pcwin .upt { font: clamp(14px, 3.6vmin, 24px) "Press Start 2P", monospace; line-height: 1.5; } #pcwin .upt b { display: inline-block; text-shadow: 3px 3px 0 #000; animation: pcj .8s steps(2) infinite; }
  #pcwin .upn { margin: 12px 0; font: 12px "Press Start 2P", monospace; color: #fff; line-height: 1.8; } #pcwin .upn small { font-size: 9px; color: #9fb4ff; }
  #pcwin #pcok { font: 14px "Press Start 2P", monospace; background: #2fbf4a; color: #fff; border: 4px solid #000; box-shadow: 0 5px 0 #000; padding: 10px 26px; cursor: pointer; }
  #pcwin { position: fixed; inset: 0; z-index: 60; background: #000c; display: grid; place-items: center; }
  #pcwin .pw { position: relative; width: min(100vw, 177.7vh); aspect-ratio: 1670 / 941; background: url(mieszkanie/pc_unlock.webp?v=1) center / 100% 100%; animation: pcin .35s ease-out; }
  @keyframes pcin { from { transform: scale(.85); opacity: 0; } }
  #pcwin .ok { position: absolute; left: 37.5%; top: 81%; width: 25%; height: 12%; background: none; border: 0; cursor: pointer; }
  #pcwin .en1, #pcwin .en2 { position: absolute; display: grid; place-items: center; font: 700 3.4vmin "Pixelify Sans", monospace; text-align: center; pointer-events: none; }
  #pcwin .en1 { left: 31%; top: 19.5%; width: 38%; height: 10%; background: #d82a22; color: #fff8d8; font-size: 5vmin; }
  #pcwin .en2 { left: 25%; top: 34%; width: 50%; height: 12%; background: #142a6e; color: #fff; }
  #retroFrame { position: fixed; inset: 0; width: 100%; height: 100%; border: 0; z-index: 70; background: #111; }`;
  document.head.appendChild(css);
  // the coin window also opens from the locker room: the same pink panel, outside the flat (#coinov)
  { const want = /\.(fpanel|fcoin|fcoinbig|fstat|fchart|fcd|fcb|fleg)\b/, out = [];
    css.textContent.replace(/#flat [^{}@]*\{[^}]*\}/g, (r) => { const sel = r.slice(0, r.indexOf('{')); if ((want.test(sel) || /\.fscene/.test(sel)) && !/\.side/.test(sel)) out.push(r.replaceAll('#flat ', '#coinov ')); return r; });
    const c2 = document.createElement('style'); c2.textContent = out.join('\n') + `
    #coinov { position: fixed; inset: 0; z-index: 60; background: #090d19d9; display: grid; place-items: center; padding: 10px; font: 700 14px "Pixelify Sans", monospace; } #coinov[hidden] { display: none; }`; document.head.appendChild(c2); }

  const root = document.createElement('div'); root.id = 'flat'; root.hidden = true;
  root.innerHTML = `<div class="fh"><button class="fback" id="fback"></button><div class="finfo" id="finfo"></div><div class="fhud" id="fhud"><i id="fben"></i><i id="fbhy"></i><i id="fbhu"></i><i id="fbstr"></i></div></div>
    <div class="fstage"><canvas width="768" height="512"></canvas><div class="fhint" id="fhint"></div>
    <div class="fjoy" id="fjoy"><i id="fknob"></i></div>
    <button class="fact" id="fact">ACTION</button><div class="fmodal" id="fmodal" hidden><div class="fpanel" id="fpanel"></div></div></div>`;
  document.body.appendChild(root);
  const pick = document.createElement('div'); pick.id = 'flatpick'; pick.hidden = true; document.body.appendChild(pick);
  const tired = document.createElement('div'); tired.id = 'flattired'; tired.hidden = true; document.body.appendChild(tired);
  const win = document.createElement('div'); win.id = 'pcwin'; win.hidden = true; document.body.appendChild(win);
  const $ = (id) => document.getElementById(id), c = root.querySelector('canvas'), g = c.getContext('2d'); g.imageSmoothingEnabled = false;

  // the top bar is the user's drawing: each stat shows 0-6 of its segments (strength: one segment per 5 points)
  const SEG = { en: [752, [781, 817, 854, 891, 928, 966]], hy: [1150, [1178, 1214, 1249, 1285, 1319, 1354]], hu: [1551, [1577, 1610, 1644, 1677, 1710, 1744]], str: [1918, [1943, 1976, 2010, 2043, 2076, 2109]] };
  const hud = () => { for (const k in SEG) { const [x0, ends] = SEG[k], n = k === 'str' ? Math.min(6, Math.ceil(S.str / 5)) : Math.ceil(S[k] / 100 * 6), right = n ? ends[n - 1] + 6 : x0 - 4;
      $('fb' + k).style.clipPath = `inset(${(118 / 275 * 100).toFixed(2)}% ${(100 - right / 2172 * 100).toFixed(2)}% ${(100 - 190 / 275 * 100).toFixed(2)}% ${((x0 - 12) / 2172 * 100).toFixed(2)}%)`; }
    $('fhud').title = `${T('Energia', 'Energy')} ${S.en} · ${T('Świeżość', 'Freshness')} ${S.hy} · ${T('Najedzenie', 'Food')} ${S.hu} · ${T('Siła', 'Strength')} ${S.str}`; $('fback').textContent = T('◀ WYJDŹ', '◀ LEAVE'); info(); };


  // ---- the info strip: the real clock (sun by day, moon at night), a task of the day for +10 coins, coins, mail, match readiness ----
  const TASKS = { sandwich: ['zjedz kanapkę', 'eat a sandwich'], milk: ['wypij mleko', 'drink milk'], pasta: ['ugotuj makaron', 'cook pasta'], shower: ['weź prysznic', 'take a shower'],
    teeth: ['umyj zęby', 'brush your teeth'], sleep: ['wyśpij się', 'get some sleep'], gym: ['trening na siłowni', 'gym workout'], tv: ['odpocznij przy TV', 'rest by the TV'], match: ['zagraj mecz', 'play a match'] };
  const PLANS = [['sandwich', 'shower'], ['teeth', 'sleep'], ['gym', 'sandwich'], ['shower', 'tv'], ['milk', 'gym'], ['pasta', 'teeth'], ['gym', 'shower'], ['match', 'pasta'], ['sandwich', 'teeth'], ['tv', 'milk']];
  const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
  const daily = () => { const d = dayNo(); if (!S.daily || S.daily.day !== d) S.daily = { day: d, done: [], paid: false }; return S.daily; };
  const plan = () => PLANS[((dayNo() % PLANS.length) + PLANS.length) % PLANS.length];
  const mark = (k) => { const D = daily(); if (!plan().includes(k) || D.done.includes(k)) return; D.done.push(k); tone(880, 0.08); setTimeout(() => tone(1320, 0.12), 80);
    if (!D.paid && plan().every((p) => D.done.includes(p))) { D.paid = true; window.PROG?.add?.(10); setTimeout(() => { [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.12, 0.04), i * 90)); window.TOAST?.(T('Zadanie dnia wykonane! +10 monet', 'Task of the day done! +10 coins')); }, 300); }
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} info(); };
  const SUN = '<svg width="16" height="16" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect x="2" y="2" width="4" height="4" fill="#ffd21a"/><rect x="3" y="0" width="2" height="1" fill="#ffd21a"/><rect x="3" y="7" width="2" height="1" fill="#ffd21a"/><rect x="0" y="3" width="1" height="2" fill="#ffd21a"/><rect x="7" y="3" width="1" height="2" fill="#ffd21a"/></svg>';
  const MOON = '<svg width="16" height="16" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect x="2" y="1" width="4" height="6" fill="#e8e0ff"/><rect x="1" y="2" width="1" height="4" fill="#e8e0ff"/><rect x="4" y="2" width="3" height="4" fill="#1f1a40"/><rect x="4" y="1" width="2" height="1" fill="#1f1a40"/></svg>';
  const ENV = '<svg width="18" height="13" viewBox="0 0 9 7" shape-rendering="crispEdges"><rect width="9" height="7" fill="#fff"/><rect x="1" y="1" width="1" height="1" fill="#ff5aa0"/><rect x="2" y="2" width="1" height="1" fill="#ff5aa0"/><rect x="3" y="3" width="3" height="1" fill="#ff5aa0"/><rect x="6" y="2" width="1" height="1" fill="#ff5aa0"/><rect x="7" y="1" width="1" height="1" fill="#ff5aa0"/></svg>';
  const DAYS = [['ND', 'SUN'], ['PN', 'MON'], ['WT', 'TUE'], ['ŚR', 'WED'], ['CZ', 'THU'], ['PT', 'FRI'], ['SB', 'SAT']];
  const isNight = () => { const h = new Date().getHours(); return h >= 21 || h < 6; };
  let infoBuilt = false;
  const info = () => { const box = document.getElementById('finfo'); if (!box) return;
    if (!infoBuilt) { infoBuilt = true;
      box.innerHTML = '<button class="fclock" id="fiClock"></button><button class="ftask" id="fiTask"></button><button class="fcoins" id="fiCoins"><i class="fcoin"></i><span id="coinM"></span></button><button class="fmail" id="fiMail"></button><button class="fready" id="fiReady"></button>';
      document.getElementById('fiClock').onclick = () => tone(isNight() ? 330 : 660, 0.08);
      document.getElementById('fiTask').onclick = () => { tone(520, 0.06); const D = daily(), p = plan();
        panel(T('ZADANIE DNIA', 'TASK OF THE DAY'), `<div class="fstat">${p.map((k) => `<span>${D.done.includes(k) ? '✅' : '⬜'}</span><span>${TASKS[k][EN() ? 1 : 0]}</span><span></span>`).join('')}</div>
          <p>${D.paid ? T('Zrobione! Monety już są twoje. Jutro nowe zadanie.', 'Done! The coins are yours. A new task tomorrow.') : T('Za całe zadanie: +10 monet. Każdego dnia inne.', 'For the whole task: +10 coins. A new one every day.')}</p>`); };
      document.getElementById('fiCoins').onclick = () => { tone(990, 0.06); setTimeout(() => tone(1320, 0.1), 60); coinPanel(); };
      document.getElementById('fiMail').onclick = () => { tone(880, 0.06); window.PMAIL?.open(); };
      document.getElementById('fiReady').onclick = () => { tone(520, 0.06); if (S.en < TIRED) tiredMsg(); else statsPanel(); }; }
    const n = new Date(), night = isNight(), D = daily(), p = plan(), dn = p.filter((k) => D.done.includes(k)).length;
    const ck = document.getElementById('fiClock'); ck.className = 'fclock' + (night ? ' moon' : ''); ck.innerHTML = `${night ? MOON : SUN}<span class="day">${DAYS[n.getDay()][EN() ? 1 : 0]} · </span>${n.getHours()}:${String(n.getMinutes()).padStart(2, '0')}`;
    const tk = document.getElementById('fiTask'); tk.className = 'ftask' + (D.paid ? ' done' : '');
    tk.innerHTML = `<b>${T('ZADANIE', 'TASK')}</b><span class="tx">${p.map((k) => TASKS[k][EN() ? 1 : 0] + (D.done.includes(k) ? ' ✓' : '')).join(' · ')}</span><em>${D.paid ? '✓' : dn + '/' + p.length + ' +10'}</em>`;
    document.getElementById('fiCoins').querySelector('span').textContent = window.PROG?.get?.().coins ?? 0;
    const un = window.PMAIL?.unread?.() || 0; document.getElementById('fiMail').innerHTML = ENV + (un ? `<span class="fbadge">${un}</span>` : '');
    const rd = document.getElementById('fiReady'), tiredNow = S.en < TIRED; rd.className = 'fready' + (tiredNow ? ' no' : ''); rd.textContent = tiredNow ? T('ODPOCZNIJ!', 'REST!') : T('MECZ ✓', 'MATCH ✓'); };

  // the coin chip only shows the balance; a tap opens what was earned and spent (the shop itself is on the computer)
  const coinOv = (title, body) => { let o = document.getElementById('coinov'); if (!o) { o = document.createElement('div'); o.id = 'coinov'; document.body.appendChild(o); o.addEventListener('pointerdown', (e) => { if (e.target === o && !o.dataset.busy) o.hidden = true; }); }
    o.innerHTML = `<div class="fpanel"><button class="fpx" aria-label="X">X</button><h2>${title}</h2>${body}</div>`; o.hidden = false; o.querySelector('.fpx').onclick = () => { tone(660, 0.05); o.hidden = true; }; };
  // sleeping in his own room: a question first, then the same "Dominik is sleeping" window as at his uncle's, with its own picture
  const askSleep = (pic) => { coinOv(T('PRZESPAĆ SIĘ?', 'TAKE A NAP?'), `<p>${T('Dominik ma teraz', 'Dominik has')} ${S.en}/100 ${T('energii. Położyć go spać?', 'energy. Put him to bed?')}</p><button id="slyes">${T('TAK, ŚPIMY', 'YES, SLEEP')}</button><button id="slno" class="alt">${T('NIE', 'NO')}</button>`);
    const o = document.getElementById('coinov'); o.querySelector('#slno').onclick = () => { tone(440, 0.06); o.hidden = true; };
    o.querySelector('#slyes').onclick = () => { tone(660, 0.08); coinOv(T('DOBRANOC', 'GOOD NIGHT'), `<div class="fscene"><img src="${pic}" alt=""></div>${T('Dominik śpi...', 'Dominik is sleeping...')}`);
      o.querySelector('.fpx').remove(); o.dataset.busy = '1';
      setTimeout(() => { S.en = 100; S.hu = clamp(S.hu - 10); mark('sleep'); save(); o.dataset.busy = ''; o.hidden = true; tone(660, 0.2); }, 3500); }; };
  const coinPanel = (where) => { const P = window.PROG?.get?.() || { coins: 0 }, L = P.led || { e: 0, s: 0, d: {} }, today = dayNo(), r = L.d[today] || [0, 0];
    const days = Array.from({ length: 7 }, (_, i) => { const k = today - 6 + i; return [k, L.d[k] || [0, 0]]; }), mx = Math.max(10, ...days.map(([, v]) => Math.max(v[0], v[1])));
    const WD = [['ND', 'SU'], ['PN', 'MO'], ['WT', 'TU'], ['ŚR', 'WE'], ['CZ', 'TH'], ['PT', 'FR'], ['SB', 'SA']];
    const bars = days.map(([k, v]) => { const wd = WD[new Date(k * 864e5).getUTCDay()][EN() ? 1 : 0];
      return `<div class="fcd"><div class="fcb"><i style="height:${Math.round(v[0] / mx * 100)}%"></i><i class="sp" style="height:${Math.round(v[1] / mx * 100)}%"></i></div><b>${wd}</b></div>`; }).join('');
    const row = (n, v, c) => `<span></span><span>${n}</span><span style="color:${c}">${v}</span>`;
    (where === 'szatnia' ? coinOv : panel)(T('MONETY', 'COINS'), `<div class="fcoinbig"><i class="fcoin"></i>${P.coins}</div>
      <div class="fstat">${row(T('Zarobione dziś', 'Earned today'), '+' + r[0], '#1a8a3a')}${row(T('Wydane dziś', 'Spent today'), '-' + r[1], '#d82a5a')}${row(T('Zarobione razem', 'Earned in total'), '+' + L.e, '#1a8a3a')}${row(T('Wydane razem', 'Spent in total'), '-' + L.s, '#d82a5a')}</div>
      <div class="fchart"><small class="fleg"><span style="color:#1a8a3a">■</span> ${T('zarobione', 'earned')}<br><span style="color:#d82a5a">■</span> ${T('wydane', 'spent')}<br>${T('ostatnie 7 dni', 'last 7 days')}</small>${bars}</div>`);
    // a low screen: the chart gets shorter until the whole window fits, so nothing has to be scrolled
    const pn = where === 'szatnia' ? document.querySelector('#coinov .fpanel') : $('fpanel'), ch = pn?.querySelector('.fchart');
    if (pn && ch) { const over = pn.scrollHeight - pn.clientHeight; if (over > 0) ch.style.height = Math.max(46, ch.offsetHeight - over - 2) + 'px'; } };
  setInterval(() => { if (!document.getElementById('flat')?.hidden) info(); }, 15000);

  // ---- sound: soft square-wave blips ----
  let ac = null; const tone = (f = 220, d = 0.06, vol = 0.035) => { try { ac = ac || new AudioContext(); ac.resume(); const o = ac.createOscillator(), v = ac.createGain(); o.type = 'square'; o.frequency.value = f;
    v.gain.setValueAtTime(vol, ac.currentTime); v.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d); o.connect(v); v.connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch (e) {} };

  // ---- art ----
  const bg = img(A(0)), hero = img(A(1)), tvLayer = img(A(34)), sofaLayer = img(A(35));
  const seq = (a) => Array.from({ length: 8 }, (_, i) => img(A(a + i)));
  const sprites = { side: seq(2), back: seq(10), front: seq(18), left: seq(26) };
  const PIC0 = 0;
  const PIC = { gym: [A(37), A(38)], sleep: A(39), shower: A(40), fridge: A(41), tv: A(42) };

  // ---- walkable floor, furniture, doors, the things you can use ----
  const areas = [[82, 205, 425, 218], [67, 205, 103, 323], [200, 132, 248, 205], [80, 210, 425, 218], [200, 150, 425, 218], [280, 205, 425, 276], [285, 270, 515, 326], [350, 320, 449, 480], [339, 421, 458, 480], [410, 120, 550, 145], [510, 115, 570, 145], [550, 125, 741, 145], [510, 275, 610, 320], [550, 275, 608, 326], [550, 310, 741, 326], [310, 410, 365, 455], [25, 462, 330, 480], [300, 430, 330, 474], [440, 410, 500, 455], [490, 455, 742, 480], [490, 425, 540, 475], [275, 210, 310, 280], [415, 145, 440, 185], [420, 125, 435, 215], [410, 130, 525, 145], [505, 270, 525, 310], [200, 190, 280, 218], [80, 205, 200, 225], [380, 145, 530, 180], [500, 112, 565, 160]];
  const obstacles = [[248, 95, 415, 150], [305, 125, 365, 173], [216, 112, 239, 132], [85, 78, 201, 205], [40, 225, 65, 245], [104, 218, 276, 320], [193, 281, 284, 326], [424, 181, 516, 280], [346, 458, 361, 473], [437, 458, 451, 473]];
  const ok = (a, b) => areas.some(([l, t, r, d]) => a >= l && a <= r && b >= t && b <= d) && !obstacles.some(([l, t, r, d]) => a + 7 > l && a - 7 < r && b > t && b - 5 < d);
  const doors = [[537, 118, 12, 42], [537, 287, 12, 40], [322, 430, 12, 44], [470, 430, 12, 44]];
  const spots = [[['Łóżko', 'Bed'], 210, 194, 'sleep'], [['Komputer', 'Computer'], 330, 174, 'pc'], [['Telewizor i konsola', 'TV and console'], 421, 245, 'tv'], [['Prysznic', 'Shower'], 580, 132, 'shower'],
    [['Lodówka', 'Fridge'], 578, 290, 'food'], [['Szafa', 'Wardrobe'], 95, 468, 'wardrobe'], [['Trofea', 'Trophies'], 260, 468, 'trophy'], [['Siłownia', 'Gym'], 620, 466, 'gym'], [['Wyjście', 'Exit'], 395, 468, 'exit']];
  const occl = [{ base: 473, poly: [[340, 451], [340, 441], [346, 443], [346, 433], [352, 428], [358, 434], [359, 442], [365, 437], [369, 445], [365, 453], [361, 458], [362, 469], [358, 475], [348, 475], [344, 469], [344, 457]] },
    { base: 473, poly: [[427, 450], [429, 441], [434, 443], [435, 433], [442, 428], [448, 434], [448, 442], [454, 437], [458, 445], [454, 453], [450, 458], [451, 469], [447, 475], [437, 475], [433, 469], [433, 457]] },
    { base: 131, poly: [[202, 83], [205, 70], [215, 72], [217, 58], [229, 54], [239, 62], [240, 72], [249, 69], [255, 82], [248, 94], [237, 101], [239, 120], [235, 130], [219, 130], [214, 120], [215, 102], [205, 95]] },
    { base: 246, poly: [[25, 201], [28, 189], [37, 192], [42, 180], [53, 177], [62, 186], [64, 193], [74, 190], [79, 202], [70, 215], [64, 221], [65, 237], [59, 246], [43, 246], [38, 237], [39, 222], [29, 215]] }];
  const DKC = new Map(); let shadeNow = null;
  const dk = (img) => { if (!shadeNow) return img; const k = img.src + shadeNow; let c = DKC.get(k); if (c) return c;
    c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const q = c.getContext('2d'); q.drawImage(img, 0, 0);
    q.globalCompositeOperation = 'source-atop'; q.fillStyle = shadeNow; q.fillRect(0, 0, c.width, c.height); DKC.set(k, c); return c; };
  let x = 395, y = 455, dir = 'back', flip = 1, keys = new Set(), target = null, night = false, busy = false, step = 0, last = 0, mode = '', timer = null, melody = 0, raf = 0;
  const nearest = () => spots.map((s) => [s, Math.hypot(x - s[1], y - s[2])]).sort((a, b) => a[1] - b[1])[0];

  // ---- the panel for every action ----
  const closeP = () => { if (busy) return; clearInterval(timer); $('fmodal').hidden = true; mode = ''; keys.clear(); };
  const panel = (title, body, noClose) => { keys.clear(); target = null; $('fpanel').innerHTML = `${noClose ? '' : '<button class="fpx" id="fpx" aria-label="X">X</button>'}<h2>${title}</h2>${body}`; $('fmodal').hidden = false; if (!noClose) $('fpx').onclick = closeP; fitP(); };
  // a low phone screen: the picture gets smaller until the whole window fits, so nothing has to be scrolled
  const fitP = () => { const P = $('fpanel'), im = P.querySelector('.fscene img');
    P.classList.toggle('side', !!P.querySelector('.fscene') && innerWidth > innerHeight * 1.3 && innerHeight < 620); if (!im) return;
    const go = () => { im.style.maxHeight = ''; const over = P.scrollHeight - P.clientHeight; if (over > 0) im.style.maxHeight = Math.max(60, im.getBoundingClientRect().height - over - 2) + 'px'; };
    if (im.complete) go(); else im.addEventListener('load', go, { once: true }); };
  addEventListener('resize', () => { if (!$('fmodal')?.hidden) fitP(); });
  const btn = (id, label) => `<button id="${id}">${label}</button>`;
  const scene = (src) => `<div class="fscene">${src.length < 4 ? src : `<img src="${src}" alt="">`}</div>`;
  const task = (title, body, ms, done) => { busy = true; panel(title, body, true); setTimeout(() => { done(); busy = false; save(); closeP(); tone(660, 0.2); }, ms); };
  const statsPanel = () => { const row = (ico, n, v) => `<span>${ico}</span><span>${n}</span><span>${v}</span>`;
    panel(T('STATYSTYKI ŻYCIA', 'LIFE STATS'), `<div class="fstat">${row('⚡', T('Energia', 'Energy'), S.en)}${row('💧', T('Świeżość', 'Freshness'), S.hy)}${row('🍴', T('Najedzenie', 'Food'), S.hu)}${row('💪', T('Siła', 'Strength'), S.str)}${row('🎮', T('Plansze PIXEL CUP', 'PIXEL CUP levels'), `${Math.min(pcWins(), BOARDS)} / ${BOARDS}`)}</div>
      <small>${T('Każdy mecz męczy. Gdy energii jest mniej niż ' + TIRED + ', trzeba się wyspać, zanim zagrasz kolejny.', 'Every match tires you. Below ' + TIRED + ' energy you must sleep before the next one.')}</small>`); };
  // the other rooms of the game open on top; the flat waits and comes back when they close
  const back = () => { root.hidden = false; keys.clear(); jx = jy = 0; target = null; fit(); if (!raf) raf = requestAnimationFrame(draw); };
  const away = (el) => { if (!el) return; root.hidden = true; const mo = new MutationObserver(() => { if (el.hidden) { mo.disconnect(); back(); } }); mo.observe(el, { attributes: true, attributeFilter: ['hidden'] }); };

  const gym = () => { let reps = 0, presses = 0, prev = 0; const end = Date.now() + 10000; mode = 'gym';
    panel(T('WYCISKANIE SZTANGI', 'BENCH PRESS'), `<div class="fscene"><img id="flift" src="${PIC.gym[0]}" alt=""></div><p id="fcount">10 s · 0</p>${btn('fliftb', T('WYCISKAJ! / SPACJA', 'PUSH! / SPACE'))}`, true);
    const lift = () => { if (Date.now() - prev < 100 || Date.now() > end) return; prev = Date.now(); presses++; $('flift').src = PIC.gym[presses % 2]; if (presses % 2 === 0) reps++; tone(150 + reps * 8); };
    $('fliftb').onpointerdown = lift; gym.lift = lift;
    timer = setInterval(() => { const left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); $('fcount').textContent = `${left} s · ${reps} ${T('powtórzeń', 'reps')}`;
      if (!left) { clearInterval(timer); const gain = Math.floor(reps / 5); S.str += gain; S.en = clamp(S.en - 15); S.hy = clamp(S.hy - 12); S.hu = clamp(S.hu - 8); save(); mode = ''; if (reps > 0) mark('gym');
        panel(T('TRENING ZAKOŃCZONY', 'WORKOUT DONE'), `${T('Powtórzenia', 'Reps')}: ${reps} · ${T('Siła', 'Strength')} +${gain}`); tone(720, 0.2); } }, 100); };

  const action = () => { if (!$('fmodal').hidden) return; const [s, d] = nearest(); if (d > 50) { $('fhint').textContent = T('Podejdź bliżej', 'Get closer'); return; } tone(440);
    switch (s[3]) {
      case 'sleep': night = true; task(T('DOBRANOC', 'GOOD NIGHT'), scene(PIC.sleep) + T('Dominik śpi...', 'Dominik is sleeping...'), 3500, () => { S.en = 100; S.hu = clamp(S.hu - 10); night = false; mark('sleep'); }); break;
      case 'shower': panel(T('ŁAZIENKA', 'BATHROOM'), scene(PIC.shower) + btn('fwash', T('UMYJ SIĘ', 'TAKE A SHOWER')) + btn('fteeth', T('UMYJ ZĘBY', 'BRUSH TEETH')));
        $('fwash').onclick = () => task(T('PRYSZNIC', 'SHOWER'), scene(PIC.shower) + T('Szszsz...', 'Shhhh...'), 2500, () => { S.hy = 100; S.en = clamp(S.en + 5); mark('shower'); });
        $('fteeth').onclick = () => task(T('MYCIE ZĘBÓW', 'BRUSHING'), scene('mieszkanie/szczoteczka.webp?v=1'), 1500, () => { S.hy = clamp(S.hy + 15); mark('teeth'); }); break;
      case 'food': panel(T('LODÓWKA', 'FRIDGE'), scene(PIC.fridge) + btn('feat', T('ZJEDZ KANAPKĘ', 'EAT A SANDWICH')) + btn('fmilk', T('WYPIJ MLEKO', 'DRINK MILK')) + btn('fpasta', T('UGOTUJ MAKARON', 'COOK PASTA')));
        $('feat').onclick = () => task(T('SMACZNEGO', 'ENJOY'), scene('mieszkanie/kanapka.webp?v=1'), 1000, () => { S.hu = clamp(S.hu + 35); S.en = clamp(S.en + 5); mark('sandwich'); });
        $('fmilk').onclick = () => task(T('MLEKO', 'MILK'), scene('mieszkanie/mleko.webp?v=1'), 1000, () => { S.hu = clamp(S.hu + 15); mark('milk'); });
        $('fpasta').onclick = () => task(T('MAKARON', 'PASTA'), scene('mieszkanie/makaron.webp?v=1'), 2200, () => { S.hu = 100; S.en = clamp(S.en + 10); mark('pasta'); }); break;
      case 'pc': S.pc = true; save(); panel(T('KOMPUTER', 'COMPUTER'), btn('fshop', T('SKLEP', 'SHOP')) + btn('fstats', T('STATYSTYKI', 'STATS')));
        $('fshop').onclick = () => { closeP(); window.SFRONT?.open(); away(document.getElementById('sfront')); }; $('fstats').onclick = statsPanel; break;
      case 'tv': S.tv = true; save(); panel(T('TELEWIZOR', 'TV'), scene(PIC.tv) + btn('fplay', T('🎮 ZAGRAJ W PIXEL CUP', '🎮 PLAY PIXEL CUP')) + btn('frest', T('🛋 OGLĄDAJ I ODPOCZYWAJ', '🛋 WATCH AND REST')));
        $('fplay').onclick = () => { closeP(); openRetro(); };
        $('frest').onclick = () => task(T('ODPOCZYNEK', 'RESTING'), scene(PIC.tv) + T('Dominik ogląda mecz na kanapie...', 'Dominik watches a match on the sofa...'), 2500, () => { S.en = clamp(S.en + 15); mark('tv'); }); break;
      case 'wardrobe': closeP(); keys.clear(); window.POKOJ?.wardrobe?.(); break;
      case 'trophy': closeP(); window.TRO_OPEN?.(); away(document.getElementById('trofea')); break;
      case 'gym': gym(); break;
      case 'exit': close(); break;
    } };

  // ---- the console: PIXEL CUP in a frame on top ----
  const BOARDS = 48;   // levels with art in pixelcup/; each real win unlocks the next one
  const pcWins = () => { try { return +localStorage.getItem('pc_wins') || 0; } catch (e) { return 0; } };
  const openRetro = () => { if ($('retroFrame')) return; const f = document.createElement('iframe'); f.id = 'retroFrame'; f.src = 'pixelcup/index.html?v=31'; document.body.appendChild(f); f.focus(); window.MV?.duck?.(true); };
  addEventListener('message', (e) => { const f = $('retroFrame'); if (f && e.source === f.contentWindow && e.data === 'retro-exit') { f.remove(); window.MV?.duck?.(false); } });

  // ---- input (only while the flat is open) ----
  const kmap = (k) => ({ w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight', W: 'ArrowUp', A: 'ArrowLeft', S: 'ArrowDown', D: 'ArrowRight' })[k] || k;
  const onKey = (e) => { if (root.hidden || $('retroFrame') || !document.getElementById('pokoj')?.hidden) return; e.stopPropagation(); const k = kmap(e.key);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'e', 'E', 'Escape'].includes(k)) e.preventDefault();
    if (k === 'Escape') { if (!$('fmodal').hidden) closeP(); else close(); }
    else if (k === ' ' && mode === 'gym' && !e.repeat) gym.lift?.();
    else if ((k === 'e' || k === 'E' || k === 'Enter') && !e.repeat) action();
    else if ($('fmodal').hidden) keys.add(k); };
  const onUp = (e) => { if (root.hidden) return; e.stopPropagation(); keys.delete(kmap(e.key)); };
  addEventListener('keydown', onKey, true); addEventListener('keyup', onUp, true); addEventListener('blur', () => keys.clear());
  // the analog stick: any direction, the further from the middle the faster
  let jx = 0, jy = 0, jid = null; const joy = $('fjoy'), knob = $('fknob');
  const jmove = (e) => { const r = joy.getBoundingClientRect(), R = r.width / 2; let dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R; const n = Math.hypot(dx, dy); if (n > 1) { dx /= n; dy /= n; }
    knob.style.transform = `translate(${dx * R * 0.55}px, ${dy * R * 0.55}px)`; jx = n < 0.18 ? 0 : dx; jy = n < 0.18 ? 0 : dy; };
  joy.onpointerdown = (e) => { jid = e.pointerId; joy.setPointerCapture(jid); target = null; jmove(e); }; joy.onpointermove = (e) => { if (e.pointerId === jid) jmove(e); };
  joy.onpointerup = joy.onpointercancel = () => { jid = null; jx = jy = 0; knob.style.transform = ''; };
  $('fact').onclick = action; $('fback').onclick = () => close();
  c.onclick = (e) => { const r = c.getBoundingClientRect(), a = (e.clientX - r.left) * 768 / r.width, b = (e.clientY - r.top) * 512 / r.height;
    const near = spots.find((s) => Math.hypot(a - s[1], b - s[2]) < 30); if (near && Math.hypot(x - near[1], y - near[2]) < 50) { action(); return; }
    if (ok(a, b)) target = route(a, b); };
  const route = (a, b) => { const q = [[Math.round(x / 4), Math.round(y / 4)]], end = [Math.round(a / 4), Math.round(b / 4)], seen = new Map(), id = (u, v) => u + ',' + v; seen.set(id(...q[0]), null);
    for (let i = 0; i < q.length; i++) { const [u, v] = q[i]; if (u === end[0] && v === end[1]) { const out = []; let k = id(u, v); while (seen.get(k)) { const [m, n] = k.split(',').map(Number); out.unshift({ x: m * 4, y: n * 4 }); k = seen.get(k); } return out; }
      for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = u + du, n = v + dv, k = id(m, n); if (ok(m * 4, n * 4) && !seen.has(k)) { seen.set(k, id(u, v)); q.push([m, n]); } } } return null; };

  // ---- drawing ----
  const draw = (t) => { if (root.hidden) { raf = 0; return; } const dt = Math.min(0.04, (t - last) / 1000 || 0); last = t;
    let dx = +keys.has('ArrowRight') - +keys.has('ArrowLeft') + jx, dy = +keys.has('ArrowDown') - +keys.has('ArrowUp') + jy;
    if (dx || dy) target = null; else if (target) { if (!target.length) target = null; else { dx = target[0].x - x; dy = target[0].y - y; if (Math.hypot(dx, dy) < 3) { target.shift(); dx = dy = 0; } } }
    const d = Math.hypot(dx, dy); let moving = false;
    if (d && $('fmodal').hidden) { const sp = Math.min(1, d); dx = dx / d * sp; dy = dy / d * sp; const a = x + dx * dt * 105, b = y + dy * dt * 105;
      if (ok(a, y) && Math.abs(a - x) > 0.001) { x = a; moving = true; } if (ok(x, b) && Math.abs(b - y) > 0.001) { y = b; moving = true; }
      if (Math.abs(dx) > Math.abs(dy)) { dir = 'side'; flip = dx > 0 ? 1 : -1; } else dir = dy > 0 ? 'front' : 'back';
      if (moving && t - step > 230) { step = t; tone([523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46][melody++ % 8], 0.1, 0.012); } }
    g.clearRect(0, 0, 768, 512); if (bg.naturalWidth) g.drawImage(bg, 0, 0);
    if (!S.tv) { g.fillStyle = '#18202d'; g.beginPath(); g.moveTo(449, 160); g.lineTo(486, 187); g.lineTo(486, 219); g.lineTo(449, 192); g.closePath(); g.fill(); }
    if (!S.pc) { g.fillStyle = '#101727'; g.fillRect(290, 49, 71, 35); }
    // the computer screen by the window flickers softly too, like the TV
    if (S.pc) { const fl = 0.06 + Math.random() * 0.09; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = fl; g.fillStyle = ['#7ad0ff', '#ffffff', '#9aff9a'][(t / 520 | 0) % 3]; g.fillRect(290, 49, 71, 35);
      g.globalAlpha = 0.18; g.fillStyle = '#ffffff'; g.fillRect(290, 49 + ((t / 40) % 35), 71, 1);
      const gl = g.createRadialGradient(325, 70, 2, 325, 70, 50); gl.addColorStop(0, `rgba(140,220,255,${0.1 + fl * 0.5})`); gl.addColorStop(1, 'rgba(140,220,255,0)'); g.globalAlpha = 1; g.fillStyle = gl; g.fillRect(270, 20, 110, 100); g.restore(); }
    // the TV flickers while it is on, the wall lamp by the bed hums and flickers now and then
    if (S.tv) { const fl = 0.12 + Math.random() * 0.16, hue = ['#7ad0ff', '#ffffff', '#9aff9a', '#ffd27a'][(t / 400 | 0) % 4]; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = fl; g.fillStyle = hue;
      g.beginPath(); g.moveTo(450, 159); g.lineTo(484, 184); g.lineTo(484, 216); g.lineTo(450, 191); g.closePath(); g.fill();
      g.globalAlpha = 0.25; g.fillStyle = '#ffffff'; const sl = 159 + ((t / 30) % 34); g.fillRect(450, sl, 34, 1);
      const gl = g.createRadialGradient(470, 195, 2, 470, 195, 60); gl.addColorStop(0, `rgba(140,200,255,${0.18 + fl * 0.4})`); gl.addColorStop(1, 'rgba(140,200,255,0)'); g.globalAlpha = 1; g.fillStyle = gl; g.fillRect(410, 135, 120, 120); g.restore(); }
    { const flick = Math.random() < 0.06 ? 0.15 : 0.55 + Math.sin(t / 90) * 0.08 + Math.random() * 0.12, gl = g.createRadialGradient(104, 58, 2, 104, 58, 46);
      gl.addColorStop(0, `rgba(255,220,120,${flick})`); gl.addColorStop(0.5, `rgba(255,190,80,${flick * 0.35})`); gl.addColorStop(1, 'rgba(255,190,80,0)');
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gl; g.fillRect(58, 12, 92, 92); g.restore(); }
    shadeNow = night ? '#081333b9' : isNight() ? '#0813335a' : null;
    if (!night && isNight()) { g.fillStyle = '#0813335a'; g.fillRect(0, 0, 768, 512); }
    if (night) { g.fillStyle = '#081333b9'; g.fillRect(0, 0, 768, 512); g.fillStyle = '#f9e9a1'; g.beginPath(); g.arc(174, 35, 7, 0, 7); g.fill(); }
    for (const [a, b, w, h] of doors) if (Math.hypot(x - a, y - b) < 55) { g.fillStyle = '#95633e'; g.fillRect(a - w / 2, b - h / 2, w, h); g.fillStyle = '#dca96c'; g.fillRect(a - w / 2, b - h / 2, 3, h); g.fillStyle = '#40271e'; g.fillRect(a - w / 2 + 3, b - h / 2, 4, h); }
    g.fillStyle = '#0007'; g.beginPath(); g.ellipse(x, y - 1, 10, 3, 0, 0, Math.PI * 2); g.fill();
    const bob = moving ? Math.round(Math.sin(t / 65) * 2) : 0; g.save(); g.translate(Math.round(x), Math.round(y + bob));
    const arr = dir === 'side' ? (flip === 1 ? sprites.side : sprites.left) : sprites[dir], f = arr[moving ? Math.floor(t / 125) % arr.length : 0];
    if (f.naturalWidth) g.drawImage(f, -36, -68, 72, 72); else if (hero.naturalWidth) g.drawImage(hero, -23, -67, 46, 67); g.restore();
    // the pieces drawn over the boy (sofa, TV, plants) get the same night shade as the rest of the room
    if (bg.naturalWidth) { if (y < 230 && x > 400 && x < 535 && tvLayer.naturalWidth) g.drawImage(dk(tvLayer), 0, 0); if (y < 275 && x > 85 && x < 295 && sofaLayer.naturalWidth) g.drawImage(dk(sofaLayer), 0, 0);
      for (const p of occl) if (y < p.base && y > p.base - 65) { g.save(); g.beginPath(); p.poly.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.clip(); g.drawImage(dk(bg), 0, 0); g.restore(); } }
    const [s, dist] = nearest(); $('fhint').textContent = dist < 50 ? T(...s[0]) : T('Podejdź do przedmiotu', 'Walk up to something'); $('fact').classList.toggle('near', dist < 50);
    if (dist < 50 && $('fmodal').hidden) { const ax = Math.round(s[1]), ay = Math.round(s[2] - 62 + Math.sin(t / 160) * 4);   // a bouncing pixel arrow over the thing you can use
      g.fillStyle = '#111'; g.fillRect(ax - 10, ay - 4, 20, 8); g.fillRect(ax - 8, ay + 4, 16, 4); g.fillRect(ax - 6, ay + 8, 12, 4); g.fillRect(ax - 4, ay + 12, 8, 4); g.fillRect(ax - 2, ay + 16, 4, 3);
      g.fillStyle = '#ffe14a'; g.fillRect(ax - 8, ay - 2, 16, 5); g.fillRect(ax - 6, ay + 3, 12, 4); g.fillRect(ax - 4, ay + 7, 8, 4); g.fillRect(ax - 2, ay + 11, 4, 4); g.fillStyle = '#fff6b0'; g.fillRect(ax - 6, ay - 2, 5, 2); }
    raf = requestAnimationFrame(draw); };

  // ---- open / close ----
  const fit = () => { if (root.hidden) return; const st = root.querySelector('.fstage').getBoundingClientRect(), k = Math.min(st.width / 768, st.height / 512), w = 768 * k, h = 512 * k;
    Object.assign(c.style, { width: w + 'px', height: h + 'px', left: (st.width - w) / 2 + 'px', top: (st.height - h) / 2 + 'px' }); };
  addEventListener('resize', fit);
  const FMUS = window.MV ? MV.reg(new Audio('mieszkanie.mp3?v=1'), 1) : new Audio('mieszkanie.mp3?v=1'); FMUS.loop = true; let prevMus = null;
  const open = () => { if (window.MV && MV.cur !== FMUS) prevMus = MV.cur; try { FMUS.play().catch(() => {}); } catch (e) {} pick.hidden = true; tired.hidden = true; root.hidden = false; hud(); x = 395; y = 455; dir = 'back'; keys.clear(); target = null; $('fmodal').hidden = true; fit(); if (!raf) raf = requestAnimationFrame(draw); };
  const close = () => { if (busy) return; clearInterval(timer); root.hidden = true; keys.clear(); FMUS.pause(); if (prevMus) { try { prevMus.play().catch(() => {}); } catch (e) {} prevMus = null; } };

  // leaving the changing room: the parents' house (the old room) or the club flat
  const choose = (from = 'szatnia') => { const home = from === 'home';
    pick.innerHTML = `<div class="fp"><h2>${T('DOKĄD IDZIESZ?', 'WHERE TO?')}</h2><button id="fpflat">${T('DOM WUJKA', "UNCLE'S HOUSE")}</button>
      <button id="fphome" class="alt">${home ? T('SZATNIA', 'LOCKER ROOM') : T('MÓJ POKÓJ', 'MY ROOM')}</button><button id="fpx2" class="stay">${home ? T('ZOSTAŃ W POKOJU', 'STAY HERE') : T('ZOSTAŃ W SZATNI', 'STAY')}</button></div>`;
    pick.hidden = false; $('fpflat').onclick = () => { if (home) window.POKOJ?.close(); open(); };
    $('fphome').onclick = () => { pick.hidden = true; if (home) window.POKOJ?.close(); else window.POKOJ?.open(); }; $('fpx2').onclick = () => { pick.hidden = true; }; };

  // after every real match: tired, sweaty, hungry; a win unlocks the next PIXEL CUP level
  // the test unlock codes are gone: any all-boards flag left over from them is dropped, boards open only by winning matches
  try { localStorage.removeItem('pc_all'); } catch (e) {}
  const afterMatch = (won) => { S.en = clamp(S.en - 30); S.hy = clamp(S.hy - 45); S.hu = clamp(S.hu - 20); save(); mark('match');
    if (!won) return; const w = pcWins() + 1; try { localStorage.setItem('pc_wins', w); } catch (e) {}
    if (w > BOARDS) return; setTimeout(() => unlockPop(w), 700); };
  const unlockPop = (w) => { const cols = ['#ff4a4a', '#ffb21a', '#ffe14a', '#5be36e', '#3ce6c8', '#4aa8ff', '#c070ff', '#ff5aa0'], txt = T('ODBLOKOWANA NOWA PLANSZA!', 'NEW LEVEL UNLOCKED!');
    const star = ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.', '##.....##'];
    win.innerHTML = `<div class="up"><div class="upstar">${star.map((r) => [...r].map((c) => `<i class="${c === '#' ? 'on' : ''}"></i>`).join('')).join('')}</div>
      <div class="upt">${[...txt].map((ch, i) => ch === ' ' ? '<span> </span>' : `<b style="color:${cols[i % cols.length]};animation-delay:${i * 0.05}s">${ch}</b>`).join('')}</div>
      <div class="upn">🎮 ${T('PIXEL CUP · PLANSZA', 'PIXEL CUP · LEVEL')} ${w}<br><small>${T('Zagraj na konsoli w domu wujka', "Play it on the console at your uncle's house")}</small></div><button id="pcok">OK</button></div>`;
    win.hidden = false; [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.12, 0.05), i * 90)); $('pcok').onclick = () => { win.hidden = true; }; win.onclick = (e) => { if (e.target === win) win.hidden = true; }; };
  const showWin = () => { win.innerHTML = `<div class="pw">${EN() ? '<div class="en1">MATCH WON!</div><div class="en2">You unlocked a new level<br>in the video game!</div>' : ''}<button class="ok" id="pcok" aria-label="OK"></button></div>`;
    win.hidden = false; tone(880, 0.15); $('pcok').onclick = () => { win.hidden = true; }; win.onclick = (e) => { if (e.target === win) win.hidden = true; }; };
  const isTired = () => S.en < TIRED;
  const tiredMsg = () => { tired.innerHTML = `<div class="fp"><h2>${T('DOMINIK JEST ZMĘCZONY', 'DOMINIK IS TIRED')}</h2>
      <p>${T(`Energia: ${S.en}/100. Przed kolejnym meczem musi odpocząć. Musi się wyspać.`, `Energy: ${S.en}/100. He needs a rest before the next match. He has to get some sleep.`)}</p>
      <button id="ftgo">${T('IDŹ SPAĆ', 'GO TO SLEEP')}</button><button id="ftx" class="alt">OK</button></div>`;
    tired.hidden = false; $('ftgo').onclick = () => { tired.hidden = true; choose('szatnia'); };   /* where to sleep: his uncle's house or his own room */ $('ftx').onclick = () => { tired.hidden = true; }; };

  hud();
  window.MIESZK = { askSleep, coins: () => coinPanel('szatnia'), open, close, choose, afterMatch, isTired, tiredMsg, showWin, get stats() { return { ...S }; } };
})();
