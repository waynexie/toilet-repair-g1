// PR7：落空不掉堵塞、判定浮字单槽、进度可恢复、头像不闪单字。
// NODE_PATH=.../node_modules CHROME=... node qa/fix-pr7.test.js [origin] [out]
const {chromium}=require('playwright-core');
const fs=require('fs');
const ORIGIN=process.argv[2]||'http://127.0.0.1:8791';
const OUT=process.argv[3]||'/opt/cursor/artifacts';
fs.mkdirSync(OUT,{recursive:true});
function fail(m){console.error('FAIL',m);process.exitCode=1;throw new Error(m);}
const GLYPHS=new Set(['姨','哥','姐','妈','爸','我','钱','壮','姑','杰','舅','奶','妹']);
(async()=>{
 const launch={args:['--no-sandbox','--disable-dev-shm-usage']};
 if(process.env.CHROME)launch.executablePath=process.env.CHROME;
 const b=await chromium.launch(launch);
 async function open(seed){
  const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)'});
  await ctx.addInitScript(s=>{
   try{if(!sessionStorage.getItem('__booted')){sessionStorage.setItem('__booted','1');if(s)localStorage.setItem('toilet_g1_v1',JSON.stringify(s));else localStorage.removeItem('toilet_g1_v1');}}catch(e){}
   window.__glyphs=[];
   const orig=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    const ctx=orig.call(this,type,...args);
    if(type!=='2d'||!ctx||ctx.__spy)return ctx;
    ctx.__spy=true;
    const ft=ctx.fillText.bind(ctx);
    ctx.fillText=function(t,...a){const s=String(t);if([...s].length===1)window.__glyphs.push(s);return ft(t,...a);};
    return ctx;
   };
  },seed||null);
  const p=await ctx.newPage();
  const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/favicon|Failed to load resource/i.test(m.text()))errs.push(m.text());});
  await p.goto(ORIGIN+'/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__G&&window.__OB&&window.fxSlot);
  return {ctx,p,errs};
 }
 const snap=p=>p.evaluate(()=>{
  const O=__G.O,S=__G.S,ob=__OB.OB,save=JSON.parse(localStorage.getItem('toilet_g1_v1')||'null');
  return {screen:S.screen,money:S.money,spent:S.spent||0,upgraded:!!S.upgraded,key:O&&O.d&&O.d.key,phase:O&&O.phase,
   hp:O&&O.hp!=null?+O.hp.toFixed(3):null,water:O&&O.water,step:ob&&ob.step,base:O&&O.d&&O.d.base,
   tools:O&&O.d&&O.d.tools?O.d.tools.slice():[],client:O&&O.d?((O.d.client)||((typeof NAR!=='undefined'&&NAR.orders&&NAR.orders[O.d.key]||{}).client)||null):null,
   at:save&&save.at,tutorialDone:!!(save&&save.tutorialDone),slot:(window.fxSlot?fxSlot():[])};
 });
 async function until(p,pred,ms,label){
  const t0=Date.now();
  while(Date.now()-t0<ms){const s=await snap(p);if(pred(s))return s;await p.waitForTimeout(60);}
  const s=await snap(p);await p.screenshot({path:OUT+'/pr7-fail-'+label+'.png'});fail(label+' '+JSON.stringify(s));
 }
 const tap=async(p,x,y)=>{await p.mouse.move(x,y);await p.mouse.down();await p.waitForTimeout(30);await p.mouse.up();await p.waitForTimeout(80);};
 async function through(p,key){
  for(let i=0;i<12;i++){const s=await snap(p);if(s.screen==='play'&&s.phase==='work'&&(!key||s.key===key))return s;
   if(s.screen==='trans')await tap(p,195,400);
   else if(s.screen==='brief')await tap(p,195,512);
   else if(s.screen==='reveal')await tap(p,195,600);
   else if(s.screen==='play'&&s.phase==='observe')await tap(p,195,240);
   else if(s.screen==='title')await tap(p,195,588);
   await p.waitForTimeout(280);}
  return until(p,s=>s.screen==='play'&&s.phase==='work'&&(!key||s.key===key),5000,'work-'+(key||''));
 }
 function glyphHits(list){return (list||[]).filter(s=>GLYPHS.has(s));}

 // ---------- 1. 落空不掉血，单槽不叠字；命中才通 ----------
 const miss=await open({muted:true,reduced:false,best:{},tutorialDone:true,money:0,spent:0,upgraded:false});
 const p=miss.p;
 await tap(p,195,588);
 await through(p,'o1');
 await p.evaluate(()=>{window.__j=[];const orig=fxText;window.fxText=function(q){const r=orig(q);__j.push({q,hp:+__G.O.hp.toFixed(3),slot:fxSlot().map(f=>f.q)});return r;};});
 await p.mouse.move(56,690);await p.mouse.down();await p.mouse.move(195,480,{steps:6});await p.mouse.up();await p.waitForTimeout(80);
 const hpHold=(await snap(p)).hp;
 await p.mouse.move(195,300);await p.mouse.down();await p.mouse.move(195,430,{steps:3});
 const tHold=Date.now();
 while(Date.now()-tHold<700){
  if((await snap(p)).hp!==hpHold)fail('按住期间掉了堵塞');
  if((await p.evaluate(()=>__j.length))!==0)fail('按住过程中就结算了');
  await p.waitForTimeout(40);
 }
 await p.mouse.move(195,280,{steps:2});await p.mouse.up();await p.waitForTimeout(280);
 const heldRelease=await p.evaluate(()=>__j[__j.length-1]);
 if(!heldRelease||(heldRelease.q!=='early'&&heldRelease.q!=='late')||(await snap(p)).hp!==hpHold)fail('松手落空不该掉堵塞 '+JSON.stringify(heldRelease));
 async function lateMiss(){
  await p.mouse.move(195,300);await p.mouse.down();await p.mouse.move(195,430,{steps:2});
  const t0=Date.now();
  while(Date.now()-t0<1600){
   const q=await p.evaluate(()=>{const pl=__G.O.plunger,w=__G.win(false);return pl&&pl.bottom&&pl.bt>w.ws+w.wl+0.08;});
   if(q)break;await p.waitForTimeout(15);
  }
  const before=(await snap(p)).hp;
  const n=await p.evaluate(()=>__j.length);
  await p.mouse.move(195,280,{steps:2});await p.mouse.up();await p.waitForTimeout(280);
  const after=await snap(p);
  const j=await p.evaluate(()=>__j[__j.length-1]);
  return {before,after:after.hp,phase:after.phase,j,grew:after.hp!==undefined&&(await p.evaluate(()=>__j.length))>n};
 }
 const misses=[];
 for(let i=0;i<6;i++)misses.push(await lateMiss());
 if(misses.some(m=>!m.grew||!m.j||(m.j.q!=='early'&&m.j.q!=='late')))fail('落空没有只出再稳点 '+JSON.stringify(misses));
 if(misses.some(m=>m.before-m.after!==0))fail('落空改了堵塞 '+JSON.stringify(misses.map(m=>[m.before,m.after])));
 if(misses.some(m=>m.phase!=='work'))fail('落空把马桶通了 '+JSON.stringify(misses));
 const judged=await p.evaluate(()=>__j.map(x=>x.q));
 if(judged.includes('clear')||judged.includes('perfect')||judged.includes('good'))fail('落空串了命中或通了 '+judged.join(','));
 if(misses.some(m=>m.j.slot.length!==1||m.j.slot[0]!==m.j.q))fail('落空浮字不是单槽 '+JSON.stringify(misses.map(m=>m.j)));
 const labels=await p.evaluate(()=>[...new Set(__j.map(x=>fxLabel(x.q)))]);
 if(labels.some(t=>t!=='再稳点'))fail('落空文案 '+labels.join(','));
 await p.screenshot({path:OUT+'/pr7-miss-restable.png'});
 await p.evaluate(()=>{fxText('perfect');fxText('late');fxText('clear');});
 const replaced=await p.evaluate(()=>fxSlot());
 if(replaced.length!==1||replaced[0].q!=='clear'||replaced[0].label!=='通了!')fail('连续判定没有顶替 '+JSON.stringify(replaced));
 const drawn=await p.evaluate(()=>new Promise(res=>{
  const ctx=document.getElementById('c').getContext('2d');
  const ft=ctx.fillText.bind(ctx),st=ctx.strokeText.bind(ctx);const hit=[];
  const want=new Set(['完美!','好!','再稳点','通了!']);
  ctx.fillText=function(t,...a){if(want.has(String(t)))hit.push(String(t));return ft(t,...a);};
  ctx.strokeText=function(t,...a){if(want.has(String(t)))hit.push('s:'+t);return st(t,...a);};
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ctx.fillText=ft;ctx.strokeText=st;res(hit);}));
 }));
 const kinds=[...new Set(drawn.map(t=>t.replace(/^s:/,'')))];
 if(kinds.length!==1||kinds[0]!=='通了!')fail('同一帧叠了判定字 '+JSON.stringify(drawn));
 async function aligned(){
  await p.mouse.move(195,300);await p.mouse.down();await p.mouse.move(195,430,{steps:2});
  const t0=Date.now();
  while(Date.now()-t0<1500){
   const q=await p.evaluate(()=>{const pl=__G.O.plunger,w=__G.win(false);return pl&&pl.bottom&&pl.bt>=w.ws+0.03&&pl.bt<=w.ws+w.wl-0.05;});
   if(q)break;await p.waitForTimeout(15);
  }
  const before=(await snap(p)).hp;
  await p.mouse.move(195,280,{steps:2});await p.mouse.up();await p.waitForTimeout(280);
  const after=await snap(p);
  const j=await p.evaluate(()=>__j[__j.length-1]);
  return {before,after:after.hp,phase:after.phase,j};
 }
 let guard=0,hitDrop=false;
 while((await snap(p)).phase==='work'&&guard++<8){
  const h=await aligned();
  if(h.j&&(h.j.q==='perfect'||h.j.q==='good')&&h.before-h.after>0)hitDrop=true;
 }
 const cleared=await until(p,s=>s.phase==='verify',4000,'clear');
 if(!hitDrop)fail('命中没有减少堵塞');
 if(cleared.hp!==0)fail('通了后堵塞还在 '+cleared.hp);
 const tail=await p.evaluate(()=>__j.slice(-3));
 if(!tail.some(x=>x.q==='clear'&&x.slot.length===1&&x.slot[0]==='clear'))fail('通了没有独占浮字槽 '+JSON.stringify(tail));
 await p.screenshot({path:OUT+'/pr7-hit-cleared.png'});
 if(miss.errs.length)fail('落空控制台 '+miss.errs.join('|'));
 console.log('miss ok',JSON.stringify({misses:misses.length,hp:misses[0].before,clear:tail.map(x=>x.q)}));
 await miss.ctx.close();

 // ---------- 2. o1 入账后来电进 o2，刷新后开工回到徐哥 ----------
 const natural=await open(null);
 const n=natural.p;
 let s=await until(n,x=>x.step==='S1'&&x.phase==='work',8000,'S1');
 if(s.money!==0)fail('开局不该有钱 '+s.money);
 async function attachN(){
  for(let k=0;k<4;k++){
   const a=await n.evaluate(()=>__G.bowl());
   await n.mouse.move(56,690);await n.mouse.down();
   await n.mouse.move(a.x,a.y-20,{steps:10});
   await n.mouse.up();await n.waitForTimeout(120);
   if(await n.evaluate(()=>!!(__G.held&&__G.held.attached)))return;
  }
  fail('搋子没有吸上 '+JSON.stringify(await snap(n)));
 }
 await attachN();
 async function pumpHit(){
  await n.mouse.move(195,300);await n.mouse.down();await n.mouse.move(195,430,{steps:2});
  const t0=Date.now();
  while(Date.now()-t0<1500){
   const q=await n.evaluate(()=>{const pl=__G.O&&__G.O.plunger,w=__G.win(false);if(!pl)return false;return pl.bottom&&pl.bt>=w.ws+0.03&&pl.bt<=w.ws+w.wl-0.05;});
   if(q)break;await n.waitForTimeout(15);
  }
  await n.mouse.move(195,280,{steps:2});await n.mouse.up();await n.waitForTimeout(260);
 }
 for(let i=0;i<12&&(await snap(n)).phase==='work';i++){if(!(await n.evaluate(()=>!!(__G.held&&__G.held.attached))))await attachN();await pumpHit();}
 await until(n,x=>x.phase==='verify',8000,'verify');
 await tap(n,195,240);
 s=await until(n,x=>x.step==='S8',8000,'S8');
 await n.waitForTimeout(1200);await tap(n,252,236);
 s=await until(n,x=>x.screen==='ob_call'&&x.money===30,8000,'paid');
 await n.waitForTimeout(300);await tap(n,195,572);
 await until(n,x=>x.step==='S11',5000,'S11');
 for(let i=0;i<12;i++){const btn=await n.evaluate(()=>__OB.OB&&__OB.OB.call&&__OB.OB.call.btn);if(btn!=null&&btn>=0.3)break;await tap(n,195,430);}
 await tap(n,195,676);
 s=await until(n,x=>x.key==='o2'&&x.screen==='play',8000,'o2');
 if(s.money!==30||s.at.k!=='o2')fail('进 o2 没记下进度 '+JSON.stringify(s));
 await n.reload({waitUntil:'domcontentloaded'});
 await n.waitForFunction(()=>window.__G&&window.fxSlot);
 await n.waitForTimeout(300);
 s=await snap(n);
 if(s.screen!=='title'||s.money!==30||s.at.k!=='o2'||!s.tutorialDone)fail('刷新后标题档不对 '+JSON.stringify(s));
 await n.evaluate(()=>{window.__glyphs.length=0;});
 await tap(n,195,588);
 s=await until(n,x=>x.key==='o2'&&x.screen==='play',8000,'resume-o2');
 if(s.money!==30)fail('回来余额变了 '+s.money);
 if(s.key!=='o2'||s.client!=='xiao_xu')fail('回来不是徐哥 '+JSON.stringify(s));
 if(s.screen==='brief'||s.step)fail('回来又弹了订单卡或教学 '+JSON.stringify(s));
 if(s.base!==68)fail('回来工钱不是 o2 '+s.base);
 if(s.tools.join(',')!=='plunger,scoop')fail('回来工具不是 o2 '+s.tools.join(','));
 if(!(s.water>=0.9))fail('回来不是徐哥的满水 '+s.water);
 if(s.phase==='verify'||s.hp===0)fail('回来是通了的马桶 '+JSON.stringify(s));
 await n.waitForFunction(()=>{const im=PIMG['assets/characters/avatar_xiao_xu_p1@2x.png'];return im&&im.naturalWidth>=64;},{timeout:8000});
 await n.waitForTimeout(80);
 const face=await n.evaluate(()=>{
  const c=document.getElementById('c'),d=c.getContext('2d'),k=Math.min(devicePixelRatio||1,3);
  const px=[];
  for(let y=64;y<=112;y+=4)for(let x=32;x<=80;x+=4){const q=d.getImageData(Math.round(x*k),Math.round(y*k),1,1).data;px.push(q[0],q[1],q[2]);}
  return {spread:Math.max(...px)-Math.min(...px)};
 });
 if(face.spread<12)fail('回来头像还是纯色占位 '+JSON.stringify(face));
 const glyphs=glyphHits(await n.evaluate(()=>window.__glyphs));
 if(glyphs.length)fail('回来闪了单字头像 '+glyphs.join(','));
 await n.screenshot({path:OUT+'/pr7-resume-o2.png'});
 if(natural.errs.length)fail('回流控制台 '+natural.errs.join('|'));
 console.log('resume o2 ok',JSON.stringify({money:s.money,key:s.key,tools:s.tools,base:s.base,spread:face.spread}));
 await natural.ctx.close();

 // ---------- 3. 未完成教学、o3/升级/o4/o5，以及头像未就绪 ----------
 const later=await open({muted:true,reduced:false,best:{},tutorialDone:true,money:80,spent:0,upgraded:false});
 const q=later.p;
 await q.waitForFunction(()=>__G.ORDERS.length>=4&&__G.G2.ord&&__G.G2.ord.o5);
 await q.evaluate(()=>{window.__glyphs.length=0;__G.S.money=80;__G.startOrder(2);__G.O.callAccepted=true;__G.O.msgIn=true;__G.S.screen='play';});
 await q.waitForTimeout(50);
 let slot=await snap(q);
 if(slot.at.k!=='o3'||slot.money!==80)fail('o3 没写入 '+JSON.stringify(slot));
 await q.reload({waitUntil:'domcontentloaded'});
 await q.waitForFunction(()=>window.__G&&__G.ORDERS.length>=4);
 await tap(q,195,588);
 s=await until(q,x=>x.key==='o3'&&x.screen==='play',5000,'resume-o3');
 if(s.money!==80||s.upgraded||s.tools.join(',')!=='plunger,scoop,snake'||s.client!=='li_jie')fail('o3 恢复 '+JSON.stringify(s));
 await q.evaluate(()=>{const O=__G.O;O.elapsed=2;O.pat=3;O.startT=1;__G.finishOrder();__G.S.result.coinsShown=__G.S.result.total;__G.S.resultT=2;});
 await q.waitForTimeout(200);
 s=await snap(q);
 if(!s.at||s.at.s!=='upgrade'||s.money<80)fail('o3 入账后应去升级 '+JSON.stringify(s));
 const moneyUp=s.money;
 await q.reload({waitUntil:'domcontentloaded'});
 await q.waitForFunction(()=>window.__G&&__G.CFG);
 await tap(q,195,588);
 s=await until(q,x=>x.screen==='upgrade',5000,'resume-upgrade');
 if(s.money!==moneyUp||s.key)fail('升级页恢复 '+JSON.stringify(s));
 await q.evaluate(()=>{__G.S.upgraded=true;__G.S.money=63;__G.S.spent=100;__G.S.idx=3;__G.startOrder(3);__G.O.callAccepted=true;__G.O.msgIn=true;__G.S.screen='play';});
 await q.waitForTimeout(80);
 await q.reload({waitUntil:'domcontentloaded'});
 await q.waitForFunction(()=>window.__G&&__G.ORDERS.length>=4);
 await tap(q,195,588);
 s=await until(q,x=>x.key==='o4'&&x.screen==='play',5000,'resume-o4');
 if(!s.upgraded||s.money!==63||s.spent!==100||s.tools.join(',')!=='plunger,scoop,snake'||s.client!=='xiao_xu')fail('o4 恢复 '+JSON.stringify(s));
 await q.evaluate(()=>{__G.S.money=108;__G.startOrderD(__G.G2.ord.o5);__G.O.callAccepted=true;__G.O.msgIn=true;__G.S.screen='play';});
 await q.waitForTimeout(80);
 await q.reload({waitUntil:'domcontentloaded'});
 await q.waitForFunction(()=>window.__G&&__G.G2.ord&&__G.G2.ord.o5);
 await tap(q,195,588);
 s=await until(q,x=>x.key==='o5'&&x.screen==='play',5000,'resume-o5');
 if(s.money!==108||!s.upgraded||s.client!=='wang_ayi')fail('o5 恢复 '+JSON.stringify(s));
 await q.evaluate(()=>{const O=__G.O;O.elapsed=2;O.pat=3;O.startT=1;__G.finishOrder();__G.S.result.coinsShown=__G.S.result.total;__G.S.resultT=2;});
 await q.waitForTimeout(250);
 s=await snap(q);
 if(s.at)fail('o5 入账后不该再占着进度 '+JSON.stringify(s.at));
 const paid=s.money;
 await q.reload({waitUntil:'domcontentloaded'});
 await q.waitForFunction(()=>window.__G&&__G.ORDERS.length);
 await tap(q,195,588);
 s=await until(q,x=>x.key==='o1',5000,'after-o5');
 if(s.money!==paid||!s.upgraded)fail('收工后新一轮把钱或升级清了 '+JSON.stringify(s));
 await q.evaluate(()=>{
  window.__glyphs.length=0;
  window.__portraitKeep=portrait;
  portrait=function(){return null;};
  __G.startOrder(1);
  __G.O.callAccepted=true;__G.O.msgIn=true;__G.S.screen='play';__G.O.phase='work';__G.O.observed=true;
 });
 await q.waitForTimeout(120);
 const blank=await q.evaluate(()=>{
  const c=document.getElementById('c'),d=c.getContext('2d'),k=Math.min(devicePixelRatio||1,3);
  let white=0;
  for(let y=64;y<=112;y+=3)for(let x=32;x<=80;x+=3){const q=d.getImageData(Math.round(x*k),Math.round(y*k),1,1).data;if(q[0]>235&&q[1]>235&&q[2]>235)white++;}
  return {white,glyphs:window.__glyphs.slice()};
 });
 await q.evaluate(()=>{portrait=window.__portraitKeep;});
 if(blank.white>2)fail('头像没就绪时画出了亮字 '+JSON.stringify(blank));
 if(glyphHits(blank.glyphs).length)fail('切单闪了单字 '+glyphHits(blank.glyphs).join(','));
 if(later.errs.length)fail('后续控制台 '+later.errs.join('|'));
 console.log('later ok',JSON.stringify({o3:80,upgrade:moneyUp,o4:63,o5:108,after:paid,blank:blank.white}));
 await later.ctx.close();

 const mid=await open({muted:true,reduced:false,best:{},tutorialDone:false,money:40,spent:0,upgraded:false});
 const m1=await until(mid.p,s=>s.step==='S1'&&s.phase==='work',5000,'tutorial');
 if(m1.money!==40)fail('未完成教学被清零 '+m1.money);
 const midGlyphs=glyphHits(await mid.p.evaluate(()=>window.__glyphs));
 if(midGlyphs.length)fail('教学开场闪了单字 '+midGlyphs.join(','));
 console.log('tutorial ok',JSON.stringify({money:m1.money,step:m1.step}));
 await mid.ctx.close();
 await b.close();
 console.log('pr7 ok');
})().catch(e=>{console.error(e);process.exit(1);});
