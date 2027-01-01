// SceneRelay-integrated native WebGL2 renderer for the licensed React Bits LaserFlow shader.
// The vendored shader and palette are exact upstream declarations; this lifecycle is original.
import {VERTEX,FRAGMENT,buildTints} from './vendor/react-bits-laserflow/shader.js';
export function mountOfficialLaser(field,surface) {
 if(!field||!surface)return;
 const canvas=document.createElement('canvas');canvas.className='scene-official-laser';
 canvas.setAttribute('aria-hidden','true');field.append(canvas);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let gl,program,vao,buffer,texture,uniforms,raf=0,visible=false,failed=false,ready=false,last=0,time=0,frames=0,needsDraw=true,slow=0,quality=1;
 const fallback=(reason)=>{failed=true;field.dataset.laserRenderer='css-fallback';field.dataset.laserReason=reason;canvas.hidden=true;if(raf)cancelAnimationFrame(raf);raf=0;};
 function compile(type,source){const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);return null;}return shader;}
 function init(){
  if(ready)return true;
  try {
   gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:false});
   if(!gl){fallback('WebGL2 unavailable');return false;}
   const vs=compile(gl.VERTEX_SHADER,VERTEX),fs=compile(gl.FRAGMENT_SHADER,FRAGMENT);
   if(!vs||!fs){fallback('shader compilation failed');return false;}
   program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS)){fallback('shader linking failed');return false;}
   vao=gl.createVertexArray();buffer=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
   const pos=gl.getAttribLocation(program,'aPosition');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
   uniforms={};for(const name of ['uResolution','uDpr','uScale','uTime','uBeamX','uSurface','uRadius','uIntro','uPour','uRun','uLens','uReveal','uRevealMap','uRevealInfo','uAtmosphere','uAmount','uShape','uExtra','uTheme','uTint'])uniforms[name]=gl.getUniformLocation(program,name==='uTint'?'uTint[0]':name);
   texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   ready=true;return true;
  }catch{fallback('renderer initialization failed');return false;}
 }
 const colors=buildTints([1,90/255,31/255]),f1=(k,a)=>gl.uniform1f(uniforms[k],a),f2=(k,a,b)=>gl.uniform2f(uniforms[k],a,b),f3=(k,a,b,c)=>gl.uniform3f(uniforms[k],a,b,c),f4=(k,a,b,c,d)=>gl.uniform4f(uniforms[k],a,b,c,d);
 function render(){
  if(failed||!init())return;
  const box=field.getBoundingClientRect(),rect=surface.getBoundingClientRect();
  const w=Math.max(1,box.width),h=Math.max(1,box.height);
  // Bound raster size and pixel cost even on high-DPI devices. The user's globe
  // is a separate renderer, so this one deliberately targets a maximum of 24 fps.
  const ratio=Math.min(1,900/w,Math.sqrt(180000/(w*h)))*quality;
  const pw=Math.max(1,Math.round(w*ratio)),ph=Math.max(1,Math.round(h*ratio));
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
  const left=rect.left-box.left,top=rect.top-box.top,right=rect.right-box.left,bottom=rect.bottom-box.top;
  const radius=Math.min(parseFloat(getComputedStyle(surface).borderTopLeftRadius)||0,rect.width/2,rect.height/2);
  const beamX=Math.max(left+radius+6,Math.min(right-radius-6,w*.6));
  const scale=Math.max(.35,Math.min(1,w/850));
  try{
   gl.viewport(0,0,pw,ph);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);
   f2('uResolution',w,h);f1('uDpr',pw/w);f1('uScale',scale);f1('uTime',time);f1('uBeamX',beamX);
   f4('uSurface',left,top,right,bottom);f1('uRadius',radius);f3('uIntro',top+.3*h,1,0);
   f4('uPour',1000,1000,1,1);f2('uRun',100000,0);f4('uLens',0,0,95*scale,0);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(uniforms.uReveal,0);
   f4('uRevealMap',1,1,0,0);f2('uRevealInfo',220,0);f1('uAtmosphere',1);
   // Exact public Ember preset parameters: intensity, fog, dust, streaks; width,
   // flare, spread, spill; pulse, dots, seed-derived coordinates, dark theme.
   f4('uAmount',1.8,.5,1.6,1.5);f4('uShape',1.5,1.5,1.5,1);f4('uExtra',1.5,1,34.34+3*7.31,11.58+3*3.17);
   f1('uTheme',0);gl.uniform3fv(uniforms.uTint,colors);
   gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);
   if(frames===0&&gl.getError()!==gl.NO_ERROR){fallback('initial WebGL draw failed');return;}
   frames++;canvas.dataset.frames=String(frames);canvas.dataset.time=time.toFixed(3);canvas.dataset.renderSize=pw+'x'+ph;
   field.dataset.laserRenderer='webgl2';field.dataset.laserReason='official vertex and fragment shader';canvas.hidden=false;
   needsDraw=false;
  }catch{fallback('render failed');}
 }
 function tick(now){
  raf=0;
  if(!visible||document.hidden||failed){last=0;return;}
  if(needsDraw||!last||(!reduce.matches&&now-last>=1000/24)){
   if(!reduce.matches&&last)time+=Math.min(.1,(now-last)/1000)*1.5;
   last=now;
   const start=performance.now();render();
   if(performance.now()-start>90)slow++;else slow=Math.max(0,slow-1);
   if(slow>=3){quality=Math.max(.55,quality*.75);slow=0;needsDraw=true}
  }
  if(!failed&&!reduce.matches)raf=requestAnimationFrame(tick);
 }
 function wake(){if(!raf&&visible&&!document.hidden&&!failed){last=0;needsDraw=true;raf=requestAnimationFrame(tick);}}
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback('WebGL context lost');});
 if(typeof IntersectionObserver==='function')new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);visible?wake():stop();},{threshold:0}).observe(field);else{visible=true;wake();}
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{needsDraw=true;wake();}).observe(field);
 document.addEventListener('visibilitychange',()=>document.hidden?stop():wake());
 reduce.addEventListener('change',()=>{stop();needsDraw=true;wake();});
 window.addEventListener('pagehide',stop);
 window.addEventListener('pageshow',wake);
}
