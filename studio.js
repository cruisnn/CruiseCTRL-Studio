"use strict";
const $ = id => document.getElementById(id);
const fields = $("fields").elements;

function applyBrand(brand) {
  for (const [key,value] of Object.entries({...brand.palette,...brand.typography})) {
    document.documentElement.style.setProperty("--"+key,value);
  }
  document.title = brand.name;
  const suffix = document.createElement("span");
  suffix.textContent = brand.suffix && brand.name.endsWith(brand.suffix) ? brand.suffix : "";
  $("studio").replaceChildren(brand.name.slice(0,brand.name.length - suffix.textContent.length), suffix, document.createElement("i"));
  $("tagline").textContent = brand.tagline;
  updateBrief();
}
function updateBrief() {
  $("output").textContent = [
    "Project brief for " + $("studio").textContent,
    "",
    "Project: " + fields.service.value,
    "Goal: " + (fields.goal.value.trim() || "To be agreed"),
    "Reference: " + fields.reference.value,
    "Budget (AUD): " + fields.budget.value,
    "Timing: " + fields.timing.value
  ].join("\n");
  $("status").textContent = "";
}
$("fields").addEventListener("input",updateBrief);
$("fields").addEventListener("submit",event=>event.preventDefault());
$("copy").onclick = async () => {
  const text = $("output").textContent;
  try {
    await navigator.clipboard.writeText(text);
    $("status").textContent = "Brief copied.";
  } catch {
    const range = document.createRange();
    range.selectNodeContents($("output"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    let ok = false;
    try {ok = document.execCommand("copy")} catch {}
    if (ok) selection.removeAllRanges();
    $("status").textContent = ok ? "Brief copied." : "Brief selected. Use your device’s Copy command.";
  }
};
function saveBrief() {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([$("output").textContent],{type:"text/plain;charset=utf-8"}));
  link.download = "project-brief.txt";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1500);
  $("status").textContent = "Text file ready to share.";
}
if (!navigator.share) $("share").textContent = "Save .txt";
$("share").onclick = async () => {
  if (!navigator.share) return saveBrief();
  try {
    await navigator.share({title:"Project brief",text:$("output").textContent});
    $("status").textContent = "Brief shared.";
  } catch (error) {
    if (error.name === "AbortError") $("status").textContent = "Sharing cancelled.";
    else saveBrief();
  }
};


applyBrand(JSON.parse($("brand").textContent));
if (["https:","http:"].includes(location.protocol)) {
  fetch("./brand.json").then(r=>r.json()).then(applyBrand).catch(()=>{ /* Keep the offline copy. */ });
}


const checks=[
  ["Mismatch","12 × $49 ≠ $540"],
  ["Correction","$540 → $588"],
  ["Verified","12 × $49 = $588"]
];
const cabinet=document.querySelector(".cabinet");
for(let layer=0;layer<33;layer++){
  const slice=document.createElement("span");
  slice.style.transform="translateZ("+(-11+layer*.68)+"cqw)";
  cabinet.append(slice);
}
const model=document.querySelector(".model");
mountGuitar(model).then(()=>model.renderPose?.(Number(model.parentElement.dataset.x)||0,0))
  .catch(()=>model.parentElement.classList.remove("ready"));

const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const limit=x=>Math.max(-1,Math.min(1,x));
const order=[2,0,1];
let expanded=null;
function closeDetails(){
  if(!expanded)return;
  expanded.setAttribute("aria-expanded","false");
  expanded.removeAttribute("aria-describedby");
  expanded=null;
}
document.addEventListener("click",event=>{
  if(!event.target.closest(".demo"))closeDetails();
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape")closeDetails();
});
const touchScreen=matchMedia("(hover: none)");
if(touchScreen.matches)document.querySelector(".hint span").textContent="Swipe to play · Tap for info";

// Show the gesture once per tile. Stagger neighbours and stop as soon as the user takes over.
const introductions=new Map();
const visibility=new IntersectionObserver(entries=>{
  let delay=0;
  for(const entry of entries){
    const intro=introductions.get(entry.target);
    if(!intro)continue;
    if(entry.intersectionRatio>=.45){
      intro.start(delay);
      delay+=340;
    }else if(intro.started)intro.stop();
  }
},{threshold:.45});
function stopIntros(){
  for(const intro of introductions.values())intro.stop();
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopIntros()});
reduced.addEventListener("change",stopIntros);
$("start").addEventListener("click",stopIntros);

function introduce(article,tile,sample){
  if(!touchScreen.matches||reduced.matches)return;
  let timer=0,frame=0;
  function stop(){
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    visibility.unobserve(tile);
    introductions.delete(tile);
    article.removeEventListener("pointerdown",stop,true);
    article.removeEventListener("keydown",stop,true);
    if(frame)sample(1);
  }
  const intro={
    started:false,
    stop,
    start(delay){
      if(this.started)return;
      this.started=true;
      timer=setTimeout(()=>{
        const start=performance.now();
        function tick(now){
          const t=Math.max(0,(now-start)/2380);
          if(t>=1||document.hidden||reduced.matches){stop();return}
          sample(t);
          frame=requestAnimationFrame(tick);
        }
        frame=requestAnimationFrame(tick);
      },delay);
    }
  };
  article.addEventListener("pointerdown",stop,true);
  article.addEventListener("keydown",stop,true);
  introductions.set(tile,intro);
  visibility.observe(tile);
}

function mountLift(tile){
  const ride=$("ride");
  const icon=ride.querySelector("svg");
  let frame=0,position=.76;
  function setPosition(value){
    position=value;
    tile.style.setProperty("--ride",value);
  }
  function stop(){
    cancelAnimationFrame(frame);
    frame=0;
    ride.textContent="Ride";
    ride.append(icon);
    ride.setAttribute("aria-label","Ride the Love of Powder chairlift");
  }
  tile.renderPreview=(x,y)=>{
    const resting=tile.dataset.step==="0" && x===0 && y===0;
    if(frame && resting)return;
    if(frame)stop();
    setPosition(resting ? .76 : .5+x*.38);
  };
  tile.addEventListener("keydown",event=>{
    if(tile===expanded||!["ArrowLeft","ArrowRight"].includes(event.key))return;
    event.preventDefault();
    if(frame)stop();
    setPosition(Math.min(.88,Math.max(.12,position+(event.key==="ArrowLeft"?-.19:.19))));
    $("previewStatus").textContent="Chairlift position "+Math.round(position*100)+" percent";
  });
  ride.onclick=()=>{
    if(frame){stop();return}
    const from=position,to=from>.5 ? .14 : .86;
    if(reduced.matches){setPosition(to);return}
    const start=performance.now();
    ride.textContent="Stop";
    ride.setAttribute("aria-label","Stop the chairlift");
    function advance(now){
      const t=Math.min(1,Math.max(0,(now-start)/2200));
      setPosition(from+(to-from)*t*t*(3-2*t));
      if(t<1)frame=requestAnimationFrame(advance);
      else stop();
    }
    frame=requestAnimationFrame(advance);
  };
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&frame)stop()});
  reduced.addEventListener("change",()=>{if(frame)stop()});
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&frame)stop()}).observe(tile);
}

function mountDesktop(tile){
  const keys=tile.nextElementSibling.querySelectorAll("[data-toggle]");
  const label=tile.querySelector(".jarvis-state");
  function render(){
    for(const key of keys){
      key.setAttribute("aria-pressed",String(tile.classList.contains(key.dataset.toggle)));
    }
    const enabled=[...keys].filter(k=>k.getAttribute("aria-pressed")==="true");
    label.textContent=enabled.at(-1)?.getAttribute("aria-label")||"Preview";
    $("desktop-status").textContent=enabled.length
      ? "Preview only. "+enabled.map(k=>k.getAttribute("aria-label")).join(", ")
      : "Desktop preview reset.";
  }
  for(const key of keys){
    key.title=key.getAttribute("aria-label");
    key.onclick=()=>{
      const mode=key.dataset.toggle;
      if(mode==="lock"||mode==="bed")tile.classList.remove("off");
      if(mode==="bed")tile.classList.remove("lock");
      tile.classList.toggle(mode);
      render();
    };
  }
  $("reset-desktop").onclick=()=>{
    tile.classList.remove("bed","keys","off","lock");
    render();
  };
}

function mountTile(article) {
  const name=article.dataset.project;
  const tile=article.querySelector(".demo");
  const guitar=tile.classList.contains("hank");
  const store=tile.classList.contains("slop");
  const desk=tile.classList.contains("desk");
  const lift=tile.classList.contains("powder");
  if(lift)mountLift(tile);
  if(tile.classList.contains("jarvis"))mountDesktop(tile);
  if(!article.hasAttribute("data-locked"))fields.reference.add(new Option(name));
  let x=0,y=0,raf=0,index=0;
  function draw(){
    raf=0;
    tile.style.setProperty("--yaw",x);
    tile.style.setProperty("--pitch",y);
    tile.style.setProperty("--lean",x*5+"deg");
    tile.dataset.x=x.toFixed(3);
    if(guitar)model.renderPose?.(x,y);
    if(store && tile.dataset.step!==String(index)){
      tile.querySelectorAll(".deck>span").forEach((card,i)=>card.dataset.pos=(i+3-index)%3);
      tile.querySelector(".pager span").textContent="0"+(index+1)+" / 03";
    }
    if(desk && tile.dataset.step!==String(index)){
      tile.querySelector(".check b").textContent=checks[index][0];
      tile.querySelector(".check span").textContent=checks[index][1];
    }
    tile.dataset.step=index;
    tile.renderPreview?.(x,y);
  }
  function pose(horizontal,vertical,i){
    x=limit(horizontal);
    y=limit(vertical);
    index=i;
    if(!raf)raf=requestAnimationFrame(draw);
  }
  function follow(event){
    const rect=tile.getBoundingClientRect();
    const u=limit(2*(event.clientX-rect.left)/rect.width-1);
    const v=limit(2*(event.clientY-rect.top)/rect.height-1);
    const third=u<-.33?0:u>.33?2:1;
    pose(u,v,store?order[third]:desk?third:Math.round((u+1)*5));
  }
  function step(direction){
    const i=(index+direction+3)%3;
    pose(store?order.indexOf(i)-1:i-1,0,i);
    $("previewStatus").textContent=name+" "+(desk?checks[i].join(" "):store?tile.querySelectorAll(".deck b")[i].textContent:["left","centre","right"][i]);
  }
  function hover(event){
    if(tile!==expanded && !reduced.matches && event.pointerType!=="touch" && !event.buttons)follow(event);
  }
  tile.addEventListener("pointerenter",hover);
  tile.addEventListener("pointermove",hover);
  tile.addEventListener("pointerleave",event=>{
    if(event.pointerType!=="touch")pose(0,0,0);
  });
  let touch=null,swiped=false;
  tile.addEventListener("pointerdown",event=>{
    if(!event.isPrimary)return;
    swiped=false;
    if(event.pointerType==="touch"){
      touch={id:event.pointerId,x:event.clientX,y:event.clientY};
    }
  });
  tile.addEventListener("pointermove",event=>{
    if(!touch||touch.id!==event.pointerId)return;
    const dx=event.clientX-touch.x,dy=event.clientY-touch.y;
    if(!swiped){
      if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
      if(Math.abs(dy)>=Math.abs(dx)){touch=null;return}
      swiped=true;
    }
    if(tile===expanded)return;
    tile.scrub?.(dx);
    follow(event);
  });
  function release(event){
    if(touch?.id===event.pointerId)touch=null;
  }
  tile.addEventListener("pointerup",release);
  tile.addEventListener("pointercancel",release);
  tile.addEventListener("keydown",event=>{
    if(!event.defaultPrevented && tile!==expanded && (event.key==="ArrowLeft"||event.key==="ArrowRight")){
      event.preventDefault();
      step(event.key==="ArrowLeft"?-1:1);
    }
  });
  tile.onclick=event=>{
    if(swiped && event.detail){swiped=false;return}
    const wasOpen=expanded===tile;
    closeDetails();
    if(wasOpen)return;
    expanded=tile;
    tile.setAttribute("aria-expanded","true");
    tile.setAttribute("aria-describedby",tile.getAttribute("aria-controls"));
  };
  draw();
  introduce(article,tile,t=>{
    if(t===1){pose(0,0,0);return}
    const arc=Math.sin(Math.PI*t);
    const yaw=lift ? .684-1.45*arc*arc : .92*arc*Math.sin(2*Math.PI*t);
    const stage=t<.18||t>.93 ? 0 : t<.51 ? 1 : 2;
    pose(yaw,-.42*arc,store||desk ? stage : 1);
  });
}
document.querySelectorAll("[data-project]").forEach(mountTile);
$("start").onclick=()=>{
  $("brief").showModal();
  $("brief").scrollTop=0;
  fields.service.focus({preventScroll:true});
};
document.querySelectorAll(".close").forEach(button=>button.onclick=()=>button.closest("dialog").close());
