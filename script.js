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
//  VIRTUAL DATE SCENES
// ============================================================
const SCENES = {
  1: `Aaj ki raat kuch khaas hai Khushi...\n\nSourav tumhare liye ek khaas duniya banaya hai\nJahan sirf tum ho aur woh\nAur yeh raat hamesha ke liye tumhari hai 💙\n\nTaiyaar ho? Chalte hain... 🌙`,
  2: `Achanak aasmaan se Blue Orchid girne lagi...\n\nHazaaron neel rang ke phool\njaise aasmaan ne tumhare liye\nkhud ko sajaya ho 🪻✨\n\nSourav ne kaha —\nTumhe Blue Orchid pasand hai na\ntoh aaj yeh poori raat tumhari hai 🥺💙`,
  3: `Ek bada sa rang-birangi aag wala balloon\ntumhara wait kar raha tha...\n\nSourav ne haath badhaya —\nChalogi mere saath upar?\n\nDono ne saath mein woh balloon udaya\naur poora sheher neeche dikh raha tha\naur tum ek doosre ke paas the 🎈🌙`,
  4: `Villa 131, Shrishti Society...\n\nSourav Crossing Republic pahuncha\nAur Villa 131 ke saamne jaake\nhorn bajaya\n\nTum neeche aayi\nAur Sourav ne muskurate hue kaha —\nReady ho Doctor Sahiba?\nAaj ki raat alag hogi 🚗💙`,
  5: `Hills ke top pe pahunche dono...\n\nNeeche poora sheher chamak raha tha\nUpar aasmaan mein taare the\nAur beech mein sirf tum dono the\n\nSourav ne kaha —\nYeh sab khoobsurat hai\npar is sab mein sabse khoobsurat\ntum ho Khushi 🥺⛰️✨`,
  6: `12 bajne mein sirf kuch seconds bache the...\n\n5... 4... 3... 2... 1...\n\n🎆🎆🎆\n\nPoore sheher mein patakhe chale\nRoshni hi roshni thi har taraf\nAur Sourav ne tumhari taraf dekha\naur bas muskuraya 🥹💙`,
  7: `Sourav ne aasmaan ki taraf ishaara kiya...\n\nAsam ki taraf\njahan roshan roshan aksharon mein likha tha —\n\nHAPPY NEW YEAR 2027 🎆\n\nDekho Khushi\nyeh saal tumhara hai\npoora ka poora 🥺`,
  9: `Ek chhoti si jagah\ndono ke liye\ncandle light ke saath...\n\nDono ne khana khaya\nBaatein ki\nHanse\nAur woh raat hamesha ke liye\nyaadon mein bas gayi 🕯️🍽️🥹`,
  10: `Villa 131 wapas...\n\nSourav ne car rokayi\nAur tumhe ghar tak chhodne se pehle\nbas itna kaha —`
};

const JANUARY_SCRIPT = `Khushi...\n\npurana Sourav usi saal me reh gaya\nye naya wala tumhare liye aaya hai ✨\n\nHappy New Year meri Khushi 🥺🎆❤️\n\nnaya saal aane se pehle\nmujhe apne dil ki ek baat tumhare dil tak pahunchaani hai\n\nmain khud ko sahi saabit karne nahi aaya hu aaj\nmain bas itna kehne aaya hu\ngalti meri thi\naur main use poore dil se maanta hu 🥺💔\n\ntumne kitni baar mera intezaar kiya hoga\nkitni baar tumne socha hoga\nbas wo meri baat sun le ek baar\nkitni baar tumne apna dard apne andar hi daba liya hoga\nkyunki sunne wala paas tha hi nahi 😔🫂\n\ntumhe mera waqt chahiye tha\nmaine tumhe intezaar diya\ntumhe mera saath chahiye tha\nmaine tumhe tanhai de di apne hote hue bhi\n\npar Khushi\nye sab maine kabhi jaan bujh ke nahi kiya\nmujhe sach me samajh hi nahi thi us waqt 🥺\n\ntum meri zindagi me aayi thi to sabse alag thi tum\nmaine pehli baar kisi ko dekha tha\njo jhooth ke saamne jhukti nahi thi\njo galat ko galat keh deti thi\nchahe saamne duniya hi kyun na khadi ho 🌸✨\n\ntum jaisi ladki meri zindagi me pehle aayi hi nahi thi\nto tumhe sambhalna mujhe aaya hi kahan tha\n\nphir dheere dheere bina bole\ntum mere andar basne lagi 🥺❤️\n\naaj sab kuch saaf hai mere saamne Khushi\nmeri duniya ka centre tum ho 🌸❤️\n\nab zindagi jitni baar mujhse poochegi kisko chunoge\nmain har baar bina soche tumhara naam lunga 🥺💕\n\nis purane saal ke saath\npurana Sourav bhi wahi khatam ho gaya hai\nwo wala jo sunta nahi tha\njo waqt nahi deta tha\njo tumhe samajhta nahi tha\nuse main wahi chhod aaya hu\nab wo laut ke nahi aayega 🌙💔➡️❤️\n\nye naya saal hai\naur iske saath tum ek naye Sourav se milogi ✨🌸\n\naur ye naya Sourav tumhe kabhi rone nahi dega\ntumhari aankh me aansu aane se pehle\nwo us wajah ko hi mita dega 🫂🥺\n\nbas meri ek choti si request hai tumse haath jod ke 🤲🥺\npurane Sourav ko bhula ke\nis naye Sourav ko ek mauka aur de do\n\nis naye saal ke saath tumhari zindagi me\nsirf khushiyan hi khushiyan aayengi 🌸🎆\n\nab bas ek baar muskura do meri Khushi 🥹🌸\nnaye saal ki pehli muskurahat\nnaye Sourav ke liye\n\nHappy New Year Khushi 💙🎆`;

function startVirtualDate() {
  currentScene = 1;
  typeSceneText(1, SCENES[1]);
}

function typeSceneText(sceneNum, text) {
  const el = document.getElementById('sceneText' + sceneNum);
  if (!el) return;
  el.innerHTML = '';
  const lines = text.split('\n');
  let i = 0, j = 0;
  const container = document.createElement('div');
  el.appendChild(container);

  function type() {
    if (i >= lines.length) return;
    if (lines[i] === '') {
      container.innerHTML += '<br/>';
      i++; j = 0;
      setTimeout(type, 60);
      return;
    }
    if (j < lines[i].length) {
      const old = container.querySelector('.tcursor');
      if (old) old.remove();
      container.innerHTML += lines[i][j];
      const cur = document.createElement('span');
      cur.className = 'tcursor';
      cur.textContent = '|';
      container.appendChild(cur);
      j++;
      setTimeout(type, 22);
    } else {
      const old = container.querySelector('.tcursor');
      if (old) old.remove();
      container.innerHTML += '<br/>';
      i++; j = 0;
      setTimeout(type, 80);
    }
  }
  type();
}

function nextScene(num) {
  document.querySelectorAll('.date-scene').forEach(s => s.classList.remove('active'));
  const next = document.getElementById('scene-' + num);
  if (!next) return;
  next.classList.add('active');
  currentScene = num;

  if      (num === 2)  { createOrchidRain();  typeSceneText(2, SCENES[2]); }
  else if (num === 3)  { animateBalloon();     typeSceneText(3, SCENES[3]); }
  else if (num === 4)  { typeSceneText(4, SCENES[4]); }
  else if (num === 5)  { createStarsScene();  typeSceneText(5, SCENES[5]); }
  else if (num === 6)  { startFireworks();    typeSceneText(6, SCENES[6]); }
  else if (num === 7)  { animateHNY();        typeSceneText(7, SCENES[7]); }
  else if (num === 8)  { startScript(); }
  else if (num === 9)  { typeSceneText(9, SCENES[9]); }
  else if (num === 10) {
    typeSceneText(10, SCENES[10]);
    setTimeout(() => { document.getElementById('endingMsg').style.display = 'block'; }, 4000);
  }
}

function createOrchidRain() {
  const c = document.getElementById('orchidRain');
  if (!c) return;
  c.innerHTML = '';
  for (let i = 0; i < 30; i++) {
    const el = document.createElement('div');
    el.className = 'orchid-drop';
    el.textContent = '🪻';
    el.style.cssText = `left:${Math.random()*100}%;animation-duration:${Math.random()*3+2}s;animation-delay:${Math.random()*3}s;font-size:${Math.random()*1.5+0.8}rem`;
    c.appendChild(el);
  }
}

function animateBalloon() {
  const b = document.getElementById('balloon');
  if (!b) return;
  b.style.cssText = 'position:absolute;font-size:5rem;left:50%;transform:translateX(-50%);bottom:-100px;transition:bottom 3s ease;z-index:3;filter:drop-shadow(0 0 20px rgba(255,100,50,0.8))';
  setTimeout(() => { b.style.bottom = '30%'; }, 100);
}

function createStarsScene() {
  const c = document.getElementById('starsScene');
  if (!c) return;
  c.innerHTML = '';
  for (let i = 0; i < 60; i++) {
    const s = document.createElement('div');
    s.className = 'scene-star';
    s.style.cssText = `left:${Math.random()*100}%;top:${Math.random()*70}%;width:${Math.random()*3+1}px;height:${Math.random()*3+1}px;animation-delay:${Math.random()*3}s;animation-duration:${Math.random()*2+1}s`;
    c.appendChild(s);
  }
}

function startFireworks() {
  const canvas = document.getElementById('fireworksCanvas');
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');
  const particles = [];

  function launchFirework() {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height * 0.6;
    const colors = ['#5ba4f5','#8b6be8','#f0d890','#ff6b9d','#90caf9'];
    const color = colors[Math.floor(Math.random()*colors.length)];
    for (let i = 0; i < 60; i++) {
      const angle = (Math.PI*2/60)*i;
      const speed = Math.random()*4+2;
      particles.push({ x, y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed, alpha: 1, color, size: Math.random()*3+1 });
    }
  }

  function draw() {
    ctx.fillStyle = 'rgba(0,5,16,0.15)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p, i) => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.alpha -= 0.015;
      if (p.alpha <= 0) { particles.splice(i, 1); return; }
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }

  draw();
  launchFirework();
  const iv = setInterval(launchFirework, 800);
  setTimeout(() => clearInterval(iv), 10000);
}

function animateHNY() {
  const el = document.getElementById('hnySky');
  if (!el) return;
  el.style.opacity = '0';
  el.style.transition = 'opacity 2s ease';
  setTimeout(() => { el.style.opacity = '1'; }, 500);
}

function startScript() {
  const el = document.getElementById('scriptText');
  if (!el) return;
  el.innerHTML = '';
  const lines = JANUARY_SCRIPT.split('\n');
  let i = 0, j = 0;
  const container = document.createElement('div');
  el.appendChild(container);

  function type() {
    if (i >= lines.length) {
      setTimeout(() => {
        const btn = document.getElementById('scriptNextBtn');
        if (btn) btn.style.display = 'inline-flex';
      }, 1000);
      return;
    }
    if (lines[i] === '') {
      container.innerHTML += '<br/>';
      i++; j = 0;
      setTimeout(type, 60);
      return;
    }
    if (j < lines[i].length) {
      const old = container.querySelector('.tcursor');
      if (old) old.remove();
      container.innerHTML += lines[i][j];
      const cur = document.createElement('span');
      cur.className = 'tcursor';
      cur.textContent = '|';
      container.appendChild(cur);
      j++;
      setTimeout(type, 20);
    } else {
      const old = container.querySelector('.tcursor');
      if (old) old.remove();
      container.innerHTML += '<br/>';
      i++; j = 0;
      setTimeout(type, 60);
    }
  }
  type();
}

// ============================================================
//  PAGE NAVIGATION
// ============================================================
let currentPage = 33;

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
