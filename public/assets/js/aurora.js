/* BriefReady — animated page background below the hero: slow violet/cyan "silk" ribbons (domain-warped fbm in a
 * raw WebGL fragment shader, no library), a soft glow that follows the cursor, and a hue drift as you scroll.
 * Cheap by design: drawn at reduced resolution and stretched, ~30 fps, paused while the hero covers the screen,
 * while the tab is hidden, and adaptive (lower resolution if a device struggles). No WebGL -> CSS fallback. */
(function () {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas'); cv.id = 'aurora'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  const fallback = () => { cv.remove(); const f = document.createElement('div'); f.className = 'aurora-css'; f.setAttribute('aria-hidden', 'true'); f.innerHTML = '<i></i><i></i><i></i>'; document.body.prepend(f); };
  if (!gl) return fallback();
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision mediump float;
uniform vec2 uR;uniform float uT;uniform vec2 uM;uniform float uS;uniform float uE;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/uR;vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;float t=uT*.045;
  vec2 q=vec2(fbm(p*1.25+vec2(0.,t)),fbm(p*1.25+vec2(5.2,-t)));
  vec2 r=vec2(fbm(p*1.5+2.*q+vec2(1.7,9.2)+t*.6),fbm(p*1.5+2.*q+vec2(8.3,2.8)-t*.5));
  float f=fbm(p*1.15+2.3*r+vec2(0.,uS*1.4));
  float band=pow(1.-abs(sin(f*8.5+t*2.6+uS*3.)),9.);
  vec3 vio=vec3(.62,.46,.16),cya=vec3(1.,.89,.36),pk=vec3(.96,.93,.86);
  vec3 col=mix(vio,cya,smoothstep(.25,.85,r.x+uv.x*.35+sin(uS*2.)*.15));col=mix(col,pk,smoothstep(.65,.95,q.y)*.35);
  vec3 c=vec3(.058,.054,.046);
  c+=col*(f*f*.16);c+=col*band*(.05+.15*r.y)*uE;
  float d=length(p-uM);c+=mix(cya,vio,.4)*.085*exp(-d*d*5.);
  c*=1.-.42*length(uv-.5);
  gl_FragColor=vec4(c,1.);
}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let pr;
  try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link'); }
  catch (e) { console.warn('[aurora]', e); return fallback(); }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), uR = U('uR'), uT = U('uT'), uM = U('uM'), uS = U('uS'), uE = U('uE');
  let scale = (navigator.hardwareConcurrency || 8) <= 4 ? .3 : .42, W = 0, H = 0;
  function size() { const d = Math.min(devicePixelRatio || 1, 1.5); W = Math.max(2, Math.round(innerWidth * d * scale)); H = Math.max(2, Math.round(innerHeight * d * scale)); cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); gl.uniform2f(uR, W, H); }
  size(); addEventListener('resize', size);
  // state: cursor (damped), scroll position, an "energy" pulse when a section comes into view
  let mx = 0, my = 0, tmx = 0, tmy = 0, sc = 0, energy = 1, hidden = false;
  addEventListener('pointermove', e => { tmx = (e.clientX - innerWidth / 2) / innerHeight; tmy = -(e.clientY - innerHeight / 2) / innerHeight; }, { passive: true });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) energy = 1.6; }), { threshold: .35 });   // each new section brightens the ribbons for a moment
  document.querySelectorAll('main>section:not(.tour)').forEach(s => io.observe(s));
  const covered = () => { const hero = document.getElementById('home'); if (!hero) return false; const b = hero.getBoundingClientRect(); return b.top <= 0 && b.bottom >= innerHeight - 2; };
  let last = 0, t = 0, frames = 0, slow = 0, wasOff = true;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || document.body.classList.contains('reel-ad')) { last = now; return; }
    const off = covered(); if (off) { last = now; wasOff = true; return; }   // the hero fills the screen: nothing of the background is visible
    if (now - last < 32) return; const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (!RM) t += dt;
    const k = 1 - Math.exp(-dt * 3); mx += (tmx - mx) * k; my += (tmy - my) * k;
    sc += ((scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) - sc) * k;
    energy += (1 - energy) * (1 - Math.exp(-dt * 1.2));
    const t0 = performance.now();
    gl.uniform1f(uT, t + 40); gl.uniform2f(uM, mx, my); gl.uniform1f(uS, sc); gl.uniform1f(uE, energy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (wasOff) { wasOff = false; return; }
    // adaptive quality: if frames keep costing too much, draw at a lower resolution
    frames++; if (performance.now() - t0 > 14) slow++; if (frames >= 60) { if (slow > 20 && scale > .22) { scale *= .75; size(); } frames = slow = 0; }
  }
  requestAnimationFrame(frame);
})();
