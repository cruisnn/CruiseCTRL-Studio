// On-demand 3D view of the Hank mesh. Coordinates are millimetres.
async function mountGuitar(canvas) {
  const bytes=Uint8Array.from(atob(hankMesh.payload),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const buf=await new Response(stream).arrayBuffer();
  const count=new Uint32Array(buf,0,1)[0];
  const vertices=new Uint8Array(buf,4,count*12);
  const triangles=new Uint16Array(buf,4+count*12);
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"low-power"});
  if(!gl) return;
  const shader=(type,source)=>{
    const s=gl.createShader(type);
    gl.shaderSource(s,source);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 normal;
    layout(location=2) in float ambient;
    layout(location=3) in float material;
    uniform vec3 angles;
    uniform float aspect;
    out vec3 n,local;
    out float ao;
    flat out int surface;
    mat2 turn(float r){return mat2(cos(r),sin(r),-sin(r),cos(r));}
    vec3 rotate(vec3 p){
      p.yz=turn(angles.x)*p.yz;
      p.xz=turn(angles.y)*p.xz;
      p.xy=turn(angles.z)*p.xy;
      return p;
    }
    void main(){
      local=pos/32.;
      vec3 v=rotate(local-vec3(300.,0.,-13.));
      float w=1.-v.z/1900.;
      gl_Position=vec4(v.x/540.-.055*w,v.y*aspect/540.-.04*w,-v.z/900.,w);
      n=rotate(normal);
      ao=ambient;
      surface=int(material);
    }`));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec3 n,local;
    in float ao;
    flat in int surface;
    uniform vec3 paints[21];
    out vec4 frag;
    void main(){
      vec3 N=normalize(n);
      vec3 R=reflect(vec3(0.,0.,-1.),N);
      vec3 base=paints[surface];
      float key=max(0.,dot(N,normalize(vec3(-.4,.7,1.))));
      float light=.58+.45*key+.15*max(0.,dot(N,vec3(.7,-.3,.3)));
      float strip=smoothstep(.83,.99,dot(R,normalize(vec3(.2,.95,.32))));
      float rim=pow(1.-abs(N.z),3.);
      float shine=pow(max(0.,dot(R,normalize(vec3(-.3,.35,.9)))),16.);
      bool metal=surface==0||surface==3||surface==6||surface==8||surface>=17;
      if(surface==5 || surface==7){
        base*=.95+.05*sin(local.y*3.+sin(local.x*.035+local.y*.83)*2.);
      }
      if(metal)light=.45+.55*smoothstep(-.18,.15,R.y)+.37*sin(R.y*11.);
      vec3 col=base*light*(.42+.58*ao);
      col+=vec3(1.,.97,.93)*(.65*strip+.6*rim+.23*shine)*(surface==2||metal?1.:.23);
      frag=vec4(col,1.);
    }`));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const paints=Object.values(hankMesh.palette).flatMap(hex=>hex.match(/../g).map(v=>parseInt(v,16)/255));
  gl.uniform3fv(gl.getUniformLocation(program,"paints"),paints);
  const rotation=gl.getUniformLocation(program,"angles");
  const ratio=gl.getUniformLocation(program,"aspect");
  function upload(type,data) {
    gl.bindBuffer(type,gl.createBuffer());
    gl.bufferData(type,data,gl.STATIC_DRAW);
  }
  function attributes(data){
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    upload(gl.ARRAY_BUFFER,data);
    for(const [id,size,type,normalized,offset] of [[0,3,gl.SHORT,false,0],[1,3,gl.BYTE,true,6],[2,1,gl.UNSIGNED_BYTE,true,9],[3,1,gl.UNSIGNED_BYTE,false,10]]){
      gl.vertexAttribPointer(id,size,type,normalized,12,offset);
      gl.enableVertexAttribArray(id);
    }
    return vao;
  }
  const body=attributes(vertices);
  upload(gl.ELEMENT_ARRAY_BUFFER,triangles);
  const wire=new Uint8Array(6*2*12);
  const coords=new Int16Array(wire.buffer);
  hankMesh.strings.forEach(([a,b],i)=>[a,b].forEach((p,j)=>{
    const k=i*2+j;
    coords.set(p.map(v=>Math.round(v*32)),6*k);
    wire.set([127,255,20],k*12+8);
  }));
  const strings=attributes(wire);
  gl.enable(gl.DEPTH_TEST);
  let lastX=0,lastY=0;
  function render(x,y) {
    lastX=x;lastY=y;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(ratio,canvas.width/canvas.height);
    gl.uniform3f(rotation,-.22-y*.86,-.14+x*.69,.54+x*.14-y*.065);
    gl.bindVertexArray(body);
    gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0);
    gl.bindVertexArray(strings);
    gl.drawArrays(gl.LINES,0,12);
  }
  const fit=()=>{
    const factor=Math.min(2,devicePixelRatio*1.5);
    canvas.width=Math.round(canvas.clientWidth*factor);
    canvas.height=Math.round(canvas.clientHeight*factor);
    render(lastX,lastY);
  };
  new ResizeObserver(fit).observe(canvas);
  fit();
  canvas.renderPose=render;
  canvas.parentNode.classList.add("ready");
  canvas.addEventListener("webglcontextlost",event=>{
    event.preventDefault();
    canvas.parentNode.classList.remove("ready");
    delete canvas.renderPose;
  });
  canvas.addEventListener("webglcontextrestored",()=>mountGuitar(canvas),{once:true});
}
