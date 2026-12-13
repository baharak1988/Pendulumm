import * as THREE from "three";

export type QuestionItem = string | { text: string; link?: string };

export type PendulumColors = {
  bg: string;
  ink: string;
  paper: string;
  tile: string;
  bg2: string;
};

export type PendulumOptions = {
  questions: QuestionItem[];
  answer: string;
  answerLink?: string;
  colors: PendulumColors;
  wipe?: boolean;
  speed?: number;
  tileScale?: number;
  letters?: string;
  logo?: string;
  uppercase?: boolean;
};

export type Pendulum = {
  update: (next?: Partial<PendulumOptions>) => void;
  destroy: () => void;
};

export const DEFAULTS: PendulumOptions = {
  questions: [{ text: "کمک می‌خوای؟", link: "" }],
  answer: "با ما حله.",
  answerLink: "#",
  colors: { bg: "#ff6a2b", ink: "#3a1306", paper: "#fff8f1", tile: "#2a0c03", bg2: "#241008" },
  wipe: false,
  speed: 1,
  tileScale: 1,
  letters: "",
  logo: "",
  uppercase: false,
};

type NormQuestion = { text: string; link: string };

const norm = (qs?: QuestionItem[]): NormQuestion[] =>
  (qs || [])
    .map((q) => (typeof q === "string" ? { text: q, link: "" } : { text: q.text || "", link: q.link || "" }))
    .filter((q) => q.text.trim());

const detectSoftwareGl = (): boolean => {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") || probe.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
};

export function createPendulum(el: HTMLElement, options: Partial<PendulumOptions> = {}): Pendulum {
  let cfg: PendulumOptions = {
    ...DEFAULTS,
    ...options,
    colors: { ...DEFAULTS.colors, ...(options.colors || {}) },
  };

  const $ = <T extends Element>(s: string) => el.querySelector<T>(s);
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lineQ = $<HTMLElement>(".pd-q")!;
  const lineA = $<HTMLElement>(".pd-a")!;
  const qText = $<HTMLElement>("[data-q]")!;
  const aText = $<HTMLElement>("[data-a]")!;
  const sr = $<HTMLElement>("[data-sr]");
  const svg = $<SVGSVGElement>(".pd-cord")!;
  const cord = svg.querySelector("line")!;
  const knotDot = svg.querySelector("circle")!;
  const shadow = $<HTMLElement>(".pd-shadow")!;
  const wipe = $<HTMLElement>(".pd-wipe")!;
  const grab = $<HTMLElement>(".pd-grab")!;
  const hit = $<HTMLAnchorElement>(".pd-hit")!;
  const canvas = $<HTMLCanvasElement>("canvas.pd-gl")!;
  let questions: NormQuestion[] = [];

  /* ---------- three.js: the 3D tile ---------- */
  const isSoftwareGl = detectSoftwareGl();
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    el.classList.add("pd-still");
    return { update() {}, destroy() {} };
  }
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -2000, 2000);

  // Studio environment for glossy reflections
  const env = new THREE.Scene();
  const roomMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
  const roomGeo = new THREE.SphereGeometry(50, 32, 16);
  const room = new THREE.Mesh(roomGeo, roomMat);
  env.add(room);

  const softboxGeos: THREE.PlaneGeometry[] = [];
  const softboxMats: THREE.MeshBasicMaterial[] = [];
  const box = (w: number, h: number, p: [number, number, number], k: number) => {
    const g = new THREE.PlaneGeometry(w, h);
    const m = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xffffff).multiplyScalar(k),
      side: THREE.DoubleSide,
    });
    softboxGeos.push(g);
    softboxMats.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...p);
    mesh.lookAt(0, 0, 0);
    env.add(mesh);
    return mesh;
  };
  box(30, 10, [-10, 22, 16], 5);
  box(6, 30, [24, 0, 10], 2.2);
  const bounce = box(40, 14, [0, -20, 10], 1.1);

  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT: THREE.WebGLRenderTarget | null = null;
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
  dirLight.position.set(-1, 2, 3);
  scene.add(dirLight);

  const shape = new THREE.Shape();
  const h = 0.5;
  const r = 0.24;
  shape.moveTo(-h + r, -h);
  shape.lineTo(h - r, -h);
  shape.quadraticCurveTo(h, -h, h, -h + r);
  shape.lineTo(h, h - r);
  shape.quadraticCurveTo(h, h, h - r, h);
  shape.lineTo(-h + r, h);
  shape.quadraticCurveTo(-h, h, -h, h - r);
  shape.lineTo(-h, -h + r);
  shape.quadraticCurveTo(-h, -h, -h + r, -h);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 8,
    curveSegments: 24,
  });
  geo.translate(0, 0, -0.08);
  const body = new THREE.MeshPhysicalMaterial({
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.3,
  });

  const fc = document.createElement("canvas");
  fc.width = fc.height = 512;
  const faceTex = new THREE.CanvasTexture(fc);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const faceGeo = new THREE.PlaneGeometry(0.86, 0.86);
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: faceTex,
    transparent: true,
    roughness: 0.35,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    emissive: 0xffffff,
    emissiveMap: faceTex,
    emissiveIntensity: 0.25,
  });
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.position.z = 0.155;

  const loopGeo = new THREE.TorusGeometry(0.07, 0.022, 12, 32);
  const loopMat = new THREE.MeshPhysicalMaterial({ roughness: 0.3, metalness: 0.6 });
  const loop = new THREE.Mesh(loopGeo, loopMat);
  loop.position.set(0, 0.6, 0);

  const tile = new THREE.Group();
  tile.add(new THREE.Mesh(geo, body), face, loop);
  scene.add(tile);
  const loopTop = new THREE.Vector3(0, 0.67, 0);
  const _loopWorld = new THREE.Vector3();

  const shade = (hex: string, k: number) => {
    const c = new THREE.Color(hex);
    c.offsetHSL(0, 0, k);
    return `#${c.getHexString()}`;
  };
  const lum = (hex: string) => {
    const c = new THREE.Color(hex);
    return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  };

  let logoImg: HTMLImageElement | null = null;
  let logoSrc = "";
  const font = () => getComputedStyle(el).getPropertyValue("--pd-font").trim() || "sans-serif";

  function drawFace() {
    const x = fc.getContext("2d");
    if (!x) return;
    const { bg, paper } = cfg.colors;
    const letters = (cfg.letters || "").trim().slice(0, 3);
    x.clearRect(0, 0, 512, 512);
    if (logoImg) {
      const k = Math.min(360 / logoImg.width, 360 / logoImg.height);
      x.drawImage(
        logoImg,
        256 - (logoImg.width * k) / 2,
        256 - (logoImg.height * k) / 2,
        logoImg.width * k,
        logoImg.height * k
      );
    } else if (letters) {
      x.fillStyle = bg;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.direction = /[\u0600-\u06FF]/.test(letters) ? "rtl" : "ltr";
      x.font = `900 ${letters.length > 2 ? 170 : letters.length > 1 ? 220 : 280}px ${font()}`;
      x.fillText(letters, 256, 266);
    } else {
      x.strokeStyle = bg;
      x.lineWidth = 34;
      x.lineCap = "round";
      x.save();
      x.translate(256, 256);
      x.rotate(-0.5);
      x.beginPath();
      x.ellipse(0, 0, 150, 78, 0, 0.35, Math.PI * 2 - 0.35);
      x.stroke();
      x.restore();
      x.fillStyle = paper;
      x.beginPath();
      x.arc(256, 256, 54, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = bg;
      x.beginPath();
      x.arc(370, 168, 26, 0, Math.PI * 2);
      x.fill();
    }
    faceTex.needsUpdate = true;
  }

  function loadLogo() {
    if (cfg.logo === logoSrc) return;
    logoSrc = cfg.logo || "";
    if (!cfg.logo) {
      logoImg = null;
      drawFace();
      return;
    }
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      if (logoSrc === cfg.logo) {
        logoImg = im;
        drawFace();
      }
    };
    im.onerror = () => {
      logoImg = null;
      drawFace();
    };
    im.src = cfg.logo;
  }

  /* ---------- apply settings ---------- */
  let q = 0;
  type Box = { l: number; r: number; t: number; b: number };
  let widest: Box | null = null;

  function apply() {
    const { bg, bg2, ink, paper, tile: tileCol } = cfg.colors;
    const s = el.style;
    s.setProperty("--pd-bg", bg);
    s.setProperty("--pd-bg2", bg2);
    s.setProperty("--pd-ink", ink);
    s.setProperty("--pd-paper", paper);
    s.setProperty("--pd-tile", tileCol);
    s.setProperty("--pd-cord", shade(tileCol, -0.2));
    s.setProperty("--pd-qink", Math.abs(lum(paper) - lum(bg2)) > Math.abs(lum(bg) - lum(bg2)) ? paper : bg);
    el.classList.toggle("pd-wipe-on", !!cfg.wipe);
    el.classList.toggle("pd-upper", !!cfg.uppercase);

    questions = norm(cfg.questions);
    if (!questions.length) questions = [{ text: "کمک می‌خوای؟", link: "" }];
    q %= questions.length;
    qText.textContent = questions[q].text;
    aText.textContent = cfg.answer;
    if (sr) sr.textContent = `${questions.map((x) => x.text).join(" ")} ${cfg.answer}`;

    body.color.set(tileCol);
    loopMat.color.set(shade(tileCol, -0.2));
    room.material.color.set(bg).multiplyScalar(0.35);
    bounce.material.color.set(bg).multiplyScalar(1.1);
    const next = pmrem.fromScene(env, 0.03);
    scene.environment = next.texture;
    envRT?.dispose();
    envRT = next;

    drawFace();
    loadLogo();
    widest = null;
  }

  /* ---------- layout ---------- */
  let W = 1;
  let H = 1;
  let phone = false;
  let pivot = { x: 0, y: 0 };
  let L = 0;
  let amp = 0;
  let tileSize = 80;
  let shrink = 1;

  const inkRect = (n: HTMLElement) => {
    const rg = document.createRange();
    rg.selectNodeContents(n);
    return rg.getBoundingClientRect();
  };
  const tileSizeFor = () =>
    Math.min(phone ? Math.min(W * 0.18, 76) : Math.min(Math.max(W * 0.075, 84), 136), H * 0.15) *
    (cfg.tileScale ?? 1);
  const pivotY = () => -H * (phone ? 2 : 1.1);

  function measureAll(): Box {
    const hr = el.getBoundingClientRect();
    const keep = qText.textContent;
    let l = 1e9;
    let rr = -1e9;
    let t = 1e9;
    let b = -1e9;
    const take = (x: DOMRect) => {
      l = Math.min(l, x.left - hr.left);
      rr = Math.max(rr, x.right - hr.left);
      t = Math.min(t, x.top - hr.top);
      b = Math.max(b, x.bottom - hr.top);
    };
    for (const x of questions) {
      qText.textContent = x.text;
      take(inkRect(qText));
    }
    qText.textContent = keep;
    take(inkRect(aText));
    const box = { l, r: rr, t, b };
    widest = box;
    return box;
  }

  function textBox(): Box {
    if (widest) return widest;
    shrink = 1;
    el.style.setProperty("--pd-shrink", "1");
    let box = measureAll();
    for (let i = 0; i < 6; i++) {
      box = measureAll();
      const ts = tileSizeFor();
      const py = pivotY();
      const Lt = box.b + ts * 1.05 - py;
      const need = Math.atan((Math.max(W / 2 - box.l, box.r - W / 2) + (phone ? 12 : 26)) / (box.t - py));
      const can = Math.asin(Math.min(0.98, (W / 2 - ts * (phone ? 0.5 : 0.75)) / Lt));
      const foot = $(".pd-foot");
      const floor = foot ? foot.getBoundingClientRect().top - el.getBoundingClientRect().top - 10 : H - 10;
      const low = box.b + ts * 1.75;
      if (need <= can && low <= floor) break;
      const kw = need > can ? Math.tan(can) / Math.tan(need) : 1;
      const kh = low > floor ? Math.max(0.5, (floor - ts * 1.75 - box.t) / Math.max(1, box.b - box.t)) : 1;
      shrink = Math.max(0.5, shrink * Math.max(0.6, Math.min(kw, kh)) * 0.99);
      el.style.setProperty("--pd-shrink", String(shrink));
      if (shrink <= 0.5) {
        box = measureAll();
        break;
      }
    }
    return box;
  }

  function layout() {
    W = el.clientWidth || 1;
    H = el.clientHeight || 1;
    phone = W < 700;
    widest = null;
    renderer.setSize(W, H, false);
    camera.left = 0;
    camera.right = W;
    camera.top = 0;
    camera.bottom = -H;
    camera.updateProjectionMatrix();
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    fit(true);
  }

  function fit(snap: boolean) {
    tileSize = tileSizeFor();
    const tb = textBox();
    pivot = { x: W / 2, y: pivotY() };
    const Lt = tb.b + tileSize * 1.05 - pivot.y;
    let a = Math.atan((Math.max(W / 2 - tb.l, tb.r - W / 2) + (phone ? 12 : 26)) / (tb.t - pivot.y));
    a = Math.min(a, Math.asin(Math.min(0.98, (W / 2 - tileSize * (phone ? 0.5 : 0.75)) / Lt)));
    L = snap || !L ? Lt : L + (Lt - L) * 0.15;
    amp = snap || !amp ? a : amp + (a - amp) * 0.15;
  }

  const ro = new ResizeObserver(() => layout());
  ro.observe(el);
  const refit = () => {
    widest = null;
    drawFace();
  };
  document.fonts?.addEventListener?.("loadingdone", refit);

  /* ---------- physics ---------- */
  let phase = 0;
  let kick = 0;
  let kickV = 0;
  let theta = 0;
  let omega = 0;
  let lastSide = 1;
  let dragging: { theta: number } | null = null;
  let hist: { t: number; a: number }[] = [];

  function step(dt: number) {
    phase += (Math.PI * 2 * dt) / (3.4 / (cfg.speed ?? 1));
    const steady = REDUCED ? amp : amp * Math.sin(phase);
    if (dragging) {
      kick = dragging.theta - steady;
      kickV = 0;
    } else {
      kickV += (-kick * 7 - kickV * 1.1) * dt;
      kick += kickV * dt;
    }
    const prev = theta;
    theta = Math.max(-1.2, Math.min(1.2, steady + kick));
    omega = (theta - prev) / Math.max(1e-4, dt);
  }

  function half(dx: number, dy: number, keepRight: boolean) {
    const pts: [number, number][] = [
      [0, 0],
      [W, 0],
      [W, H],
      [0, H],
    ];
    const out: [number, number][] = [];
    const px = pivot.x;
    const py = pivot.y;
    const side = (x: number, y: number) => (dx * (y - py) - dy * (x - px)) * (keepRight ? -1 : 1);
    for (let i = 0; i < 4; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % 4];
      const sa = side(a[0], a[1]);
      const sb = side(b[0], b[1]);
      if (sa >= 0) out.push(a);
      if ((sa >= 0) !== (sb >= 0)) {
        const t = sa / (sa - sb);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out.length
      ? `polygon(${out.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`
      : "polygon(0 0,0 0,0 0)";
  }

  /* ---------- drag & throw ---------- */
  const local = (e: PointerEvent) => {
    const b = el.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  const down = (e: PointerEvent) => {
    dragging = { theta };
    hist = [];
    grab.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!dragging) return;
    const p = local(e);
    dragging.theta = Math.atan2(p.x - pivot.x, p.y - pivot.y);
    hist.push({ t: performance.now(), a: dragging.theta });
    if (hist.length > 6) hist.shift();
  };
  const release = () => {
    if (!dragging) return;
    const v =
      hist.length > 1
        ? (hist[hist.length - 1].a - hist[0].a) / Math.max(0.016, (hist[hist.length - 1].t - hist[0].t) / 1000)
        : 0;
    dragging = null;
    kickV = Math.max(-6, Math.min(6, v));
  };

  grab.addEventListener("pointerdown", down);
  grab.addEventListener("pointermove", move);
  grab.addEventListener("pointerup", release);
  grab.addEventListener("pointercancel", release);

  let lastHref = "";
  const setLink = (showingQ: boolean) => {
    const href = (showingQ && questions[q].link) || cfg.answerLink || "#";
    if (href !== lastHref) {
      hit.setAttribute("href", href);
      lastHref = href;
    }
    hit.setAttribute("aria-label", showingQ ? questions[q].text : cfg.answer);
  };

  /* ---------- animation loop ---------- */
  let visible = true;
  let raf = 0;
  let swTimer = 0;
  let last = performance.now();
  let alive = true;

  const scheduleNext = () => {
    if (!visible || !alive) return;
    if (isSoftwareGl) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === "function") {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (!alive || !visible) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            swTimer = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            swTimer = window.setTimeout(() => {
              raf = requestAnimationFrame(frame);
            }, 40);
          }
        };
        swTimer = window.setTimeout(poll, 5);
        return;
      }
    }
    raf = requestAnimationFrame(frame);
  };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf && alive) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });
  io.observe(el);

  function frame(now: number) {
    raf = 0;
    if (!visible || !alive) return;
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    fit(false);
    step(dt);

    const tx = pivot.x + Math.sin(theta) * L;
    const ty = pivot.y + Math.cos(theta) * L;

    tile.position.set(tx, -ty, 0);
    tile.scale.setScalar(tileSize);
    tile.rotation.set(0.1 + omega * 0.03, -theta * 0.45 + omega * 0.08, theta);
    tile.updateMatrixWorld();

    _loopWorld.copy(loopTop).applyMatrix4(tile.matrixWorld);
    const kx = _loopWorld.x;
    const ky = -_loopWorld.y;
    cord.setAttribute("x1", String(pivot.x));
    cord.setAttribute("y1", String(pivot.y));
    cord.setAttribute("x2", String(kx));
    cord.setAttribute("y2", String(ky));
    knotDot.setAttribute("cx", String(kx));
    knotDot.setAttribute("cy", String(ky));

    const len = Math.hypot(kx - pivot.x, ky - pivot.y) || 1;
    const dx = (kx - pivot.x) / len;
    const dy = (ky - pivot.y) / len;
    const qClip = half(dx, dy, true);
    lineQ.style.clipPath = qClip;
    lineA.style.clipPath = half(dx, dy, false);
    wipe.style.clipPath = cfg.wipe ? qClip : "";

    const side = Math.sign(omega);
    if (side < 0 && lastSide > 0 && theta > amp * 0.55 && !dragging && questions.length > 1) {
      q = (q + 1) % questions.length;
      qText.textContent = questions[q].text;
    }
    if (side) lastSide = side;
    setLink(theta < 0);

    shadow.style.width = shadow.style.height = `${tileSize * 1.1}px`;
    shadow.style.transform = `translate(${tx - tileSize * 0.27}px, ${ty - tileSize * 0.13}px) rotate(${theta}rad)`;
    grab.style.width = grab.style.height = `${tileSize * 1.3}px`;
    grab.style.transform = `translate(${tx - tileSize * 0.65}px, ${ty - tileSize * 0.65}px)`;

    renderer.render(scene, camera);
    scheduleNext();
  }

  apply();
  layout();
  el.classList.add("pd-on");
  document.fonts?.ready.then(() => {
    if (alive) {
      refit();
      layout();
    }
  });
  raf = requestAnimationFrame(frame);

  return {
    update(next: Partial<PendulumOptions> = {}) {
      const restart = next.questions !== undefined;
      cfg = { ...cfg, ...next, colors: { ...cfg.colors, ...(next.colors || {}) } };
      if (restart) q = 0;
      apply();
      layout();
    },
    destroy() {
      alive = false;
      el.classList.remove("pd-on");
      cancelAnimationFrame(raf);
      clearTimeout(swTimer);
      io.disconnect();
      ro.disconnect();
      document.fonts?.removeEventListener?.("loadingdone", refit);
      grab.removeEventListener("pointerdown", down);
      grab.removeEventListener("pointermove", move);
      grab.removeEventListener("pointerup", release);
      grab.removeEventListener("pointercancel", release);
      geo.dispose();
      faceGeo.dispose();
      loopGeo.dispose();
      roomGeo.dispose();
      roomMat.dispose();
      softboxGeos.forEach((g) => g.dispose());
      softboxMats.forEach((m) => m.dispose());
      body.dispose();
      faceMat.dispose();
      faceTex.dispose();
      loopMat.dispose();
      envRT?.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
