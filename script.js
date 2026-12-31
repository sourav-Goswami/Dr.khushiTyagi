// ============================================================
//  GALAXY CANVAS
// ============================================================
const canvas = document.getElementById('galaxy');
const ctx    = canvas.getContext('2d');
let W, H, stars = [], nebulas = [];

function resizeCanvas() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }

function initGalaxy() {
  stars = []; nebulas = [];
  for (let i = 0; i < 240; i++) {
    stars.push({ x: Math.random()*W, y: Math.random()*H, r: Math.random()*1.5+0.2,
      a: Math.random(), da: (Math.random()*0.007+0.002)*(Math.random()<0.5?1:-1), hue: Math.random()<0.7?210:270 });
  }
  for (let i = 0; i < 7; i++) {
    nebulas.push({ x: Math.random()*W, y: Math.random()*H, r: Math.random()*220+100,
      hue: Math.random()<0.5?220:265, a: Math.random()*0.055+0.015 });
  }
}

function drawGalaxy() {
  ctx.clearRect(0, 0, W, H);
  nebulas.forEach(n => {
    const g = ctx.createRadialGradient(n.x,n.y,0,n.x,n.y,n.r);
    g.addColorStop(0,`hsla(${n.hue},80%,60%,${n.a})`); g.addColorStop(1,'transparent');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(n.x,n.y,n.r,0,Math.PI*2); ctx.fill();
  });
  stars.forEach(s => {
    s.a+=s.da; if(s.a>1||s.a<0) s.da*=-1;
    const g=ctx.createRadialGradient(s.x,s.y,0,s.x,s.y,s.r*3);
    g.addColorStop(0,`hsla(${s.hue},90%,90%,${s.a})`);
    g.addColorStop(0.4,`hsla(${s.hue},70%,70%,${s.a*0.4})`);
    g.addColorStop(1,'transparent');
    ctx.beginPath(); ctx.arc(s.x,s.y,s.r*3,0,Math.PI*2); ctx.fillStyle=g; ctx.fill();
  });
  requestAnimationFrame(drawGalaxy);
}

window.addEventListener('resize', ()=>{ resizeCanvas(); initGalaxy(); });
resizeCanvas(); initGalaxy(); drawGalaxy();

// ============================================================
//  FLOATING PARTICLES
// ============================================================
const EMOJIS = ['🪻','💙','✨','🌸','💫','⭐','🌟','🩵','❤️','🥹'];
const pContainer = document.getElementById('particles');

function spawnParticle() {
  const el = document.createElement('div');
  el.className = 'particle';
  el.textContent = EMOJIS[Math.floor(Math.random()*EMOJIS.length)];
  const size = Math.random()*1.1+0.7, dur = Math.random()*10+10;
  el.style.cssText = `left:${Math.random()*100}vw;font-size:${size}rem;animation-duration:${dur}s;filter:drop-shadow(0 0 5px rgba(93,164,245,0.5));`;
  pContainer.appendChild(el);
  setTimeout(()=>el.remove(), dur*1000+500);
}

function burstParticles(n=10) { for(let i=0;i<n;i++) setTimeout(spawnParticle,i*160); }
spawnParticle();
setInterval(spawnParticle, 1300);

// ============================================================
//  FUNNY POPUP
// ============================================================
const FUNNY_MSGS = [
  { emoji: '🤣', text: 'Yaad hai Ansal Plaza wala park 🌿\nye ladki upar jaake let gayi 😭\nphir roll karte-karte neeche aayi\naur poori gandi ho gayi 🤣🤣\nDoctor sahiba gayi thi ghoomne\nwapas aayi mitti me lot ke 🩺😂' },

  // BAAD MEIN ADD KARNE HAIN — 4 aur incidents
  // { emoji: '😂', text: 'Incident 2 yahan aayega' },
  // { emoji: '😂', text: 'Incident 3 yahan aayega' },
  // { emoji: '😂', text: 'Incident 4 yahan aayega' },
  // { emoji: '😂', text: 'Incident 5 yahan aayega' },
];

function showFunny() {
  const msg = FUNNY_MSGS[Math.floor(Math.random()*FUNNY_MSGS.length)];
  document.getElementById('funnyEmoji').textContent = msg.emoji;
  document.getElementById('funnyText').textContent  = msg.text;
  document.getElementById('funnyPopup').classList.add('show');
}

function closeFunny() {
  document.getElementById('funnyPopup').classList.remove('show');
}

// ============================================================
//  NO BUTTON
// ============================================================
const NO_RESPONSES = [
  'Arre nahi yaar 😂 Koi option nahi hai andar aana hi padega',
  'Nahi matlab Doctor ho ek website nahi dekh sakti 😂',
  'Yeh button sirf decoration ke liye hai 😂💙 Andar aao',
];
let noCount = 0;

function noClick() {
  const btn = document.querySelector('.ready-no');
  btn.textContent = NO_RESPONSES[noCount % NO_RESPONSES.length];
  noCount++;
  btn.style.fontSize = '0.72rem';
  setTimeout(() => { btn.textContent = 'Abhi Nahi...'; btn.style.fontSize = ''; }, 2500);
}

// ============================================================
//  TYPEWRITER
// ============================================================
function typewriterEffect(el, text, speed=20) {
  el.innerHTML = '';
  const lines = text.split('\n');
  let lineIndex = 0, charIndex = 0;
  let container = document.createElement('div');
  el.appendChild(container);

  function typeLine() {
    if (lineIndex >= lines.length) return;
    const line = lines[lineIndex];

    if (line === '') {
      container.innerHTML += '<br/>';
      lineIndex++; charIndex = 0;
      setTimeout(typeLine, speed * 3);
      return;
    }

    if (charIndex < line.length) {
      // Remove old cursor
      const oldCursor = container.querySelector('.cursor');
      if (oldCursor) oldCursor.remove();
      // Add char
      container.innerHTML = container.innerHTML + line[charIndex];
      // Add cursor
      const cursor = document.createElement('span');
      cursor.className = 'cursor';
      cursor.textContent = '|';
      container.appendChild(cursor);
      charIndex++;
      setTimeout(typeLine, speed);
    } else {
      const oldCursor = container.querySelector('.cursor');
      if (oldCursor) oldCursor.remove();
      container.innerHTML += '<br/>';
      lineIndex++; charIndex = 0;
      setTimeout(typeLine, speed * 5);
    }
  }
  typeLine();
}

// ============================================================
//  HERO PAGE ANIMATION (Photo pages)
// ============================================================
const HERO_PHOTO_PAGES = [2, 5, 9, 11, 13, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24];

function runHeroPageAnim(pageNum) {
  if (pageNum === 2) { runSketchAnimation(); return; }

  const preAnim    = document.getElementById('preAnim'    + pageNum);
  const heroBg     = document.getElementById('heroBg'     + pageNum);
  const heroContent= document.getElementById('heroContent'+ pageNum);
  const nextBtn    = document.getElementById('nextBtn'     + pageNum);

  if (!preAnim || !heroBg) return;

  // Show pre-anim for 2.2s then reveal photo
  setTimeout(() => {
    preAnim.style.transition = 'opacity 0.6s';
    preAnim.style.opacity = '0';

    setTimeout(() => {
      preAnim.style.display = 'none';
      heroBg.style.transition = 'opacity 1.4s ease';
      heroBg.style.opacity = '1';

      // Show text after photo fades in
      setTimeout(() => {
        if (heroContent) {
          heroContent.style.transition = 'opacity 0.8s ease';
          heroContent.style.opacity = '1';
          const twEl = heroContent.querySelector('.hero-typewriter');
          if (twEl) typewriterEffect(twEl, twEl.getAttribute('data-text'), 18);
        }

        // Show next btn
        setTimeout(() => {
          if (nextBtn) {
            nextBtn.style.transition = 'opacity 0.8s ease';
            nextBtn.style.opacity = '1';
            nextBtn.style.pointerEvents = 'all';
          }
          burstParticles(6);
        }, 3500);

      }, 1400);
    }, 600);
  }, 2000);
}

// ============================================================
//  VIDEO PAGES ANIMATION
// ============================================================
const VIDEO_PAGES = [4, 7, 10, 12, 14];

function runVideoPageAnim(pageNum) {
  const nextBtn = document.getElementById('nextBtn' + pageNum);
  // Show next btn after text types
  setTimeout(() => {
    // Start typewriter
    const page = document.getElementById('page-' + pageNum);
    if (page) {
      const twEl = page.querySelector('.hero-typewriter');
      if (twEl) typewriterEffect(twEl, twEl.getAttribute('data-text'), 20);
    }
    // Show next btn
    setTimeout(() => {
      if (nextBtn) {
        nextBtn.style.transition = 'opacity 0.8s ease';
        nextBtn.style.opacity = '1';
        nextBtn.style.pointerEvents = 'all';
      }
    }, 3500);
  }, 800);
}

// ============================================================
//  CLINIC VIDEO CONTROL
// ============================================================
function toggleClinicVideo() {
  const vid = document.getElementById('clinicVid');
  const btn = document.querySelector('.vid-play-btn');
  if (vid.paused) {
    vid.play();
    btn.textContent = '⏸ Pause';
  } else {
    vid.pause();
    btn.textContent = '▶ Play Video';
  }
}

// ============================================================
//  SKETCH ANIMATION
// ============================================================
function runSketchAnimation() {
  const preAnim = document.getElementById('preAnim2');
  const sketchContainer = document.getElementById('sketchContainer');
  const photo   = document.getElementById('sketchPhoto');
  const heroBg  = document.getElementById('heroBg2');
  const heroContent = document.getElementById('heroContent2');
  const btn     = document.getElementById('nextBtn2');

  setTimeout(() => {
    if (preAnim) { preAnim.style.transition = 'opacity 0.6s'; preAnim.style.opacity = '0'; }
    setTimeout(() => {
      if (preAnim) preAnim.style.display = 'none';
      sketchContainer.style.display = 'flex';
      sketchContainer.style.justifyContent = 'center';

      const lines = document.querySelectorAll('.sk-line');
      lines.forEach(l => {
        if (l.tagName === 'text') { l.style.opacity = '0'; l.style.transition = 'opacity 0.5s'; }
        else {
          const len = l.getTotalLength ? l.getTotalLength() : 300;
          l.style.strokeDasharray = len;
          l.style.strokeDashoffset = len;
          l.style.transition = 'none';
        }
      });
      photo.style.opacity = '0';

      let delay = 300;
      lines.forEach(l => {
        setTimeout(() => {
          if (l.tagName === 'text') l.style.opacity = '1';
          else { l.style.transition = 'stroke-dashoffset 0.5s ease'; l.style.strokeDashoffset = '0'; }
        }, delay);
        delay += 160;
      });

      // Reveal photo
      setTimeout(() => {
        photo.style.transition = 'opacity 1.5s ease';
        photo.style.opacity = '1';
        setTimeout(() => {
          document.getElementById('sketchSvg').style.transition = 'opacity 1s ease';
          document.getElementById('sketchSvg').style.opacity = '0';

          // Now show full screen bg
          setTimeout(() => {
            sketchContainer.style.transition = 'opacity 0.8s ease';
            sketchContainer.style.opacity = '0';
            if (heroBg) { heroBg.style.transition = 'opacity 1.2s ease'; heroBg.style.opacity = '1'; }

            setTimeout(() => {
              sketchContainer.style.display = 'none';
              if (heroContent) {
                heroContent.style.transition = 'opacity 0.8s ease';
                heroContent.style.opacity = '1';
                const twEl = heroContent.querySelector('.hero-typewriter');
                if (twEl) typewriterEffect(twEl, twEl.getAttribute('data-text'), 18);
              }
              setTimeout(() => {
                if (btn) { btn.style.transition = 'opacity 0.8s ease'; btn.style.opacity = '1'; btn.style.pointerEvents = 'all'; }
                burstParticles(8);
              }, 3500);
            }, 800);
          }, 1000);
        }, 1200);
      }, delay + 400);
    }, 600);
  }, 1500);
}

// ============================================================
//  MONTHS COUNTDOWN & UNLOCK
// ============================================================

const UNLOCK_DATES = {
  1:  new Date('2026-01-01T00:00:00'),
  2:  new Date('2026-02-01T00:00:00'),
  3:  new Date('2026-03-01T00:00:00'),
  4:  new Date('2026-04-01T00:00:00'),
  5:  new Date('2026-05-01T00:00:00'),
  6:  new Date('2026-06-01T00:00:00'),
  7:  new Date('2026-07-01T00:00:00'),
  8:  new Date('2026-08-01T00:00:00'),
  9:  new Date('2026-09-01T00:00:00'),
  10: new Date('2026-10-01T00:00:00'),
  11: new Date('2026-11-01T00:00:00'),
  12: new Date('2026-12-01T00:00:00'),
};

function formatCountdown(ms) {
  if (ms <= 0) return '00:00:00:00';
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${d}d ${String(h).padStart(2,'0')}h ${String(m).padStart(2,'0')}m ${String(s).padStart(2,'0')}s`;
}

// TESTING MODE — January always unlocked, no timer
// To lock again: change TESTING_MODE to false
const TESTING_MODE = true;

function updateCountdowns() {
  const now = new Date();
  for (let i = 2; i <= 12; i++) {
    const el  = document.getElementById('cd-' + i);
    const box = document.getElementById('month-' + i);
    if (!el || !box) continue;
    const diff = UNLOCK_DATES[i] - now;
    if (diff <= 0) {
      box.classList.remove('locked');
      box.classList.add('unlocked');
      box.onclick = () => openMonth(i);
      el.innerHTML = '';
      if (!box.querySelector('.month-status')) {
        const s = document.createElement('span');
        s.className = 'month-status open';
        s.textContent = 'Kholo 💙';
        box.appendChild(s);
      }
      const lockEl = box.querySelector('.month-lock');
      if (lockEl) lockEl.style.display = 'none';
    } else {
      // Show countdown only if not testing
      if (!TESTING_MODE) {
        el.textContent = formatCountdown(diff);
      } else {
        el.textContent = 'Coming Soon...';
      }
    }
  }
}

setInterval(updateCountdowns, 1000);
updateCountdowns();

function openMonth(num) {
  if (num === 1) {
    goTo('jan');
    setTimeout(() => startVirtualDate(), 500);
  }
}

// ============================================================
//  VIRTUAL DATE — handled in virtual-date.js
// ============================================================
const JANUARY_SCRIPT = ''; // kept for reference — actual script in virtual-date.js

// ============================================================

// Virtual date engine moved to virtual-date.js
let vdScene = 0;
let vdAnimFrame = null;
let vdParticles = [];
let vdObjects   = [];

const VD_SCENES = [
  { id:1,  label:'🕛 31 December — Raat 11:58 PM',          draw: drawScene_Intro },
  { id:2,  label:'🌸 Blue Orchid ki Baarish',               draw: drawScene_Orchid },
  { id:3,  label:'🎈 Hot Air Balloon Ride',                  draw: drawScene_Balloon },
  { id:4,  label:'🚗 Villa 131 — Pickup',                   draw: drawScene_Car },
  { id:5,  label:'⛰️ Hills ka Top — Poora Sheher Neeche',   draw: drawScene_Hills },
  { id:6,  label:'🎆 12 Baj Gaye — Happy New Year!',        draw: drawScene_Fireworks },
  { id:7,  label:'✨ Happy New Year 2027',                   draw: drawScene_HNY },
  { id:8,  label:'💌 Sourav ne kuch kehna hai...',          draw: drawScene_Letter },
  { id:9,  label:'🕯️ Candle Light Dinner',                  draw: drawScene_Dinner },
  { id:10, label:'🌙 Ghar Wapas — Villa 131',               draw: drawScene_End },
];

function startVirtualDate() {
  vdCanvas = document.getElementById('sceneCanvas');
  if (!vdCanvas) return;
  vdW = vdCanvas.width  = window.innerWidth;
  vdH = vdCanvas.height = window.innerHeight;
  vdCtx = vdCanvas.getContext('2d');
  vdScene = 0;
  window.addEventListener('resize', () => {
    vdW = vdCanvas.width  = window.innerWidth;
    vdH = vdCanvas.height = window.innerHeight;
  });
  showVDScene(0);
}

function showVDScene(idx) {
  vdScene = idx;
  vdParticles = [];
  vdObjects   = [];
  if (vdAnimFrame) cancelAnimationFrame(vdAnimFrame);

  const scene = VD_SCENES[idx];
  if (!scene) return;

  // Label
  const lbl = document.getElementById('vdLabel');
  if (lbl) { lbl.textContent = scene.label; lbl.style.opacity = '0'; setTimeout(()=>lbl.style.opacity='1', 100); }

  // Hide letter, ending
  const letter  = document.getElementById('vdLetter');
  const ending  = document.getElementById('vdEnding');
  if (letter) letter.style.display = 'none';
  if (ending) ending.style.display = 'none';

  // Hide next btn
  setVDNext(false);

  // Run draw
  scene.draw();

  // Show next btn after 3s (except letter scene)
  if (idx !== 7) setTimeout(() => setVDNext(true), 3500);
}

function advanceScene() {
  if (vdScene < VD_SCENES.length - 1) showVDScene(vdScene + 1);
}

function setVDNext(show) {
  const btn = document.getElementById('vdNext');
  if (!btn) return;
  btn.style.opacity       = show ? '1' : '0';
  btn.style.pointerEvents = show ? 'all' : 'none';
}

// ─── HELPERS ─────────────────────────────────────────────
function rnd(a, b) { return a + Math.random() * (b - a); }

function drawStar(x, y, r, alpha) {
  const g = vdCtx.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0,   `rgba(255,255,255,${alpha})`);
  g.addColorStop(0.4, `rgba(180,210,255,${alpha * 0.4})`);
  g.addColorStop(1,   'transparent');
  vdCtx.fillStyle = g;
  vdCtx.beginPath();
  vdCtx.arc(x, y, r * 3, 0, Math.PI * 2);
  vdCtx.fill();
}

function buildStarfield(count) {
  const arr = [];
  for (let i = 0; i < count; i++) arr.push({ x: rnd(0,vdW), y: rnd(0,vdH*0.75), r: rnd(0.3,1.6), a: Math.random(), da: rnd(0.003,0.01)*(Math.random()<0.5?1:-1) });
  return arr;
}

function drawNightSky(topColor='#000510', bottomColor='#04091a') {
  const g = vdCtx.createLinearGradient(0,0,0,vdH);
  g.addColorStop(0, topColor);
  g.addColorStop(1, bottomColor);
  vdCtx.fillStyle = g;
  vdCtx.fillRect(0, 0, vdW, vdH);
}

// ─── SCENE 1: INTRO ──────────────────────────────────────
function drawScene_Intro() {
  const stars  = buildStarfield(200);
  const meteors = [];
  let   t = 0;

  // Shooting stars
  function spawnMeteor() {
    meteors.push({ x: rnd(vdW*0.3,vdW), y: rnd(0,vdH*0.3), vx: rnd(-8,-4), vy: rnd(3,6), len: rnd(60,120), alpha: 1 });
  }
  spawnMeteor();

  function loop() {
    vdAnimFrame = requestAnimationFrame(loop);
    t++;

    drawNightSky('#000510', '#04091a');

    // Stars
    stars.forEach(s => {
      s.a += s.da;
      if (s.a > 1 || s.a < 0.05) s.da *= -1;
      drawStar(s.x, s.y, s.r, s.a);
    });

    // Moon
    const mx = vdW * 0.78, my = vdH * 0.18;
    const mg = vdCtx.createRadialGradient(mx-5, my-5, 0, mx, my, 55);
    mg.addColorStop(0,   'rgba(255,255,220,0.95)');
    mg.addColorStop(0.6, 'rgba(255,240,180,0.6)');
    mg.addColorStop(1,   'transparent');
    vdCtx.fillStyle = mg;
    vdCtx.beginPath(); vdCtx.arc(mx, my, 55, 0, Math.PI*2); vdCtx.fill();

    // Moon glow
    const mg2 = vdCtx.createRadialGradient(mx, my, 0, mx, my, 120);
    mg2.addColorStop(0,   'rgba(255,240,180,0.15)');
    mg2.addColorStop(1,   'transparent');
    vdCtx.fillStyle = mg2;
    vdCtx.beginPath(); vdCtx.arc(mx, my, 120, 0, Math.PI*2); vdCtx.fill();

    // City silhouette
    drawCity(0.35);

    // Meteors
    if (t % 90 === 0) spawnMeteor();
    meteors.forEach((m, i) => {
      vdCtx.strokeStyle = `rgba(255,255,255,${m.alpha})`;
      vdCtx.lineWidth = 2;
      vdCtx.beginPath();
      vdCtx.moveTo(m.x, m.y);
      vdCtx.lineTo(m.x - m.vx * (m.len/8), m.y - m.vy * (m.len/8));
      vdCtx.stroke();
      m.x += m.vx; m.y += m.vy; m.alpha -= 0.015;
      if (m.alpha <= 0) meteors.splice(i, 1);
    });

    // Title text
    vdCtx.globalAlpha = Math.min(1, t/80);
    vdCtx.font = `300 ${vdW < 500 ? 22 : 32}px Cormorant Garamond`;
    vdCtx.fillStyle = '#aed6f1';
    vdCtx.textAlign = 'center';
    vdCtx.fillText('31 December', vdW/2, vdH*0.38);
    vdCtx.font = `300 ${vdW < 500 ? 16 : 22}px Raleway`;
    vdCtx.fillStyle = '#6a92c8';
    vdCtx.fillText('Raat 11:58 PM — Crossing Republic', vdW/2, vdH*0.38 + 44);
    vdCtx.globalAlpha = 1;
  }
  loop();
}

// City skyline helper
function drawCity(opacity=1) {
  vdCtx.globalAlpha = opacity;
  vdCtx.fillStyle = '#06091a';

  const buildings = [
    {x:0,    w:80,  h:120}, {x:70,   w:60,  h:180}, {x:120,  w:90,  h:140},
    {x:200,  w:70,  h:200}, {x:260,  w:100, h:160}, {x:350,  w:80,  h:220},
    {x:420,  w:60,  h:170}, {x:470,  w:110, h:190}, {x:570,  w:80,  h:150},
    {x:640,  w:90,  h:210}, {x:720,  w:70,  h:170}, {x:780,  w:100, h:230},
    {x:870,  w:80,  h:180}, {x:940,  w:120, h:200}, {x:1050, w:70,  h:160},
    {x:1110, w:90,  h:190}, {x:1190, w:80,  h:220}, {x:1260, w:100, h:170},
    {x:1350, w:70,  h:200}, {x:1410, w:90,  h:150}, {x:1490, w:80,  h:180},
  ];

  buildings.forEach(b => {
    const scale = vdW / 1500;
    const bx = b.x * scale;
    const bw = b.w * scale;
    const bh = b.h * (vdH / 600);
    vdCtx.fillRect(bx, vdH - bh, bw, bh);

    // Windows
    vdCtx.fillStyle = 'rgba(255,220,100,0.6)';
    for (let wy = vdH - bh + 10; wy < vdH - 10; wy += 18) {
      for (let wx = bx + 6; wx < bx + bw - 6; wx += 14) {
        if (Math.random() > 0.4) vdCtx.fillRect(wx, wy, 6, 8);
      }
    }
    vdCtx.fillStyle = '#06091a';
  });
  vdCtx.globalAlpha = 1;
}

// ─── SCENE 2: BLUE ORCHID RAIN ───────────────────────────
function drawScene_Orchid() {
  const stars   = buildStarfield(150);
  const orchids = [];
  let t = 0;

  for (let i = 0; i < 50; i++) {
    orchids.push({
      x: rnd(0, vdW), y: rnd(-200, 0),
      vy: rnd(1.5, 4), vx: rnd(-0.8, 0.8),
      rot: rnd(0, Math.PI*2), rotV: rnd(-0.03, 0.03),
      size: rnd(18, 38), alpha: rnd(0.6, 1),
      emoji: '🪻'
    });
  }

  function loop() {
    vdAnimFrame = requestAnimationFrame(loop);
    t++;

    // Purple night sky
    const g = vdCtx.createLinearGradient(0,0,0,vdH);
    g.addColorStop(0, '#0d0022'); g.addColorStop(1, '#1a0a3e');
    vdCtx.fillStyle = g; vdCtx.fillRect(0,0,vdW,vdH);

    stars.forEach(s => {
      s.a += s.da; if(s.a>1||s.a<0) s.da*=-1;
      drawStar(s.x, s.y, s.r, s.a * 0.6);
    });

    // Glow at bottom
    const bg = vdCtx.createRadialGradient(vdW/2, vdH, 0, vdW/2, vdH, vdH*0.6);
    bg.addColorStop(0, 'rgba(139,107,232,0.2)');
    bg.addColorStop(1, 'transparent');
    vdCtx.fillStyle = bg; vdCtx.fillRect(0,0,vdW,vdH);

    // Orchids
    orchids.forEach(o => {
      o.y += o.vy; o.x += o.vx; o.rot += o.rotV;
      if (o.y > vdH + 50) { o.y = -40; o.x = rnd(0, vdW); }

      vdCtx.save();
      vdCtx.globalAlpha = o.alpha;
      vdCtx.translate(o.x, o.y);
      vdCtx.rotate(o.rot);
      vdCtx.font = `${o.size}px serif`;
      vdCtx.textAlign = 'center';
      vdCtx.fillText(o.emoji, 0, 0);
      vdCtx.restore();
    });

    // Spawn new
    if (t % 20 === 0 && orchids.length < 80) {
      orchids.push({ x:rnd(0,vdW), y:-30, vy:rnd(1.5,4), vx:rnd(-0.8,0.8), rot:0, rotV:rnd(-0.03,0.03), size:rnd(18,38), alpha:rnd(0.6,1), emoji:'🪻' });
    }

    // Text
    vdCtx.globalAlpha = Math.min(1, t/60);
    vdCtx.font = `300 ${vdW < 500 ? 24:36}px Cormorant Garamond`;
    vdCtx.fillStyle = '#c3aef0';
    vdCtx.textAlign = 'center';
    vdCtx.fillText('Blue Orchid ki Baarish', vdW/2, vdH*0.15);
    vdCtx.font = `300 ${vdW<500?14:18}px Raleway`;
    vdCtx.fillStyle = '#8b6be8';
    vdCtx.fillText('Sirf tumhare liye... 🪻💙', vdW/2, vdH*0.15+36);
    vdCtx.globalAlpha = 1;
  }
  loop();
}

// ─── SCENE 3: HOT AIR BALLOON ────────────────────────────
function drawScene_Balloon() {
  const stars = buildStarfield(180);
  let balloonY = vdH + 100;
  let targetY  = vdH * 0.25;
  let t = 0;
  let sway = 0;
  const flameParticles = [];

  function loop() {
    vdAnimFrame = requestAnimationFrame(loop);
    t++;
    sway = Math.sin(t * 0.02) * 8;
    if (balloonY > targetY) balloonY -= 1.8;

    drawNightSky('#000510', '#0a0a2e');

    // Stars
    stars.forEach(s => {
      s.a += s.da; if(s.a>1||s.a<0.05) s.da*=-1;
      drawStar(s.x, s.y, s.r, s.a);
    });

    // City far below
    vdCtx.save();
    vdCtx.globalAlpha = 0.5;
    drawCity(1);
    vdCtx.restore();

    // Balloon center
    const bx = vdW / 2 + sway;
    const by = balloonY;

    // Rope
    vdCtx.strokeStyle = 'rgba(200,180,120,0.8)';
    vdCtx.lineWidth = 2;
    vdCtx.beginPath(); vdCtx.moveTo(bx - 40, by + 90); vdCtx.lineTo(bx - 40, by + 150); vdCtx.stroke();
    vdCtx.beginPath(); vdCtx.moveTo(bx + 40, by + 90); vdCtx.lineTo(bx + 40, by + 150); vdCtx.stroke();

    // Basket
    vdCtx.fillStyle = '#5a3a1a';
    vdCtx.fillRect(bx - 50, by + 150, 100, 55);
    vdCtx.strokeStyle = '#8b6b3a';
    vdCtx.lineWidth = 2;
    vdCtx.strokeRect(bx - 50, by + 150, 100, 55);
    // Characters in basket
    vdCtx.font = '28px serif';
    vdCtx.textAlign = 'center';
    vdCtx.fillText('👫', bx, by + 194);

    // Flame
    flameParticles.push({ x: bx + rnd(-8,8), y: by + 148, vy: rnd(-3,-1), alpha: 0.9, size: rnd(6,14), hue: rnd(20,50) });
    flameParticles.forEach((p, i) => {
      p.y += p.vy; p.alpha -= 0.04;
      if (p.alpha <= 0) { flameParticles.splice(i, 1); return; }
      vdCtx.globalAlpha = p.alpha;
      vdCtx.fillStyle = `hsl(${p.hue},100%,60%)`;
      vdCtx.beginPath(); vdCtx.arc(p.x, p.y, p.size/2, 0, Math.PI*2); vdCtx.fill();
    });
    vdCtx.globalAlpha = 1;

    // Balloon body — big colorful stripes
    const bRad = 90;
    const stripes = ['#5ba4f5','#8b6be8','#f0d890','#5ba4f5','#ff6b9d','#8b6be8'];
    stripes.forEach((c, i) => {
      const angle = (Math.PI / stripes.length) * i;
      vdCtx.save();
      vdCtx.translate(bx, by);
      vdCtx.rotate(angle);
      vdCtx.fillStyle = c;
      vdCtx.globalAlpha = 0.85;
      vdCtx.beginPath();
      vdCtx.ellipse(0, 0, bRad * 0.3, bRad, 0, 0, Math.PI * 2);
      vdCtx.fill();
      vdCtx.restore();
    });
    // Balloon outline
    vdCtx.globalAlpha = 0.9;
    vdCtx.strokeStyle = 'rgba(255,255,255,0.3)';
    vdCtx.lineWidth = 2;
    vdCtx.beginPath(); vdCtx.ellipse(bx, by, bRad, bRad, 0, 0, Math.PI*2); vdCtx.stroke();
    vdCtx.globalAlpha = 1;

    // Glow
    const gg = vdCtx.createRadialGradient(bx, by, 0, bx, by, bRad*2);
    gg.addColorStop(0, 'rgba(240,216,144,0.15)');
    gg.addColorStop(1, 'transparent');
    vdCtx.fillStyle = gg;
    vdCtx.beginPath(); vdCtx.arc(bx, by, bRad*2, 0, Math.PI*2); vdCtx.fill();

    // Text
    if (balloonY < vdH * 0.5) {
      vdCtx.globalAlpha = Math.min(1, (vdH*0.5 - balloonY) / 80);
      vdCtx.font = `300 ${vdW<500?20:28}px Cormorant Garamond`;
      vdCtx.fillStyle = '#aed6f1';
      vdCtx.textAlign = 'center';
      vdCtx.fillText('Poora sheher neeche, tum mere paas 🎈', vdW/2, vdH*0.88);
      vdCtx.globalAlpha = 1;
    }
  }
  loop();
}

// ─── SCENE 4: CAR PICKUP ─────────────────────────────────
function drawScene_Car() {
  const stars = buildStarfield(160);
  let carX = -200;
  let t = 0;
  let hornShown = false;
  let hornAlpha = 0;
  let hornTimer = 0;

  function loop() {
    vdAnimFrame = requestAnimationFrame(loop);
    t++;
    if (carX < vdW * 0.35) carX += 3;

    drawNightSky('#04091a','#0d1f4a');
    stars.forEach(s => { s.a+=s.da; if(s.a>1||s.a<0.05)s.da*=-1; drawStar(s.x,s.y,s.r,s.a); });

    // Road
    vdCtx.fillStyle = '#111820';
    vdCtx.fillRect(0, vdH*0.7, vdW, vdH*0.3);
    vdCtx.strokeStyle = 'rgba(255,220,80,0.4)';
    vdCtx.setLineDash([40,30]);
    vdCtx.lineWidth = 4;
    vdCtx.beginPath(); vdCtx.moveTo(0, vdH*0.78); vdCtx.lineTo(vdW, vdH*0.78); vdCtx.stroke();
    vdCtx.setLineDash([]);

    // Villa building
    vdCtx.fillStyle = '#0d1f3a';
    vdCtx.fillRect(vdW*0.55, vdH*0.3, vdW*0.3, vdH*0.4);
    vdCtx.fillStyle = '#091428';
    vdCtx.fillRect(vdW*0.57, vdH*0.28, vdW*0.26, vdH*0.03);
    // Windows lit
    for (let r=0;r<3;r++) for(let c=0;c<4;c++) {
      const lit = Math.random() > 0.4;
      vdCtx.fillStyle = lit ? 'rgba(255,220,100,0.7)':'rgba(50,80,120,0.3)';
      vdCtx.fillRect(vdW*0.57+c*vdW*0.065, vdH*0.33+r*vdH*0.09, vdW*0.045, vdH*0.055);
    }
    // Villa label
    vdCtx.font = `bold ${vdW<500?11:14}px Raleway`;
    vdCtx.fillStyle = 'rgba(174,214,241,0.8)';
    vdCtx.textAlign = 'center';
    vdCtx.fillText('Villa 131', vdW*0.7, vdH*0.26);

    // Car body
    const cy = vdH * 0.655;
    vdCtx.fillStyle = '#1a3a7c';
    vdCtx.beginPath();
    vdCtx.roundRect(carX, cy, 180, 55, 10);
    vdCtx.fill();
    // Car top
    vdCtx.fillStyle = '#2d6bbf';
    vdCtx.beginPath();
    vdCtx.roundRect(carX+25, cy-28, 120, 34, 8);
    vdCtx.fill();
    // Windows
    vdCtx.fillStyle = 'rgba(144,202,249,0.5)';
    vdCtx.beginPath(); vdCtx.roundRect(carX+30,cy-24,50,26,4); vdCtx.fill();
    vdCtx.beginPath(); vdCtx.roundRect(carX+86,cy-24,50,26,4); vdCtx.fill();
    // Wheels
    [carX+28, carX+142].forEach(wx => {
      vdCtx.fillStyle='#111'; vdCtx.beginPath(); vdCtx.arc(wx,cy+55,20,0,Math.PI*2); vdCtx.fill();
      vdCtx.fillStyle='#555'; vdCtx.beginPath(); vdCtx.arc(wx,cy+55,10,0,Math.PI*2); vdCtx.fill();
    });
    // Headlights
    const hl = vdCtx.createRadialGradient(carX+180,cy+20,0,carX+180,cy+20,120);
    hl.addColorStop(0,'rgba(255,255,200,0.6)'); hl.addColorStop(1,'transparent');
    vdCtx.fillStyle=hl; vdCtx.beginPath(); vdCtx.arc(carX+180,cy+20,120,0,Math.PI*2); vdCtx.fill();

    // Horn
    if (carX >= vdW * 0.33 && !hornShown) { hornShown=true; hornTimer=120; }
    if (hornTimer > 0) {
      hornAlpha = Math.min(1, hornAlpha + 0.05);
      hornTimer--;
      vdCtx.globalAlpha = hornAlpha;
      vdCtx.font = `${vdW<500?28:40}px serif`;
      vdCtx.textAlign = 'center';
      vdCtx.fillText('📯', carX+90, cy-50);
      vdCtx.font = `300 ${vdW<500?16:22}px Cormorant Garamond`;
      vdCtx.fillStyle='#aed6f1';
      vdCtx.fillText('Peeeep! Peeeep!', carX+90, cy-90);
      vdCtx.globalAlpha=1;
    }

    // Girl coming out
    if (carX >= vdW*0.33) {
      vdCtx.font = `${vdW<500?26:36}px serif`;
      vdCtx.textAlign='center';
      vdCtx.fillText('🚶‍♀️', vdW*0.55-30, cy+20);
    }
  }
  loop();
}

// ─── SCENE 5: HILLS TOP ──────────────────────────────────
function drawScene_Hills() {
  const stars = buildStarfield(300);
  let t = 0;
  const shootingStars = [];

  function spawnShooter() {
    shootingStars.push({ x:rnd(vdW*0.2,vdW), y:rnd(0,vdH*0.3), vx:rnd(-6,-3), vy:rnd(2,5), len:rnd(80,180), alpha:1 });
  }
  for(let i=0;i<3;i++) spawnShooter();

  function loop() {
    vdAnimFrame = requestAnimationFrame(loop);
    t++;

    // Deep space sky
    const g = vdCtx.createLinearGradient(0,0,0,vdH);
    g.addColorStop(0,'#000208'); g.addColorStop(0.6,'#030d1f'); g.addColorStop(1,'#060f1a');
    vdCtx.fillStyle=g; vdCtx.fillRect(0,0,vdW,vdH);

    // Nebula
    const ng = vdCtx.createRadialGradient(vdW*0.3,vdH*0.2,0,vdW*0.3,vdH*0.2,vdW*0.4);
    ng.addColorStop(0,'rgba(45,30,100,0.15)'); ng.addColorStop(1,'transparent');
    vdCtx.fillStyle=ng; vdCtx.fillRect(0,0,vdW,vdH);

    // Stars
    stars.forEach(s => {
      s.a+=s.da; if(s.a>1||s.a<0.05) s.da*=-1;
      drawStar(s.x,s.y*0.75,s.r,s.a);
    });

    // Shooting stars
    if (t%70===0) spawnShooter();
    shootingStars.forEach((s,i)=>{
      vdCtx.save();
      vdCtx.globalAlpha=s.alpha;
      const grad=vdCtx.createLinearGradient(s.x,s.y,s.x-s.vx*(s.len/8),s.y-s.vy*(s.len/8));
      grad.addColorStop(0,'rgba(255,255,255,1)'); grad.addColorStop(1,'transparent');
      vdCtx.strokeStyle=grad; vdCtx.lineWidth=2;
      vdCtx.beginPath(); vdCtx.moveTo(s.x,s.y); vdCtx.lineTo(s.x-s.vx*(s.len/8),s.y-s.vy*(s.len/8)); vdCtx.stroke();
      vdCtx.restore();
      s.x+=s.vx; s.y+=s.vy; s.alpha-=0.012;
      if(s.alpha<=0) shootingStars.splice(i,1);
    });

    // City far below (tiny)
    vdCtx.save(); vdCtx.scale(1,0.5);
    vdCtx.translate(0, vdH*0.9);
    drawCity(0.6);
    vdCtx.restore();

    // Hills
    vdCtx.fillStyle='#060f1a';
    vdCtx.beginPath();
    vdCtx.moveTo(0, vdH);
    vdCtx.bezierCurveTo(vdW*0.1,vdH*0.55, vdW*0.3,vdH*0.45, vdW*0.5,vdH*0.5);
    vdCtx.bezierCurveTo(vdW*0.7,vdH*0.55, vdW*0.9,vdH*0.45, vdW,vdH*0.5);
    vdCtx.lineTo(vdW,vdH); vdCtx.closePath(); vdCtx.fill();

    // Hill top glow
    const hg=vdCtx.createRadialGradient(vdW/2,vdH*0.5,0,vdW/2,vdH*0.5,vdW*0.3);
    hg.addColorStop(0,'rgba(93,164,245,0.08)'); hg.addColorStop(1,'transparent');
    vdCtx.fillStyle=hg; vdCtx.fillRect(0,0,vdW,vdH);

    // Silhouettes on hilltop
    const sx = vdW/2, sy = vdH*0.48;
    vdCtx.font=`${vdW<500?32:44}px serif`;
    vdCtx.textAlign='center';
    vdCtx.fillText('👫', sx, sy);

    // Sparkles around them
    if(t%8===0) {
      vdParticles.push({x:sx+rnd(-60,60),y:sy+rnd(-60,20),alpha:1,size:rnd(2,5),color:`hsl(${rnd(200,280)},80%,70%)`});
    }
    vdParticles.forEach((p,i)=>{
      p.alpha-=0.02;
      if(p.alpha<=0){vdParticles.splice(i,1);return;}
      vdCtx.globalAlpha=p.alpha;
      vdCtx.fillStyle=p.color;
      vdCtx.beginPath(); vdCtx.arc(p.x,p.y,p.size,0,Math.PI*2); vdCtx.fill();
    });
    vdCtx.globalAlpha=1;

    // "Poora sheher neeche dikh raha hai"
    vdCtx.font=`300 ${vdW<500?16:22}px Cormorant Garamond`;
    vdCtx.fillStyle='rgba(174,214,241,0.7)';
    vdCtx.textAlign='center';
    vdCtx.fillText('Poora sheher neeche... aur tum mere paas ⛰️', vdW/2, vdH*0.9);
  }
  loop();
}

// ─── SCENE 6: FIREWORKS COUNTDOWN ────────────────────────
function drawScene_Fireworks() {
  const stars = buildStarfield(200);
  const particles = [];
  let t = 0;
  let countdownDone = false;
  let countdownN = 5;

  function launchFirework(tx, ty) {
    const colors=['#5ba4f5','#8b6be8','#f0d890','#ff6b9d','#90caf9','#aed6f1','#ffffff','#ffaa00'];
    const col = colors[Math.floor(Math.random()*colors.length)];
    for(let i=0;i<80;i++){
      const angle=(Math.PI*2/80)*i + rnd(-0.1,0.1);
      const speed=rnd(2,7);
      particles.push({x:tx,y:ty,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,alpha:1,color:col,size:rnd(2,5),trail:[]});
    }
  }

  function loop() {
    vdAnimFrame = requestAnimationFrame(loop);
    t++;

    vdCtx.fillStyle='rgba(0,2,8,0.18)';
    vdCtx.fillRect(0,0,vdW,vdH);

    stars.forEach(s=>{s.a+=s.da;if(s.a>1||s.a<0.05)s.da*=-1;drawStar(s.x,s.y,s.r,s.a*0.5);});
    drawCity(0.3);

    // Launch fireworks
    if(t<120){
      if(t%25===0) launchFirework(rnd(vdW*0.1,vdW*0.9), rnd(vdH*0.1,vdH*0.5));
    } else {
      if(t%12===0) launchFirework(rnd(vdW*0.05,vdW*0.95), rnd(vdH*0.05,vdH*0.55));
      if(t%18===0) launchFirework(rnd(vdW*0.05,vdW*0.95), rnd(vdH*0.05,vdH*0.55));
    }

    particles.forEach((p,i)=>{
      p.trail.push({x:p.x,y:p.y});
      if(p.trail.length>8) p.trail.shift();
      p.x+=p.vx; p.y+=p.vy; p.vy+=0.06; p.vx*=0.98; p.alpha-=0.016;
      if(p.alpha<=0){particles.splice(i,1);return;}
      // Trail
      p.trail.forEach((tr,ti)=>{
        const ta=p.alpha*(ti/p.trail.length)*0.4;
        vdCtx.globalAlpha=ta;
        vdCtx.fillStyle=p.color;
        vdCtx.beginPath(); vdCtx.arc(tr.x,tr.y,p.size*0.5,0,Math.PI*2); vdCtx.fill();
      });
      vdCtx.globalAlpha=p.alpha;
      vdCtx.fillStyle=p.color;
      const gg=vdCtx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.size*2);
      gg.addColorStop(0,p.color); gg.addColorStop(1,'transparent');
      vdCtx.fillStyle=gg;
      vdCtx.beginPath(); vdCtx.arc(p.x,p.y,p.size*2,0,Math.PI*2); vdCtx.fill();
    });
    vdCtx.globalAlpha=1;

    // Countdown
    if(t<120 && !countdownDone){
      const n = Math.ceil((120-t)/24);
      if(n!==countdownN){ countdownN=n; }
      if(countdownN>0){
        const scale=1+(Math.sin(t*0.3)*0.15);
        vdCtx.save();
        vdCtx.translate(vdW/2,vdH/2);
        vdCtx.scale(scale,scale);
        vdCtx.font=`300 ${vdW<500?80:120}px Cormorant Garamond`;
        vdCtx.fillStyle=`rgba(255,255,255,${0.8-t/150})`;
        vdCtx.textAlign='center';
        vdCtx.fillText(countdownN, 0, 40);
        vdCtx.restore();
      }
    } else if(t===120){
      countdownDone=true;
      for(let i=0;i<8;i++) launchFirework(rnd(0,vdW), rnd(0,vdH*0.6));
    }

    // Happy New Year text after countdown
    if(countdownDone && t>140){
      const alpha = Math.min(1,(t-140)/40);
      vdCtx.globalAlpha=alpha;
      vdCtx.font=`300 ${vdW<500?22:32}px Cormorant Garamond`;
      vdCtx.fillStyle='#f0d890';
      vdCtx.textAlign='center';
      vdCtx.fillText('🎆 Happy New Year 2027 🎆', vdW/2, vdH*0.5);
      vdCtx.globalAlpha=1;
    }
  }
  loop();
}

// ─── SCENE 7: HNY SKY ────────────────────────────────────
function drawScene_HNY() {
  const stars = buildStarfield(250);
  const fireworks = [];
  let t = 0;

  function launch() {
    const colors=['#5ba4f5','#8b6be8','#f0d890','#ff6b9d','#aed6f1','#ffffff'];
    const col=colors[Math.floor(Math.random()*colors.length)];
    const fx=rnd(vdW*0.05,vdW*0.95), fy=rnd(vdH*0.05,vdH*0.45);
    for(let i=0;i<60;i++){
      const a=(Math.PI*2/60)*i;
      const sp=rnd(2,6);
      fireworks.push({x:fx,y:fy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,alpha:1,color:col,size:rnd(2,4)});
    }
  }

  for(let i=0;i<5;i++) launch();

  function loop() {
    vdAnimFrame=requestAnimationFrame(loop);
    t++;
    vdCtx.fillStyle='rgba(0,2,8,0.2)'; vdCtx.fillRect(0,0,vdW,vdH);
    stars.forEach(s=>{s.a+=s.da;if(s.a>1||s.a<0.05)s.da*=-1;drawStar(s.x,s.y*0.5,s.r,s.a);});
    if(t%15===0) launch();
    fireworks.forEach((p,i)=>{
      p.x+=p.vx; p.y+=p.vy; p.vy+=0.05; p.alpha-=0.018;
      if(p.alpha<=0){fireworks.splice(i,1);return;}
      vdCtx.globalAlpha=p.alpha;
      const gg=vdCtx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.size*2);
      gg.addColorStop(0,p.color);gg.addColorStop(1,'transparent');
      vdCtx.fillStyle=gg;
      vdCtx.beginPath();vdCtx.arc(p.x,p.y,p.size*2,0,Math.PI*2);vdCtx.fill();
    });
    vdCtx.globalAlpha=1;

    // The big text — written in sky
    const textAlpha = Math.min(1, t/50);
    vdCtx.globalAlpha=textAlpha;

    // Glow behind text
    const tg=vdCtx.createRadialGradient(vdW/2,vdH*0.42,0,vdW/2,vdH*0.42,vdW*0.4);
    tg.addColorStop(0,'rgba(240,216,144,0.15)');tg.addColorStop(1,'transparent');
    vdCtx.fillStyle=tg;vdCtx.fillRect(0,0,vdW,vdH);

    vdCtx.font=`300 ${vdW<500?36:60}px Dancing Script`;
    vdCtx.fillStyle='#f0d890';
    vdCtx.textAlign='center';
    vdCtx.shadowColor='rgba(240,216,144,0.8)';
    vdCtx.shadowBlur=30;
    vdCtx.fillText('Happy New Year', vdW/2, vdH*0.4);
    vdCtx.font=`300 ${vdW<500?50:80}px Dancing Script`;
    vdCtx.fillStyle='#5ba4f5';
    vdCtx.shadowColor='rgba(93,164,245,0.9)';
    vdCtx.shadowBlur=40;
    vdCtx.fillText('2027', vdW/2, vdH*0.4+70);
    vdCtx.font=`300 ${vdW<500?16:24}px Cormorant Garamond`;
    vdCtx.fillStyle='#c3aef0';
    vdCtx.shadowBlur=10;
    vdCtx.fillText('Yeh saal sirf tumhara hai, Khushi 💙', vdW/2, vdH*0.4+120);
    vdCtx.shadowBlur=0;
    vdCtx.globalAlpha=1;
  }
  loop();
}

// ─── SCENE 8: LETTER ─────────────────────────────────────
function drawScene_Letter() {
  const stars=buildStarfield(150);
  let t=0;

  function loop(){
    vdAnimFrame=requestAnimationFrame(loop);
    t++;
    drawNightSky('#000510','#04091a');
    stars.forEach(s=>{s.a+=s.da;if(s.a>1||s.a<0.05)s.da*=-1;drawStar(s.x,s.y,s.r,s.a*0.6);});
    // Soft glow
    const g=vdCtx.createRadialGradient(vdW/2,vdH/2,0,vdW/2,vdH/2,vdW*0.5);
    g.addColorStop(0,'rgba(45,107,191,0.08)');g.addColorStop(1,'transparent');
    vdCtx.fillStyle=g;vdCtx.fillRect(0,0,vdW,vdH);
  }
  loop();

  // Show letter overlay
  const letter=document.getElementById('vdLetter');
  if(letter){
    letter.style.display='flex';
    const textEl=document.getElementById('vdLetterText');
    if(textEl) typeVDLetter(textEl, JANUARY_SCRIPT);
  }
}

function typeVDLetter(el, text){
  el.innerHTML='';
  const lines=text.split('\n');
  let i=0,j=0;
  const c=document.createElement('div');
  el.appendChild(c);
  function type(){
    if(i>=lines.length){
      setTimeout(()=>setVDNext(true),1000);
      return;
    }
    if(lines[i]===''){c.innerHTML+='<br/>';i++;j=0;setTimeout(type,55);return;}
    if(j<lines[i].length){
      const old=c.querySelector('.tcursor');if(old)old.remove();
      c.innerHTML+=lines[i][j];
      const cur=document.createElement('span');cur.className='tcursor';cur.textContent='|';
      c.appendChild(cur);j++;setTimeout(type,18);
    } else {
      const old=c.querySelector('.tcursor');if(old)old.remove();
      c.innerHTML+='<br/>';i++;j=0;setTimeout(type,55);
    }
  }
  type();
}

// ─── SCENE 9: CANDLE DINNER ──────────────────────────────
function drawScene_Dinner() {
  let t=0;
  const tableY=vdH*0.55;
  const flames=[];

  function loop(){
    vdAnimFrame=requestAnimationFrame(loop);
    t++;

    // Warm dark bg
    const g=vdCtx.createRadialGradient(vdW/2,tableY,0,vdW/2,tableY,vdW*0.5);
    g.addColorStop(0,'rgba(60,20,5,1)');g.addColorStop(0.4,'rgba(20,8,2,1)');g.addColorStop(1,'#000');
    vdCtx.fillStyle=g;vdCtx.fillRect(0,0,vdW,vdH);

    // Table
    vdCtx.fillStyle='#2a1505';
    vdCtx.beginPath();
    vdCtx.ellipse(vdW/2,tableY,vdW*0.3,vdH*0.08,0,0,Math.PI*2);
    vdCtx.fill();
    vdCtx.strokeStyle='rgba(180,120,60,0.4)';
    vdCtx.lineWidth=2;
    vdCtx.beginPath();
    vdCtx.ellipse(vdW/2,tableY,vdW*0.3,vdH*0.08,0,0,Math.PI*2);
    vdCtx.stroke();

    // Plates
    [vdW*0.38, vdW*0.62].forEach(px=>{
      vdCtx.fillStyle='rgba(240,230,210,0.9)';
      vdCtx.beginPath();vdCtx.ellipse(px,tableY,38,10,0,0,Math.PI*2);vdCtx.fill();
      vdCtx.strokeStyle='rgba(180,160,120,0.5)';vdCtx.lineWidth=1;
      vdCtx.beginPath();vdCtx.ellipse(px,tableY,38,10,0,0,Math.PI*2);vdCtx.stroke();
    });

    // Candles
    const candlePositions=[vdW*0.44, vdW*0.56];
    candlePositions.forEach((cx,ci)=>{
      // Candle body
      vdCtx.fillStyle='rgba(255,250,240,0.9)';
      vdCtx.fillRect(cx-5, tableY-50, 10, 40);
      // Flame flicker
      const flicker=Math.sin(t*0.3+ci*2)*3;
      const fg=vdCtx.createRadialGradient(cx,tableY-56+flicker,0,cx,tableY-56+flicker,18);
      fg.addColorStop(0,'rgba(255,220,50,1)');
      fg.addColorStop(0.4,'rgba(255,120,20,0.8)');
      fg.addColorStop(1,'transparent');
      vdCtx.fillStyle=fg;
      vdCtx.beginPath();vdCtx.ellipse(cx,tableY-56+flicker,8,16,0,0,Math.PI*2);vdCtx.fill();
      // Flame glow
      const flg=vdCtx.createRadialGradient(cx,tableY-56+flicker,0,cx,tableY-56+flicker,50);
      flg.addColorStop(0,'rgba(255,160,50,0.3)');flg.addColorStop(1,'transparent');
      vdCtx.fillStyle=flg;
      vdCtx.beginPath();vdCtx.arc(cx,tableY-56+flicker,50,0,Math.PI*2);vdCtx.fill();
      // Flame particles
      flames.push({x:cx+rnd(-3,3),y:tableY-70+flicker,vy:rnd(-2,-0.8),alpha:0.6,size:rnd(2,5),hue:rnd(25,45)});
    });

    // Flame particles
    flames.forEach((f,i)=>{
      f.y+=f.vy;f.alpha-=0.03;
      if(f.alpha<=0){flames.splice(i,1);return;}
      vdCtx.globalAlpha=f.alpha;
      vdCtx.fillStyle=`hsl(${f.hue},100%,65%)`;
      vdCtx.beginPath();vdCtx.arc(f.x,f.y,f.size/2,0,Math.PI*2);vdCtx.fill();
    });
    vdCtx.globalAlpha=1;

    // Rose
    vdCtx.font='28px serif';vdCtx.textAlign='center';
    vdCtx.fillText('🌹',vdW/2,tableY-5);

    // Characters
    vdCtx.font='36px serif';
    vdCtx.fillText('👨',vdW*0.3,tableY+30);
    vdCtx.fillText('👩',vdW*0.7,tableY+30);

    // Warm glow on faces
    const wg=vdCtx.createRadialGradient(vdW/2,tableY-20,0,vdW/2,tableY-20,vdW*0.35);
    wg.addColorStop(0,'rgba(255,160,50,0.08)');wg.addColorStop(1,'transparent');
    vdCtx.fillStyle=wg;vdCtx.fillRect(0,0,vdW,vdH);

    vdCtx.font=`300 ${vdW<500?16:20}px Cormorant Garamond`;
    vdCtx.fillStyle='rgba(240,216,144,0.6)';
    vdCtx.textAlign='center';
    vdCtx.fillText('Yeh raat hamesha yaad rahegi... 🕯️', vdW/2, vdH*0.88);
  }
  loop();
}

// ─── SCENE 10: ENDING ────────────────────────────────────
function drawScene_End() {
  const stars=buildStarfield(180);
  let t=0;
  let carX=vdW*0.3;
  const particles=[];

  function loop(){
    vdAnimFrame=requestAnimationFrame(loop);
    t++;

    drawNightSky('#04091a','#060f1a');
    stars.forEach(s=>{s.a+=s.da;if(s.a>1||s.a<0.05)s.da*=-1;drawStar(s.x,s.y,s.r,s.a);});

    // Road
    vdCtx.fillStyle='#111820';vdCtx.fillRect(0,vdH*0.72,vdW,vdH*0.28);
    vdCtx.strokeStyle='rgba(255,220,80,0.3)';vdCtx.setLineDash([40,30]);vdCtx.lineWidth=3;
    vdCtx.beginPath();vdCtx.moveTo(0,vdH*0.8);vdCtx.lineTo(vdW,vdH*0.8);vdCtx.stroke();
    vdCtx.setLineDash([]);

    // Villa
    vdCtx.fillStyle='#0d1f3a';vdCtx.fillRect(vdW*0.55,vdH*0.3,vdW*0.3,vdH*0.42);
    for(let r=0;r<3;r++) for(let c=0;c<4;c++){
      vdCtx.fillStyle='rgba(255,220,100,0.6)';
      vdCtx.fillRect(vdW*0.57+c*vdW*0.065,vdH*0.33+r*vdH*0.09,vdW*0.045,vdH*0.055);
    }
    vdCtx.font=`bold ${vdW<500?11:14}px Raleway`;
    vdCtx.fillStyle='rgba(174,214,241,0.9)';vdCtx.textAlign='center';
    vdCtx.fillText('Villa 131',vdW*0.7,vdH*0.27);

    // Fireworks in sky
    if(t%30===0){
      const col=['#5ba4f5','#8b6be8','#f0d890','#ff6b9d'][Math.floor(Math.random()*4)];
      for(let i=0;i<40;i++){
        const a=(Math.PI*2/40)*i;const sp=rnd(2,5);
        particles.push({x:rnd(0,vdW),y:rnd(0,vdH*0.3),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,alpha:1,color:col,size:rnd(2,4)});
      }
    }
    particles.forEach((p,i)=>{
      p.x+=p.vx;p.y+=p.vy;p.vy+=0.05;p.alpha-=0.02;
      if(p.alpha<=0){particles.splice(i,1);return;}
      vdCtx.globalAlpha=p.alpha;vdCtx.fillStyle=p.color;
      vdCtx.beginPath();vdCtx.arc(p.x,p.y,p.size,0,Math.PI*2);vdCtx.fill();
    });
    vdCtx.globalAlpha=1;

    // Car parked
    const cy=vdH*0.655;
    vdCtx.fillStyle='#1a3a7c';
    vdCtx.beginPath();vdCtx.roundRect(carX,cy,180,55,10);vdCtx.fill();
    vdCtx.fillStyle='#2d6bbf';
    vdCtx.beginPath();vdCtx.roundRect(carX+25,cy-28,120,34,8);vdCtx.fill();
    [carX+28,carX+142].forEach(wx=>{
      vdCtx.fillStyle='#111';vdCtx.beginPath();vdCtx.arc(wx,cy+55,20,0,Math.PI*2);vdCtx.fill();
      vdCtx.fillStyle='#555';vdCtx.beginPath();vdCtx.arc(wx,cy+55,10,0,Math.PI*2);vdCtx.fill();
    });

    // Girl near villa door
    vdCtx.font='36px serif';vdCtx.textAlign='center';
    vdCtx.fillText('🚶‍♀️',vdW*0.52,vdH*0.69);
    vdCtx.fillText('👨',carX+90,cy-10);

    // Final text
    const fa=Math.min(1,t/60);
    vdCtx.globalAlpha=fa;
    vdCtx.font=`300 ${vdW<500?20:28}px Cormorant Garamond`;
    vdCtx.fillStyle='#aed6f1';vdCtx.textAlign='center';
    vdCtx.fillText('Happy New Year Khushi 🎆❤️',vdW/2,vdH*0.18);
    vdCtx.font=`300 ${vdW<500?14:18}px Cormorant Garamond`;
    vdCtx.fillStyle='rgba(139,107,232,0.8)';
    vdCtx.fillText('Next year — AIIA ke gate se pick karunga 🙏🤞',vdW/2,vdH*0.18+40);
    vdCtx.globalAlpha=1;
  }
  loop();

  // Show ending overlay after 5s
  setTimeout(()=>{
    if(vdAnimFrame) cancelAnimationFrame(vdAnimFrame);
    const ending=document.getElementById('vdEnding');
    if(ending) ending.style.display='flex';
  },6000);
}

// ============================================================
//  PAGE NAVIGATION — with Back | Open | Continue nav bar
// ============================================================
let currentPage = 33;

// Pages that have "Open" content (virtual date etc)
const OPEN_PAGES = {
  'jan': { label: 'Open Date Night 🎆' },
};

// Pages that are just content (no special open)
// All other pages show Back + Continue only

function goTo(num) {
  if (num === currentPage) return;
  const from = document.getElementById('page-' + currentPage);
  const to   = document.getElementById('page-' + num);
  if (!to) return;

  if (from) from.classList.remove('active');

  setTimeout(() => {
    to.classList.add('active');
    to.scrollTop = 0;
    burstParticles(5);

    if (HERO_PHOTO_PAGES.includes(num)) setTimeout(() => runHeroPageAnim(num), 300);
    if (VIDEO_PAGES.includes(num))      setTimeout(() => runVideoPageAnim(num), 300);
    if (num === 'jan')                  setTimeout(() => startVirtualDate(), 400);

    // Funny popup
    if ([6, 8, 26].includes(num) && Math.random() > 0.4) setTimeout(showFunny, 4000);

    // Update nav bar
    updateNavBar(num);

  }, 80);

  currentPage = num;
  pageHistory.push(num);
}

function updateNavBar(pageNum) {
  const nav = document.getElementById('pageNavBar');
  if (!nav) return;

  // Clear
  nav.innerHTML = '';

  // Back button — always (except page 33 which is first)
  if (pageNum !== 33) {
    const backBtn = document.createElement('button');
    backBtn.className = 'pnav-btn';
    backBtn.textContent = '← Back';
    backBtn.onclick = () => goBack();
    nav.appendChild(backBtn);
  }

  // Open button — only for special pages
  if (OPEN_PAGES[pageNum]) {
    const openBtn = document.createElement('button');
    openBtn.className = 'pnav-btn open-btn';
    openBtn.textContent = OPEN_PAGES[pageNum].label;
    openBtn.onclick = () => openSpecial(pageNum);
    nav.appendChild(openBtn);
  }

  // Continue button — always (except final page)
  const nextPageNum = getNextPage(pageNum);
  if (nextPageNum !== null) {
    const contBtn = document.createElement('button');
    contBtn.className = 'pnav-btn active-btn';
    contBtn.textContent = 'Continue →';
    contBtn.onclick = () => goTo(nextPageNum);
    nav.appendChild(contBtn);
  }
}

// Page order map
const PAGE_ORDER = [
  33, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
  16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29,
  '29b', '29c', '29d', 30, 31, 32, 'jan'
];

let pageHistory = [33];

function getNextPage(curr) {
  const idx = PAGE_ORDER.indexOf(curr);
  if (idx === -1 || idx >= PAGE_ORDER.length - 1) return null;
  return PAGE_ORDER[idx + 1];
}

function goBack() {
  if (pageHistory.length > 1) {
    pageHistory.pop();
    const prev = pageHistory[pageHistory.length - 1];
    goTo(prev);
  }
}

function openSpecial(pageNum) {
  if (pageNum === 33) goTo('jan');
}

// Override goTo to track history
const _origGoTo = goTo;
function goToWithHistory(num) {
  pageHistory.push(num);
  _origGoTo(num);
}

// Keyboard nav
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT')) {
    const next = getNextPage(currentPage);
    if (next !== null) goTo(next);
  }
  if (e.key === 'ArrowLeft') goBack();
});

// Init nav bar on load
document.addEventListener('DOMContentLoaded', () => {
  updateNavBar(33);
});

// ============================================================
//  FORM SUBMIT
// ============================================================
const form = document.getElementById('love-form');
if (form) {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('.submit-btn');
    btn.innerHTML = '<span>Bhej raha hun 💙</span>';
    btn.disabled  = true;
    try {
      const res = await fetch(form.action, {
        method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' }
      });
      if (res.ok) {
        form.style.display = 'none';
        document.getElementById('success-msg').style.display = 'block';
        burstParticles(22);
        setTimeout(() => goTo(32), 3500);
      } else {
        btn.innerHTML = '<span>Kuch problem aayi dobara try karo 💙</span>';
        btn.disabled  = false;
      }
    } catch {
      btn.innerHTML = '<span>Network error dobara try karo</span>';
      btn.disabled  = false;
    }
  });
}

