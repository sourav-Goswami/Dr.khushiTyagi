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
//  FUNNY POPUPS
// ============================================================
const FUNNY_MSGS = [
  { emoji: '😂', text: '"Doctor hoke bhi mera dard nahi samjha? Malpractice hai yeh!"' },
  { emoji: '🩺', text: '"Warning: Is website ka zyada use karne se feelings badh sakti hain." 😂💙' },
  { emoji: '🤣', text: '"Itna padhke bhi smile nahi aayi? Doctor ki degree wapas karo!" 😂' },
  { emoji: '😭', text: '"Maine yeh website banane mein itna dil lagaya — aur tum scroll kar rahi ho jaise prescription padhna ho." 😂' },
  { emoji: '💙', text: '"Side effects: Unexpected smiling, butterflies in stomach, aur mujhe yaad karna." 😘' },
];
let funnyShown = false;

function showFunny() {
  const msg = FUNNY_MSGS[Math.floor(Math.random()*FUNNY_MSGS.length)];
  document.getElementById('funnyEmoji').textContent = msg.emoji;
  document.getElementById('funnyText').textContent  = msg.text;
  document.getElementById('funnyPopup').classList.add('show');
  funnyShown = true;
}

function closeFunny() {
  document.getElementById('funnyPopup').classList.remove('show');
}

// Show funny popup randomly on some pages
const FUNNY_PAGES = [4, 7, 10, 13];

// ============================================================
//  NO BUTTON
// ============================================================
const NO_RESPONSES = [
  'Arre nahi yaar! 😂 Koi option nahi hai — andar aana hi padega!',
  'Nahi matlab? Doctor ho — ek website nahi dekh sakti? 😂',
  'Yeh button sirf decoration ke liye hai. 😂💙 Andar aao!',
];
let noCount = 0;

function noClick() {
  const btn = document.querySelector('.ready-no');
  btn.textContent = NO_RESPONSES[noCount % NO_RESPONSES.length];
  noCount++;
  btn.style.fontSize = '0.7rem';
  setTimeout(() => {
    btn.textContent = 'Abhi Nahi...';
    btn.style.fontSize = '';
  }, 2000);
}

// ============================================================
//  SKETCH ANIMATION (Page 2)
// ============================================================
function runSketchAnimation() {
  const lines = document.querySelectorAll('.sk-line');
  const photo = document.getElementById('sketchPhoto');
  const btn   = document.getElementById('sketchBtn');
  const textEl= document.getElementById('sketchText');

  // Set all lines hidden initially
  lines.forEach(l => {
    if (l.tagName === 'text') {
      l.style.opacity = '0';
      l.style.transition = 'opacity 0.5s';
    } else {
      const len = l.getTotalLength ? l.getTotalLength() : 300;
      l.style.strokeDasharray  = len;
      l.style.strokeDashoffset = len;
      l.style.transition = 'none';
    }
  });

  photo.style.opacity = '0';
  textEl.style.opacity = '0';

  // Draw lines one by one
  let delay = 400;
  lines.forEach((l, i) => {
    setTimeout(() => {
      if (l.tagName === 'text') {
        l.style.opacity = '1';
      } else {
        l.style.transition = `stroke-dashoffset 0.6s ease`;
        l.style.strokeDashoffset = '0';
      }
    }, delay);
    delay += 180;
  });

  // After sketch done — reveal photo
  setTimeout(() => {
    photo.style.transition = 'opacity 1.5s ease';
    photo.style.opacity    = '1';
    textEl.style.transition = 'opacity 1s ease 0.5s';
    textEl.style.opacity    = '1';

    // Fade out sketch
    setTimeout(() => {
      document.getElementById('sketchSvg').style.transition = 'opacity 1s ease';
      document.getElementById('sketchSvg').style.opacity    = '0';
    }, 1000);

    // Show next button
    setTimeout(() => {
      btn.style.transition    = 'opacity 0.8s ease';
      btn.style.opacity       = '1';
      btn.style.pointerEvents = 'all';
      burstParticles(8);
    }, 2000);
  }, delay + 500);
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

    // Sketch animation on page 2
    if (num === 2) setTimeout(runSketchAnimation, 600);
    // After sketch show moon page
    if (num === 2) {
      const sketchBtn = document.getElementById('sketchBtn');
      if (sketchBtn) sketchBtn.onclick = () => goTo('2b');
    }

    // Random funny popup on certain pages
    if (FUNNY_PAGES.includes(num) && Math.random() > 0.4) {
      setTimeout(showFunny, 3000);
    }

    // Auto go to final page after form success
  }, 80);

  currentPage = num;
}

// Keyboard nav
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT')) {
    const active = document.querySelector('.page.active');
    if (!active) return;
    const btn = active.querySelector('.next-btn, .cta-btn, .ready-yes');
    if (btn) btn.click();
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
    btn.innerHTML = '<span>Bhej raha hun... 💙</span>';
    btn.disabled  = true;
    try {
      const res = await fetch(form.action, {
        method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' }
      });
      if (res.ok) {
        form.style.display = 'none';
        document.getElementById('success-msg').style.display = 'block';
        burstParticles(22);
        setTimeout(() => goTo(17), 3500);
      } else {
        btn.innerHTML = '<span>Kuch problem aayi, dobara try karo 💙</span>';
        btn.disabled  = false;
      }
    } catch {
      btn.innerHTML = '<span>Network error — dobara try karo...</span>';
      btn.disabled  = false;
    }
  });
}
