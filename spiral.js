/* The work as a spiral staircase in the white studio: every photo from every project, one step apart,
   each standing over a black dot like the ones on the floor in the opening. Scrolling turns it. */
import * as THREE from './vendor/three.module.min.js';

const W = 1.5, H = 2;       // a print, always 3:4
const R = 2.45;             // how far the prints stand from the middle
const STEP = .82, RISE = .66; // turn (radians) and climb between two prints
const LEAN = -.075, FOV = 32;

export async function createSpiral({ canvas, photos, small, onOpen }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  let ratio = Math.min(devicePixelRatio, small ? 2 : 1.75);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, .1, 40);
  const paper = new THREE.Color('#F5F7F4');
  const shared = { uT: { value: 0 }, uV: { value: 0 }, uPaper: { value: paper }, near: { value: 5 }, far: { value: 10 } };

  const loader = new THREE.TextureLoader();
  const load = src => loader.loadAsync(src).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const maps = await Promise.all(photos.map(p => load(p.src)));

  const sheet = new THREE.PlaneGeometry(W, H, 20, 12);
  const step = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
  const lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), LEAN);
  const HAZE = `uniform vec3 uPaper;uniform float near,far;varying float vD;float haze(){return smoothstep(near,far,vD);}`;

  const prints = photos.map((photo, i) => {
    const t = maps[i], a = t.image.width / t.image.height, b = W / H;
    const u = { ...shared, map: { value: t }, crop: { value: a > b ? new THREE.Vector2(b / a, 1) : new THREE.Vector2(1, a / b) }, flatten: { value: 0 }, lift: { value: 0 }, seed: { value: i * 1.7 } };
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: u,
      vertexShader: `uniform float uT,uV,flatten,seed;varying vec2 vU;varying float vD;varying vec3 vN;
        void main(){vU=uv;vec3 p=position;float k=(1.-flatten)/${R.toFixed(2)}+.0001;float loose=1.-flatten;
        p.x+=(uv.y-.5)*uV*.22*loose;float a=p.x*k;vec3 n=vec3(sin(a),0.,cos(a));
        p.x=sin(a)/k;p.z=(cos(a)-1.)/k+sin(uv.y*3.1+uT*.9+seed)*.022*loose+(uv.x-.5)*(uv.y-.5)*uV*.3*loose;
        vN=normalize(mat3(modelMatrix)*n);vec4 m=modelViewMatrix*vec4(p,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform sampler2D map;uniform vec2 crop;uniform float flatten;varying vec2 vU;varying vec3 vN;${HAZE}
        void main(){vec2 v=(vU-.5)*crop+vec2(.5,1.-.5*crop.y);vec3 c=texture2D(map,v).rgb;
        if(!gl_FrontFacing){float ghost=dot(c,vec3(.3,.6,.1));c=vec3(.70,.69,.66)*(.80+.20*ghost);}
        float side=gl_FrontFacing?vN.z:-vN.z;c*=mix(mix(.72,1.,smoothstep(-.1,.9,side)),1.,flatten);
        c=mix(c,uPaper,haze());gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(sheet, mat); mesh.userData.i = i;
    const dot = new THREE.Mesh(step, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared,
      vertexShader: `varying float vD;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `${HAZE}void main(){gl_FragColor=vec4(mix(vec3(0.),uPaper,haze()),1.);
        #include <colorspace_fragment>
        }` }));
    dot.scale.setScalar([.62, .42, .74, .5, .56][i % 5]);
    scene.add(mesh, dot);
    return { mesh, dot, u, photo, shown: 0, want: 0 };
  });

  let shift = 0, stand = 0;
  function frame() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, tall = w / h < .85;
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    const t = 2 * Math.tan(FOV * Math.PI / 360), d = Math.max(H / (tall ? .50 : .66), W / (tall ? .66 : .30) / (w / h)) / t;
    stand = d; cam.aspect = w / h; cam.position.set(0, .16, R + d); cam.lookAt(0, 0, 0);
    shift = tall ? 0 : .215; // the staircase sits right of centre, the names on the left
    cam.setViewOffset(w, h, -shift * w, tall ? h * .13 : 0, w, h); cam.updateProjectionMatrix();
    shared.near.value = d + .35; shared.far.value = d + R * 2 + .1;
  }
  frame();
  new ResizeObserver(() => { frame(); if (!running) draw(0); }).observe(canvas);

  const last = prints.length - 1;
  let goal = -4, at = -4, time = 0, running = false, seen = false, prev = 0, slow = 0, over = -1, mx = 0, my = 0, sx = 0, sy = 0, waiting = null;
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(0, 0, R + .02), I = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  const rest = x => { const i = Math.floor(x), f = x - i; return i + f + (f * f * (3 - 2 * f) - f) * .75; }; // linger on each print

  function draw(dt) {
    time += dt; shared.uT.value = time;
    const pull = 1 - Math.exp(-dt * 7), gap = goal - at; at += gap * pull; if (Math.abs(goal - at) < .0005) at = goal;
    shared.uV.value += (Math.max(-1, Math.min(1, gap * .55)) - shared.uV.value) * (1 - Math.exp(-dt * 9));
    sx += (mx - sx) * (1 - Math.exp(-dt * 4)); sy += (my - sy) * (1 - Math.exp(-dt * 4));
    const s = rest(at);
    prints.forEach((p, i) => {
      const k = i - s, near = Math.abs(k) < 6.2;
      p.mesh.visible = near && !p.gone; p.dot.visible = near; if (!near) return;
      const a = k * STEP + sx * .22, r = R + p.u.lift.value * .16;
      P.set(Math.sin(a) * r, -k * RISE + sy * .1, Math.cos(a) * r).applyQuaternion(lean);
      Q.setFromAxisAngle(Y, a).premultiply(lean);
      p.dot.position.set(Math.sin(a) * R, -k * RISE - H / 2 - .1 + sy * .1, Math.cos(a) * R).applyQuaternion(lean); p.dot.quaternion.copy(lean);
      p.shown += (p.want - p.shown) * (1 - Math.exp(-dt * 11)); if (p.want && p.shown > .995) p.shown = 1; if (!p.want && p.shown < .002) p.shown = 0;
      p.u.flatten.value = p.shown; p.u.lift.value += ((over === i ? 1 : 0) - p.u.lift.value) * (1 - Math.exp(-dt * 8));
      p.mesh.position.copy(P.lerp(S, p.shown)); p.mesh.quaternion.copy(Q.slerp(I, p.shown));
      if (!small && !p.sharp && Math.abs(k) < 1.3) { p.sharp = true; load(p.photo.full).then(t => { renderer.initTexture(t); p.u.map.value = t; }).catch(() => {}); }
    });
    renderer.render(scene, cam);
    if (waiting && prints[waiting.i].shown === 1) { const go = waiting; waiting = null; go.done(box()); }
  }
  /* Where the presented print lands on the page, in pixels of the canvas */
  function box() {
    const c = [[-W / 2, H / 2], [W / 2, -H / 2]].map(([x, y]) => new THREE.Vector3(x, y, R + .02).project(cam)), w = canvas.clientWidth, h = canvas.clientHeight;
    const [l, t] = [(c[0].x + 1) / 2 * w, (1 - c[0].y) / 2 * h], [r, b] = [(c[1].x + 1) / 2 * w, (1 - c[1].y) / 2 * h];
    return { left: l, top: t, width: r - l, height: b - t };
  }

  const ray = new THREE.Raycaster(), tip = new THREE.Vector2(), meshes = prints.map(p => p.mesh);
  function pick(e) {
    const r = canvas.getBoundingClientRect(); tip.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(tip, cam); const h = ray.intersectObjects(meshes.filter(m => m.visible), false)[0];
    return h && h.distance < stand + R * 1.2 ? h.object.userData.i : -1;
  }
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; over = pick(e); canvas.classList.toggle('can-open', over >= 0); });
  canvas.addEventListener('pointerleave', () => { over = -1; });
  canvas.addEventListener('click', e => { const i = pick(e); if (i >= 0 && !waiting) onOpen(i); });

  function loop(now) {
    if (!running) return;
    const gap = (now - prev) / 1000; prev = now; draw(Math.min(.05, gap));
    if (gap < .2) { slow += gap > .038 ? 1 : slow > 0 ? -1 : 0; if (slow > 50 && ratio > .9) { ratio = Math.max(.85, ratio * .75); slow = 0; frame(); } }
    requestAnimationFrame(loop);
  }
  let held = false; // no need to draw behind an open project
  const sync = () => { const go = seen && !held && !document.hidden; if (go && !running) { running = true; prev = performance.now(); requestAnimationFrame(loop); } else if (!go) running = false; };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { rootMargin: '15%' }).observe(canvas);
  document.addEventListener('visibilitychange', sync);

  maps.forEach(t => renderer.initTexture(t));
  await renderer.compileAsync(scene, cam);
  draw(0);

  return {
    last,
    sizes: maps.map(t => t.image.width / t.image.height),
    turn(x) { goal = x; if (!running) at = x; },
    jump(x) { goal = at = x; },                                        // no travel, used behind an open project
    present(i) { return new Promise(done => { prints[i].want = 1; waiting = { i, done }; }); }, // flatten and face the viewer
    place(i) { prints.forEach((p, k) => { p.want = p.shown = k === i ? 1 : 0; p.gone = k === i; }); draw(0); return box(); },
    release() { prints.forEach(p => { p.want = 0; p.gone = false; }); held = false; sync(); },
    hide(i) { prints[i].gone = true; held = true; sync(); draw(0); },
  };
}
