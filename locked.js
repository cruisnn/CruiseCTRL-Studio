// Portfolio-only illustrations. No data source, network, persistence or project access.
(()=>{
  if(document.querySelector("[data-locked]"))return;
  const {sin,cos,PI}=Math;
  const cyan="#61e9ff", violet="#ac86ff", mint="#7cf6ce";
  const entries=[
    ["CStacK","Project operations","A workspace for coordinating projects, lining up tasks and assigning them to available devices.",stack],
    ["Spooly","Chart dashboard","A market dashboard with price and volume in sync. Scroll to inspect simulated candles over time.",chart]
  ];
  for(const [name,subtitle,copy,render] of entries){
    const card=document.createElement("article");
    card.dataset.project=name;
    card.dataset.locked="";
    card.innerHTML='<button class="demo locked-art" aria-label="'+name+' details, locked preview" aria-controls="'+name+'-info" aria-expanded="false">'+
      '<canvas width="960" height="756" aria-hidden="true"></canvas><span class="blurb" id="'+name+'-info"><svg aria-hidden="true"><use href="#dismiss"/></svg><strong>'+name+'</strong>'+copy+'</span></button>'+
      '<div class="caption"><h3>'+name+'</h3><span class="locked-badge"><svg aria-hidden="true"><use href="#lock"/></svg>Locked</span><p>'+subtitle+'</p></div>';
    document.querySelector(".grid").append(card);
    const button=card.querySelector("button"),ctx=button.querySelector("canvas").getContext("2d");
    ctx.scale(2,2);
    let state={offset:32},lastX=0,lastY=0;
    button.renderPreview=(x,y)=>{
      lastX=x;lastY=y;
      ctx.save();
      render(ctx,x,y,state);
      ctx.restore();
    };
    mountTile(card);
    let touch=null,swiped=false;
    button.addEventListener("pointerdown",e=>{
      swiped=false;
      if(e.pointerType==="touch")touch=[e.clientX,state.offset];
    });
    button.addEventListener("pointermove",e=>{
      if(!touch||e.pointerType!=="touch"||button===expanded)return;
      const dx=e.clientX-touch[0];
      if(Math.abs(dx)<6&&!swiped)return;
      swiped=true;
      if(render===chart)state.offset=Math.max(0,Math.min(64,Math.round(touch[1]-dx*.34)));
      button.renderPreview(limit(dx/65),-.7);
    });
    for(const evt of ["pointerup","pointercancel"])button.addEventListener(evt,()=>{touch=null});
    button.addEventListener("click",e=>{
      if(swiped&&e.detail){swiped=false;e.stopImmediatePropagation()}
    },true);
    if(render===chart){
      function shift(amount){
        const offset=Math.max(0,Math.min(64,state.offset+amount));
        if(offset===state.offset||button===expanded)return false;
        state.offset=offset;
        button.dataset.window=offset;
        button.renderPreview(lastX,lastY);
        return true;
      }
      button.addEventListener("wheel",e=>{
        if(e.ctrlKey||e.metaKey||!e.deltaY)return;
        if(shift(Math.sign(e.deltaY)*Math.min(8,Math.ceil(Math.abs(e.deltaY)/20))))e.preventDefault();
      },{passive:false});
      button.addEventListener("keydown",e=>{
        if(["ArrowUp","ArrowDown"].includes(e.key)&&shift(e.key==="ArrowUp"?-6:6))e.preventDefault();
      });
    }
  }

  function line(c,pts,color,width=1,fill){
    c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));
    if(fill){c.fillStyle=fill;c.closePath();c.fill()}
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function label(c,text,x,y,size,color,mono=false){
    c.font=(mono?"500 "+size+"px Consolas, monospace":"680 "+size+"px Inter, Arial, sans-serif");
    c.fillStyle=color;c.fillText(text,x,y);
  }
  function dot(c,x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=color;c.fill();
  }
  function stack(c,x,y){
    const bg=c.createRadialGradient(240,174,0,240,193,290);
    bg.addColorStop(0,"#155646");bg.addColorStop(1,"#061619");c.fillStyle=bg;c.fillRect(0,0,480,378);
    for(let j=12;j<378;j+=16)for(let i=8;i<480;i+=16)dot(c,i,j,.8,"#8fc4b844");
    label(c,"CStacK",24,44,26,"#edfff9");
    const a=.68+x*.67,depth=.46+y*.12,gap=35-y*12,sel=Math.round((y+1)*1.5);
    const names=["PROJECTS","QUEUES","TOOLS","DEVICES"];
    c.textAlign="right";
    label(c,names[sel],454,42,18,mint,true);
    for(let l=3;l>=0;l--){
      const active=l===sel;
      const pos=(u,v,h=0)=>[240+u*cos(a)-v*sin(a),199+(l-1.5)*gap+(u*sin(a)+v*cos(a))*depth+h];
      const edge=(h)=>[pos(-100,-100,h),pos(100,-100,h),pos(100,100,h),pos(-100,100,h)];
      const top=edge(0),bottom=edge(11);
      if(l<3)for(const u of [-88,88])for(const v of [-88,88])
        line(c,[pos(u,v,0),pos(u,v,gap)],"#69ffe485",2);
      for(const i of [1,2])line(c,[top[i],bottom[i],bottom[i+1],top[i+1]],"#60caa7",1,i===1?"#1c594f":"#0e3635");
      line(c,top,active?"#e3ffdd":mint,active?3:1.6,active?"#25866e":"#0f443fea");
      for(const j of [-80,-45,-10,25,60])line(c,[pos(j,-98),pos(j,-69),pos(j-16,-53),pos(j-16,90)],"#84ffd41f",1.6);
      for(let j=0;j<4;j++)dot(c,...pos(-85+j*12,100,6),2.1,j===l?"#fff571":"#58dfb2");
      if(l===0){
        const glyph=[[42,-50],[-23,-50],[-50,-23],[-50,27],[-23,50],[42,50],[42,24],[-13,24],[-23,14],[-23,-14],[-13,-24],[42,-24]];
        line(c,glyph.map(q=>pos(...q)),mint,2,"#a6ffe2");
      }
    }
    for(let i=0;i<4;i++){c.fillStyle=i===sel?mint:"#488376";c.fillRect(25+i*24,345,18,5)}
    label(c,"0"+(sel+1)+" / 04",452,354,17,"#b2daca",true);
  }
  function tesseract(c,x,y){
    const v=Array.from({length:16},(_,i)=>{
      let [a,b,d,w]=[1,2,4,8].map(bit=>i&bit?1:-1);
      const f=.42+x*.65,g=.63+y*.6;
      [a,w]=[a*cos(f)-w*sin(f),w*cos(f)+a*sin(f)];
      [b,d]=[b*cos(g)-d*sin(g),d*cos(g)+b*sin(g)];
      const k=12/(1.1-w*.28);
      return [47+k*(a-.46*d),44+k*(b+.26*a+.15*d)];
    });
    c.save();c.shadowBlur=9;c.shadowColor="#43dbff";
    v.forEach((p,i)=>{for(const b of [8,4,2,1])if(!(i&b))line(c,[p,v[i|b]],b===8?"#9284f9":i<8?violet:cyan,1.55)});
    c.restore();
  }
  function chart(c,x,y,state){
    c.fillStyle="#0b1020";c.fillRect(0,0,480,378);
    tesseract(c,x,y);
    label(c,"Spooly",86,53,28,"#ecf4ff");
    c.textAlign="right";label(c,"SIMULATED",455,49,17,cyan,true);
    c.textAlign="left";
    const start=state.offset, count=40;
    const value=i=>100+8*sin(i*.16)+4*cos(i*.39)+1.8*sin(i*2.71)+1.4*cos(i*1.55)+i*.095;
    const py=v=>184-(v-105)*4.65;
    const cursor=Math.round((x+1)*19.5),focus=start+cursor;
    for(let i=0;i<5;i++){
      const v=125-i*10;
      line(c,[[22,py(v)],[414,py(v)]],"#253049");
      label(c,String(v),424,py(v)+5,15,"#8e9bb9",true);
    }
    for(let i=0;i<count;i++){
      const k=start+i,o=value(k),v=value(k+1),u=26+i*9.8;
      const col=v>=o?cyan:violet;
      if(i%8===0)line(c,[[u,91],[u,319]],"#222d41");
      line(c,[[u,py(Math.max(o,v))-4-6*sin(k)**2],[u,py(Math.min(o,v))+5+7*cos(k)**2]],col,1.4);
      c.fillStyle=col;c.fillRect(u-3.2,py(Math.max(o,v)),6.4,Math.max(2,4.65*Math.abs(v-o)));
      c.fillStyle=col+"70";c.fillRect(u-3.2,320,6.4,-7-Math.abs(v-o)*4-11*sin(k)**2);
    }
    const u=26+cursor*9.8,v=value(focus+1),h=py(v);
    c.setLineDash([4,4]);
    line(c,[[u,87],[u,321]],"#f0f5ffae");line(c,[[21,h],[414,h]],"#f0f5ff99");
    c.setLineDash([]);dot(c,u,h,5,"#e4fcff");
    label(c,"BAR "+String(focus+1).padStart(3,"0"),24,357,19,"#afbad2",true);
    label(c,"CLOSE "+v.toFixed(2),134,357,19,"#e1faff",true);
    c.fillStyle="#2e3857";c.fillRect(326,348,130,4);
    c.fillStyle=violet;c.fillRect(326+start*1.25,346,50,8);
  }
})();
