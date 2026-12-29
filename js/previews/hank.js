"use strict";
/* Hank: a guitar you can play. The pointer plucks the strings it crosses, a click strums, the arrow keys
   change chord. WebGL2 renders the shared mesh; without it the poster stays up and still plays. */
(() => {
  const OPEN = [40, 45, 50, 55, 59, 64];          /* standard tuning, low E first */
  const SCALE = 648;                              /* bridge at x = 0, nut at x = 648 (mm) */
  const CHORDS = [
    {name: "Em", spoken: "E minor", frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0], pick: [0, 2, 3, 4, 5, 4, 3, 2]},
    {name: "G", spoken: "G", frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3], pick: [0, 2, 3, 4, 5, 4, 3, 2]},
    {name: "C", spoken: "C", frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], pick: [1, 2, 3, 4, 5, 4, 3, 2]},
    {name: "D", spoken: "D", frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2], pick: [2, 3, 4, 5, 4, 5, 4, 3]},
    {name: "Am", spoken: "A minor", frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0], pick: [1, 2, 3, 4, 5, 4, 3, 2]}
  ];
  const STRUM_GAP = 26, RING = 1500, NOTE = 215, PASSES = 3;      /* ms */
  const REST = [-.22, -.14, .54];                 /* pitch, yaw, roll (rad) */
  const VIEW = {                                  /* half width shown (mm), camera distance, shift */
    tile: [532, 1700, -.055, -.05],
    stage: [520, 1700, -.055, -.03]
  };
  const PIVOT = [300, 0, -13];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fretX = n => SCALE * 2 ** (-n / 12);
  const tipX = n => fretX(n) + (fretX(n - 1) - fretX(n)) * .42;      /* a fingertip sits just behind its fret */

  /* ---------- mesh, decoded once for every instance ---------- */
  let shared = null;
  function mesh(ctx) {
    return shared ||= ctx.script("assets/instrument.js").then(async () => {
      const text = atob(hankMesh.payload), bytes = new Uint8Array(text.length);
      for (let i = 0; i < bytes.length; i++) bytes[i] = text.charCodeAt(i);
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      const buf = await new Response(stream).arrayBuffer();
      const count = new Uint32Array(buf, 0, 1)[0];
      return {
        vertices: new Uint8Array(buf, 4, count * 12),
        triangles: new Uint16Array(buf, 4 + count * 12),
        paints: Object.values(hankMesh.palette).flatMap(hex => hex.match(/../g).map(v => (parseInt(v, 16) / 255) ** 2.2)),
        strings: hankMesh.strings
      };
    }).catch(error => {shared = null; throw error;});
  }

  /* ---------- shaders ---------- */
  const HEAD = "#version 300 es\nprecision highp float;precision highp int;\n";
  const LENS = `
    uniform mat3 uTurn;uniform vec4 uLens;uniform float uAspect;
    const vec3 PIVOT=vec3(${PIVOT.map(v => v.toFixed(1))});
    vec3 world(vec3 p){return uTurn*(p-PIVOT);}
    vec4 lens(vec3 v){float w=1.-v.z/uLens.y;return vec4(v.x/uLens.x+uLens.z*w,v.y*uAspect/uLens.x+uLens.w*w,-v.z/900.,w);}`;
  /* Key light: an orthographic view of the guitar, used for its own shadow and the one on the wall. */
  const KEY = `
    const vec3 KL=normalize(vec3(-.42,.62,.82));
    const vec3 KU=normalize(cross(vec3(0.,1.,0.),KL));
    const vec3 KV=cross(KL,KU);
    vec3 lit(vec3 v){return vec3(dot(v,KU),dot(v,KV),-dot(v,KL))/620.;}`;
  const FULL = HEAD + "out vec2 uv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;uv=p;gl_Position=vec4(p,0.,1.);}";
  const TONE = `
    vec3 tone(vec3 c){c=max(c,0.);c=c*(1.+c*.12)/(1.+c*.62);return pow(c,vec3(1./2.2));}`;

  const SHADERS = {
    depth: [HEAD + LENS + KEY + `
      layout(location=0) in vec3 pos;
      void main(){gl_Position=vec4(lit(world(pos/32.)),1.);}`,
    HEAD + "out vec4 o;void main(){o=vec4(1.);}"],

    blur: [FULL, HEAD + `
      in vec2 uv;uniform sampler2D uMap;uniform vec2 uStep;out vec4 o;
      void main(){vec2 p=uv*.5+.5;float s=0.,t=0.;
        for(int i=-7;i<=7;i++){float g=exp(-float(i*i)/22.);s+=g*texture(uMap,p+float(i)*uStep).r;t+=g;}
        o=vec4(s/t);}`],

    wall: [FULL, HEAD + LENS + KEY + TONE + `
      in vec2 uv;uniform sampler2D uSoft;uniform float uGlow;out vec4 o;
      void main(){
        const float Z=-150.;
        float w=1.-Z/uLens.y;
        vec3 v=vec3((uv-uLens.zw)*w*uLens.x/vec2(1.,uAspect),Z);
        vec2 s=lit(v).xy*.5+.5;
        float shade=texture(uSoft,s).r;
        vec2 q=(uv-vec2(-.05,.1))*vec2(.92,.86);
        float pool=exp(-dot(q,q)*2.1);
        vec3 c=mix(vec3(.0050,.0040,.0042),vec3(.092,.050,.040),pool);
        c+=vec3(.10,.045,.022)*uGlow*exp(-dot(q,q)*3.);
        c*=1.-.80*shade;
        float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        o=vec4(tone(c)+(n-.5)/170.,1.);
      }`],

    body: [HEAD + LENS + KEY + `
      layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;
      layout(location=2) in float ambient;layout(location=3) in float material;
      uniform float uPixel;out vec3 n,v,p,s;out float ao;flat out int kind;
      void main(){p=pos/32.;
        /* string ends past the nut are thinner than a pixel: fatten them just enough not to break into dots */
        if(material>18.5)p+=normal*clamp(uPixel*.62-.2,0.,1.1);
        v=world(p);n=uTurn*normal;s=lit(v);ao=ambient;kind=int(material);gl_Position=lens(v);}`,
    HEAD + LENS + KEY + TONE + `
      in vec3 n,v,p,s;in float ao;flat in int kind;
      uniform vec3 uPaints[21];uniform highp sampler2DShadow uShadow;uniform float uGlow;
      out vec4 o;
      float hash(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5453);}
      float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      /* A small photo studio: overhead softbox, a tall strip on the right, a kicker behind, a warm floor. */
      float box(vec3 r,vec3 at,vec2 size,float soft){
        vec3 u=normalize(cross(vec3(0.,1.,.001),at)),t=cross(at,u);
        float d=dot(r,at);if(d<.02)return 0.;
        vec2 q=abs(vec2(dot(r,u),dot(r,t))/d)-size;
        return smoothstep(soft,-soft,q.x)*smoothstep(soft,-soft,q.y);
      }
      vec3 studio(vec3 r,float rough){
        float k=.05+rough*.9;
        vec3 c=mix(vec3(.030,.022,.019),vec3(.075,.078,.088),smoothstep(-.5,.9,r.y));
        /* the overhead softbox is brightest along its middle, so a flat body catches a band and not a flood */
        vec3 up=normalize(vec3(-.30,.80,.52));
        float over=dot(r,normalize(cross(up,vec3(1.,.42,0.))));
        c+=vec3(2.6,2.5,2.36)*box(r,up,vec2(.62,.30),k)*(1.-.45*rough)*mix(.26,1.15,exp(-over*over*90.));
        c+=vec3(1.05,1.12,1.25)*box(r,normalize(vec3(.90,.10,.42)),vec2(.13,.95),k)*(1.-.45*rough);
        c+=vec3(1.35,1.05,.80)*box(r,normalize(vec3(.25,.55,-.80)),vec2(.9,.26),k);
        c+=vec3(.20,.10,.07)*smoothstep(.1,-.9,r.y);
        return c;
      }
      float shadow(float ndl){
        float r=.0020,b=.0010+r*1.25*min(4.,sqrt(1.-ndl*ndl)/max(ndl,.05)),a=0.;vec3 q=vec3(s.xy*.5+.5,s.z*.5+.5-b);
        a+=texture(uShadow,q+vec3(r*.5,r,0.));a+=texture(uShadow,q+vec3(-r,r*.5,0.));
        a+=texture(uShadow,q+vec3(-r*.5,-r,0.));a+=texture(uShadow,q+vec3(r,-r*.5,0.));
        a+=texture(uShadow,q);
        return a/5.;
      }
      void main(){
        vec3 N=normalize(n),V=normalize(vec3(-v.xy,uLens.y-v.z)),base=uPaints[kind];
        if(dot(N,V)<0.)N=normalize(N-1.02*dot(N,V)*V);
        if(kind>18)N=normalize(N+1.8*V);      /* a string is too thin to carry a highlight without sparkling */
        bool metal=kind==0||kind==3||kind==6||kind==8||kind>=17;
        float rough=.42,coat=.035;
        if(kind==2){rough=.0;coat=.05;}
        else if(kind==16||kind==1){rough=.16;coat=.04;}
        else if(kind==0)rough=.06;
        else if(kind==6||kind>18)rough=.42;
        else if(metal)rough=.2;
        else if(kind==7){rough=.12;coat=.04;
          float g=noise(vec2(p.x*.012+noise(p.xy*vec2(.02,.12))*1.6,p.y*.55));
          base*=mix(.74,1.12,g)*(.95+.05*noise(vec2(p.x*.09,p.y*3.)));}
        else if(kind==5){rough=.55;coat=.03;
          base*=.95+.8*noise(vec2(p.x*.03,p.y*1.5))+.35*(noise(vec2(p.x*.16,p.y*5.))-.5);}
        else if(kind==9||kind==15){rough=.7;coat=.02;}
        vec3 R=reflect(-V,N);
        vec2 spot=(v.xy-vec2(-190.,110.))/vec2(560.,430.);
        float ndl=dot(N,KL),lamp=max(0.,ndl)*mix(1.,shadow(ndl),smoothstep(-.02,.12,ndl))*mix(.50,1.06,exp(-dot(spot,spot)));
        float occ=mix(.18,1.,ao)*ao+.0;
        float f=pow(1.-max(0.,dot(N,V)),5.);
        vec3 H=normalize(KL+V);
        vec3 col;
        if(metal){
          vec3 tint=base*1.35;
          col=tint*studio(R,rough)*(.30+.70*ao)*1.05+tint*(.10+.34*lamp)*(.35+.65*ao);
          col+=tint*pow(max(0.,dot(N,H)),70.)*1.6*lamp;
        }else{
          vec3 sky=mix(vec3(.17,.12,.10),vec3(.30,.30,.32),N.y*.5+.5);
          col=base*(vec3(1.34,1.28,1.20)*lamp+sky*occ*1.15+vec3(.30,.32,.36)*max(0.,dot(N,normalize(vec3(.9,-.1,.35))))*occ);
          float gloss=mix(coat,1.,f*(1.-rough));
          col+=gloss*studio(R,rough)*(.35+.65*ao)*(kind==2?1.25:1.);
          col+=vec3(1.,.96,.9)*pow(max(0.,dot(N,H)),mix(420.,24.,rough))*mix(.9,.05,sqrt(rough))*lamp;
        }
        col+=base*vec3(1.,.55,.3)*uGlow*.22;
        o=vec4(tone(col*1.02),1.);
      }`],

    /* Six strings as camera-facing ribbons. uPass 0 draws the wire, 1 the blur a ringing string leaves. */
    wire: [HEAD + LENS + `
      uniform vec4 uFrom[6],uTo[6],uWave[6];uniform vec2 uSize;uniform int uPass;
      out float side,span,heat,along;out vec3 v;flat out int index;flat out float ring;
      vec3 at(float t){
        vec4 a=uFrom[index],b=uTo[index],w=uWave[index];
        vec3 q=mix(a.xyz,b.xyz,t);
        float u=t/w.w;
        if(uPass==0&&u<1.)q+=vec3(0.,1.,.25)*w.x*(.80*sin(3.14159*u)*cos(w.y)+.34*sin(6.28318*u)*cos(w.y*1.93+.6)+.16*sin(9.42478*u)*cos(w.y*2.81));
        return q;
      }
      void main(){
        index=gl_InstanceID;
        const float N=64.;
        float t=float(gl_VertexID>>1)/N;side=float(gl_VertexID&1)*2.-1.;
        vec4 w=uWave[index];ring=w.x;
        if(uPass==1)t*=w.w;
        along=t/w.w;
        v=world(at(t));
        vec4 c=lens(v),d=lens(world(at(min(1.,t+.01)))),e=lens(world(at(max(0.,t-.01))));
        vec2 dir=normalize((d.xy/d.w-e.xy/e.w)*uSize);
        float px=uSize.x*.5/(uLens.x*c.w);
        float half_=uPass==1?w.x*1.02*sin(3.14159*clamp(along,0.,1.))*px+.8:uFrom[index].w*px*1.15;
        span=half_;
        heat=exp(-dot(vec2(along-.12,0.),vec2(along-.12,0.))*18.);
        float wide=max(half_,.5)+1.;
        c.xy+=vec2(-dir.y,dir.x)*side*wide*2./uSize*c.w;
        c.z-=.0012*c.w;
        side*=wide;
        gl_Position=c;
      }`,
    HEAD + LENS + KEY + TONE + `
      in float side,span,heat,along;in vec3 v;flat in int index;flat in float ring;
      uniform int uPass;uniform vec4 uFrom[6],uTo[6];out vec4 o;
      void main(){
        float d=abs(side);
        if(uPass==1){
          if(ring<.02)discard;
          float x=clamp(d/span,0.,1.);
          float a=(.06+.17/sqrt(1.05-x*x))*smoothstep(span+.8,span-.8,d);
          a*=clamp(sqrt(ring)*.72,0.,1.)*smoothstep(0.,.04,along)*smoothstep(1.,.97,along);
          vec3 c=mix(vec3(1.,.70,.26),vec3(1.,.82,.46),x);
          o=vec4(c,1.)*min(1.,a*1.05);return;
        }
        float cover=clamp(max(span,.5)+.5-d,0.,1.)*min(1.,span/.5);
        vec3 T=normalize(uTurn*(uTo[index].xyz-uFrom[index].xyz)),V=normalize(vec3(-v.xy,uLens.y-v.z)),H=normalize(KL+V);
        float th=dot(T,H),glint=pow(max(0.,1.-th*th),40.);
        vec3 base=index<3?vec3(.56,.51,.37):vec3(.52,.51,.49);
        float round_=.45+.75*clamp(1.-abs(side/max(span,.6)+.35),0.,1.);
        vec3 c=mix(base*(.50+1.5*glint)*round_,vec3(1.1,.62,.16)*(.55+.45*round_),clamp(sqrt(ring)*.68,0.,.85));
        float a=max(cover,cover*.0)*mix(.92,1.,clamp(ring,0.,1.));
        o=vec4(tone(c)*a,a);
      }`],

    /* Fingertips on the neck. */
    dot: [HEAD + LENS + `
      uniform vec4 uDots[6];out vec2 q;out float a;
      void main(){vec4 d=uDots[gl_InstanceID];q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;a=d.w;
        vec4 c=lens(world(vec3(d.x,d.y,d.z)+vec3(q*11.,0.)));c.z-=.004*c.w;gl_Position=c;}`,
    HEAD + `in vec2 q;in float a;out vec4 o;
      void main(){float r=length(q)*11.,e=fwidth(r);
        float disc=smoothstep(3.7+e,3.7-e,r),halo=exp(-r*r/26.)*.55*smoothstep(11.,7.,r);
        vec3 c=mix(vec3(1.,.62,.18),vec3(1.,.86,.52),disc);
        float k=max(disc,halo)*a;o=vec4(c*k,k*mix(.35,1.,disc));}`],

    /* The maker's mark on the headstock. */
    mark: [HEAD + LENS + `
      out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1);
        vec2 c=(q-.5)*vec2(55.,24.);float r=-.02;
        vec4 g=lens(world(vec3(729.,-28.5,1.7)+vec3(mat2(cos(r),sin(r),-sin(r),cos(r))*c,0.)));g.z-=.002*g.w;gl_Position=g;}`,
    HEAD + "in vec2 q;uniform sampler2D uMark;out vec4 o;void main(){float a=texture(uMark,q).r*.86;o=vec4(vec3(.09,.045,.02)*a,a);}"]
  };

  /* Letterforms of assets/hank.svg, repeated here because a file:// image may not enter a WebGL texture. */
  const LETTERS = [
    "M5 26Q8 7 30 7L43 7 31 37 49 36 60 7H80L56 72Q48 75 35 74L45 49 27 51 19 74H0L21 19Q14 19 5 26",
    "M94 32L96 28H112L100 59Q99 65 110 54L113 61Q93 83 85 69L83 66C67 83 54 71 61 52Q73 21 94 32M89 40Q85 36 81 44C70 65 79 68 84 56Z",
    "M103 73L119 28 135 28 133 36C146 21 163 24 155 43L149 58Q147 65 159 54L163 59C154 73 126 84 133 60L140 42Q140 37 131 47L120 73Z",
    "M151 73L174 8Q177 0 195 1L180 40Q201 20 209 29Q214 40 192 50L199 60Q203 64 216 52L216 63Q197 84 184 68L175 54 168 73Z",
    "M30 83Q108 74 190 82L178 90Q127 82 30 88Z"
  ];

  /* ---------- renderer ---------- */
  async function renderer(canvas, data) {
    const gl = canvas.getContext("webgl2", {alpha: false, antialias: true, powerPreference: "low-power"});
    if (!gl) return null;
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    const built = {};
    for (const [name, sources] of Object.entries(SHADERS)) {
      const program = gl.createProgram();
      sources.forEach((source, i) => {
        const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      });
      gl.linkProgram(program);
      built[name] = {program};
    }
    /* Wait off the main thread where the driver allows it, so mounting never freezes the page. */
    if (parallel) for (let i = 0; i < 200; i++) {
      if (gl.isContextLost()) return null;
      if (Object.values(built).every(b => gl.getProgramParameter(b.program, parallel.COMPLETION_STATUS_KHR))) break;
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    for (const [name, b] of Object.entries(built)) {
      if (!gl.getProgramParameter(b.program, gl.LINK_STATUS)) {
        const log = gl.getAttachedShaders(b.program).map(s => gl.getShaderInfoLog(s)).join("") + gl.getProgramInfoLog(b.program);
        throw Error(name + ": " + log);
      }
      b.at = {};
      const total = gl.getProgramParameter(b.program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < total; i++) {
        const key = gl.getActiveUniform(b.program, i).name.replace("[0]", "");
        b.at[key] = gl.getUniformLocation(b.program, key);
      }
    }

    const vao = gl.createVertexArray(), empty = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data.vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.triangles, gl.STATIC_DRAW);
    for (const [id, size, type, normalized, offset] of [[0, 3, gl.SHORT, false, 0], [1, 3, gl.BYTE, true, 6], [2, 1, gl.UNSIGNED_BYTE, true, 9], [3, 1, gl.UNSIGNED_BYTE, false, 10]]) {
      gl.vertexAttribPointer(id, size, type, normalized, 12, offset);
      gl.enableVertexAttribArray(id);
    }

    /* Texture units: 0 depth map, 1 blurred wall shadow, 2 scratch, 3 headstock mark. */
    const texture = (unit, inner, size, format, type, filter) => {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, inner, size, size, 0, format, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    };
    const target = (attachment, tex) => {
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, attachment, gl.TEXTURE_2D, tex, 0);
      return fb;
    };
    const DEPTH = 2048, SOFT = 256;
    const depth = target(gl.DEPTH_ATTACHMENT, texture(0, gl.DEPTH_COMPONENT24, DEPTH, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    const soft = [1, 2].map(unit => target(gl.COLOR_ATTACHMENT0, texture(unit, gl.R8, SOFT, gl.RED, gl.UNSIGNED_BYTE, gl.LINEAR)));

    const plate = document.createElement("canvas");
    plate.width = 512; plate.height = 222;
    const pen = plate.getContext("2d");
    pen.fillStyle = "#000"; pen.fillRect(0, 0, 512, 222);
    pen.setTransform(2.226, 0, 0, 2.226, 0, 0);
    pen.transform(1, Math.tan(-Math.PI / 30), 0, 1, 7, 14);
    pen.fillStyle = "#fff";
    for (const d of LETTERS) pen.fill(new Path2D(d), "evenodd");
    texture(3, gl.R8, 1, gl.RED, gl.UNSIGNED_BYTE, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, plate);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

    const from = new Float32Array(24), to = new Float32Array(24);
    data.strings.forEach(([a, b, r], i) => {from.set([...a, r], i * 4); to.set([...b, r], i * 4);});
    gl.useProgram(built.wire.program);
    gl.uniform4fv(built.wire.at.uFrom, from);
    gl.uniform4fv(built.wire.at.uTo, to);
    gl.useProgram(built.body.program);
    gl.uniform3fv(built.body.at.uPaints, data.paints);
    gl.uniform1i(built.body.at.uShadow, 0);
    gl.useProgram(built.wall.program);
    gl.uniform1i(built.wall.at.uSoft, 1);
    gl.useProgram(built.mark.program);
    gl.uniform1i(built.mark.at.uMark, 3);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const use = (name, scene) => {
      const {program, at} = built[name];
      gl.useProgram(program);
      if (at.uTurn) gl.uniformMatrix3fv(at.uTurn, false, scene.turn);
      if (at.uLens) gl.uniform4fv(at.uLens, scene.lens);
      if (at.uAspect) gl.uniform1f(at.uAspect, canvas.width / canvas.height);
      if (at.uPixel) gl.uniform1f(at.uPixel, 2 * scene.lens[0] / canvas.width);
      if (at.uGlow) gl.uniform1f(at.uGlow, scene.glow);
      return at;
    };
    let shadowOf = "";

    return {
      gl,
      draw(scene) {
        if (gl.isContextLost()) return;
        const key = scene.turn.join();
        if (key !== shadowOf) {
          shadowOf = key;
          gl.disable(gl.BLEND);
          gl.bindVertexArray(vao);
          gl.enable(gl.DEPTH_TEST);
          gl.bindFramebuffer(gl.FRAMEBUFFER, depth);
          gl.viewport(0, 0, DEPTH, DEPTH);
          gl.clear(gl.DEPTH_BUFFER_BIT);
          use("depth", scene);
          gl.drawElements(gl.TRIANGLES, data.triangles.length, gl.UNSIGNED_SHORT, 0);
          /* A coarse silhouette of the same view, blurred twice, becomes the shadow on the wall. */
          gl.disable(gl.DEPTH_TEST);
          gl.viewport(0, 0, SOFT, SOFT);
          gl.bindFramebuffer(gl.FRAMEBUFFER, soft[0]);
          gl.clearColor(0, 0, 0, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.drawElements(gl.TRIANGLES, data.triangles.length, gl.UNSIGNED_SHORT, 0);
          gl.bindVertexArray(empty);
          const at = use("blur", scene);
          for (const [unit, buffer, x, y] of [[1, 1, 1, 0], [2, 0, 0, 1]]) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, soft[buffer]);
            gl.uniform1i(at.uMap, unit);
            gl.uniform2f(at.uStep, x / SOFT, y / SOFT);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
          }
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.bindVertexArray(empty);
        use("wall", scene);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.enable(gl.DEPTH_TEST);
        gl.bindVertexArray(vao);
        use("body", scene);
        gl.drawElements(gl.TRIANGLES, data.triangles.length, gl.UNSIGNED_SHORT, 0);
        gl.bindVertexArray(empty);
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        use("mark", scene);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        const at = use("wire", scene);
        gl.uniform2f(at.uSize, canvas.width, canvas.height);
        gl.uniform4fv(at.uWave, scene.waves);
        for (const pass of scene.ringing ? [1, 0] : [0]) {
          gl.uniform1i(at.uPass, pass);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 130, 6);
        }
        gl.uniform4fv(use("dot", scene).uDots, scene.dots);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 6);
        gl.depthMask(true);
      }
    };
  }

  /* ---------- chord diagram and tab, as SVG text ---------- */
  const DX = i => 12 + i * 15.2, DY = n => 20 + n * 21;
  const diagram = () => {
    let s = '<svg class="box" viewBox="0 0 100 108" focusable="false">';
    for (let n = 1; n <= 4; n++) s += `<path class="fret" d="M${DX(0)} ${DY(n)}H${DX(5)}"/>`;
    for (let i = 0; i < 6; i++) s += `<path class="str" d="M${DX(i)} ${DY(0)}V${DY(4)}"/>`;
    s += `<path class="nut" d="M${DX(0) - 1.4} ${DY(0)}H${DX(5) + 1.4}"/>`;
    for (let i = 0; i < 6; i++) s += `<path class="mute" d="M${DX(i) - 3.6} 5.4l7.2 7.2m0-7.2l-7.2 7.2"/><circle class="open" cx="${DX(i)}" cy="9" r="3.7"/>`;
    for (let i = 0; i < 6; i++) s += `<g class="tip"><circle r="6.9" cx="${DX(i)}" cy="0"/><text x="${DX(i)}" y="3.5"></text></g>`;
    return s + "</svg>";
  };
  const TX = i => 27 + i * 24.5, TY = i => 8 + (5 - i) * 13;      /* tab puts the low string at the bottom */
  function tab(chord) {
    let s = "";
    for (let i = 0; i < 6; i++) {
      let x = 0, d = "";
      chord.pick.forEach((on, n) => {if (on === i) {d += `M${x} ${TY(i)}H${TX(n) - 6.5}`; x = TX(n) + 6.5;}});
      s += `<path class="line" d="${d}M${x} ${TY(i)}H222"/>`;
    }
    s += `<path class="line end" d="M0 ${TY(5)}V${TY(0)}M218 ${TY(5)}V${TY(0)}"/><path class="line bar" d="M222 ${TY(5)}V${TY(0)}"/>`;
    s += `<circle class="rep" cx="212.6" cy="${TY(3) + 6.5}" r="1.7"/><circle class="rep" cx="212.6" cy="${TY(2) + 6.5}" r="1.7"/>`;
    chord.pick.forEach((on, n) => {s += `<text class="note" x="${TX(n)}" y="${TY(on) + 4.4}">${chord.frets[on]}</text>`;});
    return s + `<path class="head" d="M0 ${TY(5) - 6}V${TY(0) + 6}"/>`;
  }

  CRUISE.preview("hank", (art, ctx) => {
    art.innerHTML = `<img class="poster" src="${ctx.asset("hank.jpg")}" alt=""><canvas class="view"></canvas>
      <img class="logo" src="${ctx.asset("hank.svg")}" alt="">
      <span class="card"><span class="set">${CHORDS.map(c => `<b>${c.name}</b>`).join("")}</span>
      <svg class="tab" viewBox="-1 0 225 82" focusable="false"></svg>${diagram()}</span>`;
    const $ = sel => art.querySelector(sel), all = sel => [...art.querySelectorAll(sel)];
    const canvas = $(".view"), setEls = all(".set b"), tabEl = $(".tab");
    const strEls = all(".str"), muteEls = all(".mute"), openEls = all(".open"), tipEls = all(".tip");

    let view = null, data = null, dead = false, index = 0, mode = "tile";
    let halt = null, last = 0, quiet = 0;         /* running loop, its last time, timer for the still ring */
    let sharp = 2, slow = 0, frames = 0;          /* render scale while moving, slow frame count */
    let bar = null, glow = 0;
    let seen = null;                              /* last pointer position, for string crossings */
    /* angle offsets from REST: value, velocity, target */
    const tilt = {x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0};
    const strings = OPEN.map((midi, i) => ({midi, from: -1e9, amp: 0, hit: -1e9, dotX: tipX(1), dotA: 0, lit: false, rate: 8.4 + i * 1.15}));
    const waves = new Float32Array(24), dots = new Float32Array(24);
    const chord = () => CHORDS[index];

    /* ---------- geometry ---------- */
    const turn = new Float32Array(9);
    function aim() {
      const a = REST[0] - tilt.y * .46, b = REST[1] + tilt.x * .44, c = REST[2] + tilt.x * .07 - tilt.y * .035;
      const [sa, ca, sb, cb, sc, cc] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)];
      /* columns of Rz * Ry * Rx, matching v02's order and signs */
      turn.set([cc * cb, sc * cb, sb, -cc * sb * sa - sc * ca, cc * ca - sc * sb * sa, cb * sa, sc * sa - cc * sb * ca, -cc * sa - sc * sb * ca, cb * ca]);
    }
    const lens = () => VIEW[mode];
    function project(p) {
      const q = p.map((v, i) => v - PIVOT[i]), v = [0, 1, 2].map(r => turn[r] * q[0] + turn[3 + r] * q[1] + turn[6 + r] * q[2]);
      const [half, far, sx, sy] = lens(), w = 1 - v[2] / far;
      return [v[0] / half / w + sx, -(v[1] * 1.27 / half / w + sy)];
    }
    /* Where a string runs on screen, in the same -1..1 space as pose(). */
    const POSTER = [[[-.620, .308], [.548, -.336]], [[-.556, .399], [.595, -.290]]];      /* measured on hank.jpg: low and high string */
    function line(i) {
      if (view) return [project(data.strings[i][0]), project(data.strings[i][1])];
      return [0, 1].map(e => [0, 1].map(k => POSTER[0][e][k] + (POSTER[1][e][k] - POSTER[0][e][k]) * i / 5));
    }

    /* ---------- drawing ---------- */
    function fit(scale) {
      const w = Math.max(1, Math.round(canvas.clientWidth * scale)), h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {canvas.width = w; canvas.height = h;}
    }
    function draw(now, moving) {
      if (!view || !canvas.clientWidth) return;
      fit(moving ? sharp : 2);
      aim();
      let ringing = false;
      const px = canvas.clientWidth / 2 / lens()[0];
      strings.forEach((s, i) => {
        const age = now - s.from, live = age >= 0 && age < RING;
        const fade = live ? Math.exp(-age / 560) * (1 - age / RING) * Math.min(1, age / 14 + .3) : 0;
        if (live) ringing = true;
        const fret = Math.max(0, chord().frets[i]);
        waves.set([s.amp * fade * Math.max(4.6, 2.6 / px), age / 1000 * s.rate * 6.2832, 0, fretX(fret) / SCALE], i * 4);
        const [a, b] = data.strings[i], t = s.dotX / SCALE;
        dots.set([s.dotX, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + .8, s.dotA], i * 4);
      });
      view.draw({turn, lens: lens(), waves, dots, ringing, glow});
    }
    const still = () => draw(performance.now(), false);

    /* ---------- the one clock ---------- */
    function run() {
      if (halt) return;
      last = 0; slow = 0; frames = 0;
      halt = ctx.loop(frame);
      if (!halt) settle();
    }
    function frame(now) {
      const dt = last ? Math.min(120, now - last) : 16;
      if (last && now - last > 40) slow++;
      last = now; frames++;
      if (slow >= 3 && sharp > .8) {sharp = Math.max(.75, sharp * .66); slow = 0;}
      let busy = false;
      /* a slightly underdamped spring: the body has weight, overshoots a little, then sits */
      for (let left = dt / 1000; left > 0; left -= .008) {
        const h = Math.min(.008, left);
        tilt.vx += ((tilt.tx - tilt.x) * 62 - tilt.vx * 11.5) * h; tilt.x += tilt.vx * h;
        tilt.vy += ((tilt.ty - tilt.y) * 62 - tilt.vy * 11.5) * h; tilt.y += tilt.vy * h;
      }
      if (Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) + (Math.abs(tilt.vx) + Math.abs(tilt.vy)) * .1 < .004) {
        tilt.x = tilt.tx; tilt.y = tilt.ty; tilt.vx = tilt.vy = 0;
      } else busy = true;
      glow *= Math.exp(-dt / 260);
      if (glow < .01) glow = 0; else busy = true;
      strings.forEach((s, i) => {
        const fret = chord().frets[i], ease = 1 - Math.exp(-dt / 55), wantA = fret > 0 ? 1 : 0;
        if (fret > 0) s.dotX += (tipX(fret) - s.dotX) * (s.dotA < .05 ? 1 : ease);
        s.dotA += (wantA - s.dotA) * ease;
        if (Math.abs(wantA - s.dotA) > .01 || (fret > 0 && Math.abs(tipX(fret) - s.dotX) > .2)) busy = true;
        else {s.dotA = wantA; if (fret > 0) s.dotX = tipX(fret);}
        const age = now - s.from;
        if (age < RING) busy = true;
        light(i, age >= 0 && age < RING * .5);
      });
      if (bar) {busy = true; follow(now);}
      if (busy) {draw(now, true); return;}
      halt = null;
      still();
      return false;
    }
    function light(i, on) {
      if (strings[i].lit === on) return;
      strings[i].lit = on;
      strEls[i].classList.toggle("on", on);
      tipEls[i].classList.toggle("on", on);
    }
    /* Jump to the resting picture: reduced motion, hidden tab, or a stopped clock. */
    function settle() {
      tilt.x = tilt.tx; tilt.y = tilt.ty; tilt.vx = tilt.vy = glow = 0;
      strings.forEach((s, i) => {
        const fret = chord().frets[i];
        s.from = -1e9; s.dotA = fret > 0 ? 1 : 0;
        if (fret > 0) s.dotX = tipX(fret);
      });
      still();
    }

    /* ---------- playing ---------- */
    function pluck(i, force, delay = 0) {
      const fret = chord().frets[i], s = strings[i], now = performance.now() + delay;
      if (fret < 0) return false;
      s.from = now; s.hit = now; s.amp = clamp(force, .3, 1.15);
      ctx.sfx("pluck", {midi: s.midi + fret, gain: clamp(force, .3, 1), delay: delay / 1000, string: i});
      return true;
    }
    function strum(force) {
      let n = 0;
      for (let i = 0; i < 6; i++) if (pluck(i, force, n * STRUM_GAP)) n++;
      glow = Math.max(glow, force * .8);
      tilt.vy += force * 1.1;
      run();
      if (halt) return;
      /* No clock: hold the sounding strings lit for a moment, then let go. */
      strings.forEach((s, i) => light(i, chord().frets[i] >= 0));
      clearTimeout(quiet);
      quiet = setTimeout(() => strings.forEach((s, i) => light(i, false)), 900);
    }
    /* Pluck every string the pointer crossed since the last frame, spread over that frame. */
    function cross(x, y) {
      const was = seen;
      seen = {x, y, time: performance.now()};
      if (!was || seen.time - was.time > 400) return;
      const gap = Math.min(70, seen.time - was.time), reach = Math.hypot(x - was.x, y - was.y);
      for (let i = 0; i < 6; i++) {
        const [a, b] = line(i), dx = b[0] - a[0], dy = b[1] - a[1];
        const side = (px, py) => dx * (py - a[1]) - dy * (px - a[0]);
        const s0 = side(was.x, was.y), s1 = side(x, y);
        if (s0 === s1 || s0 * s1 > 0) continue;
        const t = s0 / (s0 - s1), hx = was.x + (x - was.x) * t, hy = was.y + (y - was.y) * t;
        const u = ((hx - a[0]) * dx + (hy - a[1]) * dy) / (dx * dx + dy * dy);
        if (u < -.02 || u > 1.02 || seen.time - strings[i].hit < 45) continue;
        pluck(i, .5 + Math.min(.5, reach / gap * 28), t * gap);
      }
    }

    /* ---------- the bar: one picked bar of the chord, looped a few times, with the tab following ---------- */
    function follow(now) {
      const beat = (now - bar.start) / NOTE, total = 8 * PASSES;
      while (bar.next < total && bar.next * NOTE - 30 <= now - bar.start) {
        const n = bar.next++ % 8;
        pluck(chord().pick[n], n ? .62 : .85, Math.max(0, bar.start + (bar.next - 1) * NOTE - now));
      }
      if (beat >= total) {endBar(); return;}
      const at = Math.max(0, beat) % 8;
      tabEl.querySelector(".head").setAttribute("transform", `translate(${(TX(at)).toFixed(2)} 0)`);
      tabEl.querySelectorAll(".note").forEach((note, n) => note.classList.toggle("on", n === Math.floor(at)));
    }
    function endBar() {
      if (!bar) return;
      bar = null;
      art.classList.remove("is-looping");
      tabEl.querySelectorAll(".note.on").forEach(note => note.classList.remove("on"));
      ctx.update();
    }
    function loopBar() {
      if (bar) {endBar(); return "Stopped";}
      if (ctx.reduced()) {
        chord().pick.forEach((s, n) => ctx.sfx("pluck", {midi: OPEN[s] + chord().frets[s], gain: .65, delay: n * NOTE / 1000, string: s}));
        return "Bar of " + chord().spoken;
      }
      bar = {start: performance.now() + 60, next: 0};
      run();
      if (!halt) {bar = null; return "";}
      art.classList.add("is-looping");
      ctx.update();
      return "Looping a bar of " + chord().spoken;
    }

    /* ---------- chord card ---------- */
    function show() {
      const c = chord();
      setEls.forEach((el, i) => el.classList.toggle("on", i === index));
      c.frets.forEach((fret, i) => {
        muteEls[i].classList.toggle("off", fret >= 0);
        openEls[i].classList.toggle("off", fret !== 0);
        strEls[i].classList.toggle("dead", fret < 0);
        tipEls[i].classList.toggle("off", fret <= 0);
        if (fret > 0) {
          tipEls[i].style.transform = `translateY(${DY(fret) - 10.5}px)`;
          tipEls[i].lastChild.textContent = c.fingers[i];
        }
      });
      tabEl.innerHTML = tab(c);
      ctx.update();
    }

    function change(next) {
      index = next;
      show();
      if (!bar) strum(.72);
      return "Chord " + chord().spoken;
    }
    /* The chord names in the stage can be tapped: is this press on one of them? */
    function hit(el, x, y) {
      const a = art.getBoundingClientRect(), r = el.getBoundingClientRect(), pad = a.width * .012;
      const px = a.left + (x + 1) / 2 * a.width, py = a.top + (y + 1) / 2 * a.height;
      return mode === "stage" && px > r.left - pad && px < r.right + pad && py > r.top - pad * 2 && py < r.bottom + pad * 2;
    }

    /* ---------- WebGL, after first paint ---------- */
    async function start() {
      if (dead) return;
      try {
        data = await mesh(ctx);
        if (dead) return;
        const made = await renderer(canvas, data);
        if (dead || !made) {made?.gl.getExtension("WEBGL_lose_context")?.loseContext(); return;}
        view = made;
        settle();
        art.classList.add("ready");
      } catch (error) {
        view = null;
        console.info("Hank: showing the poster.", error.message);
      }
    }
    const lost = event => {event.preventDefault(); view = null; art.classList.remove("ready");};
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", start);
    const sized = new ResizeObserver(() => {if (!halt) still();});
    sized.observe(canvas);
    show();
    /* The runtime holds the next preview back until the shaders are built, so they never compete for the GPU. */
    const loaded = new Promise(resolve => requestAnimationFrame(() => setTimeout(() => start().then(resolve), 0)));

    const controller = {
      loaded,
      hint: "Sweep across the strings to pluck them · click to strum · ← → change chord",
      hintTouch: "Drag across the strings to pluck them · tap to strum",
      status: () => "Chord " + chord().name,
      pose(x, y) {
        tilt.tx = x; tilt.ty = y;
        cross(x, y);
        run();
      },
      rest() {
        seen = null;
        tilt.tx = tilt.ty = 0;
        run();
      },
      step: dir => change((index + dir + CHORDS.length) % CHORDS.length),
      press(x = 0, y = 0) {
        const at = setEls.findIndex(el => hit(el, x, y));
        if (at >= 0) return change(at);
        if (bar) endBar();
        strum(1);
        return "Strummed " + chord().spoken;
      },
      /* 6 is the low string and 1 the high one, as guitarists count them. */
      key(event) {
        if (mode !== "stage" || !/^[1-6]$/.test(event.key)) return false;
        if (!event.repeat && pluck(6 - event.key, .9)) {
          run();
          if (!halt) light(6 - event.key, true);
        }
        return true;
      },
      mode(next) {mode = next; art.classList.toggle("is-stage", next === "stage"); if (!halt) still();},
      stop() {
        halt = null;
        endBar();
        strings.forEach((s, i) => light(i, false));
        settle();
      },
      destroy() {
        dead = true;
        clearTimeout(quiet);
        sized.disconnect();
        canvas.removeEventListener("webglcontextlost", lost);
        canvas.removeEventListener("webglcontextrestored", start);
        view?.gl.getExtension("WEBGL_lose_context")?.loseContext();
        view = null;
      }
    };
    Object.defineProperty(controller, "actions", {enumerable: true, get: () => [
      {id: "strum", label: "Strum", ariaLabel: "Strum " + chord().spoken, onClick: () => controller.press()},
      {id: "next", label: "Next chord", onClick: () => controller.step(1)},
      {id: "loop", label: bar ? "Stop the bar" : "Loop a bar", onClick: loopBar}
    ]});
    return controller;
  });
})();
