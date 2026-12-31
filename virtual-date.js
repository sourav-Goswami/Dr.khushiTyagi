// ============================================================
//  VIRTUAL DATE — FULL CINEMATIC ENGINE
//  Pure canvas animation — no static text, only story
// ============================================================

let VC, VX, VW, VH, VT = 0, VAF = null;
let vScene = -1;

const LETTER_TEXT = `Khushi...\n\npurana Sourav usi saal me reh gaya\nye naya wala tumhare liye aaya hai ✨\n\nHappy New Year meri Khushi 🥺🎆❤️\n\nnaya saal aane se pehle\nmujhe apne dil ki ek baat tumhare dil tak pahunchaani hai\n\nmain khud ko sahi saabit karne nahi aaya hu aaj\nmain bas itna kehne aaya hu\ngalti meri thi\naur main use poore dil se maanta hu 🥺💔\n\ntumne kitni baar mera intezaar kiya hoga\nkitni baar tumne socha hoga\nbas wo meri baat sun le ek baar\nkitni baar tumne apna dard apne andar hi daba liya hoga\nkyunki sunne wala paas tha hi nahi 😔🫂\n\ntumhe mera waqt chahiye tha\nmaine tumhe intezaar diya\ntumhe mera saath chahiye tha\nmaine tumhe tanhai de di apne hote hue bhi\n\npar Khushi\nye sab maine kabhi jaan bujh ke nahi kiya\nmujhe sach me samajh hi nahi thi us waqt 🥺\n\ntum meri zindagi me aayi thi to sabse alag thi tum\nmaine pehli baar kisi ko dekha tha\njo jhooth ke saamne jhukti nahi thi\njo galat ko galat keh deti thi\nchahe saamne duniya hi kyun na khadi ho 🌸✨\n\nphir dheere dheere bina bole\ntum mere andar basne lagi 🥺❤️\n\naaj sab kuch saaf hai mere saamne Khushi\nmeri duniya ka centre tum ho 🌸❤️\n\nab zindagi jitni baar mujhse poochegi kisko chunoge\nmain har baar bina soche tumhara naam lunga 🥺💕\n\nis purane saal ke saath\npurana Sourav bhi wahi khatam ho gaya hai\nwo wala jo sunta nahi tha jo waqt nahi deta tha\njo tumhe samajhta nahi tha\nuse main wahi chhod aaya hu\nab wo laut ke nahi aayega 🌙💔➡️❤️\n\nye naya saal hai\naur iske saath tum ek naye Sourav se milogi ✨🌸\n\naur ye naya Sourav tumhe kabhi rone nahi dega\ntumhari aankh me aansu aane se pehle\nwo us wajah ko hi mita dega 🫂🥺\n\nbas meri ek choti si request hai tumse 🤲🥺\npurane Sourav ko bhula ke\nis naye Sourav ko ek mauka aur de do\n\nab bas ek baar muskura do meri Khushi 🥹🌸\nnaye saal ki pehli muskurahat\nnaye Sourav ke liye\n\nHappy New Year Khushi 💙🎆`;

// ── INIT ──────────────────────────────────────────────────
function startVirtualDate() {
  VC = document.getElementById('sceneCanvas');
  if (!VC) return;
  VW = VC.width  = window.innerWidth;
  VH = VC.height = window.innerHeight;
  VX = VC.getContext('2d');
  window.addEventListener('resize', () => {
    VW = VC.width  = window.innerWidth;
    VH = VC.height = window.innerHeight;
  });
  runScene(0);
}

function runScene(n) {
  vScene = n;
  VT = 0;
  if (VAF) cancelAnimationFrame(VAF);
  document.getElementById('vdLetter').style.display  = 'none';
  document.getElementById('vdEnding').style.display  = 'none';
  document.getElementById('vdLabel').textContent     = '';
  setVDNext(false);
  SCENES_LIST[n]();
}

function advanceScene() {
  if (vScene < SCENES_LIST.length - 1) runScene(vScene + 1);
}

function setVDNext(show) {
  const b = document.getElementById('vdNext');
  if (!b) return;
  b.style.opacity = show ? '1' : '0';
  b.style.pointerEvents = show ? 'all' : 'none';
}

function setLabel(txt) {
  const l = document.getElementById('vdLabel');
  if (l) l.textContent = txt;
}

// ── HELPERS ───────────────────────────────────────────────
function R(a,b)  { return a + Math.random()*(b-a); }
function lerp(a,b,t) { return a+(b-a)*t; }

function sky(top='#000510', bot='#04091a') {
  const g = VX.createLinearGradient(0,0,0,VH);
  g.addColorStop(0,top); g.addColorStop(1,bot);
  VX.fillStyle = g; VX.fillRect(0,0,VW,VH);
}

function star(x,y,r,a) {
  const g = VX.createRadialGradient(x,y,0,x,y,r*3);
  g.addColorStop(0,`rgba(255,255,255,${a})`);
  g.addColorStop(0.4,`rgba(180,210,255,${a*0.4})`);
  g.addColorStop(1,'transparent');
  VX.fillStyle=g; VX.beginPath(); VX.arc(x,y,r*3,0,Math.PI*2); VX.fill();
}

function mkStars(n, yMax=0.85) {
  const arr=[];
  for(let i=0;i<n;i++) arr.push({x:R(0,VW),y:R(0,VH*yMax),r:R(0.3,1.6),a:Math.random(),da:R(0.003,0.01)*(Math.random()<.5?1:-1)});
  return arr;
}

function tickStars(arr) {
  arr.forEach(s=>{s.a+=s.da;if(s.a>1||s.a<.05)s.da*=-1;star(s.x,s.y,s.r,s.a);});
}

function city(alpha=1, yOff=0) {
  VX.save(); VX.globalAlpha=alpha;
  const sc=VW/1500;
  const blds=[
    {x:0,w:80,h:120},{x:70,w:60,h:180},{x:120,w:90,h:140},{x:200,w:70,h:200},
    {x:260,w:100,h:160},{x:350,w:80,h:220},{x:420,w:60,h:170},{x:470,w:110,h:190},
    {x:570,w:80,h:150},{x:640,w:90,h:210},{x:720,w:70,h:170},{x:780,w:100,h:230},
    {x:870,w:80,h:180},{x:940,w:120,h:200},{x:1050,w:70,h:160},{x:1110,w:90,h:190},
    {x:1190,w:80,h:220},{x:1260,w:100,h:170},{x:1350,w:70,h:200},{x:1410,w:90,h:150},
    {x:1490,w:80,h:180},
  ];
  blds.forEach(b=>{
    const bx=b.x*sc, bw=b.w*sc, bh=b.h*(VH/600);
    const base=VH+yOff-bh;
    VX.fillStyle='#060a1a'; VX.fillRect(bx,base,bw,bh);
    // Windows
    for(let wy=base+8;wy<VH+yOff-10;wy+=16){
      for(let wx=bx+4;wx<bx+bw-4;wx+=12){
        if(Math.random()>.45){
          VX.fillStyle=`rgba(255,220,${R(60,120)},${R(0.4,0.8)})`;
          VX.fillRect(wx,wy,5,7);
        }
      }
    }
  });
  VX.restore();
}

function emoji(e,x,y,size) {
  VX.font=`${size}px serif`; VX.textAlign='center'; VX.textBaseline='middle';
  VX.fillText(e,x,y);
}

function roundRect(x,y,w,h,r) {
  VX.beginPath(); VX.roundRect(x,y,w,h,r); VX.fill();
}

// ── SCORPIO CAR ───────────────────────────────────────────
function drawScorpio(cx, cy, scale=1, dir=1) {
  VX.save(); VX.translate(cx,cy); VX.scale(dir*scale, scale);
  // Body
  VX.fillStyle='#1a1a2e'; roundRect(-95,-28,190,55,12);
  // Cabin
  VX.fillStyle='#2a2a45'; roundRect(-65,-55,130,32,8);
  // Windshield
  VX.fillStyle='rgba(100,160,255,0.35)'; roundRect(-58,-52,56,26,4);
  // Rear glass
  VX.fillStyle='rgba(100,160,255,0.25)'; roundRect(5,-52,52,26,4);
  // Wheels
  [-62,62].forEach(wx=>{
    VX.fillStyle='#111'; VX.beginPath(); VX.arc(wx,27,20,0,Math.PI*2); VX.fill();
    VX.fillStyle='#444'; VX.beginPath(); VX.arc(wx,27,11,0,Math.PI*2); VX.fill();
    VX.fillStyle='#999'; VX.beginPath(); VX.arc(wx,27,5,0,Math.PI*2); VX.fill();
  });
  // Headlights
  if(dir===1){
    const hg=VX.createRadialGradient(95,0,0,95,0,160);
    hg.addColorStop(0,'rgba(255,255,200,0.7)'); hg.addColorStop(1,'transparent');
    VX.fillStyle=hg; VX.beginPath(); VX.arc(95,0,160,0,Math.PI*2); VX.fill();
  }
  // Tail lights
  VX.fillStyle='rgba(255,50,50,0.8)';
  VX.fillRect(-95,-10,8,16);
  VX.restore();
}

// ── PHONE CHAT BUBBLE ─────────────────────────────────────
function drawPhone(x, y, messages, activeIdx, alpha) {
  VX.save(); VX.globalAlpha=alpha;
  // Phone frame
  VX.fillStyle='#1a1a2e';
  roundRect(x-90, y-200, 180, 320, 24);
  VX.strokeStyle='rgba(93,164,245,0.4)'; VX.lineWidth=2;
  VX.beginPath(); VX.roundRect(x-90,y-200,180,320,24); VX.stroke();
  // Screen
  VX.fillStyle='#0d1f4a'; roundRect(x-80,y-185,160,290,16);
  // Status bar
  VX.fillStyle='rgba(93,164,245,0.3)'; roundRect(x-80,y-185,160,20,0);
  VX.font='9px Raleway'; VX.fillStyle='#aed6f1'; VX.textAlign='center';
  VX.fillText('💙 Khushi',x,y-171);
  // Chat bubbles
  messages.slice(0,activeIdx+1).forEach((m,i)=>{
    const isSourav = m.sender==='S';
    const bx = isSourav ? x-10 : x-70;
    const by = y-160+i*52;
    const bw = 110, bh = 36;
    VX.fillStyle = isSourav ? 'rgba(45,107,191,0.85)' : 'rgba(30,30,60,0.85)';
    roundRect(bx,by,bw,bh,10);
    VX.font='11px Cormorant Garamond'; VX.fillStyle='#f0f6ff';
    VX.textAlign = isSourav ? 'right' : 'left';
    VX.fillText(m.text, isSourav?bx+bw-8:bx+8, by+22);
  });
  VX.restore();
}

// ═══════════════════════════════════════════════════════════
//  SCENES
// ═══════════════════════════════════════════════════════════

const SCENES_LIST = [
  scene_Chat,       // 0
  scene_Drive,      // 1
  scene_Villa,      // 2
  scene_Hills,      // 3
  scene_Countdown,  // 4
  scene_Fireworks,  // 5
  scene_HNY,        // 6
  scene_Letter,     // 7
  scene_Sitdown,    // 8
  scene_Drop,       // 9
];

// ── SCENE 0: CHAT ─────────────────────────────────────────
function scene_Chat() {
  setLabel('');
  const MSGS = [
    {sender:'S', text:'Aa raha hun, ready ho jao 😊'},
    {sender:'K', text:'Okay! 💙'},
    {sender:'S', text:'10 min mein hoon 🚗'},
    {sender:'K', text:'Okay jaldi aao 😄'},
  ];
  const stars = mkStars(120);
  let msgIdx = -1;
  let msgTimer = 0;
  VT = 0;

  function loop() {
    VAF = requestAnimationFrame(loop);
    VT++;
    sky('#000510','#04091a');
    tickStars(stars);
    city(0.3);

    // Reveal messages one by one
    if(VT % 70 === 10 && msgIdx < MSGS.length-1) msgIdx++;

    // Draw two phones
    const alpha = Math.min(1, VT/40);
    // Sourav's phone (left)
    drawPhone(VW*0.28, VH*0.52, MSGS, msgIdx, alpha);
    emoji('👨', VW*0.28, VH*0.78, 36);

    // Khushi's phone (right) — mirrored msgs
    const khushiMsgs = MSGS.map(m=>({...m, sender: m.sender==='S'?'K':'S'}));
    drawPhone(VW*0.72, VH*0.52, khushiMsgs, msgIdx, alpha);
    emoji('👩', VW*0.72, VH*0.78, 36);

    // "31 December" subtle top
    VX.globalAlpha = Math.min(0.6, VT/80);
    VX.font=`300 ${VW<500?14:18}px Raleway`;
    VX.fillStyle='#6a92c8'; VX.textAlign='center';
    VX.fillText('31 December — Raat 11:00 PM', VW/2, VH*0.08);
    VX.globalAlpha=1;

    if(VT > 320) setVDNext(true);
  }
  loop();
}

// ── SCENE 1: DRIVE ────────────────────────────────────────
function scene_Drive() {
  setLabel('');
  const stars = mkStars(160);
  let carX = -200;
  const roadLines = [];
  for(let i=0;i<8;i++) roadLines.push({x: i*(VW/4)});
  VT = 0;

  function loop() {
    VAF = requestAnimationFrame(loop);
    VT++;
    sky('#04091a','#060f1a');
    tickStars(stars);

    // Move road lines
    roadLines.forEach(r=>{ r.x += 8; if(r.x>VW+40) r.x=-40; });

    // Road
    VX.fillStyle='#111820'; VX.fillRect(0,VH*0.68,VW,VH*0.32);
    VX.fillStyle='#1a2235';
    VX.fillRect(0,VH*0.68,VW,4); // kerb top
    // Dashes
    VX.strokeStyle='rgba(255,220,80,0.5)'; VX.setLineDash([]); VX.lineWidth=3;
    roadLines.forEach(r=>{
      VX.fillStyle='rgba(255,220,80,0.5)';
      VX.fillRect(r.x, VH*0.78, 40, 4);
    });

    // City scenery
    city(0.5);

    // Scorpio moving in
    if(carX < VW*0.4) carX += 4;
    drawScorpio(carX+95, VH*0.68, 1, 1);

    // Speed lines
    if(carX < VW*0.4){
      VX.strokeStyle='rgba(93,164,245,0.15)'; VX.lineWidth=1;
      for(let i=0;i<6;i++){
        const lx = carX - R(20,200);
        const ly = VH*0.63 + R(-20,20);
        VX.beginPath(); VX.moveTo(lx,ly); VX.lineTo(lx+R(60,120),ly); VX.stroke();
      }
    }

    if(VT > 180) setVDNext(true);
  }
  loop();
}

// ── SCENE 2: VILLA PICKUP ─────────────────────────────────
function scene_Villa() {
  setLabel('');
  const stars = mkStars(140);
  let carX = -200;
  let phase = 0; // 0=driving in, 1=stopped, 2=calling, 3=khushi comes
  let girlX = VW*0.68;
  let callAnim = 0;
  let hornFrames = 0;
  VT = 0;

  function loop() {
    VAF = requestAnimationFrame(loop);
    VT++;

    sky('#04091a','#060f1a');
    tickStars(stars);

    // Road
    VX.fillStyle='#111820'; VX.fillRect(0,VH*0.68,VW,VH*0.32);

    // Villa building
    VX.fillStyle='#0d1a2e';
    VX.fillRect(VW*0.52,VH*0.18,VW*0.32,VH*0.5);
    VX.fillStyle='#091428';
    VX.fillRect(VW*0.52,VH*0.15,VW*0.34,VH*0.04); // parapet
    // Name plate
    VX.fillStyle='rgba(93,164,245,0.9)';
    roundRect(VW*0.62,VH*0.63,VW*0.12,VH*0.04,4);
    VX.font=`bold ${VW<500?10:13}px Raleway`;
    VX.fillStyle='#04091a'; VX.textAlign='center';
    VX.fillText('VILLA 131',VW*0.68,VH*0.655);
    // Windows
    for(let r=0;r<3;r++) for(let c=0;c<4;c++){
      const lit=(r+c)%2===0||Math.sin(VT*0.05+r+c)>0.3;
      VX.fillStyle=lit?'rgba(255,220,100,0.7)':'rgba(30,50,80,0.3)';
      roundRect(VW*0.54+c*VW*0.07,VH*0.21+r*VH*0.1,VW*0.052,VH*0.065,3);
    }
    // Door
    VX.fillStyle='#1a2a4a'; roundRect(VW*0.65,VH*0.52,VW*0.06,VH*0.16,4);
    VX.fillStyle='rgba(255,200,80,0.5)'; VX.beginPath(); VX.arc(VW*0.692,VH*0.6,3,0,Math.PI*2); VX.fill();

    // Phase logic
    if(phase===0 && carX < VW*0.3){ carX+=4; }
    else if(phase===0 && carX>=VW*0.3){ phase=1; hornFrames=60; }

    if(phase>=1) drawScorpio(carX+95, VH*0.68, 1, 1);

    // Horn
    if(hornFrames>0){
      hornFrames--;
      const ha=hornFrames/60;
      VX.globalAlpha=ha;
      emoji('📯',carX+90,VH*0.57,32);
      VX.font=`bold ${VW<500?18:24}px Cormorant Garamond`;
      VX.fillStyle='#f0d890'; VX.textAlign='center';
      VX.fillText('Peeeep!',carX+90,VH*0.5);
      VX.globalAlpha=1;
      if(hornFrames===0) phase=2;
    }

    // Calling
    if(phase===2){
      callAnim++;
      emoji('📱',carX+90,VH*0.52,28);
      // Ring animation
      const rr=20+(callAnim%30)*2;
      VX.strokeStyle=`rgba(93,164,245,${1-(callAnim%30)/30})`; VX.lineWidth=2;
      VX.beginPath(); VX.arc(carX+90,VH*0.52,rr,0,Math.PI*2); VX.stroke();
      if(callAnim>80) phase=3;
    }

    // Khushi comes out
    if(phase===3){
      if(girlX > VW*0.5) girlX-=1.5;
      emoji('🚶‍♀️',girlX,VH*0.67,32);
      if(girlX <= VW*0.5+40) emoji('👋',girlX+15,VH*0.6,20);
    }

    if(VT>280) setVDNext(true);
  }
  loop();
}

// ── SCENE 3: HILLS ────────────────────────────────────────
function scene_Hills() {
  setLabel('');
  const stars = mkStars(300, 0.72);
  const shooters=[];
  VT=0;

  function spawnShooter(){
    shooters.push({x:R(VW*0.2,VW),y:R(0,VH*0.3),vx:R(-7,-3),vy:R(2,5),len:R(80,180),a:1});
  }
  for(let i=0;i<2;i++) spawnShooter();

  function loop(){
    VAF=requestAnimationFrame(loop);
    VT++;

    // Deep space
    const g=VX.createLinearGradient(0,0,0,VH);
    g.addColorStop(0,'#000208'); g.addColorStop(0.65,'#030d1f'); g.addColorStop(1,'#060f1a');
    VX.fillStyle=g; VX.fillRect(0,0,VW,VH);

    // Nebula blobs
    [{x:0.25,y:0.2,r:0.35,c:'rgba(45,30,100,0.12)'},{x:0.75,y:0.15,r:0.3,c:'rgba(20,60,120,0.1)'}].forEach(n=>{
      const ng=VX.createRadialGradient(VW*n.x,VH*n.y,0,VW*n.x,VH*n.y,VW*n.r);
      ng.addColorStop(0,n.c); ng.addColorStop(1,'transparent');
      VX.fillStyle=ng; VX.fillRect(0,0,VW,VH);
    });

    tickStars(stars);

    // Shooting stars
    if(VT%60===0) spawnShooter();
    shooters.forEach((s,i)=>{
      VX.save(); VX.globalAlpha=s.a;
      const sg=VX.createLinearGradient(s.x,s.y,s.x-s.vx*(s.len/8),s.y-s.vy*(s.len/8));
      sg.addColorStop(0,'rgba(255,255,255,1)'); sg.addColorStop(1,'transparent');
      VX.strokeStyle=sg; VX.lineWidth=2;
      VX.beginPath(); VX.moveTo(s.x,s.y); VX.lineTo(s.x-s.vx*(s.len/8),s.y-s.vy*(s.len/8)); VX.stroke();
      VX.restore();
      s.x+=s.vx; s.y+=s.vy; s.a-=0.012;
      if(s.a<=0) shooters.splice(i,1);
    });

    // City far below (tiny, perspective)
    VX.save(); VX.transform(1,0,0,0.3,0,VH*0.98); city(0.7); VX.restore();

    // Hills silhouette
    VX.fillStyle='#060a14';
    VX.beginPath(); VX.moveTo(0,VH);
    VX.bezierCurveTo(VW*0.1,VH*0.52,VW*0.3,VH*0.42,VW*0.5,VH*0.47);
    VX.bezierCurveTo(VW*0.7,VH*0.52,VW*0.9,VH*0.42,VW,VH*0.47);
    VX.lineTo(VW,VH); VX.closePath(); VX.fill();

    // Hill glow
    const hg=VX.createRadialGradient(VW/2,VH*0.47,0,VW/2,VH*0.47,VW*0.25);
    hg.addColorStop(0,'rgba(93,164,245,0.06)'); hg.addColorStop(1,'transparent');
    VX.fillStyle=hg; VX.fillRect(0,0,VW,VH);

    // Couple on hill
    const cx=VW/2, cy=VH*0.44;
    emoji('👫',cx,cy,VW<500?36:48);

    // Sparkles
    if(VT%6===0){
      const sx=cx+R(-80,80), sy=cy+R(-60,30);
      const pg=VX.createRadialGradient(sx,sy,0,sx,sy,6);
      pg.addColorStop(0,`hsl(${R(200,280)},80%,80%)`); pg.addColorStop(1,'transparent');
      VX.fillStyle=pg; VX.beginPath(); VX.arc(sx,sy,6,0,Math.PI*2); VX.fill();
    }

    if(VT>240) setVDNext(true);
  }
  loop();
}

// ── SCENE 4: COUNTDOWN ────────────────────────────────────
function scene_Countdown() {
  setLabel('');
  const stars=mkStars(200);
  VT=0;
  const totalFrames=10*60; // 10 seconds for countdown
  const fPerNum=60;

  function loop(){
    VAF=requestAnimationFrame(loop);
    VT++;

    sky('#000208','#04091a');
    tickStars(stars);
    VX.save(); VX.transform(1,0,0,0.25,0,VH); city(0.4); VX.restore();

    // Hills
    VX.fillStyle='#060a14';
    VX.beginPath(); VX.moveTo(0,VH);
    VX.bezierCurveTo(VW*0.1,VH*0.55,VW*0.3,VH*0.45,VW*0.5,VH*0.5);
    VX.bezierCurveTo(VW*0.7,VH*0.55,VW*0.9,VH*0.45,VW,VH*0.5);
    VX.lineTo(VW,VH); VX.closePath(); VX.fill();
    emoji('👫',VW/2,VH*0.47,VW<500?32:44);

    // Countdown number
    const n = 10 - Math.floor(VT/fPerNum);
    if(n>=1 && n<=10){
      const prog=(VT%fPerNum)/fPerNum;
      const scale=1.4-prog*0.4;
      const alpha=prog<0.1?prog*10:prog>0.85?((1-prog)/0.15):1;
      VX.save();
      VX.translate(VW/2,VH*0.3);
      VX.scale(scale,scale);
      VX.font=`300 ${VW<500?100:140}px Cormorant Garamond`;
      VX.textAlign='center'; VX.textBaseline='middle';
      VX.globalAlpha=alpha;
      // Glow
      VX.shadowColor='rgba(93,164,245,0.9)'; VX.shadowBlur=40;
      VX.fillStyle='#f0f6ff';
      VX.fillText(n,0,0);
      VX.shadowBlur=0;
      VX.restore();
    }

    // Flash at 0
    if(VT===totalFrames){
      VX.fillStyle='rgba(255,255,255,0.4)';
      VX.fillRect(0,0,VW,VH);
      setVDNext(true);
    }
    if(VT>totalFrames) setVDNext(true);
  }
  loop();
}

// ── SCENE 5: FIREWORKS ────────────────────────────────────
function scene_Fireworks() {
  setLabel('');
  const stars=mkStars(180);
  const particles=[];
  VT=0;

  function launch(tx,ty){
    const cols=['#5ba4f5','#8b6be8','#f0d890','#ff6b9d','#90caf9','#aed6f1','#ffffff','#ffaa55'];
    const col=cols[Math.floor(Math.random()*cols.length)];
    for(let i=0;i<90;i++){
      const a=(Math.PI*2/90)*i+R(-0.05,0.05);
      const sp=R(2.5,8);
      particles.push({x:tx,y:ty,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,a:1,color:col,size:R(2,5),trail:[]});
    }
  }

  // Initial burst
  for(let i=0;i<6;i++) launch(R(0,VW),R(0,VH*0.5));

  function loop(){
    VAF=requestAnimationFrame(loop);
    VT++;

    // Fade with motion blur
    VX.fillStyle='rgba(0,2,8,0.18)'; VX.fillRect(0,0,VW,VH);

    // Background stars
    stars.forEach(s=>{s.a+=s.da;if(s.a>1||s.a<.05)s.da*=-1;star(s.x,s.y*0.8,s.r,s.a*0.4);});

    // City
    VX.save(); VX.transform(1,0,0,0.25,0,VH); city(0.5); VX.restore();

    // Hills
    VX.fillStyle='#060a14';
    VX.beginPath(); VX.moveTo(0,VH);
    VX.bezierCurveTo(VW*0.1,VH*0.6,VW*0.3,VH*0.52,VW*0.5,VH*0.55);
    VX.bezierCurveTo(VW*0.7,VH*0.6,VW*0.9,VH*0.52,VW,VH*0.55);
    VX.lineTo(VW,VH); VX.closePath(); VX.fill();
    emoji('👫',VW/2,VH*0.52,VW<500?30:42);

    // Launch more
    if(VT%8===0) launch(R(VW*0.02,VW*0.98),R(VH*0.02,VH*0.52));
    if(VT%5===0) launch(R(VW*0.02,VW*0.98),R(VH*0.02,VH*0.45));

    // Particles
    particles.forEach((p,i)=>{
      p.trail.push({x:p.x,y:p.y});
      if(p.trail.length>10) p.trail.shift();
      p.x+=p.vx; p.y+=p.vy; p.vy+=0.07; p.vx*=0.98; p.a-=0.014;
      if(p.a<=0){particles.splice(i,1);return;}
      // Trail
      p.trail.forEach((tr,ti)=>{
        VX.globalAlpha=p.a*(ti/p.trail.length)*0.35;
        VX.fillStyle=p.color;
        VX.beginPath(); VX.arc(tr.x,tr.y,p.size*0.4,0,Math.PI*2); VX.fill();
      });
      // Particle glow
      VX.globalAlpha=p.a;
      const pg=VX.createRadialGradient(p.x,p.y,0,p.x,p.y,p.size*2.5);
      pg.addColorStop(0,p.color); pg.addColorStop(1,'transparent');
      VX.fillStyle=pg; VX.beginPath(); VX.arc(p.x,p.y,p.size*2.5,0,Math.PI*2); VX.fill();
    });
    VX.globalAlpha=1;

    if(VT>300) setVDNext(true);
  }
  loop();
}

// ── SCENE 6: HNY ──────────────────────────────────────────
function scene_HNY() {
  setLabel('');
  const stars=mkStars(220);
  const fwParticles=[];
  const HNY_WORDS=['Happy','New','Year','Khushi','2027','💙'];
  let wordIdx=0, letterIdx=0;
  let displayed='';
  let letterTimer=0;
  VT=0;

  function launch(){
    const cols=['#5ba4f5','#8b6be8','#f0d890','#ff6b9d','#aed6f1'];
    const col=cols[Math.floor(Math.random()*cols.length)];
    for(let i=0;i<50;i++){
      const a=(Math.PI*2/50)*i; const sp=R(2,6);
      fwParticles.push({x:R(0,VW),y:R(0,VH*0.5),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,a:1,color:col,size:R(1.5,4)});
    }
  }

  function loop(){
    VAF=requestAnimationFrame(loop);
    VT++;

    VX.fillStyle='rgba(0,2,8,0.2)'; VX.fillRect(0,0,VW,VH);
    stars.forEach(s=>{s.a+=s.da;if(s.a>1||s.a<.05)s.da*=-1;star(s.x,s.y*0.6,s.r,s.a*0.5);});
    if(VT%12===0) launch();

    fwParticles.forEach((p,i)=>{
      p.x+=p.vx; p.y+=p.vy; p.vy+=0.06; p.a-=0.016;
      if(p.a<=0){fwParticles.splice(i,1);return;}
      VX.globalAlpha=p.a; VX.fillStyle=p.color;
      VX.beginPath(); VX.arc(p.x,p.y,p.size,0,Math.PI*2); VX.fill();
    });
    VX.globalAlpha=1;

    // Type words one by one
    letterTimer++;
    if(wordIdx < HNY_WORDS.length){
      const word=HNY_WORDS[wordIdx];
      if(letterTimer%4===0){
        if(letterIdx < word.length){ letterIdx++; }
        else {
          displayed += (displayed?'\n':'') + word;
          wordIdx++; letterIdx=0;
        }
      }
    }

    // Current word being typed
    const currentPartial = wordIdx < HNY_WORDS.length ? HNY_WORDS[wordIdx].slice(0,letterIdx) : '';
    const lines=(displayed+(currentPartial?'\n'+currentPartial:'')).split('\n').filter(Boolean);

    // Render each word big
    const lineColors=['#f0d890','#aed6f1','#5ba4f5','#ff6b9d','#8b6be8','#90caf9'];
    const startY=VH*0.28;
    const lineH = VW<500?48:66;
    lines.forEach((ln,i)=>{
      const fy=startY+i*lineH;
      // Glow
      const tg=VX.createRadialGradient(VW/2,fy,0,VW/2,fy,VW*0.3);
      tg.addColorStop(0,`${lineColors[i%lineColors.length].replace('#','rgba(').replace(/(..)(..)(..)/,(_,r,g,b)=>`${parseInt(r,16)},${parseInt(g,16)},${parseInt(b,16)}`)},0.1)`);
      tg.addColorStop(1,'transparent');
      // Simpler glow
      VX.globalAlpha=0.4;
      VX.font=`300 ${VW<500?44:68}px Cormorant Garamond`;
      VX.fillStyle=lineColors[i%lineColors.length];
      VX.textAlign='center';
      VX.shadowColor=lineColors[i%lineColors.length]; VX.shadowBlur=30;
      VX.fillText(ln,VW/2,fy);
      VX.shadowBlur=0; VX.globalAlpha=1;
      VX.fillText(ln,VW/2,fy);
    });

    // Cursor blink
    if(wordIdx < HNY_WORDS.length && Math.sin(VT*0.15)>0){
      VX.fillStyle='rgba(93,164,245,0.9)';
      VX.fillRect(VW/2+30,startY+(lines.length-1)*lineH-30,3,36);
    }

    if(wordIdx>=HNY_WORDS.length && VT>wordIdx*30+80) setVDNext(true);
  }
  loop();
}

// ── SCENE 7: LETTER + ORCHID RAIN ─────────────────────────
function scene_Letter() {
  setLabel('');
  const stars=mkStars(100);
  const orchids=[];
  VT=0;

  for(let i=0;i<40;i++){
    orchids.push({x:R(0,VW),y:R(-300,0),vy:R(1.2,3.5),vx:R(-0.5,0.5),rot:R(0,Math.PI*2),rotV:R(-0.02,0.02),size:R(16,34),a:R(0.5,0.9)});
  }

  function loop(){
    VAF=requestAnimationFrame(loop);
    VT++;
    // Purple night sky
    const g=VX.createLinearGradient(0,0,0,VH);
    g.addColorStop(0,'#0d0022'); g.addColorStop(1,'#1a0a3e');
    VX.fillStyle=g; VX.fillRect(0,0,VW,VH);
    stars.forEach(s=>{s.a+=s.da;if(s.a>1||s.a<.05)s.da*=-1;star(s.x,s.y,s.r,s.a*0.5);});
    // Orchid rain
    orchids.forEach(o=>{
      o.y+=o.vy; o.x+=o.vx; o.rot+=o.rotV;
      if(o.y>VH+40){o.y=-40;o.x=R(0,VW);}
      VX.save(); VX.globalAlpha=o.a; VX.translate(o.x,o.y); VX.rotate(o.rot);
      VX.font=`${o.size}px serif`; VX.textAlign='center'; VX.textBaseline='middle';
      VX.fillText('🪻',0,0);
      VX.restore();
    });
    if(VT%18===0 && orchids.length<70) orchids.push({x:R(0,VW),y:-30,vy:R(1.2,3.5),vx:R(-0.5,0.5),rot:0,rotV:R(-0.02,0.02),size:R(16,34),a:R(0.5,0.9)});

    // Knee emoji bottom center
    if(VT>30){
      VX.globalAlpha=Math.min(1,(VT-30)/30);
      emoji('🧎',VW/2,VH*0.82,VW<500?40:56);
      VX.globalAlpha=1;
    }
  }
  loop();

  // Show letter after short delay
  setTimeout(()=>{
    const letter=document.getElementById('vdLetter');
    if(letter){
      letter.style.display='flex';
      const textEl=document.getElementById('vdLetterText');
      if(textEl) typeVDLetter(textEl,LETTER_TEXT);
    }
  },800);
}

function typeVDLetter(el,text){
  el.innerHTML='';
  const lines=text.split('\n');
  let i=0,j=0;
  const c=document.createElement('div');
  el.appendChild(c);
  function type(){
    if(i>=lines.length){ setTimeout(()=>setVDNext(true),1000); return; }
    if(lines[i]===''){c.innerHTML+='<br/>';i++;j=0;setTimeout(type,50);return;}
    if(j<lines[i].length){
      const old=c.querySelector('.tcursor');if(old)old.remove();
      c.innerHTML+=lines[i][j];
      const cur=document.createElement('span');cur.className='tcursor';cur.textContent='|';
      c.appendChild(cur);j++;setTimeout(type,16);
    } else {
      const old=c.querySelector('.tcursor');if(old)old.remove();
      c.innerHTML+='<br/>';i++;j=0;setTimeout(type,50);
    }
  }
  type();
}

// ── SCENE 8: SIT TOGETHER ────────────────────────────────
function scene_Sitdown() {
  setLabel('');
  const stars=mkStars(280,0.72);
  const shooters=[];
  const sparkles=[];
  VT=0;

  function spawnShooter(){
    shooters.push({x:R(VW*0.2,VW),y:R(0,VH*0.25),vx:R(-6,-2),vy:R(2,4),len:R(60,140),a:1});
  }
  for(let i=0;i<2;i++) spawnShooter();

  function loop(){
    VAF=requestAnimationFrame(loop);
    VT++;
    // Deep space
    const g=VX.createLinearGradient(0,0,0,VH);
    g.addColorStop(0,'#000208'); g.addColorStop(0.65,'#030d1f'); g.addColorStop(1,'#060f1a');
    VX.fillStyle=g; VX.fillRect(0,0,VW,VH);
    // Nebula
    const ng=VX.createRadialGradient(VW*0.5,VH*0.25,0,VW*0.5,VH*0.25,VW*0.4);
    ng.addColorStop(0,'rgba(45,30,100,0.1)'); ng.addColorStop(1,'transparent');
    VX.fillStyle=ng; VX.fillRect(0,0,VW,VH);
    tickStars(stars);

    // Shooting stars
    if(VT%80===0) spawnShooter();
    shooters.forEach((s,i)=>{
      VX.save(); VX.globalAlpha=s.a;
      const sg=VX.createLinearGradient(s.x,s.y,s.x-s.vx*(s.len/8),s.y-s.vy*(s.len/8));
      sg.addColorStop(0,'rgba(255,255,255,1)'); sg.addColorStop(1,'transparent');
      VX.strokeStyle=sg; VX.lineWidth=2;
      VX.beginPath();VX.moveTo(s.x,s.y);VX.lineTo(s.x-s.vx*(s.len/8),s.y-s.vy*(s.len/8));VX.stroke();
      VX.restore();
      s.x+=s.vx;s.y+=s.vy;s.a-=0.01;if(s.a<=0) shooters.splice(i,1);
    });

    // City far below
    VX.save(); VX.transform(1,0,0,0.22,0,VH*1.01); city(0.6); VX.restore();

    // Hills
    VX.fillStyle='#060a14';
    VX.beginPath(); VX.moveTo(0,VH);
    VX.bezierCurveTo(VW*0.1,VH*0.52,VW*0.3,VH*0.42,VW*0.5,VH*0.47);
    VX.bezierCurveTo(VW*0.7,VH*0.52,VW*0.9,VH*0.42,VW,VH*0.47);
    VX.lineTo(VW,VH); VX.closePath(); VX.fill();

    // Couple sitting side by side
    emoji('👨',VW/2-28,VH*0.47,VW<500?30:42);
    emoji('👩',VW/2+28,VH*0.47,VW<500?30:42);

    // Heart above
    if(VT>60){
      VX.globalAlpha=Math.min(1,(VT-60)/40);
      const hs=1+Math.sin(VT*0.05)*0.1;
      VX.save(); VX.translate(VW/2,VH*0.37); VX.scale(hs,hs);
      emoji('💙',0,0,VW<500?20:28);
      VX.restore(); VX.globalAlpha=1;
    }

    // Sparkles around couple
    if(VT%5===0) sparkles.push({x:VW/2+R(-80,80),y:VH*0.47+R(-50,20),a:1,size:R(2,5),color:`hsl(${R(200,280)},80%,70%)`});
    sparkles.forEach((p,i)=>{
      p.a-=0.02; if(p.a<=0){sparkles.splice(i,1);return;}
      VX.globalAlpha=p.a; VX.fillStyle=p.color;
      VX.beginPath(); VX.arc(p.x,p.y,p.size,0,Math.PI*2); VX.fill();
    });
    VX.globalAlpha=1;

    if(VT>280) setVDNext(true);
  }
  loop();
}

// ── SCENE 9: DROP HOME ────────────────────────────────────
function scene_Drop() {
  setLabel('');
  const stars=mkStars(160);
  const fwParticles=[];
  let carX=VW*0.1;
  let girlX=-1;
  let phase=0; // 0=driving, 1=parked, 2=girl out, 3=ending
  let endTimer=0;
  VT=0;

  function launch(x,y){
    const cols=['#5ba4f5','#8b6be8','#f0d890','#ff6b9d'];
    const col=cols[Math.floor(Math.random()*cols.length)];
    for(let i=0;i<40;i++){
      const a=(Math.PI*2/40)*i;const sp=R(2,5);
      fwParticles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,a:1,color:col,size:R(1.5,3.5)});
    }
  }

  function loop(){
    VAF=requestAnimationFrame(loop);
    VT++;

    sky('#04091a','#060f1a');
    tickStars(stars);

    // Road
    VX.fillStyle='#111820'; VX.fillRect(0,VH*0.68,VW,VH*0.32);
    VX.strokeStyle='rgba(255,220,80,0.3)'; VX.setLineDash([40,30]); VX.lineWidth=3;
    VX.beginPath();VX.moveTo(0,VH*0.78);VX.lineTo(VW,VH*0.78);VX.stroke();
    VX.setLineDash([]);

    // Villa
    VX.fillStyle='#0d1a2e'; VX.fillRect(VW*0.52,VH*0.18,VW*0.32,VH*0.5);
    for(let r=0;r<3;r++) for(let c=0;c<4;c++){
      VX.fillStyle='rgba(255,220,100,0.6)';
      roundRect(VW*0.54+c*VW*0.07,VH*0.21+r*VH*0.1,VW*0.052,VH*0.065,3);
    }
    VX.font=`bold ${VW<500?10:13}px Raleway`;
    VX.fillStyle='rgba(174,214,241,0.9)'; VX.textAlign='center';
    VX.fillText('Villa 131',VW*0.68,VH*0.17);

    // Fireworks in sky
    if(VT%25===0) launch(R(0,VW),R(VH*0.05,VH*0.4));
    fwParticles.forEach((p,i)=>{
      p.x+=p.vx;p.y+=p.vy;p.vy+=0.06;p.a-=0.02;
      if(p.a<=0){fwParticles.splice(i,1);return;}
      VX.globalAlpha=p.a; VX.fillStyle=p.color;
      VX.beginPath();VX.arc(p.x,p.y,p.size,0,Math.PI*2);VX.fill();
    });
    VX.globalAlpha=1;

    // Car driving to villa
    if(phase===0){
      carX+=3;
      if(carX>=VW*0.28){ phase=1; girlX=VW*0.52; }
    }
    if(phase>=0 && carX<=VW*0.4) drawScorpio(carX+95,VH*0.665,1,1);
    if(phase>=1) drawScorpio(VW*0.28+95,VH*0.665,1,1);

    // Girl walks to villa
    if(phase>=1){
      if(girlX<VW*0.52) girlX=VW*0.52;
      if(phase===2 && girlX<VW*0.59) girlX+=1.2;
      emoji('🚶‍♀️',girlX,VH*0.665,32);
      if(phase===1) phase=2;
    }

    // Final text
    if(phase>=2 && VT>160){
      endTimer++;
      const fa=Math.min(1,endTimer/50);
      VX.globalAlpha=fa;

      // "Next year AIIA ke gate se..." text appearing
      VX.font=`300 ${VW<500?16:24}px Cormorant Garamond`;
      VX.fillStyle='#aed6f1'; VX.textAlign='center';
      VX.shadowColor='rgba(93,164,245,0.6)'; VX.shadowBlur=20;
      VX.fillText('Happy New Year Khushi... 🎆❤️',VW/2,VH*0.15);
      VX.font=`300 ${VW<500?13:19}px Cormorant Garamond`;
      VX.fillStyle='rgba(195,174,240,0.9)';
      VX.fillText('Next year yahan se nahi...',VW/2,VH*0.15+38);
      VX.font=`300 ${VW<500?13:19}px Cormorant Garamond`;
      VX.fillStyle='#8b6be8';
      VX.fillText('AIIA ke gate se pick karunga 🙏🤞',VW/2,VH*0.15+68);
      VX.shadowBlur=0; VX.globalAlpha=1;

      if(endTimer>120){
        // Show ending overlay
        const ending=document.getElementById('vdEnding');
        if(ending && ending.style.display==='none'){
          ending.style.display='flex';
          if(VAF) cancelAnimationFrame(VAF);
        }
      }
    }
  }
  loop();
}
