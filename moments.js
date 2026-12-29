// One painter, in coordinates relative to the last letter. 32 units = cap height.
(() => {
  const canvas=document.getElementById("miniatures");
  const ctx=canvas.getContext("2d");
  const word=document.getElementById("studio");
  const lab=document.getElementById("scene-controls");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const {sin,cos,PI}=Math;
  const cap=v=>Math.max(0,Math.min(1,v));
  const mix=(a,b,u)=>a+(b-a)*u;
  const at=(t,a,b)=>cap((t-a)/(b-a));
  const ease=t=>t*t*(3-2*t);
  const span=(t,a,b)=>ease(at(t,a,b));
  const yellow="#ffb500",shadow="#ae620e",shirt="#f8af00",overalls="#24354a",skin="#cb8253";
  let ink,paper,red,unit,baseline,origin,run,rail=false,nextRail=false;
  let doorSeed=.5,returnRun=0,railStart=0,railEnd=0;
  function group(x,y,rotation,fn){
    ctx.save();ctx.translate(x,y);ctx.rotate(rotation);fn();ctx.restore();
  }
  function path(points){
    ctx.beginPath();
    for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
  }
  function line(colour,width,...points){
    path(points);ctx.lineWidth=width;ctx.strokeStyle=colour;ctx.stroke();
  }
  function circle(colour,x,y,r){
    ctx.fillStyle=colour;ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.fill();
  }
  function rect(colour,x,y,w,h){
    ctx.fillStyle=colour;ctx.fillRect(x,y,w,h);
  }
  function toolbox(x,y){
    group(x,y,0,()=>{
      line(ink,1,-2,-6,-2,-7.4,2,-7.4,2,-6);
      rect(ink,-5.5,-5.6,11,5.6);
      rect(yellow,-5.6,-6,11.2,1.9);
      rect("#ffd663",-1,-4.6,2,1.4);
    });
  }
  function ladder(x,y,angle,length){
    group(x,y,angle,()=>{
      for(let j=0;j<6;j++){
        const h=-length*(j+.6)/6;
        line("#586267",1.3,-3.1,h,3.1,h);
      }
      for(const side of [-3.25,3.25]){
        line(ink,1.65,side,-length,side,0);
        line("#a6aaa6",.75,side,-length+.7,side,-1);
      }
    });
  }
  function head(x,y,angle){
    group(x,y,angle,()=>{
      circle(ink,0,0,2.37);
      rect(skin,-2.1,-.7,3,2.95);
      rect(skin,-2.6,.45,1.1,.8);
      circle("#241d17",-1.6,0,.38);
      circle(yellow,0,-1.1,2.58);
      rect(shadow,-3.2,-1.2,6,.8);
      rect(yellow,-3.8,-1.8,6.8,.85);
      line("#ffd663",.7,-.6,-3.7,-1.1,-2);
      rect(ink,-2.2,-.45,2.2,.55);
      circle(skin,.55,.35,.58);
    });
  }
  function worker(x,y,t,walk,sit,climb,think,reach,tool,dir){
    group(x,y,0,()=>{
      ctx.scale(dir,1);
      const stride=sin(walk*PI/5.6);
      const stepping=climb>0&&climb<1;
      const hip=-7.1+sit*1.3-.57*Math.abs(stride);
      const lean=-.5-think*1.2-reach*1.55;
      const shoulder=hip-4.4;
      for(const side of [-1,1]){
        let foot=side*(1.15+2.7*stride)-4*sit;
        let lift=-.75-Math.abs(stride)*Math.max(0,side*cos(walk*PI/5.6))*3.5;
        if(stepping){foot=-1.45+side*1.25;lift-=2.5*(1+sin(climb*PI*6)*side)}
        const kneeX=foot*.56-1-1.8*sit-(stepping?2:0);
        line(overalls,2.1,0,hip,kneeX,mix((lift+hip)/2,hip,sit),foot,lift);
        line(ink,1.55,foot+.45,lift,foot-1.35,lift);
      }
      line(shirt,4.65,0,hip-1,lean,shoulder);
      line(overalls,2.4,-.25,hip,-.5,hip-1.2);
      line(ink,.9,-2,hip-.95,1.9,hip-.95);
      head(lean-.25,shoulder-3.2,think*.46+reach*.32+sit*.24);
      const hand=(ex,ey,hx,hy)=>{
        line(shirt,1.95,lean,shoulder,ex,ey);
        line(skin,1.65,ex,ey,hx,hy);
        circle(ink,hx,hy,.98);
      };
      hand(lean+2,shoulder+2,2.5+stride*1.4,hip+.4);
      if(tool){
        hand(lean-1.8,shoulder+2,tool[0]-x,tool[1]-y);
      } else if(stepping){
        hand(-4,shoulder,-3,shoulder-2+2*sin(climb*PI*6));
      } else {
        hand(lean-2,shoulder+2,mix(-2.3-stride*2,lean-2,think),mix(hip-.7,shoulder-.9,think));
      }
    });
  }
  // The unpainted part of the arch is the page itself. As the invisible
  // panel swings away its projected width shrinks to reveal the black opening.
  const threshold=13; // The carried toolbox extends 10.6 units ahead of him.
  function doorway(t,enter,exit,person){
    const arriving=t<8;
    const mirrored=rail&&!arriving;
    const edge=arriving?enter-threshold:exit+(mirrored?threshold:-threshold);
    const clock=arriving?t:16-t;
    const gap=(edge-person)*(mirrored?-1:1);
    const open=span(clock,-.58,-.10)*(1-span(gap,10,24));
    const panel=cos(open*PI/2);
    const local=fn=>{
      ctx.save();
      ctx.translate(edge,0);
      if(mirrored)ctx.scale(-1,1);
      fn();
      ctx.restore();
    };
    if(open>0)local(()=>{
      function arch(width){
        ctx.moveTo(-width,0);
        ctx.ellipse(-width/2,-19,width/2,8,0,PI,2*PI);
        ctx.lineTo(0,0);
        ctx.closePath();
      }
      ctx.beginPath();
      arch(16);
      if(panel>.001){
        ctx.clip();
        arch(16*panel);
      }
      ctx.fillStyle="#000";
      ctx.fill("evenodd");
    });
    // Occlude the painter, ladder and toolbox beyond the far edge.
    ctx.save();
    ctx.beginPath();
    ctx.rect(mirrored?edge:edge-900,-80,900,90);
    ctx.clip();
    return ()=>{
      ctx.restore();
      if(!arriving&&gap>=12&&gap<=25)local(()=>{
        const reach=span(gap,12,19)*(1-span(gap,22,25));
        const wrist=mix(-gap+2,Math.min(-gap+9,-16*panel),reach);
        const level=mix(-8,-11,reach);
        line(shirt,2.1,-gap,-11.5,-gap+2.7,-9.6);
        line(skin,1.7,-gap+2.7,-9.6,wrist,level);
        circle(ink,wrist,level,1.05);
      });
    };
  }
  function mendRule(t){
    const arrive=span(t,0,3),leave=span(t,11.7,16);
    const sit=span(t,3.1,3.6)*(1-span(t,5.3,5.75));
    const thought=span(t,3.7,4.1)*(1-span(t,4.6,5.2));
    const stroke=span(t,6.3,10.12);
    const lift=span(t,5.8,6.25)*(1-span(t,10.28,10.9));
    const distance=(1-arrive)*railStart-72*stroke-railEnd*leave;
    const x=distance+44;
    const end=34-68*stroke;
    ctx.save();
    ctx.globalAlpha=span(t,1.2,2.4)*(1-span(t,11,12.4));
    rect(paper,-34,-2,68,4);
    rect(red,end,-1.65,34-end,1.65);
    ctx.restore();
    const shut=doorway(t,44+railStart,-28-railEnd,x);
    const carried=1-span(t,2.7,3.05)+span(t,5.4,5.8);
    toolbox(x+4*carried,-carried);
    worker(x,0,t,distance,sit,0,thought,lift,lift?[x-4,-7]:null,1);
    if(lift){
      line(ink,1.1,x-4,-7,x-8,-5,x-10,-2);
      line(red,2.6,x-13,-1.45,x-7,-1.45);
    }
    shut();
  }
  function paint(seconds){
    const t=seconds-.75;
    clear();
    if(t<=-.58||t>=16.58)return;
    if(rail){mendRule(t);return}
    const arrival=span(t,0,2.45),exit=span(t,13.3,16);
    const sit=span(t,2.62,3.06)*(1-span(t,4.8,5.18));
    const consider=span(t,3.04,3.53)*(1-span(t,4.2,4.7))+.62*span(t,4.39,4.63)*(1-span(t,4.63,4.91));
    const deploy=span(t,5.26,6.28)*(1-span(t,12.06,13.24));
    const climb=span(t,6.43,7.94)*(1-span(t,10.55,11.98));
    const roll=span(t,7.89,8.22)*(1-span(t,10.12,10.54));
    const travel=(1-arrival)*run+exit*returnRun;
    const home=38+travel;
    const x=home-13*deploy-6*climb;
    const y=-15*climb;
    const folded=t<5.2 || t>13.22;
    const carry=1-span(t,2.26,2.68)+span(t,13.08,13.48);
    const damage=span(t,0,.3)*(1-span(t,8.32,9.47));
    ctx.save();
    ctx.globalAlpha=damage;
    for(const [dx,dy] of [[-1,-25],[.8,-23],[-.4,-21]])line(paper,1.3,dx-1.45,dy+1,dx+1.45,dy-.5);
    ctx.restore();
    const shut=doorway(t,38+run,38+returnRun,home);
    const proximity=span(t,2,2.45)*(1-span(t,13.35,13.85));
    line("#8b73603d",1.25,home-7,-.48,home+11,-.48);
    const rungX=mix(home+8,23,deploy);
    ladder(rungX,-.7-(1-proximity)*2.7,mix(.24,-.37,deploy),mix(18,30,deploy));
    toolbox(home-5*carry,-1.3*carry);
    const tool=roll>0?[x-4.3,y-10.2+sin((t-8)*8)*1.85]:null;
    const walking=travel+deploy*13;
    const stride=travel===0 && (folded||deploy===1)?0:walking;
    worker(x,y,t,stride,sit,climb,consider,roll,tool,t>13.3?-1:1);
    if(carry>0){
      line(shirt,2.2,x+1,-11,x+3,-8);
      line(skin,1.6,x+3,-8,x+3+4*carry,-9);
      circle(ink,x+3+4*carry,-9,1.1);
    }
    if(tool){
      const sweep=sin((t-8.22)*8);
      const tipX=mix(tool[0]-2,0,roll);
      const tipY=mix(tool[1]-6,-23+4*sweep,roll);
      line(ink,1.15,tool[0],tool[1],tipX+4,tipY+2,tipX+4,tipY);
      line(red,2.8,tipX-2.25,tipY,tipX+2.5,tipY);
    }
    const glint=at(t,9.86,10.62);
    if(glint>0&&glint<1){
      const r=sin(glint*PI)*3.6;
      line(yellow,1.1,-6-r,-29,-6+r,-29);
      line(yellow,1.1,-6,-29-r,-6,-29+r);
    }
    shut();
  }
  function measure(){
    const suffix=word.querySelector("span");
    const text=suffix.firstChild;
    if(!text)return;
    const range=document.createRange();
    range.setStart(text,text.length-1);
    range.setEnd(text,text.length);
    const letter=range.getBoundingClientRect();
    const styles=getComputedStyle(word);
    const dpi=Math.min(3,Math.max(1.5,devicePixelRatio));
    const width=document.documentElement.clientWidth;
    unit=parseFloat(styles.fontSize)*.73/32;
    baseline=word.querySelector("i").getBoundingClientRect().top+scrollY;
    origin=letter.left+6.55*unit;
    const header=document.querySelector("header").getBoundingClientRect();
    const stop=(document.getElementById("start")?.getBoundingClientRect().left??header.right)-8;
    if(rail){
      baseline=header.bottom+scrollY;
      origin=mix(header.left,stop,.42+.16*doorSeed);
      railStart=Math.min(86+doorSeed*45,(stop-origin)/unit-44);
      railEnd=Math.min(125-doorSeed*38,(origin-header.left)/unit-32);
    }else{
      // Keep the hinge inside the measured gap, even on small phones.
      const space=Math.max(1,stop-origin);
      unit=Math.min(unit,space/(38+40-threshold));
      const room=Math.min(153,space/unit-38+threshold);
      const near=Math.min(49,room);
      run=mix(near,room,doorSeed);
      returnRun=mix(near,room,1-doorSeed);
    }
    canvas.style.width=width+"px";
    canvas.style.height=Math.ceil(baseline+2)+"px";
    canvas.width=Math.ceil(width*dpi);
    canvas.height=Math.ceil((baseline+2)*dpi);
    ctx.setTransform(dpi*unit,0,0,dpi*unit,dpi*origin,dpi*baseline);
    ctx.lineJoin=ctx.lineCap="round";
    ink=styles.color;
    red=getComputedStyle(suffix).color;
    paper=styles.getPropertyValue("--paper").trim();
  }
  function clear(){
    ctx.save();ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.restore();
  }
  const duration=17.5;
  let visible=false,frame=0,current=0,start=0,timer,disabled=false;
  function available(){return visible&&!document.hidden&&!document.querySelector("dialog[open]")}
  function stop(){
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame=0;current=0;
    clear();
    if(lab)lab.querySelector("button").textContent="Play";
  }
  function wait(delay=10000){
    clearTimeout(timer);
    if(!lab&&!disabled&&!reduce.matches&&available()&&!frame)timer=setTimeout(()=>play(0,false,nextRail),delay);
  }
  function tick(now){
    current=Math.max(0,(now-start)/1000);
    if(current>=duration){stop();wait(rail?65000:2200+Math.random()*2200);return}
    paint(current);
    if(lab)lab.querySelector("input").value=current;
    frame=requestAnimationFrame(tick);
  }
  function play(time=0,paused=false,onRail=false){
    if(!available())return;
    stop();
    rail=onRail;
    if(!lab)doorSeed=.12+Math.random()*.76;
    nextRail=!rail;
    measure();
    current=time;
    start=performance.now()-time*1000;
    paint(time);
    if(!paused)frame=requestAnimationFrame(tick);
    if(lab){
      lab.querySelector("button").textContent=paused?"Play":"Pause";
      lab.querySelector("input").value=time;
    }
  }
  function refresh(){
    if(!available()||reduce.matches)stop();
    wait();
  }
  function resize(){
    if(frame || lab&&current){measure();paint(current)}
  }
  new ResizeObserver(resize).observe(word);
  window.addEventListener("resize",resize);
  let initial=!!lab;
  new IntersectionObserver(entries=>{
    visible=entries[0].intersectionRatio>.9;
    refresh();
    if(visible&&initial){initial=false;play(9.57,true)}
  },{threshold:[0,.9,1]}).observe(word);
  document.addEventListener("visibilitychange",refresh);
  reduce.addEventListener("change",refresh);
  document.querySelectorAll("dialog").forEach(dialog=>new MutationObserver(refresh).observe(dialog,{attributeFilter:["open"]}));
  word.onclick=()=>{
    disabled=!!frame;
    if(frame)stop();else play(0,false,nextRail);
  };
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&frame){disabled=true;stop()}
    else if(!frame)wait();
  });
  if(lab){
    lab.querySelector("button").onclick=()=>play(current,!!frame);
    lab.querySelector("input").oninput=event=>play(Number(event.target.value),true);
    lab.querySelector("#replay").onclick=()=>play();
  }else{
    let last=0;
    const reset=()=>{
      if(frame||performance.now()-last<200)return;
      last=performance.now();wait();
    };
    for(const type of ["pointerdown","pointermove","scroll"])document.addEventListener(type,reset,{passive:true});
  }
})();
