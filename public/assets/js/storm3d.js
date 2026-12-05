/* BriefReady 3D — storm-cell shader backdrop (half-res RT, upscaled) + the Spec Crystal:
 * an octahedron inside charged energy rings, swirling debris, lightning that strikes it on events.
 * Camera: fly-in tour when the hero appears, then hand-rolled scroll keyframes per Act.
 * Entire module is optional: any failure leaves the page fully usable.               */
const note = m => { const n = document.getElementById('threeNote'); if (n) n.textContent = m; };
try {
  const THREE = await import('three').catch(() => null);
  if (!THREE) throw new Error('three unavailable');
  const cv = document.getElementById('gl');
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: true, powerPreference: 'high-performance' });
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches; const LITE = (navigator.hardwareConcurrency || 8) <= 4;
  R.setPixelRatio(Math.min(devicePixelRatio, 1.25)); R.setSize(innerWidth, innerHeight, false);
  const fx = { shock: 0, flash: 0 }; const mouse = new THREE.Vector2(.5, .5);

  // --- backdrop shader rendered to a low-res target ---
  const scale = LITE ? .34 : .5; let rt = new THREE.WebGLRenderTarget(innerWidth * scale, innerHeight * scale);
  const bgU = { uT: { value: 0 }, uM: { value: mouse }, uShock: { value: 0 }, uFlash: { value: 0 }, uAsp: { value: innerWidth / innerHeight }, uScroll: { value: 0 } };
  const bgMat = new THREE.ShaderMaterial({ uniforms: bgU, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision mediump float;varying vec2 v;uniform float uT,uShock,uFlash,uAsp,uScroll;uniform vec2 uM;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*n(p);p*=2.1;a*=.5;}return s;}
    void main(){vec2 p=(v-.5)*vec2(uAsp,1.);vec2 m=(uM-.5)*vec2(uAsp,1.);
      float r=length(p-m*.25);float a=atan(p.y,p.x)+.35/(r+.25)+uT*.05;
      vec2 q=vec2(cos(a),sin(a))*r*3.+vec2(uT*.03,uScroll*2.);
      float c=fbm(q+fbm(q*1.7+uT*.04));
      vec3 col=mix(vec3(.02,.01,.05),vec3(.32,.12,.62),smoothstep(.35,.85,c));
      col+=vec3(.05,.55,.75)*pow(smoothstep(.55,.95,c),3.)*.6;
      float w=sin(r*26.-uT*2.2-uShock*6.)*.5+.5; col+=vec3(.25,.85,1.)*pow(w,18.)*(.08+uShock*.5)*smoothstep(1.2,.1,r);
      float sy=fract(uT*.07);float scan=exp(-abs(v.y-(1.-sy))*90.);col+=vec3(.2,.9,1.)*scan*.25;
      col+=vec3(.75,.95,1.)*uFlash*(.35+c*.8);
      col*=1.-.55*length(v-.5);
      gl_FragColor=vec4(col,1.);}` });
  const bgScene = new THREE.Scene(); bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat)); const oCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const blit = new THREE.ShaderMaterial({ uniforms: { tex: { value: rt.texture } }, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D tex;void main(){gl_FragColor=texture2D(tex,v);}' });
  const blitScene = new THREE.Scene(); blitScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blit));

  // --- main scene ---
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .1, 200);
  scene.add(new THREE.AmbientLight(0x6a4cff, .6)); const key = new THREE.PointLight(0x22e5ff, 40, 30); key.position.set(4, 5, 6); scene.add(key); const rim = new THREE.PointLight(0x9b4dff, 50, 30); rim.position.set(-5, -2, -3); scene.add(rim);
  const crystal = new THREE.Group(); scene.add(crystal);
  const oct = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), new THREE.MeshStandardMaterial({ color: 0x1a0d3a, emissive: 0x3b1a8a, emissiveIntensity: .6, metalness: .3, roughness: .15, transparent: true, opacity: .88, flatShading: true }));
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1.62, 0)), new THREE.LineBasicMaterial({ color: 0x8ff4ff, transparent: true, opacity: .9 }));
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.45, 1), new THREE.MeshBasicMaterial({ color: 0xe6fdff, wireframe: true }));
  crystal.add(oct, wire, core);
  const rings = []; [[2.6, 0x22e5ff], [3.3, 0x9b4dff], [4.1, 0xc084ff]].forEach(([r, c], i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, .012 + i * .004, 6, 160), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = Math.PI / 2 + (i - 1) * .35; m.rotation.y = i * .5; crystal.add(m); rings.push(m); });
  // debris particles (swirling storm)
  const N = LITE ? 900 : 2200; const pg = new THREE.BufferGeometry(); const pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) { const r = 3 + Math.random() * 9, a = Math.random() * Math.PI * 2; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = (Math.random() - .5) * 6; pos[i * 3 + 2] = Math.sin(a) * r; seed[i] = Math.random(); }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const pU = { uT: { value: 0 }, uShock: { value: 0 } };
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: pU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float seed;uniform float uT,uShock;varying float vS;void main(){vec3 p=position;float r=length(p.xz);float a=atan(p.z,p.x)+uT*(.08+.25/r)+uShock*.4*seed;p.xz=vec2(cos(a),sin(a))*(r-uShock*seed*.8);p.y+=sin(uT*.6+seed*20.)*.3;vS=seed;vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=(1.5+seed*3.)*(18./-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying float vS;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(mix(vec3(.6,.3,1.),vec3(.2,.9,1.),vS),(1.-d*2.)*.8);}' }));
  scene.add(pts);
  // lightning strikes on the crystal
  const boltMat = new THREE.LineBasicMaterial({ color: 0xe6fdff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending }); let boltLine = null, boltLife = 0;
  function strike() { if (boltLine) scene.remove(boltLine); const ptsB = []; let p = new THREE.Vector3((Math.random() - .5) * 6, 12, (Math.random() - .5) * 4); const tgt = new THREE.Vector3(0, 1.6, 0); for (let i = 0; i <= 12; i++) { const f = i / 12; ptsB.push(new THREE.Vector3().lerpVectors(p, tgt, f).add(new THREE.Vector3((Math.random() - .5) * .9 * (1 - f), 0, (Math.random() - .5) * .9 * (1 - f)))); } boltLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ptsB), boltMat); scene.add(boltLine); boltLife = 1; }

  // --- camera: fly-in tour, then scroll keyframes per Act ---
  const KF = [[[5.5, 1.2, 9], [2.2, 0, 0]], [[-6, 3, 7], [0, 0, 0]], [[0, 7, 6], [0, 0, 0]], [[7, -1, 4], [0, .5, 0]], [[0, 1, 13], [0, 0, 0]]];
  let scrollF = 0, flyT = -1; const flyFrom = [[0, 14, 40], [0, 4, 0]];
  const camPos = new THREE.Vector3(...flyFrom[0]), camLook = new THREE.Vector3(...flyFrom[1]);
  const ss = f => f * f * (3 - 2 * f), lerp3 = (a, b, f) => a.map((x, i) => x + (b[i] - x) * f);
  function target() { const n = KF.length - 1, x = scrollF * n, i = Math.min(n - 1, Math.floor(x)), f = ss(x - i); return [lerp3(KF[i][0], KF[i + 1][0], f), lerp3(KF[i][1], KF[i + 1][1], f)]; }

  addEventListener('pointermove', e => { mouse.set(e.clientX / innerWidth, 1 - e.clientY / innerHeight); }, { passive: true });
  addEventListener('resize', () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); bgU.uAsp.value = cam.aspect; rt.setSize(innerWidth * scale, innerHeight * scale); });
  // pre-warm while the ad covers the screen
  R.compile(scene, cam); R.compile(bgScene, oCam);
  let last = performance.now(), T = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || document.body.classList.contains('reel-ad')) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now; T += RM ? 0 : dt;
    fx.shock = Math.max(0, fx.shock - dt * 1.1); fx.flash = Math.max(0, fx.flash - dt * 3);
    bgU.uT.value = T; bgU.uShock.value = fx.shock; bgU.uFlash.value = fx.flash; pU.uT.value = T; pU.uShock.value = fx.shock;
    crystal.rotation.y += dt * (.25 + fx.shock * 2); crystal.rotation.x = Math.sin(T * .3) * .15 + (mouse.y - .5) * .4; crystal.rotation.z = (mouse.x - .5) * -.3;
    rings.forEach((r, i) => { r.rotation.z += dt * (.3 + i * .15) * (i % 2 ? -1 : 1); r.scale.setScalar(1 + fx.shock * .12 * (i + 1)); });
    oct.material.emissiveIntensity = .6 + fx.shock * 2.5; core.scale.setScalar(1 + fx.shock * .6);
    if (boltLine) { boltLife -= dt * 3; boltMat.opacity = Math.max(0, boltLife); if (boltLife <= 0) { scene.remove(boltLine); boltLine = null; } }
    let [p, l] = target();
    if (flyT >= 0 && flyT < 1) { flyT = Math.min(1, flyT + dt / 3.6); const e = flyT < .5 ? 4 * flyT ** 3 : 1 - (-2 * flyT + 2) ** 3 / 2; p = lerp3(flyFrom[0], p, e); l = lerp3(flyFrom[1], l, e); camPos.set(...p); camLook.set(...l); }
    else { camPos.lerp(new THREE.Vector3(...p), .06); camLook.lerp(new THREE.Vector3(...l), .06); }
    cam.position.copy(camPos); cam.position.x += (mouse.x - .5) * .6; cam.position.y += (mouse.y - .5) * .4; cam.lookAt(camLook);
    R.autoClear = false; R.setRenderTarget(rt); R.render(bgScene, oCam); R.setRenderTarget(null); R.clear(); R.render(blitScene, oCam); R.clearDepth(); R.render(scene, cam); R.autoClear = true;
  }
  requestAnimationFrame(frame);
  window.SS3D = {
    shock(v) { fx.shock = Math.min(1.5, fx.shock + (v || 1)); if ((v || 1) >= 1) { fx.flash = .6; strike(); } },
    scroll(f) { scrollF = f; bgU.uScroll.value = f; },
    flyIn() { flyT = RM ? 1 : 0; }
  };
  if (document.body.classList.contains('hero-in')) window.SS3D.flyIn();
} catch (e) { console.warn('3D disabled:', e); note('3D view unavailable — everything else works.'); }
