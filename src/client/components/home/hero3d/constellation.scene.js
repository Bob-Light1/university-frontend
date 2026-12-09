/**
 * @file constellation.scene.js
 * @description WebGL rendering of the hero constellation (three.js, no React).
 * Loaded on demand by Hero3D, only after the capability gate allowed it.
 *
 * Everything is procedural — no model, texture or font is fetched — so the
 * scene adds no request beyond its own script chunk. The system aligns itself
 * on the static poster's box (`anchor`): CSS decides where the constellation
 * sits, the scene only reads it, so layout, breakpoints and RTL stay in CSS.
 *
 * Budget: one canvas, ~12 draw calls, ≤ 1.75 device-pixel ratio. The device is
 * judged on at most one second of real frames (median frame time, so a stray
 * long task elsewhere on the page does not condemn a capable GPU): a slow
 * device drops to a lighter quality, then gives up (`onDegrade`) and the poster
 * remains. The judgement is bounded in time on purpose — a weak device must not
 * pay seconds of jank for a decoration. Rendering stops whenever the hero is
 * off screen, the tab is hidden or the visitor paused the motion.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color,
  EdgesGeometry, Euler, Group, IcosahedronGeometry, LineBasicMaterial, LineLoop,
  LineSegments, MathUtils, Mesh, PerspectiveCamera, Points, Scene, ShaderMaterial,
  SRGBColorSpace, Sprite, SpriteMaterial, Vector3, WebGLRenderer,
} from 'three';
import {
  buildLayout, seededRandom,
  CORE_RADIUS, SCENE_PALETTE, SYSTEM_TILT, VIEW_EXTENT,
} from './constellationLayout';

const FOV = 35;
const CAMERA_Z = 16;
const MAX_PIXEL_RATIO = 1.75;
const INTRO_SECONDS = 2.4;
const MAX_STREAMS = 28;
const STREAM_PARTICLES = Object.freeze({ high: 14, low: 6 });
const STARS = Object.freeze({ high: 900, low: 380 });
const RING_SEGMENTS = 160;
/** Frames ignored (shader compilation), then a judgement round: whichever comes first. */
const WARMUP_FRAMES = 3;
const JUDGE_FRAMES = 45;
const JUDGE_SECONDS = 1;
/** Below this, full quality drops to the lighter one. */
const LOW_FPS = 45;
/** Below this at full quality, or below LOW_QUALITY_MIN_FPS once lightened, the poster stays. */
const GIVE_UP_FPS = 30;
const LOW_QUALITY_MIN_FPS = 40;
/** A frame longer than this is a suspended tab, not a measurement. */
const MAX_FRAME_SECONDS = 2;

/** A soft radial dot drawn once on a 2D canvas: the glow of every sprite. */
function glowTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.18, 'rgba(255,255,255,0.6)');
  gradient.addColorStop(0.48, 'rgba(255,255,255,0.12)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Additive round points with per-vertex size and alpha; stars also twinkle. */
function pointMaterial(color, twinkle) {
  return new ShaderMaterial({
    uniforms: {
      uColor: { value: new Color(color) },
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        float twinkle = ${twinkle ? '0.6 + 0.4 * sin(uTime * (0.5 + aAlpha * 1.6) + aAlpha * 37.0)' : '1.0'};
        vAlpha = aAlpha * twinkle;
        gl_PointSize = aSize * uPixelRatio * (${CAMERA_Z.toFixed(1)} / -viewPosition.z);
        gl_Position = projectionMatrix * viewPosition;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float falloff = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(uColor, falloff * falloff * vAlpha);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

/** Faceted crystal: flat normals from screen derivatives, warm core, pale rim. */
function coreMaterial() {
  return new ShaderMaterial({
    uniforms: {
      uInner: { value: new Color(SCENE_PALETTE.core) },
      uEdge: { value: new Color(SCENE_PALETTE.coreEdge) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vView;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vView = viewPosition.xyz;
        gl_Position = projectionMatrix * viewPosition;
      }`,
    fragmentShader: `
      uniform vec3 uInner;
      uniform vec3 uEdge;
      uniform float uTime;
      varying vec3 vView;
      void main() {
        vec3 normal = normalize(cross(dFdx(vView), dFdy(vView)));
        float facing = abs(dot(normal, normalize(-vView)));
        float rim = pow(1.0 - facing, 1.5);
        float sheen = 0.5 + 0.5 * sin(dot(normal, vec3(0.6, 0.8, 0.2)) * 7.0 + uTime * 0.9);
        vec3 color = mix(uInner * (0.5 + 0.45 * sheen), uEdge, rim);
        gl_FragColor = vec4(color, 0.95);
        #include <colorspace_fragment>
      }`,
    transparent: true,
  });
}

/**
 * Mount the scene on a canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {object} options
 * @param {number} [options.campusCount] — bodies on the outer orbit (real campuses)
 * @param {Element} [options.anchor] — element whose box the system fills (the poster)
 * @param {number} [options.settleAfter] — seconds of motion before holding still (0 = never)
 * @param {boolean} [options.adaptive] — measure the device and degrade when it is slow
 * @param {() => void} [options.onReady] — first frame drawn: reveal the canvas
 * @param {(reason: string) => void} [options.onDegrade] — the scene gave up; dispose it
 * @returns {null | { setPointer: Function, setScroll: Function, setActive: Function,
 *   setPaused: Function, dispose: Function }}
 */
export function mountConstellation(canvas, options = {}) {
  const { campusCount = 0, anchor = null, settleAfter = 0, adaptive = true, onReady = () => {}, onDegrade = () => {} } = options;
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  renderer.setClearColor(0x000000, 0);

  const owned = [];
  const own = (resource) => { owned.push(resource); return resource; };
  const random = seededRandom(0xa11ce);
  const glow = own(glowTexture());
  const sprite = (color, scale, opacity) => {
    const item = new Sprite(own(new SpriteMaterial({
      map: glow, color, transparent: true, opacity, depthWrite: false, blending: AdditiveBlending,
    })));
    item.scale.setScalar(scale);
    return item;
  };

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 200);
  camera.position.set(0, 0, CAMERA_Z);

  // ── Star field (behind and around the hero, not part of the system) ──────
  const starGeometry = own(new BufferGeometry());
  {
    const positions = new Float32Array(STARS.high * 3);
    const sizes = new Float32Array(STARS.high);
    const alphas = new Float32Array(STARS.high);
    for (let index = 0; index < STARS.high; index += 1) {
      positions.set([(random() * 2 - 1) * 42, (random() * 2 - 1) * 24, -6 - random() * 40], index * 3);
      sizes[index] = 2 + random() * 3.6;
      alphas[index] = 0.18 + random() * 0.72;
    }
    starGeometry.setAttribute('position', new BufferAttribute(positions, 3));
    starGeometry.setAttribute('aSize', new BufferAttribute(sizes, 1));
    starGeometry.setAttribute('aAlpha', new BufferAttribute(alphas, 1));
  }
  const starMaterial = own(pointMaterial(SCENE_PALETTE.star, true));
  const stars = new Points(starGeometry, starMaterial);
  scene.add(stars);

  // ── System: anchored on the poster, tilted toward the viewer ─────────────
  const anchorGroup = new Group();
  const system = new Group();
  system.rotation.x = SYSTEM_TILT;
  anchorGroup.add(system);
  scene.add(anchorGroup);

  const coreGeometry = own(new IcosahedronGeometry(CORE_RADIUS, 1));
  const coreShader = own(coreMaterial());
  const core = new Mesh(coreGeometry, coreShader);
  core.add(new LineSegments(own(new EdgesGeometry(coreGeometry, 1)), own(new LineBasicMaterial({
    color: SCENE_PALETTE.coreEdge, transparent: true, opacity: 0.42, blending: AdditiveBlending, depthWrite: false,
  }))));
  system.add(core);
  system.add(sprite(SCENE_PALETTE.core, CORE_RADIUS * 6, 0.8));
  system.add(sprite(SCENE_PALETTE.halo, VIEW_EXTENT.x * 2.6, 0.2));

  const ringMaterial = own(new LineBasicMaterial({
    color: SCENE_PALETTE.ring, transparent: true, opacity: 0.3, depthWrite: false,
  }));
  const campusMaterial = own(pointMaterial(SCENE_PALETTE.campus, false));
  const layout = buildLayout(campusCount);
  /** Every body that sends a stream: its orbit group and its local position. */
  const emitters = [];
  const orbits = layout.orbits.map((orbit) => {
    const group = new Group();
    group.rotation.order = 'ZYX';
    group.rotation.z = orbit.tiltZ;
    system.add(group);

    const ring = new Float32Array(RING_SEGMENTS * 3);
    for (let step = 0; step < RING_SEGMENTS; step += 1) {
      const angle = (step / RING_SEGMENTS) * Math.PI * 2;
      ring.set([orbit.radius * Math.cos(angle), 0, orbit.radius * Math.sin(angle)], step * 3);
    }
    const ringGeometry = own(new BufferGeometry());
    ringGeometry.setAttribute('position', new BufferAttribute(ring, 3));
    group.add(new LineLoop(ringGeometry, ringMaterial));

    const campuses = orbit.bodies.filter((body) => body.kind === 'campus');
    for (const body of orbit.bodies) {
      const local = new Vector3(orbit.radius * Math.cos(body.angle), 0, orbit.radius * Math.sin(body.angle));
      if (body.kind === 'role') {
        const holder = new Group();
        holder.position.copy(local);
        holder.add(sprite(SCENE_PALETTE.roles[body.key], 1.25, 0.9));
        holder.add(sprite('#ffffff', 0.3, 1));
        group.add(holder);
      }
      if (emitters.length < MAX_STREAMS) emitters.push({ group, local });
    }
    if (campuses.length) {
      const positions = new Float32Array(campuses.length * 3);
      campuses.forEach((body, index) => positions.set(
        [orbit.radius * Math.cos(body.angle), 0, orbit.radius * Math.sin(body.angle)], index * 3,
      ));
      const geometry = own(new BufferGeometry());
      geometry.setAttribute('position', new BufferAttribute(positions, 3));
      geometry.setAttribute('aSize', new BufferAttribute(new Float32Array(campuses.length).fill(9), 1));
      geometry.setAttribute('aAlpha', new BufferAttribute(new Float32Array(campuses.length).fill(0.95), 1));
      group.add(new Points(geometry, campusMaterial));
    }
    return { group, speed: orbit.speed };
  });

  // ── Streams: particles travelling between each body and the core ─────────
  // Laid out particle-major (index = k × streams + s) so that a draw range
  // keeps whole "layers" of particles when the quality drops.
  const streamCount = emitters.length;
  const perStream = STREAM_PARTICLES.high;
  const streamGeometry = own(new BufferGeometry());
  const streamPositions = new Float32Array(Math.max(streamCount * perStream, 1) * 3);
  const streamAlphas = new Float32Array(Math.max(streamCount * perStream, 1));
  const streamSizes = new Float32Array(Math.max(streamCount * perStream, 1));
  const streamSeeds = new Float32Array(Math.max(streamCount * perStream, 1));
  const streamSpeeds = emitters.map(() => 0.14 + random() * 0.16);
  for (let index = 0; index < streamSeeds.length; index += 1) {
    streamSeeds[index] = random();
    streamSizes[index] = 2 + random() * 2.4;
  }
  streamGeometry.setAttribute('position', new BufferAttribute(streamPositions, 3));
  streamGeometry.setAttribute('aAlpha', new BufferAttribute(streamAlphas, 1));
  streamGeometry.setAttribute('aSize', new BufferAttribute(streamSizes, 1));
  const streamMaterial = own(pointMaterial(SCENE_PALETTE.stream, false));
  const streams = new Points(streamGeometry, streamMaterial);
  streams.frustumCulled = false;
  system.add(streams);

  const pointMaterials = [starMaterial, campusMaterial, streamMaterial];
  const endpoint = new Vector3();
  const control = new Vector3();
  const euler = new Euler(0, 0, 0, 'ZYX');

  function updateStreams(time) {
    for (let s = 0; s < streamCount; s += 1) {
      const { group, local } = emitters[s];
      euler.copy(group.rotation);
      endpoint.copy(local).applyEuler(euler);
      control.copy(endpoint).multiplyScalar(0.5);
      control.y += 0.35 + endpoint.length() * 0.09;
      const inward = s % 2 === 0;
      for (let k = 0; k < perStream; k += 1) {
        const index = k * streamCount + s;
        let u = (streamSeeds[index] + time * streamSpeeds[s]) % 1;
        if (!inward) u = 1 - u;
        const inverse = 1 - u;
        // Quadratic Bézier from the body (u = 0) to the core (u = 1, origin).
        const a = inverse * inverse;
        const b = 2 * inverse * u;
        streamPositions[index * 3] = a * endpoint.x + b * control.x;
        streamPositions[index * 3 + 1] = a * endpoint.y + b * control.y;
        streamPositions[index * 3 + 2] = a * endpoint.z + b * control.z;
        streamAlphas[index] = Math.sin(u * Math.PI) * 0.85;
      }
    }
    streamGeometry.attributes.position.needsUpdate = true;
    streamGeometry.attributes.aAlpha.needsUpdate = true;
  }

  // ── Layout: fill the poster's box, whatever CSS decided ──────────────────
  let quality = 'high';
  let width = 1;
  let height = 1;
  function fitToAnchor() {
    const box = canvas.getBoundingClientRect();
    const target = anchor?.getBoundingClientRect();
    if (!box.height || !target?.width) return;
    const worldPerPixel = (2 * CAMERA_Z * Math.tan(MathUtils.degToRad(FOV / 2))) / box.height;
    const centerX = target.left + target.width / 2 - box.left;
    const centerY = target.top + target.height / 2 - box.top;
    anchorGroup.position.set((centerX - box.width / 2) * worldPerPixel, -(centerY - box.height / 2) * worldPerPixel, 0);
    anchorGroup.scale.setScalar((target.width / (VIEW_EXTENT.x * 2)) * worldPerPixel);
  }
  function resize() {
    const box = canvas.parentElement?.getBoundingClientRect() ?? canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(box.width));
    height = Math.max(1, Math.round(box.height));
    const ratio = Math.min(window.devicePixelRatio || 1, quality === 'high' ? MAX_PIXEL_RATIO : 1);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    for (const material of pointMaterials) material.uniforms.uPixelRatio.value = ratio;
    fitToAnchor();
    if (!running) draw();
  }

  // ── Motion state ─────────────────────────────────────────────────────────
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let scroll = 0;
  let elapsed = 0;
  let awakeUntil = settleAfter || Infinity;
  let active = true;
  let paused = false;
  let visible = !document.hidden;
  let running = false;
  let disposed = false;
  let ready = false;
  let frame = 0;
  let last = 0;
  let measured = [];
  let measuredTime = 0;
  let judged = false;

  function step(dt) {
    elapsed += dt;
    const ease = 1 - Math.exp(-dt * 3.5);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;
    const intro = Math.min(elapsed / INTRO_SECONDS, 1);
    const grow = 1 - (1 - intro) ** 3;
    system.scale.setScalar(0.72 + 0.28 * grow);
    system.rotation.x = SYSTEM_TILT + pointer.y * 0.12;
    system.rotation.y = pointer.x * 0.24 + scroll * 0.5;
    for (const orbit of orbits) orbit.group.rotation.y -= orbit.speed * dt * (0.35 + 0.65 * grow);
    core.rotation.y += dt * 0.18;
    core.rotation.x += dt * 0.07;
    stars.rotation.z = elapsed * 0.004 + pointer.x * 0.02;
    stars.position.x = -pointer.x * 0.6;
    stars.position.y = -pointer.y * 0.4;
    camera.position.z = CAMERA_Z - scroll * 4.5;
    coreShader.uniforms.uTime.value = elapsed;
    starMaterial.uniforms.uTime.value = elapsed;
    updateStreams(elapsed);
  }

  function draw() {
    if (disposed) return;
    renderer.render(scene, camera);
  }

  function lowerQuality() {
    quality = 'low';
    starGeometry.setDrawRange(0, STARS.low);
    streamGeometry.setDrawRange(0, STREAM_PARTICLES.low * streamCount);
    resize();
  }

  /**
   * Judge the device on real frame times (not the capped animation step). A
   * round ends after JUDGE_FRAMES frames or JUDGE_SECONDS, whichever is first,
   * so a two-frames-per-second device is let go after one second, not sixty frames.
   */
  function judge(frameSeconds) {
    if (judged || !adaptive) return;
    frame += 1;
    if (frame <= WARMUP_FRAMES) return;
    measured.push(frameSeconds);
    measuredTime += frameSeconds;
    if (measured.length < JUDGE_FRAMES && measuredTime < JUDGE_SECONDS) return;
    const sorted = measured.sort((a, b) => a - b);
    const fps = 1 / Math.max(sorted[Math.floor(sorted.length / 2)], 1e-3);
    measured = [];
    measuredTime = 0;
    const floor = quality === 'high' ? GIVE_UP_FPS : LOW_QUALITY_MIN_FPS;
    if (fps < floor) {
      judged = true;
      onDegrade('slow-device');
    } else if (fps < LOW_FPS && quality === 'high') {
      lowerQuality();
    } else {
      judged = true;
    }
  }

  const shouldRun = () => !disposed && active && visible && !paused && elapsed < awakeUntil;
  let handle = 0;
  function tick(now) {
    if (!running) return;
    const frameSeconds = Math.min((now - last) / 1000, MAX_FRAME_SECONDS);
    const dt = Math.min(frameSeconds, 0.05);
    last = now;
    step(dt);
    draw();
    // Revealed at once, not after the judgement: an invisible canvas is not
    // composited, so its frames would be measured fast on any device.
    if (!ready) { ready = true; onReady(); }
    judge(frameSeconds);
    if (!shouldRun()) { running = false; return; }
    handle = requestAnimationFrame(tick);
  }
  function start() {
    if (running || !shouldRun()) return;
    running = true;
    last = performance.now();
    handle = requestAnimationFrame(tick);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(handle);
  }

  const onVisibility = () => { visible = !document.hidden; if (visible) start(); else stop(); };
  const onContextLost = (event) => { event.preventDefault(); stop(); onDegrade('context-lost'); };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas.parentElement ?? canvas);
  if (anchor) observer.observe(anchor);
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', onContextLost);

  resize();
  updateStreams(0);
  start();

  return {
    /** Pointer position normalised to [-1, 1] on both axes. */
    setPointer(x, y) {
      pointer.tx = MathUtils.clamp(x, -1, 1);
      pointer.ty = MathUtils.clamp(y, -1, 1);
      if (settleAfter && elapsed >= awakeUntil) { awakeUntil = elapsed + 1.4; start(); }
    },
    /** Hero scroll progress in [0, 1]: the camera dives toward the core. */
    setScroll(progress) {
      scroll = MathUtils.clamp(progress, 0, 1);
      if (!running) { camera.position.z = CAMERA_Z - scroll * 4.5; draw(); }
    },
    /** Whether the hero is on screen. */
    setActive(value) { active = value; if (active) start(); else stop(); },
    /** The visitor's pause control. */
    setPaused(value) { paused = value; if (paused) stop(); else start(); },
    dispose() {
      if (disposed) return;
      stop();
      disposed = true;
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      for (const resource of owned) resource.dispose();
      renderer.dispose();
    },
  };
}
