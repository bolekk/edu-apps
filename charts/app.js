const W=520;
const svg=(s,h)=>`<svg viewBox="0 0 ${W} ${h}" role="img">${s}</svg>`;
const axes=(x0,x1,y0,y1)=>`<line class="axis" x1="${x0}" y1="${y0-6}" x2="${x0}" y2="${y1}"/><line class="axis" x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}"/>`;
const ytitle=(t,y0,y1)=>t?`<text class="ax" transform="translate(16 ${(y0+y1)/2}) rotate(-90)" text-anchor="middle">${t}</text>`:"";
function grid(min,max,step,ys,x0,x1){let s="";for(let v=min;v<=max+1e-9;v+=step){const y=ys(v);s+=`<line class="gl" x1="${x0}" x2="${x1}" y1="${y}" y2="${y}"/><text class="ax" x="${x0-10}" y="${y+5}" text-anchor="end">${v}</text>`}return s}

function bars({labels,values,cls,min=0,max,step,yTitle}){
  const x0=62,x1=505,y0=18,y1=262,n=labels.length,ys=v=>y1-(v-min)/(max-min)*(y1-y0);
  let s=grid(min,max,step,ys,x0,x1);const slot=(x1-x0)/n,bw=slot*.56;
  labels.forEach((l,i)=>{const cx=x0+slot*(i+.5),y=ys(values[i]);
    s+=`<rect class="${Array.isArray(cls)?cls[i]:cls}" x="${cx-bw/2}" y="${y}" width="${bw}" height="${y1-y}" rx="3"/><text class="lb" x="${cx}" y="${y1+24}" text-anchor="middle">${l}</text>`});
  return svg(s+axes(x0,x1,y0,y1)+ytitle(yTitle,y0,y1),296);
}
function groupBars({labels,series,max,step,yTitle}){
  const x0=62,x1=505,y0=18,y1=262,n=labels.length,ys=v=>y1-v/max*(y1-y0);
  let s=grid(0,max,step,ys,x0,x1);const slot=(x1-x0)/n,bw=slot*.3;
  labels.forEach((l,i)=>{const cx=x0+slot*(i+.5);
    series.forEach((se,j)=>{const x=j===0?cx-bw-2:cx+2,y=ys(se.values[i]);s+=`<rect class="${se.cls}" x="${x}" y="${y}" width="${bw}" height="${y1-y}" rx="3"/>`});
    s+=`<text class="lb" x="${cx}" y="${y1+24}" text-anchor="middle">${l}</text>`});
  return svg(s+axes(x0,x1,y0,y1)+ytitle(yTitle,y0,y1),296);
}
function lines({labels,series,max,step,yTitle}){
  const x0=62,x1=505,y0=18,y1=262,n=labels.length,ys=v=>y1-v/max*(y1-y0);
  let s=grid(0,max,step,ys,x0,x1);const slot=(x1-x0)/n,xs=i=>x0+slot*(i+.5);
  labels.forEach((l,i)=>{s+=`<text class="lb" x="${xs(i)}" y="${y1+24}" text-anchor="middle">${l}</text>`});
  series.forEach(se=>{s+=`<polyline class="ln ${se.s}" points="${se.values.map((v,i)=>xs(i)+","+ys(v)).join(" ")}"/>`;
    se.values.forEach((v,i)=>{s+=`<circle class="${se.c}" cx="${xs(i)}" cy="${ys(v)}" r="6"/>`})});
  return svg(s+axes(x0,x1,y0,y1)+ytitle(yTitle,y0,y1),296);
}
function pie(parts){
  const cx=260,cy=150,r=130,total=parts.reduce((a,p)=>a+p.n,0);let a=-Math.PI/2,s="";
  parts.forEach(p=>{for(let k=0;k<p.n;k++){const b=a+2*Math.PI/total;
    s+=`<path class="slice ${p.cls}" d="M${cx},${cy} L${cx+r*Math.cos(a)},${cy+r*Math.sin(a)} A${r},${r} 0 0 1 ${cx+r*Math.cos(b)},${cy+r*Math.sin(b)} Z"/>`;a=b}});
  return svg(s,300).replace('min-width','');
}
function tally(n){let s="",x=6;const full=Math.floor(n/5),rem=n%5;
  for(let g=0;g<full;g++){for(let k=0;k<4;k++)s+=`<line class="tl" x1="${x+k*9}" y1="4" x2="${x+k*9}" y2="32"/>`;s+=`<line class="tl" x1="${x-5}" y1="28" x2="${x+32}" y2="8"/>`;x+=50}
  for(let k=0;k<rem;k++)s+=`<line class="tl" x1="${x+k*9}" y1="4" x2="${x+k*9}" y2="32"/>`;
  const w=x+rem*9+8;return `<svg viewBox="0 0 ${w} 36" width="${w}" height="36" aria-hidden="true">${s}</svg>`}
const legend=items=>`<div class="legend">${items.map(([t,c])=>`<span style="--c:var(--${c})">${t}</span>`).join("")}</div>`;
const picRows=(rows,key)=>`<div class="pic">${rows.map(([l,ic])=>`<span class="rl">${l}</span><span class="ic">${ic}</span>`).join("")}</div><p class="key">${key}</p>`;
const rep=(e,n)=>e.repeat(Math.floor(n))+(n%1?`<span class="half">${e}</span>`:"");

function stackBars({labels,series,max,step,yTitle}){
  const x0=62,x1=505,y0=18,y1=262,n=labels.length,ys=v=>y1-v/max*(y1-y0);
  let s=grid(0,max,step,ys,x0,x1);const slot=(x1-x0)/n,bw=slot*.56;
  labels.forEach((l,i)=>{const cx=x0+slot*(i+.5);let base=0;
    series.forEach(se=>{const v=se.values[i],yt=ys(base+v),yb=ys(base);s+=`<rect class="${se.cls}" x="${cx-bw/2}" y="${yt}" width="${bw}" height="${yb-yt}" stroke="var(--card)" stroke-width="2"/>`;base+=v});
    s+=`<text class="lb" x="${cx}" y="${y1+24}" text-anchor="middle">${l}</text>`});
  return svg(s+axes(x0,x1,y0,y1)+ytitle(yTitle,y0,y1),296);
}
function scatter({pts,xmax,xstep,ymax,ystep,xTitle,yTitle}){
  const x0=62,x1=500,y0=18,y1=248,xs=v=>x0+v/xmax*(x1-x0),ys=v=>y1-v/ymax*(y1-y0);
  let s=grid(0,ymax,ystep,ys,x0,x1);
  for(let v=0;v<=xmax;v+=xstep){s+=`<line class="gl" x1="${xs(v)}" x2="${xs(v)}" y1="${y0}" y2="${y1}"/><text class="ax" x="${xs(v)}" y="${y1+22}" text-anchor="middle">${v}</text>`}
  pts.forEach(([x,y,c])=>{s+=`<circle class="${c||'c-sky'}" cx="${xs(x)}" cy="${ys(y)}" r="8"/>`});
  s+=`<text class="ax" x="${(x0+x1)/2}" y="${y1+46}" text-anchor="middle">${xTitle}</text>`;
  return svg(s+axes(x0,x1,y0,y1)+ytitle(yTitle,y0,y1),306);
}
function dotplot({min,max,counts,xTitle}){
  const x0=60,x1=470,y1=230,xs=v=>x0+(v-min)/(max-min)*(x1-x0);let s=`<line class="axis" x1="${x0-20}" y1="${y1}" x2="${x1+20}" y2="${y1}"/>`;
  for(let v=min;v<=max;v++){s+=`<line class="axis" x1="${xs(v)}" y1="${y1}" x2="${xs(v)}" y2="${y1+8}"/><text class="lb" x="${xs(v)}" y="${y1+30}" text-anchor="middle">${v}</text>`;
    for(let k=0;k<(counts[v]||0);k++)s+=`<circle class="c-plum" cx="${xs(v)}" cy="${y1-18-k*28}" r="11"/>`}
  s+=`<text class="ax" x="${(x0+x1)/2}" y="${y1+56}" text-anchor="middle">${xTitle}</text>`;
  return svg(s,296);
}
const LEVELS=[
{title:"Picture graph",ct:"Our fruit basket",
 tip:"Each picture is one thing. Point and count each row out loud.",
 chart:()=>picRows([["Apples",rep("🍎",4)],["Bananas",rep("🍌",6)],["Grapes",rep("🍇",3)],["Strawberries",rep("🍓",5)]],"Each picture = 1 fruit"),
 qs:[["How many bananas are in the basket?","6 bananas."],["Which fruit is there the fewest of?","Grapes, only 3."],["How many more bananas than grapes?","3 more (6 − 3)."],["How many fruits are there altogether?","18 (4 + 6 + 3 + 5)."]]},
{title:"Tally chart",ct:"Pets in our class",
 tip:"A bundle of five is four lines with one line crossing them. Count bundles by fives, then add the extra lines.",
 chart:()=>`<div class="pic tally">${[["Dogs",7],["Cats",5],["Fish",3],["Hamsters",2]].map(([l,n])=>`<span class="rl">${l}</span><span>${tally(n)}</span>`).join("")}</div>`,
 qs:[["How many kids have a dog?","7 (one bundle of 5, plus 2)."],["Which pet did the most kids pick?","Dogs."],["How many cats and fish together?","8 (5 + 3)."],["If 2 more kids get cats, how many cats will there be? Is that more than dogs?","7 cats. That’s the same as dogs, not more."]]},
{title:"Bar chart",ct:"Books I read this week",
 tip:"Go to the top of a bar, then slide your finger straight left to the number.",
 chart:()=>bars({labels:["Mon","Tue","Wed","Thu","Fri"],values:[2,3,1,4,2],cls:"c-sky",max:5,step:1,yTitle:"Books"}),
 qs:[["How many books on Thursday?","4 books."],["Which day had the fewest books?","Wednesday, just 1."],["Which two days had the same number?","Monday and Friday, 2 each."],["How many books in the whole week?","12 (2 + 3 + 1 + 4 + 2)."]]},
{title:"Picture graph with a key",ct:"Stickers collected",
 tip:"Now <b>one star means 2 stickers</b>. Count the stars, then double. Half a star means 1.",
 chart:()=>picRows([["Ana",rep("⭐",3)],["Ben",rep("⭐",5)],["Cleo",rep("⭐",2.5)],["Dev",rep("⭐",4)]],"Each ⭐ = 2 stickers"),
 qs:[["How many stickers does Ben have?","10 (5 stars × 2)."],["How many stickers does Cleo have?","5. Two whole stars make 4, and the half star is 1 more."],["Who has 8 stickers?","Dev (4 stars)."],["How many more stickers does Ben have than Ana?","4 more (10 − 6)."]]},
{title:"Bar chart counting by tens",ct:"Ice cream cones sold on Saturday",
 tip:"The lines go up by 10. If a bar stops halfway between two lines, the answer is in the middle: halfway between 40 and 50 is 45.",
 chart:()=>bars({labels:["Vanilla","Chocolate","Strawberry","Mint"],values:[30,45,20,35],cls:["c-sun","c-red","c-plum","c-leaf"],max:50,step:10,yTitle:"Cones"}),
 qs:[["How many chocolate cones were sold?","45 (halfway between 40 and 50)."],["How many mint cones?","35."],["How many more chocolate than strawberry?","25 more (45 − 20)."],["How many cones were sold in total?","130 (30 + 45 + 20 + 35)."]]},
{title:"Double bar chart",ct:"Goals scored each week",
 tip:"Now there are two bars for each week. Check the color key to see which team is which.",
 chart:()=>groupBars({labels:["Week 1","Week 2","Week 3","Week 4"],series:[{cls:"c-red",values:[3,5,2,4]},{cls:"c-sky",values:[4,2,2,6]}],max:6,step:1,yTitle:"Goals"})+legend([["Red team","red"],["Blue team","sky"]]),
 qs:[["Who scored more in Week 1?","Blue team, 4 to 3."],["Which week was a tie?","Week 3, both scored 2."],["In which week did a team score the most goals?","Week 4, Blue scored 6."],["Add up all four weeks. Which team scored more in total?","Neither! Red: 3+5+2+4 = 14. Blue: 4+2+2+6 = 14. It’s a tie."]]},
{title:"Line graph",ct:"How tall is our bean plant?",
 tip:"Each dot is one measurement. The line shows the change between them. A <b>steep</b> line means fast growing; a flat line means slow.",
 chart:()=>lines({labels:["Wk 1","Wk 2","Wk 3","Wk 4","Wk 5","Wk 6"],series:[{s:"s-leaf",c:"c-leaf",values:[2,3,5,8,10,11]}],max:12,step:2,yTitle:"Height (cm)"}),
 qs:[["How tall was the plant in Week 4?","8 cm."],["How tall was it in Week 2? (Careful, it’s between two lines.)","3 cm, halfway between 2 and 4."],["Between which two weeks did it grow the most?","Week 3 to Week 4. It grew 3 cm, and that’s where the line is steepest."],["Guess how tall it will be in Week 7.","Around 12 cm is a good guess. The line is getting flatter, so it’s slowing down. Any answer with a reason is good here."]]},
{title:"Line graph with two lines",ct:"Temperature on Saturday (°F)",
 tip:"Now the dots land between lines, so estimating is fine. “About 60” is a great answer. Compare the two lines at the same time of day.",
 chart:()=>lines({labels:["8am","10am","12pm","2pm","4pm","6pm"],series:[{s:"s-red",c:"c-red",values:[50,58,66,70,68,60]},{s:"s-sky",c:"c-sky",values:[40,46,54,60,62,56]}],max:80,step:10,yTitle:"°F"})+legend([["Our town","red"],["Grandma’s town","sky"]]),
 qs:[["When was it warmest in our town?","2pm, about 70°."],["Was Grandma’s town ever warmer than ours?","No. The blue line is always below the red line."],["At what time were the two towns closest in temperature?","6pm. The lines are closest together there (about 60 and 56)."],["Should Grandma wear a jacket at 8am?","Yes! It was only about 40° in her town."]]},
{title:"Pie chart",ct:"Who ate the pizza?",
 tip:"The whole circle is the whole pizza. It’s cut into 8 equal slices, so each slice is one eighth.",
 chart:()=>pie([{n:3,cls:"c-sky"},{n:2,cls:"c-plum"},{n:2,cls:"c-sun"},{n:1,cls:"c-empty"}])+legend([["Dad","sky"],["Mom","plum"],["You","sun"],["Left over","paper"]]),
 qs:[["Who ate the most pizza?","Dad, 3 slices."],["What fraction of the pizza did Mom eat?","2 out of 8, which is the same as one quarter."],["How many slices were eaten altogether?","7 (only 1 left over)."],["Did Dad eat more or less than half the pizza?","Less. Half would be 4 slices, and he ate 3."]]},
{title:"The tricky chart",ct:"Which shop sold more lemonade?",
 tip:"Always check <b>where the numbers start</b>. This chart starts at 94, not 0, so a small difference looks huge.",
 chart:()=>bars({labels:["Shop A","Shop B"],values:[96,100],cls:["c-sun","c-leaf"],min:94,max:100,step:2,yTitle:"Cups sold"}),
 qs:[["How many cups did each shop sell?","Shop A sold 96, Shop B sold 100."],["Shop B’s bar looks three times taller. Did it really sell three times as much?","No! Only 4 cups more. That’s almost the same."],["What would the bars look like if the numbers started at 0?","Almost the same height."],["Why might someone draw a chart this way?","To make Shop B look much better than it is, like in an ad. Good chart readers check the numbers, not just the picture."]]},
{title:"Stacked bar chart",ct:"School lunches sold",
 tip:"Each bar is two parts stacked on top of each other. To find the top part, read where it <b>ends</b>, then subtract where it <b>starts</b>.",
 chart:()=>stackBars({labels:["Mon","Tue","Wed","Thu","Fri"],series:[{cls:"c-sun",values:[20,15,25,10,30]},{cls:"c-red",values:[10,15,10,20,15]}],max:50,step:10,yTitle:"Lunches"})+legend([["Pizza","sun"],["Tacos","red"]]),
 qs:[["How many lunches were sold on Friday altogether?","45. The whole bar ends halfway between 40 and 50."],["How many tacos were sold on Thursday?","20. The red part starts at 10 and ends at 30, and 30 − 10 = 20."],["On which day were pizza and tacos tied?","Tuesday. Pizza goes from 0 to 15 and tacos from 15 to 30, so 15 each."],["How many tacos were sold in the whole week?","70 (10 + 15 + 10 + 20 + 15). You have to subtract on every day first, which is what makes this one hard."]]},
{title:"Dot plot",ct:"How many baby teeth has each kid in class lost?",
 tip:"Each dot is one kid. The number underneath is how many teeth that kid lost. A tall stack means lots of kids gave the same answer.",
 chart:()=>dotplot({min:0,max:6,counts:{0:2,1:3,2:5,3:4,4:3,5:2,6:1},xTitle:"Teeth lost"}),
 qs:[["How many kids are in the class?","20. Count every dot: 2 + 3 + 5 + 4 + 3 + 2 + 1."],["What’s the most common number of teeth lost?","2. That’s the tallest stack, with 5 kids."],["How many kids lost more than 3 teeth?","6 (3 kids lost 4, 2 kids lost 5, 1 kid lost 6). Careful: “more than 3” does not include 3."],["How many teeth did the whole class lose altogether?","53. Each stack is (number of kids) × (teeth): 0 + 3 + 10 + 12 + 12 + 10 + 6."]]},
{title:"Telling a story with a line",ct:"Our road trip to the lake",
 tip:"The line shows how far the car is from home. When the line is <b>flat</b>, the car isn’t moving. The <b>steeper</b> the line, the faster the car.",
 chart:()=>lines({labels:["9am","10am","11am","12pm","1pm","2pm"],series:[{s:"s-sky",c:"c-sky",values:[0,50,100,100,160,200]}],max:200,step:50,yTitle:"Miles from home"}),
 qs:[["How far had the car gone by 10am?","50 miles."],["What do you think happened between 11am and 12pm?","The car stopped, maybe for lunch. The line is flat, so the distance stayed at 100 miles."],["In which hour did the car drive the farthest?","12pm to 1pm. It went from 100 to 160, which is 60 miles. That’s the steepest part of the line."],["The whole trip was 200 miles. At what time were they halfway?","11am. Halfway is 100 miles, and the line first reaches 100 at 11am."]]},
{title:"The missing bar",ct:"Books our class read (150 books in the first 4 weeks)",
 tip:"One bar is missing! Read the other bars first and write the numbers down. Then use the clue in the title to work out the missing one.",
 chart:()=>bars({labels:["Week 1","Week 2","Week 3","Week 4"],values:[40,25,0,50],cls:"c-leaf",max:60,step:10,yTitle:"Books"}).replace("</svg>",`<text class="lb" x="339" y="248" text-anchor="middle" style="font-size:32px">?</text></svg>`),
 qs:[["How many books were read in Weeks 1, 2 and 4?","40, 25 and 50."],["How many books were read in Week 3?","35. Those three weeks add up to 115, and 150 − 115 = 35."],["If you drew the Week 3 bar, where would its top be?","Halfway between 30 and 40."],["The class wants to read 200 books in 5 weeks. How many must they read in Week 5?","50 (200 − 150)."]]},
{title:"Scatter plot",ct:"Big dogs, small dogs: how much do they eat?",
 tip:"Each dot is one dog. Look <b>across</b> to see how heavy it is and <b>up</b> to see how many cups of food it eats each day. Then look at all the dots together. Do they make a pattern?",
 chart:()=>scatter({pts:[[5,1],[8,1.5],[10,1.5],[15,2],[20,2.5],[22,2.5],[25,3],[30,3.5],[12,4,"c-red"]],xmax:35,xstep:5,ymax:5,ystep:1,xTitle:"Dog’s weight (kg)",yTitle:"Cups of food a day"}),
 qs:[["How much food does the 20 kg dog eat?","2 and a half cups."],["What pattern do most of the dots make?","They go up as they go right. Heavier dogs eat more food."],["One dog doesn’t fit the pattern. Which one, and why might that be?","The red dot: a light dog (12 kg) that eats 4 cups. Maybe it’s a growing puppy or a very active dog. Any sensible reason counts."],["Guess how much a 35 kg dog would eat.","About 4 cups. Following the pattern, every 5 kg adds about half a cup."]]},
{title:"The sneaky bottom line",ct:"How tall was I?",
 tip:"Look at the numbers along the <b>bottom</b>. Are the gaps between them all the same?",
 chart:()=>lines({labels:["Age 2","Age 3","Age 4","Age 8","Age 9"],series:[{s:"s-red",c:"c-red",values:[85,95,102,128,133]}],max:140,step:20,yTitle:"Height (cm)"}),
 qs:[["About how tall was this kid at age 4?","Just over 100 cm (about 102)."],["The line jumps the most between age 4 and age 8. Did the kid grow the most in a single year then?","No! That gap is 4 years squeezed into the same space as 1 year. The chart skips ages 5, 6 and 7."],["About how many centimeters a year did the kid grow between 4 and 8?","About 6 or 7. They grew about 26 cm in 4 years."],["So in which single year did the kid grow the most?","Age 2 to 3, about 10 cm. The steepest part of the line was the sneaky one, not the biggest year."]]}
];

let cur=0;const stepsEl=document.getElementById("steps"),sheet=document.getElementById("sheet"),prev=document.getElementById("prev"),next=document.getElementById("next");
stepsEl.innerHTML=LEVELS.map((l,i)=>`<li><button data-i="${i}" aria-label="Level ${i+1}: ${l.title}">${i+1}</button></li>`).join("");
stepsEl.addEventListener("click",e=>{const b=e.target.closest("button");if(b)go(+b.dataset.i)});
prev.onclick=()=>go(cur-1);next.onclick=()=>go(cur+1);
function go(i){if(i<0||i>=LEVELS.length)return;cur=i;location.hash="level-"+(i+1);render();sheet.scrollIntoView({block:"nearest"})}
function render(){
  const L=LEVELS[cur];
  sheet.innerHTML=`<p class="lvl">Level ${cur+1} of ${LEVELS.length}</p><h2>${L.title}</h2><p class="tip">${L.tip}</p>
  <div class="chart"><p class="ctitle">${L.ct}</p>${L.chart()}</div>
  <ol class="qs">${L.qs.map(([q,a])=>`<li>${q}<details><summary>Show answer</summary><p>${a}</p></details></li>`).join("")}</ol>`;
  sheet.classList.remove("flip");void sheet.offsetWidth;sheet.classList.add("flip");
  stepsEl.querySelectorAll("button").forEach((b,i)=>{b.toggleAttribute("aria-current",false);if(i===cur)b.setAttribute("aria-current","step");b.classList.toggle("done",i<cur)});
  prev.disabled=cur===0;next.disabled=cur===LEVELS.length-1;
}
function fromHash(){const m=/^#level-(\d+)$/.exec(location.hash);if(m){const i=+m[1]-1;if(i>=0&&i<LEVELS.length)cur=i}}
window.addEventListener("hashchange",()=>{fromHash();render()});
fromHash();render();
