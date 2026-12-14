// An original illustration, not a measured archaeological reconstruction.
import * as T from "./vendor/three.module.min.js";
const v = (...a) => new T.Vector3(...a);
function vessel() {
  const ship = new T.Group(),
    lines = [],
    colors = [];
  const cedar = 0x523727,
    black = 0x1b1b1c,
    canvas = 0xc1b69f,
    snow = 0xe3edf0;
  function part(geometry, color, x, y, z) {
    const m = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ color, flatShading: true, side: T.DoubleSide }),
    );
    m.position.set(x, y, z);
    ship.add(m);
    return m;
  }
  const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), color, x, y, z);
  function pole(a, b, r, color = cedar, tip = 0.9) {
    const dir = b.clone().sub(a);
    const obj = part(
      new T.CylinderGeometry(tip * r, r, dir.length(), 9),
      color,
      ...a.clone().lerp(b, 0.5).toArray(),
    );
    obj.quaternion.setFromUnitVectors(v(0, 1, 0), dir.normalize());
    return obj;
  }
  function rope(a, b, sag = 0, color = 0x241914) {
    let prev = a;
    const col = new T.Color(color);
    for (let i = 1; i <= 6; i++) {
      const pt = a.clone().lerp(b, i / 6);
      pt.y -= sag * Math.sin((Math.PI * i) / 6);
      lines.push(...prev.toArray(), ...pt.toArray());
      colors.push(...col.toArray(), ...col.toArray());
      prev = pt;
    }
  }
  function width(t) {
    return 4.4 * Math.pow(Math.max(0.0001, 1 - Math.pow(Math.abs(t), 3.6)), 0.48);
  }
  function deck(t) {
    return 3.55 + 0.7 * t * t;
  }
  function hull(h, s, t) {
    return v((14.7 + h * 0.37) * t, deck(t) + h, width(t) * s);
  }
  for (const [start, end, low, high, color] of [
    [-5, -3.4, 0.62, 0.88, cedar],
    [-3.4, -1.35, 0.88, 1, black],
    [-1.35, -0.86, 1, 1, canvas],
    [-0.86, -0.2, 1, 0.99, black],
    [-0.2, 0, 0.99, 1, snow],
  ]) {
    const p = [];
    for (let i = 0; i < 38; i++) {
      const a = i / 19 - 1,
        b = (i + 1) / 19 - 1;
      for (const s of [-1, 1]) {
        const q = [
          hull(start, s * low, a),
          hull(end, s * high, a),
          hull(end, s * high, b),
          hull(start, s * low, b),
        ];
        for (const j of [0, 1, 2, 0, 2, 3]) p.push(...q[j].toArray());
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    part(g, color, 0, 0, 0);
  }
  for (let i = -19; i <= 19; i++) {
    const t = i / 20;
    box(t * 14.65, deck(t) - 0.12, 0, 0.77, 0.22, width(t) * 2, snow);
    if (i % 2 === 0)
      for (const s of [-1, 1]) {
        const pt = hull(0, s, t);
        pole(pt, hull(0.84, s, t), 0.045, black);
        if (i < 18) rope(hull(0.84, s, t), hull(0.84, s, t + 0.1));
        if (Math.abs(i) < 16) {
          const port = box(14.23 * t, deck(t) - 1.12, s * width(t), 0.51, 0.35, 0.14, black);
          if (i < -5) port.material.emissive.setHex(0xff9c49);
        }
      }
  }
  box(-9.45, 4.3, 0, 5.7, 1.2, 5.3, cedar);
  box(-9.45, 4.98, 0, 6, 0.19, 5.6, snow);
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const window = box(-11.5 + 0.8 * i, 4.35, s * 2.66, 0.39, 0.39, 0.09, black);
      window.material.emissive.setHex(0xffb65b);
    }
  for (const x of [4, -3]) {
    box(x, 4.08, 0, 2.5, 1, 3.4, cedar);
    box(x, 4.6, 0, 2.62, 0.16, 3.7, snow);
  }
  pole(v(10, 3.6, 0), v(24, 8.3, 0), 0.21, cedar, 0.33);
  rope(v(14, 1.1, 0), v(24, 8.3, 0));
  for (const [x, height, span] of [
    [-8.7, 20, 4.6],
    [-0.6, 28, 8.7],
    [8.4, 25, 7.2],
  ]) {
    const mast = (t) => v(x - t * 0.6, 4 + height * t, 0);
    pole(mast(-0.02), mast(1), 0.27, cedar, 0.22);
    for (const level of [0.46, 0.74]) {
      box(
        x - 0.6 * level,
        mast(level).y,
        0,
        level > 0.5 ? 1 : 1.6,
        0.18,
        level > 0.5 ? 1.9 : 3.1,
        black,
      );
      pole(mast(level - 0.03), mast(level + 0.032), 0.23, black);
    }
    for (const s of [-1, 1]) {
      const foot = (j) => v(x - 2.55 + j * 0.55, 4, s * width((x - 2.55 + j * 0.55) / 14.7));
      const top = mast(0.47);
      top.z = s * 0.89;
      for (let j = 0; j <= 6; j++) {
        rope(foot(j), top);
        if (j < 3) rope(foot(j), mast(0.76));
      }
      for (let j = 1; j <= 25; j++)
        rope(foot(0).lerp(top, j / 26), foot(6).lerp(top, j / 26), 0.04);
      rope(mast(0.97), v(x - 4.2, 4, s * 3.2), 0.42);
      rope(mast(0.82), v(x + 2.5, 4, s * 3.4), 0.21);
    }
    for (const [level, size] of [
      [0.39, 1],
      [0.67, 0.8],
      [0.85, 0.58],
    ]) {
      const tip = (s) => mast(level).add(v(-s * span * size * 0.23, 0, s * span * size));
      pole(tip(-1), tip(1), 0.117, black, 1);
      for (const s of [-1, 1]) {
        rope(tip(s), mast(level + 0.13));
        rope(tip(s), v(x - 4, 4, s * 3), 0.4);
        rope(tip(s), v(x + 3, 4, s * 3), 0.3);
        rope(tip(s), mast(level), 0.5);
        for (let i = 0; i < 8; i++) {
          const a = tip((s * i) / 8),
            b = tip((s * (i + 1)) / 8);
          a.y += 0.17;
          b.y += 0.17;
          pole(a, b, size * (0.21 + 0.036 * Math.sin(i * 2)), i % 2 ? canvas : 0xddd4c3, 0.85);
        }
      }
    }
    if (x < 5) for (const h of [0.48, 0.75, 0.96]) rope(mast(h), v(x + 9, 4 + h * 15, 0), 0.51);
    else for (const h of [0.48, 0.74, 0.96]) rope(mast(h), v(14 + h * 10, 3 + h * 5.3, 0), 0.24);
  }
  pole(v(-8, 7, 0), v(-15.5, 12, 0), 0.095);
  rope(v(-15.5, 12, 0), v(-9, 20, 0));
  const flag = new T.BufferGeometry();
  flag.setAttribute(
    "position",
    new T.Float32BufferAttribute([-1.2, 32, 0, -5.2, 31, 0.2, -1.2, 31, 0], 3),
  );
  flag.computeVertexNormals();
  part(flag, 0xb73528, 0, 0, 0);
  const rig = new T.BufferGeometry();
  rig.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
  rig.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  ship.add(
    new T.LineSegments(
      rig,
      new T.LineBasicMaterial({ vertexColors: true, opacity: 0.8, transparent: true }),
    ),
  );
  return ship;
}
const noise = `float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(41.63,289.17)))*4582.1345);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}float fbm(vec2 p){float n=0.;float a=.5;for(int i=0;i<6;i++){n+=a*noise(p);p=mat2(1.6,-1.25,1.25,1.6)*p;a*=.5;}return n;}`;
const vertexShader = `varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`;
export function createOcean(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.15, 2800),
    mirror = camera.clone();
  const reflection = new T.WebGLRenderTarget(1024, 640);
  const uniforms = {
    time: { value: 0 },
    reflected: { value: reflection.texture },
    resolution: { value: new T.Vector2() },
  };
  function surface(geometry, shader) {
    const o = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms,
        vertexShader,
        fragmentShader: `varying vec3 world;uniform float time;uniform vec2 resolution;uniform sampler2D reflected;${noise}void main(){${shader}\n#include <colorspace_fragment>\n}`,
      }),
    );
    scene.add(o);
    return o;
  }
  surface(
    new T.SphereGeometry(1580, 40, 32),
    `vec3 d=normalize(world-cameraPosition);float h=max(d.y,0.);vec3 sun=normalize(vec3(-.1,.092,-1.));float s=distance(d,sun);vec2 p=d.xz/(h+.075);float a=fbm(p*.98+time*.004);float n=fbm(p*1.75+vec2(a*2.,a));vec3 sky=mix(vec3(.93,.76,.53),vec3(.074,.226,.363),smoothstep(0.,.55,h));sky=mix(sky,mix(vec3(.96,.81,.69),vec3(.12,.22,.29),smoothstep(.32,.76,n)),smoothstep(.25,.6,n)*.91);sky+=vec3(1.,.55,.22)*exp(-4.*s)*1.55+vec3(1.8)*(1.-smoothstep(.022,.024,s));sky=mix(vec3(.66,.74,.76),sky,smoothstep(.0,.05,h));gl_FragColor=vec4(sky,1.);`,
  );
  const water = surface(
    new T.PlaneGeometry(2100, 2100),
    `vec2 p=world.xz;float dist=distance(world,cameraPosition);float wave=fbm(p*vec2(.32,1.35)+time*.22);float fine=noise(p*vec2(2.,9.)+wave*4.+time*.48);vec2 uv=gl_FragCoord.xy/resolution;uv.y=1.-uv.y;uv+=vec2(fine-.5,wave-.5)*vec2(.008,.096)*min(1.,70./dist);vec3 sky=texture2D(reflected,uv).rgb;float frost=smoothstep(.61,.68,fbm(p*.055+wave*.16));vec3 col=mix(vec3(.011,.074,.107),sky,.28+.51*smoothstep(22.,140.,dist)+.09*fine);col=mix(col,vec3(.46,.66,.73)*(.5+fine*.45),frost*.7);col+=.25*smoothstep(.9,1.,fine)*wave;gl_FragColor=vec4(mix(col,vec3(.66,.74,.76),smoothstep(150.,410.,dist)),1.);`,
  );
  water.rotation.x = -Math.PI / 2;
  scene.fog = new T.FogExp2(0xc6d6de, 0.0056);
  scene.add(new T.HemisphereLight(0xd9f2ff, 0x719ab3, 1.6));
  const light = new T.DirectionalLight(0xffd9a0, 2.45);
  light.position.set(-90, 45, -70);
  scene.add(light);
  const ship = vessel();
  scene.add(ship);
  let seed = 1848;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const ice = new T.InstancedMesh(
      new T.CylinderGeometry(0.89, 1, 0.9, 7),
      new T.MeshStandardMaterial({ flatShading: true, roughness: 0.87 }),
      2300,
    ),
    tmp = new T.Object3D();
  for (let i = 0; i < ice.count; i++) {
    const ang = rand() * 6.28,
      rad = 9 + Math.pow(rand(), 1.5) * 305,
      s = 0.48 + rand() ** 2 * (rad * 0.079 + 1.6);
    tmp.position.set(Math.cos(ang) * (rad + 13), -0.09, Math.sin(ang) * rad);
    tmp.rotation.set((rand() - 0.5) * 0.15, rand() * 6, (rand() - 0.5) * 0.12);
    tmp.scale.set(s, s * (0.08 + rand() * 0.15) + 0.35, s * (0.27 + rand() * 0.58));
    tmp.updateMatrix();
    ice.setMatrixAt(i, tmp.matrix);
    ice.setColorAt(
      i,
      new T.Color().setHSL(0.543 + rand() * 0.02, 0.18 + rand() * 0.3, 0.6 + rand() * 0.37),
    );
  }
  scene.add(ice);
  let theta, radius, elevation;
  function reset() {
    theta = 0.32;
    radius = innerWidth < 700 ? 86 : 62;
    elevation = 0.125;
  }
  reset();
  function zoom(f) {
    radius = Math.max(26, Math.min(135, radius / f));
  }
  let prev = null;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    prev = e;
  };
  canvas.onpointermove = (e) => {
    if (prev) {
      theta -= (e.clientX - prev.clientX) * 0.008;
      elevation = Math.max(0.02, Math.min(1.36, elevation + (e.clientY - prev.clientY) * 0.005));
      prev = e;
    }
  };
  canvas.onpointerup = canvas.onpointercancel = () => (prev = null);
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.0015));
  };
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.getDrawingBufferSize(uniforms.resolution.value);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  function render(time, k, cover = 1) {
    ice.count = Math.round(2300 * cover);
    light.intensity = 1.3 + 1.15 * cover;
    uniforms.time.value = time;
    ship.rotation.x = Math.sin(time * 0.57) * 0.012;
    ship.position.y = Math.sin(time * 0.63) * 0.075;
    ice.position.x = -k * 0.009;
    ice.position.z = k * 0.004;
    const look = v(innerWidth < 700 ? 0 : -6, innerWidth < 700 ? 6 : 12, 0);
    camera.position.set(
      radius * Math.sin(theta) * Math.cos(elevation),
      radius * Math.sin(elevation),
      radius * Math.cos(theta) * Math.cos(elevation),
    );
    camera.lookAt(look);
    mirror.copy(camera);
    mirror.position.y *= -1;
    mirror.up.set(0, 1, 0);
    mirror.lookAt(look.x, -look.y, look.z);
    water.visible = false;
    renderer.setRenderTarget(reflection);
    renderer.render(scene, mirror);
    water.visible = true;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
  return { render, resize, zoom, reset };
}
