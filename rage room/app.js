/* ══════════════════════════════════════════════════════════════
   PIXEL RAGE ROOM — app.js  v5
   Strict State Management · Realistic Twitter UI · SVG Crack · Audio Fix
   ══════════════════════════════════════════════════════════════ */

'use strict';

document.addEventListener('DOMContentLoaded', () => {

/* ─────────────────────────────────────────
   CONSTANTS & CONFIG
───────────────────────────────────────── */
const TOOL_CONFIG = {
  tomato : { src: 'assets/tomato.png',  impact: 'assets/splat-red.png',   impactSize: 130, rotations: 1.0,  rotDir:  1, sound: 'splat' },
  hammer : { src: 'assets/hammer.png',  impact: 'svg_crack',               impactSize: 150, rotations: 2.5,  rotDir:  1, sound: 'crack' },
  spray  : { src: 'assets/spray.png',   impact: 'assets/splat-pink.png',  impactSize: 140, rotations: 0.15, rotDir: -1, sound: 'spray' },
  fire   : { src: 'assets/fire.png',    impact: 'assets/fire-impact.png', impactSize: 160, rotations: 0,    rotDir:  1, sound: 'fire'  },
};

const FLY_DURATION = 520;
const IMPACT_DELAY = 60;
const SHAKE_CLASS  = 'shaking';

/* ─────────────────────────────────────────
   STATE
───────────────────────────────────────── */
let activeTool   = 'tomato';
let audioCtx     = null;
let audioStarted = false;
let isFlying     = false;
let allImpacts   = [];

let cardState    = 'initial'; // initial | twitterInput | display
let burnLevel    = 0;
let currentTarget= null;

/* ─────────────────────────────────────────
   DOM REFS
───────────────────────────────────────── */
const targetCard      = document.getElementById('targetCard');
const contentWrapper  = document.getElementById('contentWrapper');
const burnOverlay     = document.getElementById('burnOverlay');
const targetClose     = document.getElementById('targetClose');

const stateInitial    = document.getElementById('stateInitial');
const stateTwInput    = document.getElementById('stateTwitterInput');
const stateDisplay    = document.getElementById('stateDisplay');

const twitterBtn      = document.querySelector('#twitterBtn');
const uploadBtn       = document.querySelector('#uploadBtn');
const fileInput       = document.querySelector('#fileInput');

const twitterUrlInput = document.getElementById('twitterUrlInput');
const twitterSubmitBtn= document.getElementById('twitterSubmitBtn');
const twitterCancelBtn= document.getElementById('twitterCancelBtn');
const targetDisplayArea = document.getElementById('targetDisplayArea');

const flyLayer        = document.getElementById('flyLayer');
const impactLayer     = document.getElementById('impactLayer');
const ashParticleLayer= document.getElementById('ashParticleLayer');
const shakeWrap       = document.getElementById('shakeWrap');
const flashOverlay    = document.getElementById('flashOverlay');
const resetBtn        = document.getElementById('resetBtn');
const toolBtns        = document.querySelectorAll('.tool-btn');

/* ══════════════════════════════════════════════════════════════
   1. UI STATE MACHINE
   ══════════════════════════════════════════════════════════════ */
function setCardState(state) {
  cardState = state;
  // Strictly enforce display none based on state
  if (state === 'initial') {
    stateInitial.removeAttribute('hidden');
    stateTwInput.setAttribute('hidden', '');
    stateDisplay.setAttribute('hidden', '');
    targetClose.setAttribute('hidden', '');
  } else if (state === 'twitterInput') {
    stateInitial.setAttribute('hidden', '');
    stateTwInput.removeAttribute('hidden');
    stateDisplay.setAttribute('hidden', '');
    targetClose.setAttribute('hidden', '');
  } else if (state === 'display') {
    stateInitial.setAttribute('hidden', '');
    stateTwInput.setAttribute('hidden', '');
    stateDisplay.removeAttribute('hidden');
    targetClose.removeAttribute('hidden');
  }
}

/* Tool Selection */
toolBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    toolBtns.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
    activeTool = btn.dataset.tool;
  });
});

/* Twitter Flow */
twitterBtn.addEventListener('click', () => {
  setCardState('twitterInput');
  twitterUrlInput.value = '';
  twitterUrlInput.focus();
});

twitterCancelBtn.addEventListener('click', () => setCardState('initial'));

twitterSubmitBtn.addEventListener('click', submitTwitterUrl);
twitterUrlInput.addEventListener('keydown', e => { if (e.key === 'Enter') submitTwitterUrl(); });

function submitTwitterUrl() {
  const url = twitterUrlInput.value.trim();
  if (!url) return;
  
  const match = url.match(/(?:status|status)\/(\d+)/i);
  if (!match) {
    alert("Please enter a valid Twitter/X post URL containing a status ID.");
    return;
  }
  
  currentTarget = { type: 'tweet', data: match[1] };
  renderTarget();
}

/* Photo Upload */
uploadBtn.addEventListener('click', () => {
  fileInput.click();
});

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = ev => {
      currentTarget = { type: 'image', data: ev.target.result };
      renderTarget();
    };
    reader.readAsDataURL(file);
  }
});

function renderTarget() {
  // Enforce strict DOM replacement
  targetDisplayArea.innerHTML = '';
  
  if (!currentTarget) {
    setCardState('initial');
    return;
  }
  
  if (currentTarget.type === 'tweet') {
    // Wrap to prevent iframe pointer events
    const tweetWrapper = document.createElement('div');
    tweetWrapper.className = 'tweet-wrapper';
    
    const embedTarget = document.createElement('div');
    // Disable native interactions universally!
    embedTarget.className = 'tweet-iframe-container';
    tweetWrapper.appendChild(embedTarget);
    
    targetDisplayArea.appendChild(tweetWrapper);
    
    // Trigger Twitter widgets.js to render natively via the API
    if (window.twttr && window.twttr.widgets) {
      window.twttr.widgets.createTweet(
        currentTarget.data,
        embedTarget,
        { theme: "dark" }
      );
    }
  } else if (currentTarget.type === 'image') {
    const img = document.createElement('img');
    img.src = currentTarget.data;
    img.className = 'target-img';
    targetDisplayArea.appendChild(img);
  }
  
  setCardState('display');
}

/* Close Target */
targetClose.addEventListener('click', (e) => {
  e.stopPropagation(); // don't trigger throw
  clearImpacts();
  setCardState('initial');
});

/* Reset Button */
resetBtn.addEventListener('click', clearImpacts);

function clearImpacts() {
  // 1. Clear array and DOM
  allImpacts.forEach(el => el.remove());
  allImpacts = [];
  
  // 2. Clear visual effects
  burnLevel = 0;
  contentWrapper.style.filter = '';
  contentWrapper.style.opacity = '1';
  contentWrapper.classList.remove('stage-4-dead');
  burnOverlay.style.opacity = '0';
  burnOverlay.className = 'burn-overlay';
  targetCard.classList.remove('hit-react');
  shakeWrap.classList.remove(SHAKE_CLASS);
  ashParticleLayer.innerHTML = '';
  
  // 3. Clear inputs & previews
  currentTarget = null;
  targetDisplayArea.innerHTML = '';
  twitterUrlInput.value = '';
  fileInput.value = '';
  
  // 4. Reset tools
  activeTool = 'tomato';
  toolBtns.forEach(btn => {
    const isTomato = btn.dataset.tool === 'tomato';
    btn.classList.toggle('active', isTomato);
    btn.setAttribute('aria-pressed', isTomato);
  });
  
  // 5. Force UI to strict initial state
  setCardState('initial');
}


/* ══════════════════════════════════════════════════════════════
   2. THROW ENGINE
   ══════════════════════════════════════════════════════════════ */
targetCard.addEventListener('click', handleThrowEvent);
targetCard.addEventListener('touchend', handleThrowEvent, { passive: false });

function handleThrowEvent(e) {
  if (cardState !== 'display' || isFlying) return;
  
  // Don't throw if clicking the close icon
  if (e.target.closest('#targetClose')) return;

  e.preventDefault();

  let clientX, clientY;
  if (e.type === 'touchend' && e.changedTouches.length > 0) {
    clientX = e.changedTouches[0].clientX;
    clientY = e.changedTouches[0].clientY;
  } else {
    clientX = e.clientX;
    clientY = e.clientY;
  }

  const cfg     = TOOL_CONFIG[activeTool];
  const toolBtn = document.getElementById(`tool-${activeTool}`);
  const r       = toolBtn.getBoundingClientRect();
  const startX  = r.left + r.width / 2;
  const startY  = r.top  + r.height / 2;

  throwObject(cfg, activeTool, startX, startY, clientX, clientY);
}

function throwObject(cfg, toolName, startX, startY, hitX, hitY) {
  isFlying = true;

  const obj = new Image();
  obj.src = cfg.src;
  obj.className = 'fly-obj';
  obj.style.left = `${startX - 36}px`;
  obj.style.top  = `${startY - 36}px`;
  obj.style.transform = `translate(0,0) rotate(0deg)`;
  flyLayer.appendChild(obj);

  const dx = hitX - startX;
  const dy = hitY - startY;
  const dist = Math.hypot(dx, dy);
  const bulge = Math.max(80, dist * 0.45);
  const cpX = (startX + hitX) / 2 + (dy / dist) * bulge * 0.3;
  const cpY = (startY + hitY) / 2 - bulge;

  const totalRotations = cfg.rotations * 360 * cfg.rotDir;
  const startTime = performance.now();

  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  function frame(now) {
    const elapsed = now - startTime;
    const raw = Math.min(elapsed / FLY_DURATION, 1);
    const t   = easeOut(raw);
    const mt  = 1 - t;
    
    // Quadratic Bézier
    const x = mt * mt * startX + 2 * mt * t * cpX + t * t * hitX;
    const y = mt * mt * startY + 2 * mt * t * cpY + t * t * hitY;
    const rot = totalRotations * t;

    obj.style.transform = `translate(${x - startX}px, ${y - startY}px) rotate(${rot}deg)`;

    if (raw < 1) requestAnimationFrame(frame);
    else {
      flyLayer.removeChild(obj);
      isFlying = false;
      applyImpact(cfg, toolName, hitX, hitY);
      setTimeout(() => playSound(cfg.sound), IMPACT_DELAY);
    }
  }
  requestAnimationFrame(frame);
}


/* ══════════════════════════════════════════════════════════════
   3. VISUAL EFFECTS (Impacts, Hammer SVG Crack, Fire Burn)
   ══════════════════════════════════════════════════════════════ */
function applyHitAnimation() {
  targetCard.classList.remove('hit-react');
  void targetCard.offsetWidth; // force reflow
  const rot = (Math.random() * 6 - 3).toFixed(2);
  targetCard.style.setProperty('--hit-rot', `${rot}deg`);
  targetCard.classList.add('hit-react');
  setTimeout(() => targetCard.classList.remove('hit-react'), 250);
}

function applyImpact(cfg, toolName, hitX, hitY) {
  const cardRect = targetCard.getBoundingClientRect();
  const relX = hitX - cardRect.left;
  const relY = hitY - cardRect.top;

  let mark;

  if (toolName === 'hammer') {
    // 1. Fast white flash
    flashOverlay.classList.remove('flash-hit');
    void flashOverlay.offsetWidth; // reflow
    flashOverlay.classList.add('flash-hit');
    
    // 2. Dynamic SVG Crack
    mark = generateCrackSVG();
    
  } else {
    // Standard Image Impacts (tomato, spray, fire)
    mark = document.createElement('img');
    mark.src = cfg.impact;
    mark.className = 'impact-mark';
    
    if (toolName === 'fire') applyFireBurn();
  }

  // Positioning logic
  const sz = cfg.impactSize + (Math.random() * 30 - 15);
  const rot = Math.random() * 360;
  mark.style.left = `${relX}px`;
  mark.style.top = `${relY}px`;
  
  if (toolName === 'hammer') {
    // SVG is handled separately
    mark.style.width = `${sz}px`;
    mark.style.height = `${sz}px`;
    mark.style.transform = `translate(-50%,-50%) rotate(${rot}deg) scale(0)`;
  } else {
    // Default image
    mark.style.cssText = `
      width: ${sz}px; height: ${sz}px;
      left: ${relX}px; top: ${relY}px;
      transform: translate(-50%,-50%) rotate(${rot}deg) scale(0);
    `;
  }

  impactLayer.appendChild(mark);
  allImpacts.push(mark);

  // Bounce in
  requestAnimationFrame(() => requestAnimationFrame(() => {
    mark.style.transform = `translate(-50%,-50%) rotate(${rot}deg) scale(1)`;
  }));

  // Universal physical impact bounce
  applyHitAnimation();

  // Screen shake only for heavy weapons
  if (toolName === 'hammer' || toolName === 'fire') {
    triggerShake();
  }
}

/**
 * Procedurally generates a realistic shattered glass SVG effect.
 * Mix-blend-mode: overlay applied via CSS (.svg-crack).
 */
function generateCrackSVG() {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "-50 -50 100 100");
  svg.classList.add('svg-crack');

  // Center radial shatter gradient
  const defs = document.createElementNS(svgNS, "defs");
  const grad = document.createElementNS(svgNS, "radialGradient");
  const gradId = "shatterGrad-" + Math.random().toString(36).substr(2, 5);
  grad.setAttribute("id", gradId);
  grad.innerHTML = `
    <stop offset="0%" stop-color="rgba(255,255,255,0.7)"/>
    <stop offset="30%" stop-color="rgba(255,255,255,0.2)"/>
    <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
  `;
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Center shatter burst
  const centerShards = document.createElementNS(svgNS, "circle");
  centerShards.setAttribute("cx", "0");
  centerShards.setAttribute("cy", "0");
  centerShards.setAttribute("r", "15");
  centerShards.setAttribute("fill", `url(#${gradId})`);
  svg.appendChild(centerShards);

  // Jagged branching lines
  const g = document.createElementNS(svgNS, "g");
  g.setAttribute("stroke", "rgba(255,255,255,0.65)");
  g.setAttribute("stroke-width", "0.8");
  g.setAttribute("fill", "none");
  g.setAttribute("stroke-linecap", "square");
  g.setAttribute("stroke-linejoin", "miter");

  const numMainBranches = 5 + Math.floor(Math.random() * 4); // 5 to 8 branches

  for (let i = 0; i < numMainBranches; i++) {
    const angleBase = i * ((Math.PI * 2) / numMainBranches);
    const angleOffset = (Math.random() - 0.5) * 0.5;
    let angle = angleBase + angleOffset;

    let pathD = "M 0 0 ";
    let cx = 0, cy = 0;
    const segments = 3 + Math.floor(Math.random() * 4); // 3 to 6 segments per branch

    for (let s = 1; s <= segments; s++) {
      // Step outward
      const radiusStep = 8 + Math.random() * 10;
      cx += Math.cos(angle) * radiusStep;
      cy += Math.sin(angle) * radiusStep;
      
      // Jitter angle for jagged look
      angle += (Math.random() - 0.5) * 0.8; 
      
      pathD += `L ${cx.toFixed(1)} ${cy.toFixed(1)} `;

      // Occasional tiny side branch
      if (Math.random() > 0.6) {
        const sideAngle = angle + (Math.random() > 0.5 ? 0.8 : -0.8);
        const sx = cx + Math.cos(sideAngle) * (5 + Math.random() * 6);
        const sy = cy + Math.sin(sideAngle) * (5 + Math.random() * 6);
        
        // Append an independent sub-path
        const subPath = document.createElementNS(svgNS, "path");
        subPath.setAttribute("d", `M ${cx.toFixed(1)} ${cy.toFixed(1)} L ${sx.toFixed(1)} ${sy.toFixed(1)}`);
        subPath.setAttribute("stroke", "rgba(255,255,255,0.4)");
        subPath.setAttribute("stroke-width", "0.5");
        g.appendChild(subPath);
      }
    }
    
    const branchPath = document.createElementNS(svgNS, "path");
    branchPath.setAttribute("d", pathD);
    g.appendChild(branchPath);
  }

  svg.appendChild(g);
  return svg;
}

function triggerShake() {
  shakeWrap.classList.remove(SHAKE_CLASS);
  void shakeWrap.offsetWidth;
  shakeWrap.classList.add(SHAKE_CLASS);
  setTimeout(() => shakeWrap.classList.remove(SHAKE_CLASS), 420);
}

// Progressive Fire Logic (0 - 100)
function applyFireBurn() {
  if (burnLevel >= 100) return;

  burnLevel += 15;
  if (burnLevel > 100) burnLevel = 100;
  
  burnOverlay.classList.remove('burn-stage-1', 'burn-stage-2', 'burn-stage-3');

  if (burnLevel < 30) {
    // Stage 1: Slight darkening
    burnOverlay.classList.add('burn-stage-1');
    contentWrapper.style.filter = `brightness(0.85)`;
  } else if (burnLevel < 70) {
    // Stage 2: Glow flicker & edge burns
    burnOverlay.classList.add('burn-stage-2');
    contentWrapper.style.filter = `brightness(0.7) sepia(0.3) contrast(1.2)`;
  } else if (burnLevel < 100) {
    // Stage 3: heavy burn, lower opacity, start ash
    burnOverlay.classList.add('burn-stage-3');
    contentWrapper.style.filter = `brightness(0.4) saturate(0.2) blur(1px)`;
    contentWrapper.style.opacity = '0.4';
    spawnAshParticles(4);
  } else {
    // Stage 4: Completely destroyed
    contentWrapper.classList.add('stage-4-dead');
    burnOverlay.style.opacity = '0';
    spawnAshParticles(30); // Massive explosion
  }
}

function spawnAshParticles(count) {
  const cardRect = targetCard.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const ash = document.createElement('div');
    ash.className = 'ash-particle';
    const x = cardRect.left + Math.random() * cardRect.width;
    const y = cardRect.top  + Math.random() * cardRect.height;
    ash.style.left = `${x}px`;
    ash.style.top = `${y}px`;
    
    // random sizing/timing
    const scale = 0.5 + Math.random();
    const dur = 1.5 + Math.random() * 2;
    // apply styles inline
    ash.style.transform = `scale(${scale})`;
    ash.style.animationDuration = `${dur}s`;
    
    ashParticleLayer.appendChild(ash);
    // remove after animate
    setTimeout(() => ash.remove(), dur * 1000);
  }
}

/* ══════════════════════════════════════════════════════════════
   4. WEB AUDIO SYSTEM
   ══════════════════════════════════════════════════════════════ */
function ensureAudio() {
  if (audioStarted) return;
  audioStarted = true;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    startAmbient();
  } catch(e) { console.warn('Web Audio fail', e); }
}

// Global user interaction unblocks audio context natively (especially for iOS Safari)
window.addEventListener('pointerdown', ensureAudio, { once: true });
window.addEventListener('keydown', ensureAudio, { once: true });

function startAmbient() {
  if (!audioCtx) return;
  const master = audioCtx.createGain(); master.gain.value = 0.04; master.connect(audioCtx.destination);
  const o1 = audioCtx.createOscillator(); o1.type = 'sine'; o1.frequency.value = 38;
  const o2 = audioCtx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 42;
  const g = audioCtx.createGain(); g.gain.value = 0.6;
  o1.connect(g); o2.connect(g); g.connect(master);
  o1.start(); o2.start();
  
  const ng = audioCtx.createGain(); ng.gain.value = 0.06;
  const n = createNoiseSource(audioCtx, true);
  const lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 120;
  n.connect(lp); lp.connect(ng); ng.connect(master); n.start();
}

function playSound(type) {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;

  if (type === 'splat') {
    const g = audioCtx.createGain(); g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t+.35); g.connect(audioCtx.destination);
    const osc = audioCtx.createOscillator(); osc.frequency.setValueAtTime(200, t); osc.frequency.exponentialRampToValueAtTime(40, t+.3); osc.connect(g); osc.start(t); osc.stop(t+.35);
    const ng = audioCtx.createGain(); ng.gain.setValueAtTime(0.4, t); ng.gain.exponentialRampToValueAtTime(0.001, t+.25); ng.connect(audioCtx.destination);
    const n = createNoiseSource(audioCtx); const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 800; n.connect(bp); bp.connect(ng); n.start(t); n.stop(t+.25);
  }
  else if (type === 'crack') {
    const g = audioCtx.createGain(); g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t+.5); g.connect(audioCtx.destination);
    const n = createNoiseSource(audioCtx); const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2000; n.connect(hp); hp.connect(g); n.start(t); n.stop(t+.06);
    for (let i=0; i<4; i++) {
      const og = audioCtx.createGain(); og.gain.setValueAtTime(0.3, t+i*.04); og.gain.exponentialRampToValueAtTime(0.001, t+.45+i*.04); og.connect(audioCtx.destination);
      const o = audioCtx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(3000-i*400, t+i*.04); o.frequency.exponentialRampToValueAtTime(300-i*30, t+.45+i*.04); o.connect(og); o.start(t+i*.04); o.stop(t+.5+i*.04);
    }
  }
  else if (type === 'spray') {
    const g = audioCtx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t+.06); g.gain.setValueAtTime(0.5, t+.3); g.gain.linearRampToValueAtTime(0, t+.45); g.connect(audioCtx.destination);
    const n = createNoiseSource(audioCtx); const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4000; bp.Q.value = 2; const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2000;
    n.connect(hp); hp.connect(bp); bp.connect(g); n.start(t); n.stop(t+.45);
  }
  else if (type === 'fire') {
    const g = audioCtx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.6, t+.08); g.gain.setValueAtTime(0.6, t+.35); g.gain.linearRampToValueAtTime(0, t+.6); g.connect(audioCtx.destination);
    const n = createNoiseSource(audioCtx); const lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; n.connect(lp); lp.connect(g); n.start(t); n.stop(t+.6);
    for (let i=0; i<6; i++) {
      const pt = t+i*.07+Math.random()*.04; const pg = audioCtx.createGain(); pg.gain.setValueAtTime(0.5, pt); pg.gain.exponentialRampToValueAtTime(0.001, pt+.04); pg.connect(audioCtx.destination);
      const pn = createNoiseSource(audioCtx); const pbp = audioCtx.createBiquadFilter(); pbp.type = 'bandpass'; pbp.frequency.value = 1200+Math.random()*800; pbp.Q.value = 5; pn.connect(pbp); pbp.connect(pg); pn.start(pt); pn.stop(pt+.04);
    }
  }
}

function createNoiseSource(ctx, loop = false) {
  const len = ctx.sampleRate * 1.5; const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0); for (let i=0; i<len; i++) data[i] = Math.random()*2-1;
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = loop; return src;
}

});
