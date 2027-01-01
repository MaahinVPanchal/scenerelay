// SceneRelay decorative archive globe — NASA SVS #30763 Blue Marble 2015.
// Original projection and lighting; not live satellite imagery or scientific color analysis.
export function mountDecorativeSphere(parent) {
 let canvas=document.createElement("canvas");canvas.className="decorative-sphere";canvas.id="decorative-sphere";canvas.setAttribute("aria-hidden","true");canvas.setAttribute("role","presentation");canvas.tabIndex=-1;parent.prepend(canvas);
 const credit=document.createElement("p");credit.className="globe-credit";credit.textContent="Decorative globe · NASA Blue Marble (2015), not live imagery";credit.setAttribute("aria-hidden","true");parent.append(credit);
 queueMicrotask(()=>{const sources=document.getElementById("sources");if(!sources)return;const note=document.createElement("p"),link=document.createElement("a");link.textContent="NASA SVS Blue Marble 2015 — decorative Earth texture";link.href="https://science.nasa.gov/svs/blue-marble-2015/";link.target="_blank";link.rel="noopener noreferrer";note.append(link,document.createTextNode(" · Suomi NPP/VIIRS, credit Amy Moran and Jesse Allen. Archived visualization, not live imagery or a catalogue observation result."));sources.append(note)});
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");let renderer=null,visible=true,playing=false,id=0,angle=.30,last=0,frames=0;
 const image=new Image();image.decoding="async";
 const vertex=`attribute vec2 a_position; varying vec2 v_uv; void main(){ v_uv=a_position*.5+.5; gl_Position=vec4(a_position,0.,1.); }`;
 const fragment=`precision highp float; varying vec2 v_uv; uniform sampler2D u_map; uniform float u_angle; uniform float u_size;
 const float PI=3.141592653589793;
 void main(){
  vec2 p=(v_uv-.5)/.385; float d=length(p);
  if(d>1.){float a=pow(max(0.,1.-(d-1.)/.22),2.6)*.40;gl_FragColor=vec4(.037,.105,.19,a);return;}
  float z=sqrt(max(0.,1.-d*d));float tilt=.17;
  float lat=asin(clamp(p.y*cos(tilt)+z*sin(tilt),-1.,1.));
  float lon=atan(p.x,z*cos(tilt)-p.y*sin(tilt));
  vec2 coord=vec2(fract(.5+(lon+u_angle)/(2.*PI)),clamp(.5-lat/PI,.065,.9999));
  vec3 color=texture2D(u_map,coord).rgb;
  if(color.b>color.r*1.10&&color.r<.42){color.b=color.b*1.22+.027;color.r*=.92;color.g*=1.025;}
  float diffuse=max(0.,dot(vec3(p,z),normalize(vec3(-.53,.35,.82))));float light=.25+.75*pow(diffuse,.76);
  float rim=pow(1.-z,2.9);color=color*light+rim*vec3(.038,.10,.28);
  float edge=smoothstep(0.,1.,(1.-d)*u_size*.385);
  gl_FragColor=vec4(clamp(color,0.,1.),edge);
 }`;
 function drawingSize(cap,scale){const width=canvas.getBoundingClientRect().width||280;return Math.max(96,Math.min(cap,Math.round(width*scale)))}
 function gpu(img){
  const gl=canvas.getContext("webgl",{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true,powerPreference:"low-power"});if(!gl)return null;
  const shader=(type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error("Globe shader unavailable");return sh};
  const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error("Globe program unavailable");gl.useProgram(prog);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  const pos=gl.getAttribLocation(prog,"a_position");gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
  const max=gl.getParameter(gl.MAX_TEXTURE_SIZE);let source=img;
  if(img.naturalWidth>max||img.naturalHeight>max){source=document.createElement("canvas");const width=Math.min(max,2048);source.width=width;source.height=width/2;source.getContext("2d").drawImage(img,0,0,source.width,source.height)}
  const sw=source.naturalWidth||source.width,sh=source.naturalHeight||source.height;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  if((sw&(sw-1))===0&&(sh&(sh-1))===0){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(prog,"u_map"),0);const ua=gl.getUniformLocation(prog,"u_angle"),us=gl.getUniformLocation(prog,"u_size");
  const resize=()=>{const n=drawingSize(720,Math.min(2,Math.max(1.5,devicePixelRatio||1)));if(canvas.width!==n||canvas.height!==n){canvas.width=n;canvas.height=n}gl.viewport(0,0,n,n);gl.useProgram(prog);gl.uniform1f(us,n)};
  resize();canvas.dataset.sampleSize=sw+"x"+sh;return {name:"webgl-low-power",fps:30,resize,draw(a){gl.useProgram(prog);gl.uniform1f(ua,a);gl.drawArrays(gl.TRIANGLES,0,6)}}
 }
 function cpu(img){
  let ctx=canvas.getContext("2d",{alpha:true});if(!ctx)return null;
  const tex=document.createElement("canvas");tex.width=Math.min(2048,img.naturalWidth);tex.height=Math.round(tex.width*img.naturalHeight/img.naturalWidth);const tc=tex.getContext("2d",{willReadFrequently:true});tc.drawImage(img,0,0,tex.width,tex.height);const data=tc.getImageData(0,0,tex.width,tex.height).data,w=tex.width,h=tex.height;
  canvas.dataset.sampleSize=w+"x"+h;let map=null;
  function resize(){
   const N=drawingSize(330,Math.min(1.35,Math.max(1,devicePixelRatio||1)));if(map&&canvas.width===N)return;canvas.width=N;canvas.height=N;const c=N/2,r=N*.385,ct=Math.cos(.17),st=Math.sin(.17),frame=ctx.createImageData(N,N),pix=frame.data,idx=[],ux=[],vy=[],sh=[],rim=[];
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=4*(y*N+x),nx=(x+.5-c)/r,ny=(c-y-.5)/r,d=Math.hypot(nx,ny);
    if(d>1){const a=Math.pow(Math.max(0,1-(d-1)/.22),2.6);pix[i]=9;pix[i+1]=27;pix[i+2]=48;pix[i+3]=Math.round(102*a);continue}
    const z=Math.sqrt(Math.max(0,1-d*d)),lat=Math.asin(Math.max(-1,Math.min(1,ny*ct+z*st))),lon=Math.atan2(nx,z*ct-ny*st);
    idx.push(i);ux.push(.5+lon/(2*Math.PI));vy.push(.5-lat/Math.PI);sh.push(.25+.75*Math.pow(Math.max(0,-nx*.53+ny*.35+z*.82),.76));rim.push(Math.pow(1-z,2.9));pix[i+3]=Math.min(255,Math.round((1-d)*r*255))}
   map={frame,pix,idx:new Int32Array(idx),u:new Float32Array(ux),v:new Float32Array(vy),sh:new Float32Array(sh),rim:new Float32Array(rim)}
  }
  resize();return {name:"canvas-bounded",fps:16,resize,draw(a){const {frame,pix,idx,u,v,sh,rim}=map,shift=a*w/(2*Math.PI);for(let k=0;k<idx.length;k++){const i=idx[k],xx=u[k]*w+shift,t=((xx%w)+w)%w,x0=t|0,x1=(x0+1)%w,f=t-x0,y=Math.max(Math.floor(h*.065),Math.min(h-1,(v[k]*h)|0)),p0=4*(y*w+x0),p1=4*(y*w+x1);let r=data[p0]*(1-f)+data[p1]*f,g=data[p0+1]*(1-f)+data[p1+1]*f,b=data[p0+2]*(1-f)+data[p1+2]*f;if(b>r*1.10&&r<107){b=b*1.22+7;r*=.92;g*=1.025}pix[i]=Math.min(255,r*sh[k]+10*rim[k]);pix[i+1]=Math.min(255,g*sh[k]+25*rim[k]);pix[i+2]=Math.min(255,b*sh[k]+71*rim[k])}ctx.putImageData(frame,0,0)}}
 }
 function draw(){if(!renderer)return;const t=performance.now();renderer.draw(angle);canvas.dataset.lastDrawMs=(performance.now()-t).toFixed(2);canvas.dataset.frame=String(++frames);canvas.dataset.motion=reduced.matches?"reduced":playing?"active":"paused";canvas.dataset.renderSize=canvas.width+"x"+canvas.height;}
 function tick(t){if(!playing)return;const step=1000/renderer.fps;if(!last||t-last>=step-2){if(last)angle=(angle+Math.min(t-last,125)*.00031)%(Math.PI*2);last=t;draw()}id=requestAnimationFrame(tick)}
 function sync(){const want=!!renderer&&visible&&!document.hidden&&!reduced.matches;if(want&&!playing){playing=true;last=0;draw();id=requestAnimationFrame(tick)}else if(!want&&playing){playing=false;cancelAnimationFrame(id);draw()}else if(!want&&renderer){canvas.dataset.motion=reduced.matches?"reduced":"paused"}}
 function observe(){new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);sync()},{threshold:.02}).observe(canvas);new ResizeObserver(()=>{if(renderer){renderer.resize();draw()}}).observe(canvas)}
 document.addEventListener("visibilitychange",sync,{passive:true});reduced.addEventListener("change",()=>{sync();draw()});
 image.onload=()=>{try{renderer=gpu(image)}catch{const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement}if(!renderer)renderer=cpu(image);if(!renderer){canvas.dataset.motion="unavailable";return}canvas.dataset.renderer=renderer.name;canvas.dataset.targetFps=String(renderer.fps);canvas.dataset.texture="NASA-SVS-30763";canvas.dataset.textureSize=image.naturalWidth+"x"+image.naturalHeight;observe();draw();sync()};
 let fallback=false;image.onerror=()=>{if(!fallback){fallback=true;image.src=new URL("./nasa-blue-marble-2015.jpg",import.meta.url).href}else{canvas.dataset.motion="unavailable";credit.textContent="Decorative globe unavailable"}};
 image.src=new URL("./nasa-blue-marble-2015-4k.jpg",import.meta.url).href;return canvas
}
