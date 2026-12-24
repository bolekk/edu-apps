{
const who=['Fish','Clone 1','Clone 2'];
const fish=`<svg viewBox="0 0 120 80" aria-hidden="true"><ellipse cx="60" cy="74" rx="34" ry="4" fill="currentColor" opacity=".12"/><path d="M92 40 L116 20 L110 40 L116 60 Z" fill="#ff6680"/><ellipse cx="55" cy="40" rx="40" ry="26" fill="#ff6680"/><path d="M20 46 Q55 70 92 44 Q60 60 20 46Z" fill="#000" opacity=".12"/><path d="M45 16 Q58 2 72 16Z" fill="#ff6680"/><circle cx="34" cy="34" r="8" fill="#fff"/><circle cx="32" cy="34" r="4" fill="#1b2240"/><path d="M18 46 Q24 50 30 46" stroke="#1b2240" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`;
const tag='<span class="tag">score + 1</span>';
const $=id=>document.getElementById(id);
const pop=el=>{el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')};

$('grow').innerHTML=who.map((n,i)=>`<div class="sp" id="gs${i}">${tag}${fish}<div class="nm">${n}</div><div class="sees" id="gv${i}">0</div></div>`).join('');
$('lrow').innerHTML=who.map((n,i)=>`<div class="sp" id="ls${i}">${tag}${fish}<div class="nm">${n}</div><div class="stub"></div><span class="vb" id="lv${i}">score <b>0</b></span></div>`).join('');

const lines=[0,1,2].map(i=>$('gl'+i));
let g=0,l=[0,0,0],last=-1,on=true,timer;
const set=(el,v)=>{(el.querySelector('b')||el).textContent=v};

function step(){
 let i;do{i=Math.floor(Math.random()*3)}while(i===last);last=i;
 if(g>=9){g=0;l=[0,0,0];set($('gval'),0);who.forEach((_,k)=>{set($('gv'+k),0);set($('lv'+k),0)})}
 $('gs'+i).classList.add('act');$('ls'+i).classList.add('act');
 setTimeout(()=>{
  g++;l[i]++;
  lines[i].classList.add('w');set($('gval'),g);pop($('gbox'));
  set($('lv'+i),l[i]);pop($('lv'+i));
 },450);
 setTimeout(()=>{
  lines.forEach(x=>x.classList.add('r'));
  who.forEach((_,k)=>{set($('gv'+k),g);pop($('gv'+k))});
 },900);
 setTimeout(()=>{
  lines.forEach(x=>x.classList.remove('w','r'));
  $('gs'+i).classList.remove('act');$('ls'+i).classList.remove('act');
 },1700);
}
// clones copy at birth
$('cpf').outerHTML=fish;
$('slots').innerHTML=[1,2,3,4].map(n=>`<div class="sp ghost" id="c${n}">${fish}<div class="nm">Clone ${n}</div><div class="stub"></div><span class="vb" id="cv${n}">score <b>–</b></span></div>`).join('');
const seq=['set','clone','chg','clone','chg','clone','chg','clone'];
const still=matchMedia('(prefers-reduced-motion: reduce)');
let v=0,n=0,k=0,cT,first=true;
const hl=id=>{for(let j=1;j<=5;j++)$('k'+j).classList.toggle('on','k'+j===id)};
const act=t=>{$('ctag').textContent=t;const p=$('cp');p.classList.add('act');setTimeout(()=>p.classList.remove('act'),900)};
function fly(to,val){
 const f=$('fly'),box=$('cs').getBoundingClientRect(),a=$('cv').querySelector('b').getBoundingClientRect(),b=to.querySelector('b').getBoundingClientRect();
 f.textContent=val;f.style.transition='none';f.style.transform=`translate(${a.left-box.left}px,${a.top-box.top}px)`;f.style.opacity=1;void f.offsetWidth;
 f.style.transition='';f.style.transform=`translate(${b.left-box.left}px,${b.top-box.top}px)`;
 setTimeout(()=>{f.style.opacity=0;set(to,val);pop(to)},still.matches?0:720);
}
function creset(){v=0;n=0;k=0;set($('cv'),0);hl('');$('cap').innerHTML='&nbsp;';
 for(let j=1;j<=4;j++){$('c'+j).classList.add('ghost');$('c'+j).classList.remove('born');set($('cv'+j),'–')}}
function cstep(){
 if(!on)return;
 if(k>=seq.length){creset();cT=setTimeout(cstep,1000);return}
 const op=seq[k];
 if(op==='set'){v=1;hl('k1');act('score = 1');set($('cv'),v);pop($('cv'));$('cap').textContent='Fish sets its score to 1.'}
 if(op==='chg'){v++;hl('k4');act('score + 1');set($('cv'),v);pop($('cv'));$('cap').textContent=`Fish changes its score to ${v}. Older clones keep theirs.`}
 if(op==='clone'){n++;hl(n===1?'k2':'k5');act('clone!');const c=$('c'+n);c.classList.remove('ghost');c.classList.add('born');
  const m=n;setTimeout(()=>fly($('cv'+m),v),350);$('cap').textContent=`Clone ${n} is born with a copy of score: ${v}.`}
 k++;cT=setTimeout(cstep,k>=seq.length?3600:1700);
}
const crun=()=>{clearTimeout(cT);if(on)cT=setTimeout(cstep,first?900:300);first=false};
const run=()=>{clearInterval(timer);if(on){step();timer=setInterval(step,2400)}};
$('pp').addEventListener('click',()=>{on=!on;$('pp').textContent=on?'Pause':'Play';$('pp').setAttribute('aria-pressed',String(!on));run();crun()});
setTimeout(run,600);crun();
}
