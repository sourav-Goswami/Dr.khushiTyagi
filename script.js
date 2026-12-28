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
//  PAGE NAVIGATION
// ============================================================
let currentPage = 1;

function goTo(num) {
  if (num === currentPage) return;
  const from = document.getElementById('page-' + currentPage);
  const to   = document.getElementById('page-' + num);
  if (!to) return;

  from.classList.remove('active');

  setTimeout(() => {
    to.classList.add('active');
    to.scrollTop = 0;
    burstParticles(5);

    if (HERO_PHOTO_PAGES.includes(num)) setTimeout(() => runHeroPageAnim(num), 300);
    if (VIDEO_PAGES.includes(num)) setTimeout(() => runVideoPageAnim(num), 300);

    // Funny popup
    if ([6, 8, 26].includes(num) && Math.random() > 0.4) setTimeout(showFunny, 4000);

  }, 80);

  currentPage = num;
}

// Keyboard nav
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT')) {
    const active = document.querySelector('.page.active');
    if (!active) return;
    const btn = active.querySelector('.hero-next-btn, .next-btn, .cta-btn, .ready-yes');
    if (btn && btn.style.pointerEvents !== 'none') btn.click();
  }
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
