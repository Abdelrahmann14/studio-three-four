/* The screening room: a doorway, then five old televisions turned on their sides, because a 4:3 screen on its side is 3:4.
   Each one plays an episode. Everything is drawn from code and the studio's own films. Units are metres. */
import * as THREE from './vendor/three.module.min.js';

const FOV = 38;
const AIR = new THREE.Color('#0c0203');

const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;
const FADE = `uniform vec3 uAir;float air(float d){return 1.-exp(-pow(d*.042,1.7));}`;

export async function createScreens({ canvas, small, onFilm }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(AIR);
  let ratio = Math.min(devicePixelRatio, small ? 1.6 : 1.75);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(AIR, .055);
  const cam = new THREE.PerspectiveCamera(FOV, 1, .1, 70);
  const props = new THREE.Group(), only = new THREE.Group(); // props get a reflection, only does not
  scene.add(props, only);

  const glow = new THREE.Vector4(); // the light the screens throw: x, z, brightness, reach
  const shared = { uL: { value: glow }, uAir: { value: AIR }, uT: { value: 0 } };
  const endZ = -8;

  const wood = new THREE.MeshStandardMaterial({ color: '#3b2015', roughness: .8 });
  const iron = new THREE.MeshStandardMaterial({ color: '#17100f', roughness: .55, metalness: .5 });
  /* A red cable leads from the door to the screens */
  const run = [[.5, 9], [-.9, 4.5], [.7, 1], [-.8, -2.6]].map(([x, z]) => new THREE.Vector3(x, .02, z));
  run.push(new THREE.Vector3(-.4, .02, endZ + 2.4), new THREE.Vector3(.5, .02, endZ + 1.1), new THREE.Vector3(.9, .02, endZ));
  props.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run), 180, .019, 7), new THREE.MeshStandardMaterial({ color: '#c0061a', emissive: '#7a0210', emissiveIntensity: .55, roughness: .45 })));

  /* Velvet drapes on both sides and behind the screens */
  const drapeMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: shared,
    vertexShader: `uniform vec4 uL;varying float vY,vL,vD,vS;void main(){vec3 p=position;float a=p.x*5.2+sin(p.x*1.7)*1.4;
      p.z+=sin(a)*.17+sin(a*.37)*.12;vS=cos(a);vec4 w=modelMatrix*vec4(p,1.);vY=w.y;vec2 d=w.xz-uL.xy;vL=uL.z*exp(-dot(d,d)*.055);
      vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying float vY,vL,vD,vS;${FADE}
      void main(){float fold=.34+.66*smoothstep(-1.,1.,vS);float up=smoothstep(5.4,.4,vY)*.75+.25;
      vec3 c=vec3(.115,.0065,.0085)*(.10+vL*1.15)*fold*fold*up;c=mix(c,uAir,air(vD));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`,
  });
  const drape = (w, x, z, turn) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 5.6, Math.round(w * 14), 1), drapeMat); m.position.set(x, 2.8, z); m.rotation.y = turn; props.add(m); };
  const depth = 16 - endZ;
  drape(depth, -5.4, 10 - depth / 2, Math.PI / 2); drape(depth, 5.4, 10 - depth / 2, -Math.PI / 2); drape(12, 0, endZ - 3.2, 0);

  /* Televisions */
  const rounded = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const shells = ['#2a1712', '#171313', '#5a4a3e', '#1d1312', '#3a0d0f'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .5, metalness: .08 }));
  const dark = new THREE.MeshStandardMaterial({ color: '#070505', roughness: .35 });
  const wall = new THREE.Group(); props.add(wall);
  const put = [ // x, y (bottom), z, screen width, turn, lean
    [-1.12, .30, .10, .78, .16, 0], [.02, .12, .22, .90, -.05, 0], [1.20, .30, .02, .74, -.22, 0],
    [-.62, 1.62, -.04, .76, .10, .02], [.62, 1.66, 0, .82, -.13, -.025],
  ];
  const tvs = put.map(([x, y, z, w, turn, lean], i) => {
    const h = w * 4 / 3, W = w + .2, H = h + .36, g = new THREE.Group();
    const bezel = new THREE.Mesh(new THREE.ExtrudeGeometry(rounded(W, H, .07), { depth: .22, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 3, curveSegments: 8 }), shells[i]); bezel.position.z = -.22;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(.30, .62, .42, 4, 1).rotateY(Math.PI / 4).rotateX(-Math.PI / 2), shells[i]); tube.scale.set(W * 1.02, H * 1.02, 1); tube.position.z = -.44;
    const rim = new THREE.Mesh(new THREE.ShapeGeometry(rounded(w + .07, h + .07, .1), 10), dark); rim.position.set(0, .08, .027);
    const video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'none', src: `video/peek${i}.mp4` });
    const map = new THREE.VideoTexture(video); map.colorSpace = THREE.NoColorSpace; map.generateMipmaps = false;
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, uT: shared.uT, snow: { value: 1 }, hot: { value: 0 }, live: { value: 0 }, glow: { value: 1 }, seed: { value: i * 7.3 }, uAir: shared.uAir },
      vertexShader: `varying vec2 vU;varying float vD;varying vec3 vN,vV;void main(){vU=uv;vec3 p=position;vec2 q=uv*2.-1.;p.z+=.055*(1.-dot(q,q)*.5);vec4 m=modelViewMatrix*vec4(p,1.);vD=-m.z;vV=normalize(-m.xyz);vN=normalize(normalMatrix*normalize(vec3(q*.12,1.)));gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform sampler2D map;uniform float uT,snow,hot,live,seed,glow;varying vec2 vU;varying float vD;varying vec3 vN,vV;${NOISE}${FADE}
        void main(){vec2 q=vU*2.-1.;q*=1.+.05*dot(q.yx,q.yx);vec2 u=q*.5+.5;
        vec2 e=abs(q);float edge=smoothstep(1.,.965,max(e.x,e.y))*smoothstep(1.32,1.26,length(e));
        float roll=fract(u.x*1.0+uT*.11+seed);float bar=smoothstep(.0,.05,roll)*smoothstep(.16,.05,roll);
        float tear=(noise(vec2(u.x*26.+seed,floor(uT*18.)))-.5)*(.012*bar+.22*snow*snow);
        vec2 v=vec2(u.x,(u.y+tear-.5)*.75+.5);
        vec3 c=vec3(texture2D(map,v+vec2(0.,.0035)).r,texture2D(map,v).g,texture2D(map,v-vec2(0.,.0035)).b);c=pow(c,vec3(2.2))*live;
        float s=hash(floor(u*vec2(150.,200.))+fract(uT*.7+seed)*91.);c=mix(c,vec3(.72,.76,.8)*s*s,clamp(snow+.035,0.,1.));
        float px=fwidth(u.x*150.);float line=mix(.62+.38*sin(u.x*150.*6.2831),.72,smoothstep(.35,.9,px));
        c*=line*(1.75+.6*hot)*glow*(1.+.35*bar);c*=1.-.32*dot(q*.75,q*.75);
        c+=vec3(.9,.85,.8)*pow(max(dot(reflect(-vV,vN),normalize(vec3(-.35,.75,.55))),0.),46.)*.22;
        c=mix(vec3(.004),c,edge);c=mix(c,uAir,air(vD)*.7);gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }`,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 14, 18), mat); screen.position.set(0, .08, .03); screen.userData = { kind: 'film', i };
    g.add(bezel, tube, rim, screen);
    [-1, 1].forEach(k => { const knob = new THREE.Mesh(new THREE.CylinderGeometry(.036, .04, .04, 18).rotateX(Math.PI / 2), dark); knob.position.set(k * W * .32, -H / 2 + .1, .045); g.add(knob); });
    const slots = new THREE.Mesh(new THREE.ShapeGeometry([-3, -2, -1, 0, 1, 2, 3].map(k => { const s = new THREE.Shape(), a = k * .032; s.moveTo(a - .006, -.04); s.lineTo(a + .006, -.04); s.lineTo(a + .006, .04); s.lineTo(a - .006, .04); return s; })), dark); slots.position.set(0, -H / 2 + .1, .027); g.add(slots);
    g.position.set(x, y + H / 2, z); g.rotation.set(0, turn, lean); wall.add(g);
    return { g, screen, mat, video, snow: 1 };
  });
  [[-1.12, .14, .95, .28, .8], [1.20, .14, .95, .28, .8], [.02, .05, 1.2, .1, .9]].forEach(([x, y, w, h, d]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); b.position.set(x, y, -.1); wall.add(b); });
  [-.5, .42].forEach(r => { const a = new THREE.Mesh(new THREE.CylinderGeometry(.006, .009, .85, 6), iron); a.position.set(.62 - r * .42, 3.32, -.2); a.rotation.z = r; wall.add(a); });
  wall.position.set(small ? 0 : 1.35, 0, endZ); wall.rotation.y = small ? 0 : -.13;

  /* Reflection: the props again, upside down, seen through a polished floor */
  const mirror = props.clone(true); mirror.scale.y = -1; scene.add(mirror);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(13, depth + 6, 30, Math.round(depth * 3)).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, uniforms: shared,
    vertexShader: `uniform vec4 uL;varying vec3 vW;varying float vD,vL;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec2 d=(w.xz-uL.xy)*vec2(1.,1.25);vL=uL.z*exp(-dot(d,d)*uL.w);vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec3 vW;varying float vD,vL;${NOISE}${FADE}
      void main(){vec3 v=normalize(cameraPosition-vW);float graze=pow(1.-max(v.y,0.),2.6);
      vec3 c=vec3(.0065,.0011,.0014)+vec3(.108,.0414,.0295)*vL;
      float worn=noise(vW.xz*1.3)*.6+noise(vW.xz*7.)*.4;float a=1.-(.16+.52*graze)*(.72+.45*worn);
      c=mix(c,uAir,air(vD));a=mix(a,1.,air(vD));gl_FragColor=vec4(c,clamp(a,0.,1.));
      #include <colorspace_fragment>
      }`,
  }));
  floor.position.z = 10 - depth / 2; only.add(floor);

  /* Dust in the beams */
  const motes = small ? 70 : 160, dust = new Float32Array(motes * 3);
  for (let i = 0; i < motes; i++) { dust[i * 3] = (Math.random() - .5) * 8; dust[i * 3 + 1] = Math.random() * 4; dust[i * 3 + 2] = 6 - Math.random() * (depth - 6); }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const dustMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, px: { value: 1 } },
    vertexShader: `uniform float uT,px;uniform vec4 uL;varying float vA;void main(){vec3 p=position;p.x+=sin(uT*.17+p.z*3.)*.3;p.y+=sin(uT*.13+p.x*4.)*.22;vec4 m=modelViewMatrix*vec4(p,1.);
      vec2 d=p.xz-uL.xy;float l=uL.z*exp(-dot(d,d)*.12);vA=l*smoothstep(.3,1.4,-m.z);gl_PointSize=px*9./max(.6,-m.z);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying float vA;void main(){float d=distance(gl_PointCoord,vec2(.5));gl_FragColor=vec4(vec3(1.,.82,.66)*vA*smoothstep(.5,.1,d)*.34,1.);}` });
  only.add(new THREE.Points(dustGeo, dustMat));

  scene.add(new THREE.HemisphereLight('#ffd9c0', '#2a0508', .28));
  const key = new THREE.PointLight('#ffd2b0', 16, 9, 1.8); scene.add(key);

  /* Where the camera stands at each stop */
  const poses = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function frame() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, tall = w / h < .85;
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    dustMat.uniforms.px.value = ratio * h / 900 * 1.6;
    const t = Math.tan(FOV * Math.PI / 360);
    const reach = (W, H, fw, fh) => Math.max(H / fh, W / fw / cam.aspect) / (2 * t);
    poses.length = 0;
    poses.push({ p: V(wall.position.x + .4, 1.75, 7), l: V(wall.position.x, tall ? 1.3 : 1.05, endZ) });
    { const d = tall ? reach(3.5, 3.4, .96, .5) : reach(3.7, 3.35, .5, .84), slide = tall ? 0 : d * t * cam.aspect * .44, drop = tall ? -d * t * .42 : 0;
      const c = V(wall.position.x - slide, 1.56 + drop, endZ); poses.push({ p: V(c.x, 1.66, endZ + d), l: c }); }
  }
  frame();
  new ResizeObserver(() => { frame(); if (!running) draw(0); }).observe(canvas);

  /* State */
  let goal = 0, at = 0, mx = 0, my = 0, sx = 0, sy = 0, hover = null, pointed = -1, diveTo = null, dive = 0, done = null, running = false, seen = false, last = 0, time = 0;
  const P = V(0, 0, 0), T = V(0, 0, 0), Q = V(0, 0, 0), R = V(0, 0, 0);
  const settle = t => t * t * t * (t * (t * 6 - 15) + 10);
  const ray = new THREE.Raycaster(), hits = tvs.map(t => t.screen), tip = new THREE.Vector2();

  function pick(e) {
    const r = canvas.getBoundingClientRect(); tip.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(tip, cam); const h = ray.intersectObjects(hits, false)[0];
    return h ? h.object.userData : null;
  }
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; hover = pick(e); canvas.classList.toggle('can-open', !!hover); });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('click', e => { const h = pick(e); if (!h || done) return; onFilm(h.i); });

  function draw(dt) {
    time += dt; shared.uT.value = time;
    at += (goal - at) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - at) < .0004) at = goal;
    const s = settle(at);
    P.lerpVectors(poses[0].p, poses[1].p, s); T.lerpVectors(poses[0].l, poses[1].l, s);
    sx += (mx - sx) * (1 - Math.exp(-dt * 4)); sy += (my - sy) * (1 - Math.exp(-dt * 4));
    P.x += sx * .55; P.y -= sy * .3;
    dive += ((diveTo ? 1 : 0) - dive) * (1 - Math.exp(-dt * 7));
    if (dive > .001 && (diveTo || R.lengthSq())) {
      if (diveTo) { diveTo.getWorldPosition(R); Q.set(0, 0, 1).transformDirection(diveTo.matrixWorld).multiplyScalar(.7).add(R); }
      P.lerp(Q, dive); T.lerp(R, dive);
      if (done && dive > .94) { const go = done; done = null; go(); }
    }
    cam.position.copy(P); cam.lookAt(T);

    const end = .25 + s;
    glow.set(wall.position.x, endZ + 1.1, .16 + Math.min(1, end) * (.62 + .05 * Math.sin(time * 11) * Math.sin(time * 3.7)), .3);
    tvs.forEach((t, k) => {
      if (t.video.paused && !done) t.video.play().catch(() => {});
      const ready = t.video.readyState > 2, hot = hover?.i === k || pointed === k, u = t.mat.uniforms;
      if (hot && !t.hot) t.snow = .85; t.hot = hot; // a burst of static when you point at a screen
      const rest = ready && s > .3 + k * .09 ? 0 : 1; t.snow += (rest - t.snow) * (1 - Math.exp(-dt * (rest ? 3 : 5)));
      u.snow.value = t.snow; u.live.value = ready ? 1 : 0; u.glow.value = .3 + .7 * s; // quiet behind the title at the door
      u.hot.value += ((hot ? 1 : 0) - u.hot.value) * (1 - Math.exp(-dt * 9));
    });
    key.position.set(P.x * .35, 3.2, T.z + 1.6);
    renderer.render(scene, cam);
  }

  /* Only draw while the set is on screen, and lower the resolution on slow machines */
  let slow = 0;
  function loop(now) {
    if (!running) return;
    const gap = (now - last) / 1000; last = now;
    draw(Math.min(.05, gap));
    if (gap < .2) { slow += gap > .038 ? 1 : slow > 0 ? -1 : 0; if (slow > 50 && ratio > .9) { ratio = Math.max(.85, ratio * .75); slow = 0; frame(); } }
    requestAnimationFrame(loop);
  }
  const sync = () => { const go = seen && !document.hidden && !(diveTo && !done && dive > .94); if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); } else if (!go) { running = false; tvs.forEach(t => t.video.pause()); } };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { rootMargin: '20%' }).observe(canvas);
  document.addEventListener('visibilitychange', sync);

  await renderer.compileAsync(scene, cam);
  draw(0);

  return {
    walk(x) { goal = x; if (!running) at = x; },
    point(i) { pointed = i; },
    dive(i, cb) { if (done) return; diveTo = hits[i]; done = () => { cb(); sync(); }; },
    back() { diveTo = null; sync(); },
  };
}
