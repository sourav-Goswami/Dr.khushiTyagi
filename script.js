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
//  TYPEWRITER ANIMATION
// ============================================================
function typewriterEffect(el, text, speed=18) {
  el.innerHTML = '';
  el.classList.add('typing-active');
  const lines = text.split('\n');
  let lineIndex = 0, charIndex = 0;
  let container = document.createElement('div');
  el.appendChild(container);

  function typeLine() {
    if (lineIndex >= lines.length) {
      el.classList.remove('typing-active');
      el.classList.add('typing-done');
      return;
    }

    const line = lines[lineIndex];

    if (line === '') {
      container.innerHTML += '<br/>';
      lineIndex++;
      charIndex = 0;
      setTimeout(typeLine, speed * 3);
      return;
    }

    if (charIndex < line.length) {
      container.innerHTML = container.innerHTML.replace(/<span class="cursor">.*?<\/span>/, '');
      const currentText = container.innerHTML;
      // Add char by char
      const textNode = document.createTextNode(line[charIndex]);
      const tempSpan = document.createElement('span');
      tempSpan.className = 'cursor';
      tempSpan.textContent = '|';
      container.appendChild(textNode);
      container.appendChild(tempSpan);
      charIndex++;
      setTimeout(typeLine, speed);
    } else {
      // Line done
      container.innerHTML = container.innerHTML.replace(/<span class="cursor">.*?<\/span>/, '');
      container.innerHTML += '<br/>';
      lineIndex++;
      charIndex = 0;
      setTimeout(typeLine, speed * 4);
    }
  }

  typeLine();
}

// ============================================================
//  PHOTO PAGE ANIMATIONS
// ============================================================

// Pages with photo reveal
const PHOTO_PAGES = [2, 4, 6, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];

function runPhotoPageAnim(pageNum) {
  // Page 2 is special - sketch animation
  if (pageNum === 2) {
    runSketchAnimation();
    return;
  }

  const preAnim   = document.getElementById('preAnim' + pageNum);
  const photoFrame = document.getElementById('photoFrame' + pageNum);
  const photoText  = document.getElementById('photoText'  + pageNum);
  const nextBtn    = document.getElementById('nextBtn'    + pageNum);

  if (!preAnim || !photoFrame) return;

  // Show pre-animation for 2.5s
  setTimeout(() => {
    // Fade out pre-anim
    preAnim.style.transition = 'opacity 0.6s ease';
    preAnim.style.opacity = '0';

    setTimeout(() => {
      preAnim.style.display = 'none';
      photoFrame.style.display = 'block';

      // Animate photo in
      const img = photoFrame.querySelector('.reveal-photo');
      img.style.opacity = '0';
      img.style.transform = 'scale(0.85)';
      img.style.transition = 'opacity 1.2s ease, transform 1.2s cubic-bezier(0.34,1.56,0.64,1)';

      requestAnimationFrame(() => {
        setTimeout(() => {
          img.style.opacity = '1';
          img.style.transform = 'scale(1)';
        }, 50);
      });

      // Show text after photo appears
      setTimeout(() => {
        if (photoText) {
          photoText.style.transition = 'opacity 0.8s ease';
          photoText.style.opacity = '1';
          // Start typewriter
          const twEl = photoText.querySelector('.typewriter-text');
          if (twEl) {
            const text = twEl.getAttribute('data-text');
            typewriterEffect(twEl, text, 16);
          }
        }

        // Show next btn after typing starts
        setTimeout(() => {
          if (nextBtn) {
            nextBtn.style.transition = 'opacity 0.8s ease';
            nextBtn.style.opacity = '1';
            nextBtn.style.pointerEvents = 'all';
          }
          burstParticles(6);
        }, 3000);

      }, 1200);

    }, 600);
  }, 2200);
}

// ============================================================
//  SKETCH ANIMATION (Page 2)
// ============================================================
function runSketchAnimation() {
  const preAnim = document.getElementById('preAnim2');
  const sketchContainer = document.getElementById('sketchContainer');
  const photo   = document.getElementById('sketchPhoto');
  const textEl  = document.getElementById('photoText2');
  const btn     = document.getElementById('nextBtn2');

  if (!sketchContainer) return;

  // Hide pre-anim, show sketch
  setTimeout(() => {
    if (preAnim) { preAnim.style.transition = 'opacity 0.6s'; preAnim.style.opacity = '0'; }
    setTimeout(() => {
      if (preAnim) preAnim.style.display = 'none';
      sketchContainer.style.display = 'block';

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
      lines.forEach((l) => {
        setTimeout(() => {
          if (l.tagName === 'text') { l.style.opacity = '1'; }
          else { l.style.transition = 'stroke-dashoffset 0.5s ease'; l.style.strokeDashoffset = '0'; }
        }, delay);
        delay += 160;
      });

      // Reveal photo
      setTimeout(() => {
        photo.style.transition = 'opacity 1.5s ease';
        photo.style.opacity = '1';
        document.getElementById('sketchSvg').style.transition = 'opacity 1s ease';
        setTimeout(() => {
          document.getElementById('sketchSvg').style.opacity = '0';
        }, 1000);

        // Show text
        setTimeout(() => {
          if (textEl) {
            textEl.style.transition = 'opacity 0.8s ease';
            textEl.style.opacity = '1';
            const twEl = textEl.querySelector('.typewriter-text');
            if (twEl) typewriterEffect(twEl, twEl.getAttribute('data-text'), 16);
          }
          setTimeout(() => {
            if (btn) { btn.style.transition = 'opacity 0.8s ease'; btn.style.opacity = '1'; btn.style.pointerEvents = 'all'; }
            burstParticles(8);
          }, 3000);
        }, 1500);

      }, delay + 400);
    }, 600);
  }, 1800);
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

    // Run photo animation
    if (PHOTO_PAGES.includes(num)) {
      setTimeout(() => runPhotoPageAnim(num), 400);
    }

    // Random funny popup
    if ([5, 7, 11, 23].includes(num) && Math.random() > 0.5) {
      setTimeout(showFunny, 4000);
    }

  }, 80);

  currentPage = num;
}

// Keyboard nav
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT')) {
    const active = document.querySelector('.page.active');
    if (!active) return;
    const btn = active.querySelector('.next-btn, .cta-btn, .ready-yes');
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
        setTimeout(() => goTo(29), 3500);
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
