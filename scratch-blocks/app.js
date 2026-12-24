{
const $=id=>document.getElementById(id);
const still=matchMedia('(prefers-reduced-motion: reduce)');
$('cnt').innerHTML=[1,2,3,4].map(n=>`<span id="n${n}">${n}</span>`).join('');

// arrows between the call block and the definition
function arrows(){
 const s=$('sc').getBoundingClientRect(),r=id=>{const b=$(id).getBoundingClientRect();return{l:b.left-s.left,r:b.right-s.left,t:b.top-s.top,b:b.bottom-s.top,m:(b.top+b.bottom)/2-s.top}};
 const a=r('m3'),d=r('d0'),e=r('dE'),bmw=$('bm').offsetWidth+16;
 const ax=a.r+bmw;
 if(d.l>a.r){
  const jy=a.m-8,ry=a.m+8;
  $('pj').setAttribute('d',`M${ax} ${jy} C${ax+50} ${jy} ${d.l-60} ${d.m} ${d.l-6} ${d.m}`);
  $('pr').setAttribute('d',`M${e.l-6} ${e.m} C${e.l-70} ${e.m} ${ax+60} ${ry} ${ax+4} ${ry}`);
  $('tj').setAttribute('x',(ax+d.l)/2-14);$('tj').setAttribute('y',Math.min(jy,d.m)-6);
  $('tr').setAttribute('x',(ax+e.l)/2-24);$('tr').setAttribute('y',Math.max(ry,e.m)+20);
 }else{
  const x=Math.max(ax,d.r,e.r)+20,x2=x+22;
  $('pj').setAttribute('d',`M${ax} ${a.m-8} C${x} ${a.m-8} ${x} ${d.m} ${d.r+6} ${d.m}`);
  $('pr').setAttribute('d',`M${e.r+6} ${e.m} C${x2} ${e.m} ${x2} ${a.m+8} ${ax+4} ${a.m+8}`);
  $('tj').setAttribute('x',x-30);$('tj').setAttribute('y',(a.m+d.m)/2);
  $('tr').setAttribute('x',x-10);$('tr').setAttribute('y',(a.m+e.m)/2+30);
 }
}
const ro=new ResizeObserver(arrows);ro.observe($('sc'));
document.fonts?.ready.then(arrows);

// sprite and pen
let sp={x:0,y:0,dir:90},pen=false;
const place=()=>$('spr').setAttribute('transform',`translate(${sp.x} ${-sp.y}) rotate(${sp.dir-90})`);
function tween(ms,f){return new Promise(ok=>{if(still.matches){f(1);return ok()}const t0=performance.now();const tick=t=>{const k=Math.min(1,(t-t0)/ms);f(k);k<1?requestAnimationFrame(tick):ok()};requestAnimationFrame(tick)})}
function move(n,ms){
 const x0=sp.x,y0=sp.y,a=sp.dir*Math.PI/180,x1=x0+Math.sin(a)*n,y1=y0+Math.cos(a)*n;
 let ln=null;
 if(pen){ln=document.createElementNS('http://www.w3.org/2000/svg','line');ln.setAttribute('x1',x0);ln.setAttribute('y1',-y0);$('ink').appendChild(ln)}
 return tween(ms,k=>{sp.x=x0+(x1-x0)*k;sp.y=y0+(y1-y0)*k;if(ln){ln.setAttribute('x2',sp.x);ln.setAttribute('y2',-sp.y)}place()});
}
function turn(d,ms){const d0=sp.dir;return tween(ms,k=>{sp.dir=d0+d*k;place()})}

// the program, as a list of steps
const S=[],add=(b,t,cap,f)=>S.push({b,t,cap,f});
const hot=(id,on)=>{$(id).classList.toggle('hot',on)};
add('m0',1000,'Green flag clicked. The main script starts.');
add('m1',900,'Pen down, so the sprite draws as it moves.',()=>{pen=true});
for(let i=1;i<=4;i++){
 add('m2',800,`Repeat: round ${i} of 4.`,()=>{$('n'+i).classList.add('now')});
 add('m3',1200,`Call draw square. Remember this spot and jump inside.`,()=>{$('bm').classList.add('show');hot('pj',1);hot('tj',1)});
 add('d0',800,`Now inside draw square, call ${i} of 4.`,()=>{hot('pj',0);hot('tj',0)});
 add('d1',500,'Repeat 4 times, one for each side.');
 for(let j=1;j<=4;j++){
  add('d2',600,`Move 60 steps: side ${j} of the square.`,()=>move(60,450));
  add('d3',450,`Turn 90 degrees.`,()=>turn(90,300));
 }
 add('dE',1300,'End of draw square. Return to the spot it was called from.',()=>{hot('pr',1);hot('tr',1)});
 add('m3',800,'Back in the main script, right after the call.',()=>{hot('pr',0);hot('tr',0);$('bm').classList.remove('show');const n=$('n'+i);n.classList.remove('now');n.classList.add('done')});
 add('m4',900,i<4?'Turn 90 degrees, ready for the next call.':'Turn 90 degrees. The loop is finished.',()=>turn(90,400));
}
add(null,4000,'Done: one custom block, called 4 times, drew 4 squares.');

let k=0,on=true,T;
function reset(){
 k=0;pen=false;sp={x:0,y:0,dir:90};place();$('ink').innerHTML='';
 document.querySelectorAll('.on,.hot').forEach(e=>e.classList.remove('on','hot'));
 $('bm').classList.remove('show');for(let n=1;n<=4;n++)$('n'+n).className='';
 $('cap').innerHTML='&nbsp;';
}
function step(){
 if(!on)return;
 if(k>=S.length){reset();T=setTimeout(step,800);return}
 const s=S[k++];
 document.querySelectorAll('.scr .on').forEach(e=>e.classList.remove('on'));
 if(s.b)$(s.b).classList.add('on');
 $('cap').textContent=s.cap;
 s.f&&s.f();
 T=setTimeout(step,s.t);
}
const run=()=>{clearTimeout(T);if(on)T=setTimeout(step,300)};
$('pp').addEventListener('click',()=>{on=!on;$('pp').textContent=on?'Pause':'Play';$('pp').setAttribute('aria-pressed',String(!on));run()});
$('rs').addEventListener('click',()=>{reset();on=true;$('pp').textContent='Pause';$('pp').setAttribute('aria-pressed','false');run()});
place();setTimeout(run,600);
}
