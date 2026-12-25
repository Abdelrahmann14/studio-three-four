/* The set: a dark studio you walk through. Every project is a tall 3:4 flat with its own lamp, and the walk ends at
   five old televisions turned on their sides, because a 4:3 screen on its side is 3:4.
   Everything here is drawn from code and the studio's own photos and films. Units are metres. */
import * as THREE from './vendor/three.module.min.js';

const GAP = 5.2;          // distance between two flats
const FLAT = { w: 2.1, h: 2.8, y: 1.52 };
const FOV = 38;
const AIR = new THREE.Color('#0c0203');

const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;
const FADE = `uniform vec3 uAir;float air(float d){return 1.-exp(-pow(d*.042,1.7));}`;

export async function createSet({ canvas, projects, episodes, small, onProject, onFilm }) {
  const N = projects.length, L = N + 1;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(AIR);
  let ratio = Math.min(devicePixelRatio, small ? 1.6 : 1.75);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(AIR, .055);
  const cam = new THREE.PerspectiveCamera(FOV, 1, .1, 70);
  const props = new THREE.Group(), only = new THREE.Group(); // props get a reflection, only does not
  scene.add(props, only);

  /* One lamp per stop: x, z, brightness, pool size */
  const lamps = Array.from({ length: L }, () => new THREE.Vector4());
  const shared = { uL: { value: lamps }, uAir: { value: AIR }, uT: { value: 0 } };
  const spots = projects.map((p, i) => { const s = i % 2 ? 1 : -1; return { x: s * 1.95, z: -i * GAP - 1, turn: -s * .42, side: s }; });
  const endZ = -N * GAP - 2.6;

  /* Flats */
  const loader = new THREE.TextureLoader();
  const photo = src => loader.loadAsync(src).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const crop = t => { const a = t.image.width / t.image.height, b = FLAT.w / FLAT.h; return a > b ? new THREE.Vector2(b / a, 1) : new THREE.Vector2(1, a / b); };
  const size = small ? 720 : 1500;
  const covers = await Promise.all(projects.map(p => photo(`img/${p.id}-1-${size}.webp`)));
  const plane = new THREE.PlaneGeometry(FLAT.w, FLAT.h);
  const wood = new THREE.MeshStandardMaterial({ color: '#3b2015', roughness: .8 });
  const iron = new THREE.MeshStandardMaterial({ color: '#17100f', roughness: .55, metalness: .5 });
  const flats = projects.map((p, i) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...shared, a: { value: covers[i] }, b: { value: covers[i] }, ca: { value: crop(covers[i]) }, cb: { value: crop(covers[i]) }, on: { value: 0 } },
      vertexShader: `varying vec2 vU;varying float vD;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform sampler2D a;uniform vec2 ca;uniform float on;varying vec2 vU;varying float vD;${FADE}
        void main(){vec3 c=texture2D(a,(vU-.5)*ca+vec2(.5,1.-.5*ca.y)).rgb;
        float key=1.1-.42*distance(vU*vec2(.75,1.),vec2(.375,.82));
        c*=mix(.055,1.,on)*key;c=mix(c,uAir,air(vD)*(1.-.45*on));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }`,
    });
    const g = new THREE.Group(), s = spots[i];
    const face = new THREE.Mesh(plane, mat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(FLAT.w + .05, FLAT.h + .05, .07), wood);
    back.position.z = -.04;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(FLAT.w * .7, .07, .7), iron); foot.position.set(0, .035 - FLAT.y, -.3);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(.06, FLAT.h, .06), wood); strut.position.set(0, -.12, -.36); strut.rotation.x = .23;
    g.add(back, face, foot, strut);
    g.position.set(s.x, FLAT.y, s.z); g.rotation.y = s.turn;
    face.userData = { kind: 'project', i };
    props.add(g);
    return { g, face, mat, cuts: [covers[i]], at: 0, wait: 0 };
  });

  /* Lamps on a ceiling pipe, each with a soft beam */
  const beamMat = i => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { on: flats[i].mat.uniforms.on, uT: shared.uT },
    vertexShader: `varying float vY;varying vec3 vN,vV,vW;void main(){vY=uv.y;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform float on,uT;varying float vY;varying vec3 vN,vV,vW;${NOISE}void main(){float e=pow(abs(dot(normalize(vN),normalize(vV))),2.2);
      float haze=.65+.5*noise(vW.xy*1.4+vec2(uT*.09,-uT*.05));gl_FragColor=vec4(vec3(1.,.83,.68)*e*haze*pow(vY,1.7)*.17*on,1.);}`,
  });
  const can = new THREE.CylinderGeometry(.13, .19, .42, 20), disc = new THREE.CircleGeometry(.165, 24);
  const pipe = new THREE.CylinderGeometry(.03, .03, 9, 8).rotateZ(Math.PI / 2);
  const down = new THREE.Vector3(0, -1, 0);
  spots.forEach((s, i) => {
    const n = new THREE.Vector3(Math.sin(s.turn), 0, Math.cos(s.turn));
    const from = new THREE.Vector3(s.x, 4.15, s.z).addScaledVector(n, 1.9), to = new THREE.Vector3(s.x, 1.35, s.z);
    const dir = to.clone().sub(from), len = dir.length(); dir.normalize();
    const lamp = new THREE.Group(); lamp.position.copy(from); lamp.quaternion.setFromUnitVectors(down, dir);
    const body = new THREE.Mesh(can, iron); body.position.y = .1;
    const glow = new THREE.Mesh(disc, new THREE.ShaderMaterial({ uniforms: { on: flats[i].mat.uniforms.on }, vertexShader: `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `uniform float on;void main(){gl_FragColor=vec4(vec3(1.,.86,.72)*(.12+on*1.1),1.);}` }));
    glow.rotation.x = Math.PI / 2; glow.position.y = -.115;
    lamp.add(body, glow); props.add(lamp);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.5, len, 40, 1, true), beamMat(i)); beam.position.y = -len / 2 - .1;
    const hold = new THREE.Group(); hold.position.copy(from); hold.quaternion.copy(lamp.quaternion); hold.add(beam); only.add(hold);
    const bar = new THREE.Mesh(pipe, iron); bar.position.set(0, 4.45, from.z); props.add(bar);
  });

  /* Softboxes left standing between the flats */
    const softbox = (x, z, turn, i) => {
    const g = new THREE.Group(), u = flats[i].mat.uniforms.on;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(.62, .12, .42, 4, 1, true).rotateY(Math.PI / 4).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#120b0a', roughness: .9, side: THREE.DoubleSide }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.86, .86), new THREE.ShaderMaterial({ uniforms: { on: u }, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `uniform float on;varying vec2 v;void main(){float d=distance(v,vec2(.5));gl_FragColor=vec4(vec3(1.,.9,.8)*(.05+on*(1.05-d*.7)),1.);}` }));
    face.position.z = .2; const head = new THREE.Group(); head.add(shell, face); head.position.y = 2.15; head.rotation.x = .25;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1.9, 8), iron); pole.position.y = 1.15;
    g.add(head, pole);
    for (let k = 0; k < 3; k++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .82, 6), iron); const h = new THREE.Group(); h.rotation.y = k * 2.094; leg.position.set(.3, .27, 0); leg.rotation.z = .84; h.add(leg); g.add(h); }
    g.position.set(x, 0, z); g.rotation.y = turn; props.add(g);
  };
  [0, 2, 3, 5].forEach(i => softbox(spots[i].x + spots[i].side * 1.75, spots[i].z + .9, -spots[i].side * .9, i));

  /* The red cable runs past every flat and plugs into the screens */
  const run = [new THREE.Vector3(.5, .02, 9)];
  spots.forEach(s => run.push(new THREE.Vector3(s.x * .28, .02, s.z + 2.1), new THREE.Vector3(s.x * .62, .02, s.z + .5)));
  run.push(new THREE.Vector3(-.4, .02, endZ + 2.4), new THREE.Vector3(.5, .02, endZ + 1.1), new THREE.Vector3(.9, .02, endZ));
  props.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run), 420, .019, 7), new THREE.MeshStandardMaterial({ color: '#c0061a', emissive: '#7a0210', emissiveIntensity: .55, roughness: .45 })));

  /* Velvet drapes on both sides and behind the screens */
  const drapeMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: shared,
    vertexShader: `uniform vec4 uL[${L}];varying float vY,vL,vD,vS;void main(){vec3 p=position;float a=p.x*5.2+sin(p.x*1.7)*1.4;
      p.z+=sin(a)*.17+sin(a*.37)*.12;vS=cos(a);vec4 w=modelMatrix*vec4(p,1.);vY=w.y;vL=0.;for(int i=0;i<${L};i++){vec2 d=w.xz-uL[i].xy;vL+=uL[i].z*exp(-dot(d,d)*.055);}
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
      uniforms: { map: { value: map }, uT: shared.uT, snow: { value: 1 }, hot: { value: 0 }, live: { value: 0 }, seed: { value: i * 7.3 }, uAir: shared.uAir },
      vertexShader: `varying vec2 vU;varying float vD;varying vec3 vN,vV;void main(){vU=uv;vec3 p=position;vec2 q=uv*2.-1.;p.z+=.055*(1.-dot(q,q)*.5);vec4 m=modelViewMatrix*vec4(p,1.);vD=-m.z;vV=normalize(-m.xyz);vN=normalize(normalMatrix*normalize(vec3(q*.12,1.)));gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform sampler2D map;uniform float uT,snow,hot,live,seed;varying vec2 vU;varying float vD;varying vec3 vN,vV;${NOISE}${FADE}
        void main(){vec2 q=vU*2.-1.;q*=1.+.05*dot(q.yx,q.yx);vec2 u=q*.5+.5;
        vec2 e=abs(q);float edge=smoothstep(1.,.965,max(e.x,e.y))*smoothstep(1.32,1.26,length(e));
        float roll=fract(u.x*1.0+uT*.11+seed);float bar=smoothstep(.0,.05,roll)*smoothstep(.16,.05,roll);
        float tear=(noise(vec2(u.x*26.+seed,floor(uT*18.)))-.5)*(.012*bar+.22*snow*snow);
        vec2 v=vec2(u.x,(u.y+tear-.5)*.75+.5);
        vec3 c=vec3(texture2D(map,v+vec2(0.,.0035)).r,texture2D(map,v).g,texture2D(map,v-vec2(0.,.0035)).b);c=pow(c,vec3(2.2))*live;
        float s=hash(floor(u*vec2(150.,200.))+fract(uT*.7+seed)*91.);c=mix(c,vec3(.72,.76,.8)*s*s,clamp(snow+.035,0.,1.));
        float px=fwidth(u.x*150.);float line=mix(.62+.38*sin(u.x*150.*6.2831),.72,smoothstep(.35,.9,px));
        c*=line*(1.75+.6*hot)*(1.+.35*bar);c*=1.-.32*dot(q*.75,q*.75);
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
  flats.forEach(f => { f.twin = mirror.children[props.children.indexOf(f.g)]; });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(13, depth + 6, 30, Math.round(depth * 3)).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, uniforms: shared,
    vertexShader: `uniform vec4 uL[${L}];varying vec3 vW;varying float vD,vL;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vL=0.;
      for(int i=0;i<${L};i++){vec2 d=(w.xz-uL[i].xy)*vec2(1.,1.25);vL+=uL[i].z*exp(-dot(d,d)*uL[i].w);}vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`,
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
  const motes = small ? 160 : 420, dust = new Float32Array(motes * 3);
  for (let i = 0; i < motes; i++) { dust[i * 3] = (Math.random() - .5) * 8; dust[i * 3 + 1] = Math.random() * 4; dust[i * 3 + 2] = 6 - Math.random() * (depth - 6); }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const dustMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, px: { value: 1 } },
    vertexShader: `uniform float uT,px;uniform vec4 uL[${L}];varying float vA;void main(){vec3 p=position;p.x+=sin(uT*.17+p.z*3.)*.3;p.y+=sin(uT*.13+p.x*4.)*.22;vec4 m=modelViewMatrix*vec4(p,1.);
      float l=0.;for(int i=0;i<${L};i++){vec2 d=p.xz-uL[i].xy;l+=uL[i].z*exp(-dot(d,d)*.4);}vA=l*smoothstep(.3,1.4,-m.z);gl_PointSize=px*9./max(.6,-m.z);gl_Position=projectionMatrix*m;}`,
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
    poses.push({ p: V(0, 1.75, spots[0].z + (tall ? 11 : 9.6)), l: V(0, 1.45, spots[0].z - 6) });
    spots.forEach(s => {
      const d = tall ? reach(FLAT.w, FLAT.h, .80, .56) : reach(FLAT.w, FLAT.h, .36, .74), a = s.turn * .62;
      const n = V(Math.sin(a), 0, Math.cos(a)), r = V(Math.cos(a), 0, -Math.sin(a));
      const slide = tall ? 0 : -s.side * d * t * cam.aspect * .47, drop = tall ? -d * t * .34 : -.06;
      const c = V(s.x, FLAT.y, s.z).addScaledVector(r, slide); c.y += drop;
      poses.push({ p: c.clone().addScaledVector(n, d).add(V(0, tall ? .2 : .12, 0)), l: c });
    });
    { const d = tall ? reach(3.5, 3.4, .96, .5) : reach(3.7, 3.35, .5, .84), slide = tall ? 0 : d * t * cam.aspect * .44, drop = tall ? -d * t * .42 : 0;
      const c = V(wall.position.x - slide, 1.56 + drop, endZ); poses.push({ p: V(c.x, 1.66, endZ + d), l: c }); }
  }
  frame();
  new ResizeObserver(() => { frame(); if (!running) draw(0); }).observe(canvas);

  /* State */
  let goal = 0, at = 0, mx = 0, my = 0, sx = 0, sy = 0, hover = null, pointed = -1, diveTo = null, dive = 0, done = null, running = false, seen = false, last = 0, time = 0;
  const P = V(0, 0, 0), T = V(0, 0, 0), Q = V(0, 0, 0), R = V(0, 0, 0);
  const settle = x => { const i = Math.floor(x), f = x - i, t = Math.min(1, Math.max(0, (f - .16) / .68)); return i + t * t * t * (t * (t * 6 - 15) + 10); };
  const ray = new THREE.Raycaster(), hits = [...flats.map(f => f.face), ...tvs.map(t => t.screen)], tip = new THREE.Vector2();

  function pick(e) {
    const r = canvas.getBoundingClientRect(); tip.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(tip, cam); const h = ray.intersectObjects(hits, false)[0];
    return h && h.distance < 13 ? h.object.userData : null;
  }
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; hover = pick(e); canvas.classList.toggle('can-open', !!hover); });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('click', e => { const h = pick(e); if (!h || done) return; h.kind === 'film' ? onFilm(h.i) : onProject(h.i); });

  /* Hovering a flat cuts through its project */
  async function moreCuts(f, i) { if (f.asked) return; f.asked = true; const p = projects[i]; for (let k = 2; k <= p.n; k++) { const t = await photo(`img/${p.id}-${k}-720.webp`); renderer.initTexture(t); f.cuts.push(t); } }
  function cut(f, k) { f.at = k; f.mat.uniforms.a.value = f.cuts[k]; f.mat.uniforms.ca.value = crop(f.cuts[k]); }

  function draw(dt) {
    time += dt; shared.uT.value = time;
    at += (goal - at) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - at) < .0004) at = goal;
    const s = settle(at), i = Math.min(N, Math.floor(s)), f = s - i;
    P.lerpVectors(poses[i].p, poses[i + 1].p, f); T.lerpVectors(poses[i].l, poses[i + 1].l, f);
    sx += (mx - sx) * (1 - Math.exp(-dt * 4)); sy += (my - sy) * (1 - Math.exp(-dt * 4));
    P.x += sx * .55; P.y -= sy * .3;
    dive += ((diveTo ? 1 : 0) - dive) * (1 - Math.exp(-dt * 7));
    if (dive > .001 && (diveTo || R.lengthSq())) {
      if (diveTo) { diveTo.getWorldPosition(R); Q.set(0, 0, 1).transformDirection(diveTo.matrixWorld).multiplyScalar(diveTo.userData.kind === 'film' ? .7 : 1.7).add(R); }
      P.lerp(Q, dive); T.lerp(R, dive);
      if (done && dive > .94) { const go = done; done = null; go(); }
    }
    cam.position.copy(P); cam.lookAt(T);

    flats.forEach((m, k) => {
      const near = Math.max(0, 1 - Math.abs(s - (k + 1)) * 1.15), over = hover?.kind === 'project' && hover.i === k ? 1 : 0;
      const want = Math.min(1.08, Math.max(.05, near * near * (3 - 2 * near)) + over * .12 + (s < .6 ? (.6 - s) * .85 : 0));
      m.g.visible = m.twin.visible = s < k + 1.93; // already behind us
      const u = m.mat.uniforms.on; u.value += (want - u.value) * (1 - Math.exp(-dt * 6));
      lamps[k].set(spots[k].x * .9, spots[k].z + .9, u.value, .42);
      if (over && near > .5) { moreCuts(m, k); m.wait += dt; if (m.wait > .65 && m.cuts.length > 1) { m.wait = 0; cut(m, (m.at + 1) % m.cuts.length); } }
      else if (m.at) { cut(m, 0); m.wait = 0; }
    });
    const end = Math.max(0, s - N + .55), live = end > .02;
    lamps[N].set(wall.position.x, endZ + 1.1, .16 + Math.min(1, end) * (.62 + .05 * Math.sin(time * 11) * Math.sin(time * 3.7)), .3);
    tvs.forEach((t, k) => {
      if (live && t.video.paused && !done) t.video.play().catch(() => {}); else if (!live && !t.video.paused) t.video.pause();
      const ready = t.video.readyState > 2, hot = (hover?.kind === 'film' && hover.i === k) || pointed === k, u = t.mat.uniforms;
      if (hot && !t.hot) t.snow = .85; t.hot = hot; // a burst of static when you point at a screen
      const rest = ready && end > .3 + k * .09 ? 0 : 1; t.snow += (rest - t.snow) * (1 - Math.exp(-dt * (rest ? 3 : 5)));
      u.snow.value = t.snow; u.live.value = ready ? 1 : 0; u.hot.value += ((hot ? 1 : 0) - u.hot.value) * (1 - Math.exp(-dt * 9));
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

  covers.forEach(t => renderer.initTexture(t));
  await renderer.compileAsync(scene, cam);
  draw(0);

  return {
    walk(x) { goal = x; if (!running) at = x; },
    point(i) { pointed = i; },
    dive(i, cb) { if (done) return; diveTo = hits[i]; done = () => { cb(); sync(); }; },
    back() { diveTo = null; sync(); },
  };
}
