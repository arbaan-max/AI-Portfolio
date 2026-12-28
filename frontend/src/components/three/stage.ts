import {
  AdditiveBlending,
  BackSide,
  Box3,
  BufferAttribute,
  Color,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
  type ColorRepresentation,
  type Texture,
  type WebGLRenderTarget,
} from 'three';
import {
  DECK_SPEC,
  LAPTOP,
  PHONE,
  PHONE_ANTENNA_BANDS,
  PHONE_ANTENNA_WIDTH,
  PHONE_SCREEN_ASPECT,
  ResourceBin,
  createLaptop,
  createPhone,
  type Disposable,
  type Kit,
  type LaptopModel,
  type PhoneModel,
  type ScreenSurface,
} from './devices';
import {
  createContactShadowTexture,
  createDeckTexture,
  createFrameTexture,
  createSoftShadowTexture,
} from './textures';

export type StageOptions = {
  phoneScreens: string[];
  laptopScreens: string[];
  /** Start frozen: no idle float, pointer tilt or screen stepping. */
  paused?: boolean;
  /** Called after the first frame that shows the loaded screenshots, and again after a context restore. */
  onReady: () => void;
  /** Called when the WebGL context is lost. */
  onLost?: () => void;
};

/* ── Tuning ────────────────────────────────────────────────────────────────── */

const MAX_PIXEL_RATIO = 1.6;
/** A long lens, as in a product shot: little perspective distortion. */
const FOV = 20;
const CAMERA_ELEVATION = MathUtils.degToRad(15);
/** Share of half the frame kept clear on each side (NDC units). */
const MARGIN_X = 0.07;
const MARGIN_Y = 0.09;
const MAX_TILT = MathUtils.degToRad(6);
const ENTRANCE_SECONDS = 1.2;
const ENTRANCE_RISE = 0.4;
const ENTRANCE_DELAYS = [0, 0.14, 0.26] as const;
const LID_START_DEGREES = 64;
const LID_OPEN_SECONDS = 1.5;
/** Time after which every part of the entrance has finished. */
const ENTRANCE_DONE = 3;
const CROSSFADE_SECONDS = 0.9;
const PHONE_PERIOD = 4;
const LAPTOP_PERIOD = 5;
/** With more laptop shots than this, only the current and next stay on the GPU. */
const LAPTOP_RESIDENT_LIMIT = 3;
const SHADOW_TINT = '#2a221c';
const EASE_SOFT = cubicBezier(0.16, 1, 0.3, 1); // --ease-soft in tokens.css
const FADE_IN = `opacity ${ENTRANCE_SECONDS}s cubic-bezier(0.16, 1, 0.3, 1)`;
const LAPTOP_ASPECT = LAPTOP.screenWidth / LAPTOP.screenHeight;

/* ── Layout ────────────────────────────────────────────────────────────────── */

type Placement = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number };
type Layout = { laptop: Placement; lid: number; phone: Placement; back: Placement };

/** Landscape containers: the devices spread out side by side. */
const WIDE: Layout = {
  laptop: { x: -0.3, y: 0, z: 0, rx: 0, ry: 0.2, rz: 0, s: 1 },
  lid: 106,
  phone: { x: 1.2, y: 0.94, z: 0.95, rx: -0.12, ry: -0.4, rz: 0.05, s: 1 },
  back: { x: -2.6, y: 1.42, z: -2.1, rx: -0.05, ry: 0.45, rz: -0.04, s: 0.92 },
};

/** Portrait containers: the devices huddle so the group is closer to square. */
const TALL: Layout = {
  laptop: { x: -0.05, y: 0, z: -0.25, rx: 0, ry: 0.14, rz: 0, s: 1 },
  lid: 105,
  phone: { x: 0.98, y: 0.92, z: 0.95, rx: -0.1, ry: -0.34, rz: 0.04, s: 0.95 },
  back: { x: -1.15, y: 1.78, z: -2.2, rx: -0.05, ry: 0.4, rz: -0.05, s: 0.86 },
};

function lerpPlacement(a: Placement, b: Placement, t: number): Placement {
  const l = MathUtils.lerp;
  return {
    x: l(a.x, b.x, t),
    y: l(a.y, b.y, t),
    z: l(a.z, b.z, t),
    rx: l(a.rx, b.rx, t),
    ry: l(a.ry, b.ry, t),
    rz: l(a.rz, b.rz, t),
    s: l(a.s, b.s, t),
  };
}

function layoutFor(aspect: number): Layout {
  const t = MathUtils.smoothstep(aspect, 0.8, 1.35);
  return {
    laptop: lerpPlacement(TALL.laptop, WIDE.laptop, t),
    lid: MathUtils.lerp(TALL.lid, WIDE.lid, t),
    phone: lerpPlacement(TALL.phone, WIDE.phone, t),
    back: lerpPlacement(TALL.back, WIDE.back, t),
  };
}

/* ── Small helpers ─────────────────────────────────────────────────────────── */

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** CSS-style cubic-bezier easing, solved by bisection (robust for any control points). */
function cubicBezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 24; i += 1) {
      const sx = sampleX(t);
      if (Math.abs(sx - x) < 1e-5) break;
      if (sx < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return sampleY(t);
  };
}

function smootherstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** Crops a texture like CSS `object-fit: cover`. alignY: 0 bottom, 0.5 centre, 1 top. */
function coverFit(texture: Texture, imageAspect: number, screenAspect: number, alignY: number): void {
  texture.repeat.set(1, 1);
  texture.offset.set(0, 0);
  if (imageAspect > screenAspect) {
    const visible = screenAspect / imageAspect;
    texture.repeat.x = visible;
    texture.offset.x = (1 - visible) / 2;
  } else if (imageAspect < screenAspect) {
    const visible = imageAspect / screenAspect;
    texture.repeat.y = visible;
    // Textures are flipped on upload, so v = 1 is the top of the image.
    texture.offset.y = (1 - visible) * alignY;
  }
}

const yieldToBrowser = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));

/* ── Screens ───────────────────────────────────────────────────────────────── */

type Slot = {
  url: string;
  texture: Texture | null;
  failed: boolean;
  promise: Promise<void> | null;
  /** Decoded and waiting (or able) to go to the GPU. */
  decoded: boolean;
  /** Should be on the GPU now. */
  wanted: boolean;
  uploaded: boolean;
};

/** Steps one screen through a list of screenshots with a crossfade. */
class ScreenChannel {
  /** Another screen fed from the same list; the two never show the same shot. */
  sibling: ScreenChannel | null = null;
  /** Called with the current and next slot whenever the screen settles on a shot. */
  onSettled: ((current: number, upcoming: number) => void) | null = null;
  private index: number;
  private next = -1;
  private progress = -1;
  private timer: number;

  constructor(
    private readonly surface: ScreenSurface,
    private readonly slots: Slot[],
    start: number,
    private readonly period: number,
    delay: number,
  ) {
    this.index = slots.length > 0 ? start % slots.length : 0;
    this.timer = -delay;
  }

  /** The slot on screen, or the one fading in. */
  get showing(): number {
    return this.progress >= 0 ? this.next : this.index;
  }

  /** Puts the current screenshot on the base plane (if it has loaded). */
  showCurrent(): void {
    const texture = this.slots[this.index]?.texture;
    if (texture) this.surface.base.material.map = texture;
    this.onSettled?.(this.index, this.upcoming());
  }

  /** The slot after the current one, skipping failed shots and whatever the sibling shows. */
  upcoming(): number {
    const count = this.slots.length;
    const avoid = this.sibling?.showing ?? -1;
    for (let step = 1; step < count; step += 1) {
      const i = (this.index + step) % count;
      if (this.slots[i].failed) continue;
      if (i === avoid && count > 2) continue;
      return i;
    }
    return -1;
  }

  update(dt: number): void {
    const { fade } = this.surface;
    if (this.progress >= 0) {
      this.progress = Math.min(1, this.progress + dt / CROSSFADE_SECONDS);
      fade.material.opacity = smootherstep(this.progress);
      if (this.progress >= 1) this.settle();
      return;
    }

    if (this.slots.length < 2) return;
    this.timer += dt;
    if (this.timer < this.period) return;

    const candidate = this.upcoming();
    const slot = candidate >= 0 ? this.slots[candidate] : undefined;
    // Still loading or not on the GPU yet: try again next frame.
    if (!slot?.texture || !slot.uploaded) return;
    this.timer = 0;
    this.next = candidate;
    fade.material.map = slot.texture;
    fade.material.opacity = 0;
    fade.visible = true;
    this.progress = 0;
  }

  /** Ends a crossfade at once, on the incoming shot. */
  finish(): void {
    if (this.progress >= 0) this.settle();
  }

  /** Points the planes at the slots' current textures again (after they were replaced). */
  refresh(): void {
    const { base, fade } = this.surface;
    const current = this.slots[this.index]?.texture;
    if (current) base.material.map = current;
    const incoming = this.progress >= 0 ? this.slots[this.next]?.texture : null;
    if (incoming) fade.material.map = incoming;
  }

  private settle(): void {
    const { base, fade } = this.surface;
    const texture = this.slots[this.next]?.texture;
    if (texture) base.material.map = texture;
    this.index = this.next;
    fade.visible = false;
    fade.material.opacity = 0;
    this.progress = -1;
    this.onSettled?.(this.index, this.upcoming());
  }
}

/* ── Stage ─────────────────────────────────────────────────────────────────── */

type PoseState = {
  t: number;
  /** 0 freezes the idle drift (reduced motion and camera framing). */
  idle: number;
  px: number;
  py: number;
  scroll: number;
  /** Entrance progress per device: laptop, front phone, back phone. */
  enter: [number, number, number];
  /** Lid opening during the entrance, slower than the rise so it reads. */
  lid: number;
};

const REST_POSE: PoseState = { t: 0, idle: 0, px: 0, py: 0, scroll: 0, enter: [1, 1, 1], lid: 1 };

type ShadowMesh = Mesh<PlaneGeometry, MeshBasicMaterial>;

/**
 * Imperative three.js scene behind <DeviceScene>. Owns its canvas, renderer, loop,
 * listeners and every GPU resource; `dispose()` releases all of it.
 */
export class DeviceStage {
  private readonly host: HTMLElement;
  private readonly onReady: () => void;
  private readonly onLost: (() => void) | undefined;
  private contextLost = false;
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 0.5, 80);
  /** Turns toward the pointer around the middle of the group. */
  private readonly rig = new Group();
  /** Holds the devices, offset so the rig's origin sits at the group's centre. */
  private readonly content = new Group();
  private readonly bin = new ResourceBin();
  private readonly loader = new TextureLoader();
  private readonly maxAnisotropy: number;

  private readonly laptop: LaptopModel;
  private readonly phone: PhoneModel;
  private readonly backPhone: PhoneModel;
  private readonly laptopShadow = new Group();
  private readonly laptopContact: ShadowMesh;
  private readonly laptopAmbient: ShadowMesh;
  private readonly phoneShadow: ShadowMesh;
  private readonly backShadow: ShadowMesh;

  private readonly phoneSlots: Slot[];
  private readonly laptopSlots: Slot[];
  private readonly channels: ScreenChannel[] = [];
  private envTarget: WebGLRenderTarget | null = null;
  private layout: Layout = WIDE;

  private readonly motionQuery: MediaQueryList;
  private readonly finePointer: boolean;
  private readonly resizeObserver: ResizeObserver;
  private readonly intersectionObserver: IntersectionObserver | null;

  private width = 0;
  private height = 0;
  private reduced: boolean;
  private paused: boolean;
  private inView = true;
  private pageVisible: boolean;
  private ready = false;
  private readyFired = false;
  /** The canvas has faded in (or been shown at once). */
  private shown = false;
  private disposed = false;
  private released = false;
  private compiling: Promise<unknown> | null = null;

  private raf = 0;
  private lastNow = 0;
  private time = 0;
  private entranceStart: number | null = null;
  private readonly pointer = new Vector2();
  private readonly pointerTarget = new Vector2();
  private scroll = 0;
  private scrollTarget = 0;
  private hostRect: DOMRect | null = null;
  private readonly live: PoseState = {
    t: 0,
    idle: 1,
    px: 0,
    py: 0,
    scroll: 0,
    enter: [0, 0, 0],
    lid: 0,
  };

  constructor(host: HTMLElement, options: StageOptions) {
    this.host = host;
    this.onReady = options.onReady;
    this.onLost = options.onLost;
    this.paused = options.paused ?? false;
    this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reduced = this.motionQuery.matches;
    this.finePointer = window.matchMedia('(pointer: fine)').matches;
    this.pageVisible = !document.hidden;

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.opacity = '0';
    canvas.style.transition = this.reduced ? 'none' : FADE_IN;
    this.canvas = canvas;

    // Throws when no context can be created; DeviceScene catches it and renders nothing.
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      failIfMajorPerformanceCaveat: true,
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = SRGBColorSpace;
    // Khronos PBR Neutral: made for product shots, keeps base colours true and rolls
    // highlights off gently, so metals read as metal instead of washed-out grey
    // (AgX and ACES both greyed the screens' glass and the deck).
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    // ── Scene ──
    try {
      const kit = this.createKit();
      this.laptop = createLaptop(kit);
      const frameMap = this.bin.add(createFrameTexture(PHONE_ANTENNA_BANDS, PHONE_ANTENNA_WIDTH));
      frameMap.anisotropy = this.maxAnisotropy;
      this.phone = createPhone(kit, ...this.titanium('#c9ad90', frameMap));
      this.backPhone = createPhone(kit, ...this.titanium('#45464b', frameMap));

      const contactTexture = this.bin.add(
        createContactShadowTexture(LAPTOP.width, LAPTOP.depth, 0.55, LAPTOP.radius),
      );
      const softTexture = this.bin.add(createSoftShadowTexture());
      this.laptopContact = this.createShadow(contactTexture, LAPTOP.width + 1.1, LAPTOP.depth + 1.1);
      this.laptopAmbient = this.createShadow(softTexture, LAPTOP.width * 1.9, LAPTOP.depth * 1.9);
      this.laptopAmbient.position.set(0.12, 0, -0.1); // the key light sits front left
      this.laptopShadow.add(this.laptopAmbient, this.laptopContact);
      this.phoneShadow = this.createShadow(softTexture, 1.5, 0.75);
      this.backShadow = this.createShadow(softTexture, 1.4, 0.7);
    } catch (error) {
      // Nothing is attached yet; free what was made and let DeviceScene render nothing.
      this.released = true;
      this.bin.disposeAll();
      this.renderer.dispose();
      this.renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext();
      throw error;
    }

    this.content.add(
      this.laptopShadow,
      this.phoneShadow,
      this.backShadow,
      this.laptop.root,
      this.phone.root,
      this.backPhone.root,
    );
    this.rig.add(this.content);
    this.scene.add(this.rig);
    this.addLights();
    host.appendChild(canvas);

    // ── Screens ──
    this.phoneSlots = options.phoneScreens.map((url) => this.createSlot(url, true));
    this.laptopSlots = options.laptopScreens.map((url, i) => this.createSlot(url, i === 0));
    const backStart = Math.floor(this.phoneSlots.length / 2);
    const front = new ScreenChannel(this.phone.screen, this.phoneSlots, 0, PHONE_PERIOD, 0);
    const back = new ScreenChannel(
      this.backPhone.screen,
      this.phoneSlots,
      backStart,
      PHONE_PERIOD,
      PHONE_PERIOD / 2,
    );
    front.sibling = back;
    back.sibling = front;
    const laptopChannel = new ScreenChannel(
      this.laptop.screen,
      this.laptopSlots,
      0,
      LAPTOP_PERIOD,
      LAPTOP_PERIOD / 2,
    );
    laptopChannel.onSettled = this.settleLaptop;
    this.channels.push(front, back, laptopChannel);

    // ── Observers and listeners ──
    this.resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (entry) this.applySize(entry.contentRect.width, entry.contentRect.height);
    });
    this.resizeObserver.observe(host);

    this.intersectionObserver =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            (entries) => {
              const entry = entries[entries.length - 1];
              if (!entry) return;
              this.inView = entry.isIntersecting;
              if (this.inView) this.measure();
              this.updateLoop();
            },
            { rootMargin: '80px 0px' },
          );
    this.intersectionObserver?.observe(host);

    window.addEventListener('scroll', this.measure, { passive: true });
    window.addEventListener('resize', this.onWindowResize, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.motionQuery.addEventListener('change', this.onMotionChange);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
    if (this.finePointer) {
      window.addEventListener('pointermove', this.onPointerMove, { passive: true });
      document.documentElement.addEventListener('mouseleave', this.onPointerLeave);
      window.addEventListener('blur', this.onPointerLeave);
    }
    this.measure();

    // The screenshots the entrance needs load first; the rest follow once it starts.
    const criticalSlots = [this.phoneSlots[0], this.phoneSlots[backStart], this.laptopSlots[0]];
    const critical = [
      this.load(criticalSlots[0], PHONE_SCREEN_ASPECT, 0.5),
      this.load(criticalSlots[1], PHONE_SCREEN_ASPECT, 0.5),
      this.load(criticalSlots[2], LAPTOP_ASPECT, 1),
    ];
    this.init(critical, criticalSlots).catch((error: unknown) => {
      // The canvas simply stays transparent; the page has its own content.
      if (import.meta.env.DEV) console.warn('DeviceScene could not start', error);
    });
  }

  /**
   * Freezes the idle float, pointer tilt and screen stepping (WCAG 2.2.2): one frame is
   * drawn in the current pose, then the loop stops until motion is resumed.
   */
  setPaused(paused: boolean): void {
    if (this.disposed || this.paused === paused) return;
    this.paused = paused;
    if (paused && this.ready) {
      for (const channel of this.channels) channel.finish();
      if (this.entranceStart !== null) {
        this.entranceStart = Math.min(this.entranceStart, this.time - ENTRANCE_DONE);
      }
      if (this.reduced || !this.shown) this.showStatic();
      else {
        this.updateLive();
        this.pose(this.live);
        this.renderFrame();
      }
    }
    this.updateLoop();
  }

  /** Stops everything and frees every GPU resource. Safe to call more than once. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;

    this.resizeObserver.disconnect();
    this.intersectionObserver?.disconnect();
    window.removeEventListener('scroll', this.measure);
    window.removeEventListener('resize', this.onWindowResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.motionQuery.removeEventListener('change', this.onMotionChange);
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    window.removeEventListener('pointermove', this.onPointerMove);
    document.documentElement.removeEventListener('mouseleave', this.onPointerLeave);
    window.removeEventListener('blur', this.onPointerLeave);
    this.canvas.remove();

    // Freeing materials while compileAsync is still polling them would make three
    // throw from a timer, so wait for the compile to settle first.
    const pending = this.compiling;
    if (pending) {
      const release = () => this.release();
      pending.then(release, release);
    } else {
      this.release();
    }
  }

  /* ── Setup ─────────────────────────────────────────────────────────────── */

  private createKit(): Kit {
    const { bin } = this;
    const placeholder = bin.add(new DataTexture(new Uint8Array([16, 16, 19, 255]), 1, 1));
    placeholder.colorSpace = SRGBColorSpace;
    placeholder.needsUpdate = true;

    const deckMap = bin.add(createDeckTexture(DECK_SPEC));
    deckMap.anisotropy = this.maxAnisotropy;

    // Space-grey anodised aluminium: fully metallic, bead-blasted, with a faint lacquer.
    const aluminium = { color: '#7d7e83', metalness: 1, clearcoat: 0.1, clearcoatRoughness: 0.32 };

    return {
      bin,
      placeholder,
      materials: {
        aluminium: bin.add(new MeshPhysicalMaterial({ ...aluminium, roughness: DECK_SPEC.roughness })),
        deck: bin.add(
          new MeshPhysicalMaterial({
            ...aluminium,
            roughness: 1, // the map carries the roughness, grain included
            roughnessMap: deckMap,
            aoMap: deckMap,
          }),
        ),
        well: bin.add(new MeshStandardMaterial({ color: '#0b0b0d', metalness: 0.3, roughness: 0.55 })),
        keycap: bin.add(new MeshStandardMaterial({ color: '#111114', metalness: 0, roughness: 0.45 })),
        hinge: bin.add(new MeshStandardMaterial({ color: '#3a3b40', metalness: 1, roughness: 0.3 })),
        glass: bin.add(
          new MeshPhysicalMaterial({
            color: '#020203',
            metalness: 0,
            roughness: 0.06,
            clearcoat: 1,
            clearcoatRoughness: 0.04,
          }),
        ),
        screenGlass: bin.add(
          new MeshStandardMaterial({
            color: '#000000',
            metalness: 0,
            roughness: 0.035,
            transparent: true,
            blending: AdditiveBlending, // reflections only, laid over the true-colour picture
            depthWrite: false,
          }),
        ),
        lens: bin.add(
          new MeshPhysicalMaterial({
            color: '#0b1526',
            metalness: 0.4,
            roughness: 0.12,
            clearcoat: 1,
            clearcoatRoughness: 0.02,
          }),
        ),
      },
    };
  }

  /** Brushed titanium for a phone frame and a plainer finish for its buttons. */
  private titanium(color: ColorRepresentation, bands: Texture): [MeshPhysicalMaterial, MeshPhysicalMaterial] {
    const frame = this.bin.add(
      new MeshPhysicalMaterial({
        color,
        map: bands,
        metalness: 1,
        roughness: 0.3,
        anisotropy: 0.6, // brushed along the frame: u runs around the outline
        clearcoat: 0.25,
        clearcoatRoughness: 0.2,
      }),
    );
    const buttons = this.bin.add(new MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.26 }));
    return [frame, buttons];
  }

  private createShadow(texture: Texture, width: number, depth: number): ShadowMesh {
    const geometry = this.bin.add(new PlaneGeometry(width, depth));
    geometry.rotateX(-Math.PI / 2);
    const material = this.bin.add(
      new MeshBasicMaterial({
        map: texture,
        color: SHADOW_TINT,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const mesh = new Mesh(geometry, material);
    mesh.position.y = 0.001;
    mesh.renderOrder = -1;
    return mesh;
  }

  private addLights(): void {
    // Most of the light comes from the studio environment; these add a warm key glint
    // from the top left and a cool rim along the right-hand edges.
    const key = new DirectionalLight('#fff0e0', 1.4);
    key.position.set(-4, 7, 6);
    const rim = new DirectionalLight('#d8e6ff', 2.2);
    rim.position.set(6, 2.5, -5);
    this.scene.add(key, rim);
    this.scene.environmentIntensity = 1;
  }

  /**
   * A photographic studio, built procedurally and prefiltered through PMREM (no HDR is
   * fetched): a dark ceiling falling to a warm horizon and a cream floor bounce, a big
   * overhead softbox, a warm key box front left, tall strip lights behind on both sides
   * for long specular streaks, and a broad low fill behind the camera that shows up as
   * soft reflections in the glass.
   */
  private buildEnvironment(): void {
    const studio = new Scene();
    const scrap: Disposable[] = [];
    const keep = <T extends Disposable>(item: T): T => {
      scrap.push(item);
      return item;
    };

    const radius = 40;
    const dome = keep(new SphereGeometry(radius, 64, 32));
    const position = dome.getAttribute('position');
    const colours = new Float32Array(position.count * 3);
    const ceiling = new Color('#1c1c20');
    const horizon = new Color('#6a6058');
    const floor = new Color('#cdbca8');
    const colour = new Color();
    for (let i = 0; i < position.count; i += 1) {
      const y = position.getY(i) / radius;
      if (y >= 0) colour.copy(horizon).lerp(ceiling, MathUtils.smoothstep(y, 0, 0.7));
      else colour.copy(horizon).lerp(floor, MathUtils.smoothstep(-y, 0, 0.45));
      colours.set([colour.r, colour.g, colour.b], i * 3);
    }
    dome.setAttribute('color', new BufferAttribute(colours, 3));
    studio.add(new Mesh(dome, keep(new MeshBasicMaterial({ vertexColors: true, side: BackSide }))));

    const panel = (
      width: number,
      height: number,
      at: [number, number, number],
      tint: ColorRepresentation,
      intensity: number,
    ) => {
      const mesh = new Mesh(
        keep(new PlaneGeometry(width, height)),
        keep(new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(intensity), side: DoubleSide })),
      );
      mesh.position.set(...at);
      mesh.lookAt(0, 0, 0);
      studio.add(mesh);
    };
    panel(18, 10, [0, 26, 4], '#fff7ee', 3.2); // overhead
    panel(40, 16, [0, 12, -32], '#fff6ec', 1.6); // sweep behind the set: the sheen on the deck
    panel(11, 14, [-22, 12, 16], '#ffe4c8', 5); // key, front left
    panel(2.4, 30, [24, 9, -12], '#d4e4ff', 8); // strip, back right
    panel(2, 26, [-22, 9, -18], '#ffffff', 5); // strip, back left
    panel(30, 12, [0, 14, 30], '#fff9f2', 0.9); // broad fill behind the camera: soft glass reflections
    panel(16, 5, [0, 26, 22], '#ffffff', 1.4); // high front box: the band across the bezels

    const generator = new PMREMGenerator(this.renderer);
    const target = generator.fromScene(studio, 0.02);
    generator.dispose();
    for (const item of scrap) item.dispose();
    this.envTarget?.dispose();
    this.envTarget = target;
    this.scene.environment = target.texture;
  }

  private createSlot(url: string, wanted: boolean): Slot {
    return { url, texture: null, failed: false, promise: null, decoded: false, wanted, uploaded: false };
  }

  private load(slot: Slot | undefined, screenAspect: number, alignY: number): Promise<void> {
    if (!slot) return Promise.resolve();
    if (slot.promise) return slot.promise;
    slot.promise = this.loader.loadAsync(slot.url).then(
      async (texture) => {
        if (this.disposed) {
          texture.dispose();
          return;
        }
        const image: unknown = texture.image;
        let aspect = screenAspect;
        if (image instanceof HTMLImageElement) {
          aspect = image.naturalWidth / Math.max(1, image.naturalHeight);
          // Decode off the main thread now rather than during the upload.
          try {
            await image.decode();
          } catch {
            // Decoding early is only an optimisation.
          }
          if (this.disposed) {
            texture.dispose();
            return;
          }
        }
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = this.maxAnisotropy;
        texture.generateMipmaps = true;
        texture.minFilter = LinearMipmapLinearFilter;
        texture.magFilter = LinearFilter;
        coverFit(texture, aspect, screenAspect, alignY);
        texture.needsUpdate = true;
        slot.texture = this.bin.add(texture);
        slot.decoded = true;
      },
      () => {
        slot.failed = true;
      },
    ).catch(() => {
      slot.failed = true;
    });
    return slot.promise;
  }

  /**
   * Keeps only the laptop shot on screen and the next one on the GPU once there are more
   * than a few: the next is fetched, decoded and uploaded ahead of its turn, and shots
   * that have played are released (the decoded image stays, ready to go back up).
   */
  private readonly settleLaptop = (current: number, upcoming: number): void => {
    if (this.disposed) return;
    const evict = this.laptopSlots.length > LAPTOP_RESIDENT_LIMIT;
    this.laptopSlots.forEach((slot, i) => {
      const wanted = i === current || i === upcoming;
      slot.wanted = wanted;
      if (wanted) {
        if (!slot.promise) void this.load(slot, LAPTOP_ASPECT, 1);
        else if (slot.texture && !slot.decoded) this.decode(slot);
      } else if (evict && slot.texture && slot.uploaded) {
        slot.texture.dispose(); // frees the GPU copy only
        slot.uploaded = false;
        slot.decoded = false;
      }
    });
  };

  private decode(slot: Slot): void {
    const image: unknown = slot.texture?.image;
    const done = () => {
      slot.decoded = true;
    };
    if (image instanceof HTMLImageElement) image.decode().then(done, done);
    else done();
  }

  private async init(critical: Promise<void>[], criticalSlots: (Slot | undefined)[]): Promise<void> {
    await yieldToBrowser();
    if (this.disposed) return;

    this.buildEnvironment();
    // compile() walks hidden meshes too, so the crossfade planes are covered.
    const compile = this.renderer.compileAsync(this.scene, this.camera);
    this.compiling = compile;
    await Promise.all([compile, Promise.all(critical)]);
    this.compiling = null;
    if (this.disposed) return;
    if (criticalSlots.some((slot) => slot?.failed)) {
      // The entrance would show a dark placeholder: never report ready, so the page keeps its CSS devices.
      if (import.meta.env.DEV) console.warn('DeviceScene: a first screenshot failed to load');
      return;
    }

    for (const channel of this.channels) channel.showCurrent();
    this.ready = true;
    for (const slot of this.phoneSlots) this.load(slot, PHONE_SCREEN_ASPECT, 0.5);

    if (this.reduced || this.paused) this.showStatic();
    else {
      this.pose(this.live); // entrance start pose; the canvas is still transparent
      this.renderFrame();
    }
    this.updateLoop();
  }

  /* ── Sizing and framing ────────────────────────────────────────────────── */

  private applySize(width: number, height: number): void {
    if (this.disposed) return;
    this.width = Math.max(0, Math.floor(width));
    this.height = Math.max(0, Math.floor(height));
    if (this.width === 0 || this.height === 0) {
      this.updateLoop();
      return;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    this.renderer.setSize(this.width, this.height, false);
    this.frameCamera();
    this.measure();

    // Resizing clears the canvas; redraw now if the loop will not.
    if (this.ready && !this.raf && this.pageVisible) {
      if (this.reduced) this.showStatic();
      else {
        this.pose(this.live);
        this.renderFrame();
      }
    }
    this.updateLoop();
  }

  /**
   * Picks the layout for the container's aspect, then finds the camera distance and
   * aim that fit the devices inside the frame with a margin, in the rest pose and at
   * every pointer-tilt extreme, so turning toward the pointer never crops anything.
   */
  private frameCamera(): void {
    const aspect = this.width / this.height;
    this.layout = layoutFor(aspect);
    this.camera.aspect = aspect;

    // Pivot the pointer tilt around the middle of the group.
    this.rig.position.set(0, 0, 0);
    this.content.position.set(0, 0, 0);
    this.pose(REST_POSE);
    this.scene.updateMatrixWorld(true);
    const centre = new Box3().setFromPoints(this.fitPoints()).getCenter(new Vector3());
    this.rig.position.copy(centre);
    this.content.position.copy(centre).negate();

    const points: Vector3[] = [];
    const tilts = this.finePointer ? [-1, 1] : [0];
    for (const px of tilts) {
      for (const py of tilts) {
        this.pose({ ...REST_POSE, px, py });
        this.scene.updateMatrixWorld(true);
        points.push(...this.fitPoints());
      }
    }
    this.pose(REST_POSE);

    const toCamera = new Vector3(0, Math.sin(CAMERA_ELEVATION), Math.cos(CAMERA_ELEVATION));
    const forward = toCamera.clone().negate();
    const right = new Vector3(1, 0, 0);
    const up = new Vector3().crossVectors(right, forward);
    const tanV = Math.tan(MathUtils.degToRad(this.camera.fov / 2));
    const tanH = tanV * aspect;
    const target = new Box3().setFromPoints(points).getCenter(new Vector3());
    const eye = new Vector3();
    const v = new Vector3();
    const limitX = 1 - MARGIN_X;
    const limitY = 1 - MARGIN_Y;

    const project = (distance: number): [number, number, number, number] | null => {
      eye.copy(target).addScaledVector(toCamera, distance);
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of points) {
        v.subVectors(p, eye);
        const z = v.dot(forward);
        if (z <= 0.1) return null;
        const x = v.dot(right) / (z * tanH);
        const y = v.dot(up) / (z * tanV);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
      return [minX, maxX, minY, maxY];
    };

    let distance = 12;
    for (let pass = 0; pass < 4; pass += 1) {
      let lo = 1;
      let hi = 200;
      for (let i = 0; i < 40; i += 1) {
        const mid = (lo + hi) / 2;
        const b = project(mid);
        if (b && b[0] >= -limitX && b[1] <= limitX && b[2] >= -limitY && b[3] <= limitY) hi = mid;
        else lo = mid;
      }
      distance = hi;
      const b = project(distance);
      if (!b) break;
      // Re-aim so the projected group is centred, then fit again.
      target
        .addScaledVector(right, ((b[0] + b[1]) / 2) * distance * tanH)
        .addScaledVector(up, ((b[2] + b[3]) / 2) * distance * tanV);
    }

    this.camera.position.copy(target).addScaledVector(toCamera, distance);
    this.camera.lookAt(target);
    // A tight depth range keeps precision for the stacked screen planes at any distance.
    this.camera.near = Math.max(0.1, distance - 8);
    this.camera.far = distance + 12;
    this.camera.updateProjectionMatrix();
  }

  /** Corners of every solid's local bounds plus the visible core of each shadow. */
  private fitPoints(): Vector3[] {
    const points: Vector3[] = [];
    const addBox = (mesh: Mesh, shrink: number) => {
      const geometry = mesh.geometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const box = geometry.boundingBox;
      if (!box) return;
      const centre = box.getCenter(new Vector3());
      for (const x of [box.min.x, box.max.x]) {
        for (const y of [box.min.y, box.max.y]) {
          for (const z of [box.min.z, box.max.z]) {
            const p = new Vector3(x, y, z).sub(centre).multiplyScalar(shrink).add(centre);
            points.push(p.applyMatrix4(mesh.matrixWorld));
          }
        }
      }
    };
    for (const mesh of [...this.laptop.solids, ...this.phone.solids, ...this.backPhone.solids]) {
      addBox(mesh, 1);
    }
    for (const shadow of [this.laptopContact, this.phoneShadow]) addBox(shadow, 0.7);
    return points;
  }

  /* ── Motion ────────────────────────────────────────────────────────────── */

  private pose(state: PoseState): void {
    const L = this.layout;
    const { t, idle, scroll } = state;
    const [eLaptop, ePhone, eBack] = state.enter;

    // Pointer: the whole set turns a little toward it, like a slow orbit.
    this.rig.rotation.set(state.py * MAX_TILT * 0.55, state.px * MAX_TILT, 0);

    // Laptop: opens as it rises; scrolling opens it a touch more and turns it in.
    const laptop = this.laptop.root;
    const laptopScale = L.laptop.s * (0.94 + 0.06 * eLaptop);
    laptop.position.set(L.laptop.x, L.laptop.y - (1 - eLaptop) * ENTRANCE_RISE, L.laptop.z);
    laptop.rotation.set(
      0,
      L.laptop.ry - scroll * 0.16 + (1 - eLaptop) * 0.12 + idle * Math.sin(t * 0.31) * 0.02,
      0,
    );
    laptop.scale.setScalar(laptopScale);
    const lidDegrees = MathUtils.lerp(LID_START_DEGREES, L.lid + scroll * 8, state.lid);
    this.laptop.lid.rotation.x = -MathUtils.degToRad(lidDegrees - 90);

    this.laptopShadow.position.set(L.laptop.x, 0, L.laptop.z);
    this.laptopShadow.rotation.y = laptop.rotation.y;
    this.laptopShadow.scale.setScalar(laptopScale);
    this.laptopContact.material.opacity = 0.8 * eLaptop;
    this.laptopAmbient.material.opacity = 0.22 * eLaptop;

    // Front phone: floats, and rises and turns toward the camera as the page scrolls.
    const phone = this.phone.root;
    const bob = idle * Math.sin(t * 0.8 + 0.6) * 0.04;
    phone.position.set(
      L.phone.x - scroll * 0.06,
      L.phone.y + bob + scroll * 0.45 - (1 - ePhone) * ENTRANCE_RISE,
      L.phone.z + scroll * 0.18,
    );
    phone.rotation.set(
      L.phone.rx + scroll * 0.1 + idle * Math.sin(t * 0.55) * 0.015,
      L.phone.ry + scroll * 0.28 - (1 - ePhone) * 0.2 + idle * Math.sin(t * 0.42 + 1.1) * 0.03,
      L.phone.rz - scroll * 0.03,
    );
    phone.scale.setScalar(L.phone.s * (0.94 + 0.06 * ePhone));
    this.placeShadow(this.phoneShadow, phone, L.phone.s, 0.38 * ePhone);

    // Back phone drifts the other way, which sells the depth.
    const back = this.backPhone.root;
    const bobBack = idle * Math.sin(t * 0.7 + 2.2) * 0.03;
    back.position.set(
      L.back.x + scroll * 0.05,
      L.back.y + bobBack - scroll * 0.18 - (1 - eBack) * ENTRANCE_RISE,
      L.back.z - scroll * 0.15,
    );
    back.rotation.set(
      L.back.rx,
      L.back.ry - scroll * 0.12 + (1 - eBack) * 0.2 + idle * Math.sin(t * 0.38 + 0.4) * 0.025,
      L.back.rz,
    );
    back.scale.setScalar(L.back.s * (0.94 + 0.06 * eBack));
    this.placeShadow(this.backShadow, back, L.back.s, 0.22 * eBack);
  }

  /** A floating phone's shadow spreads and fades the higher the phone hovers. */
  private placeShadow(shadow: ShadowMesh, device: Group, scale: number, opacity: number): void {
    const lift = Math.max(0, device.position.y - (PHONE.height / 2) * scale);
    const spread = 1 + lift * 0.5;
    shadow.position.set(device.position.x, 0.001, device.position.z);
    shadow.rotation.y = device.rotation.y;
    shadow.scale.set(scale * spread, 1, scale * spread);
    shadow.material.opacity = opacity / (1 + lift * 1.3);
  }

  /** Brings the live pose up to the current time, pointer and scroll. */
  private updateLive(): void {
    const live = this.live;
    const since = this.entranceStart === null ? 0 : this.time - this.entranceStart;
    live.t = this.time;
    live.idle = 1;
    live.px = this.pointer.x;
    live.py = this.pointer.y;
    live.scroll = this.scroll;
    for (let i = 0; i < 3; i += 1) {
      live.enter[i] = EASE_SOFT((since - ENTRANCE_DELAYS[i]) / ENTRANCE_SECONDS);
    }
    live.lid = smootherstep((since - 0.08) / LID_OPEN_SECONDS);
  }

  private readonly tick = (now: number): void => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = clamp((now - this.lastNow) / 1000, 0, 1 / 20);
    this.lastNow = now;
    this.time += dt;

    if (this.entranceStart === null) {
      // Already on screen from a still frame: carry on from the rest pose instead.
      this.entranceStart = this.shown ? this.time - ENTRANCE_DONE : this.time;
      this.reveal();
    }

    this.pointer.lerp(this.pointerTarget, 1 - Math.exp(-dt * 3.2));
    this.scroll += (this.scrollTarget - this.scroll) * (1 - Math.exp(-dt * 7));

    if (this.time - this.entranceStart > ENTRANCE_SECONDS * 0.6) {
      for (const channel of this.channels) channel.update(dt);
    }
    this.uploadNext();
    this.updateLive();
    this.pose(this.live);
    this.renderFrame();
  };

  /** Uploads one waiting screenshot per frame so a crossfade never stalls on it. */
  private uploadNext(): void {
    for (const slots of [this.phoneSlots, this.laptopSlots]) {
      for (const slot of slots) {
        if (slot.texture && slot.wanted && slot.decoded && !slot.uploaded) {
          slot.uploaded = true;
          this.renderer.initTexture(slot.texture);
          return;
        }
      }
    }
  }

  private renderFrame(): void {
    // While the context is lost three skips drawing, so nothing here may count as a rendered frame.
    if (this.released || this.contextLost || this.width === 0 || this.height === 0) return;
    this.renderer.render(this.scene, this.camera);
    if (this.ready && !this.readyFired) {
      this.readyFired = true;
      queueMicrotask(() => {
        if (!this.disposed) this.onReady();
      });
    }
  }

  private reveal(): void {
    this.shown = true;
    this.canvas.style.opacity = '1';
  }

  /** Reduced motion or paused before the entrance: one still frame in the rest pose, no fade. */
  private showStatic(): void {
    this.canvas.style.transition = 'none';
    this.reveal();
    Object.assign(this.live, REST_POSE, { t: this.time, enter: [1, 1, 1] });
    this.pose(REST_POSE);
    this.renderFrame();
  }

  private updateLoop(): void {
    const run =
      this.ready &&
      !this.disposed &&
      !this.reduced &&
      !this.paused &&
      this.inView &&
      this.pageVisible &&
      this.width > 0 &&
      this.height > 0;
    if (run && !this.raf) {
      this.lastNow = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    } else if (!run && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  /* ── Listeners ─────────────────────────────────────────────────────────── */

  /** Scroll progress: 0 with the top of the host at the top of the viewport, 1 a viewport later. */
  private readonly measure = (): void => {
    if (!this.inView) return; // the IntersectionObserver re-measures when the host is back
    const rect = this.host.getBoundingClientRect();
    this.hostRect = rect;
    this.scrollTarget = clamp(-rect.top / Math.max(window.innerHeight, 1), 0, 1);
  };

  private readonly onWindowResize = (): void => {
    this.measure();
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    if (this.width > 0 && ratio !== this.renderer.getPixelRatio()) {
      this.applySize(this.width, this.height);
    }
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return;
    const rect = this.hostRect;
    if (!rect) return;
    const halfWidth = Math.max(window.innerWidth / 2, 1);
    const halfHeight = Math.max(window.innerHeight / 2, 1);
    this.pointerTarget.set(
      clamp((event.clientX - (rect.left + rect.width / 2)) / halfWidth, -1, 1),
      clamp((event.clientY - (rect.top + rect.height / 2)) / halfHeight, -1, 1),
    );
  };

  private readonly onPointerLeave = (): void => {
    this.pointerTarget.set(0, 0);
  };

  private readonly onVisibilityChange = (): void => {
    this.pageVisible = !document.hidden;
    this.updateLoop();
  };

  private readonly onMotionChange = (): void => {
    this.reduced = this.motionQuery.matches;
    if (this.reduced) {
      if (this.ready) this.showStatic();
      else this.canvas.style.transition = 'none';
    } else if (!this.shown) {
      this.canvas.style.transition = FADE_IN;
    }
    this.updateLoop();
  };

  private readonly onContextLost = (): void => {
    if (this.disposed) return;
    this.contextLost = true;
    this.readyFired = false; // the first frame after a restore reports ready again
    this.onLost?.();
  };

  private readonly onContextRestored = (): void => {
    if (this.disposed) return;
    this.contextLost = false;
    // The old environment target died with the context: drop it rather than dispose it,
    // which would delete objects that belong to the lost context.
    this.envTarget = null;
    this.buildEnvironment();
    // Screenshot textures still carry listeners from the lost context, so disposing one
    // later (when a laptop shot is released) would do the same. Swap in fresh copies
    // that share the decoded images.
    for (const slot of this.phoneSlots.concat(this.laptopSlots)) {
      slot.uploaded = false;
      if (!slot.texture) continue;
      const fresh = slot.texture.clone();
      this.bin.forget(slot.texture);
      slot.texture = this.bin.add(fresh);
    }
    for (const channel of this.channels) channel.refresh();
    if (this.ready && !this.raf) {
      this.pose(this.reduced ? REST_POSE : this.live);
      this.renderFrame();
    }
  };

  private release(): void {
    if (this.released) return;
    this.released = true;
    this.scene.environment = null;
    this.envTarget?.dispose();
    this.envTarget = null;
    this.bin.disposeAll();
    this.renderer.dispose();
    // Free the context now instead of waiting for garbage collection. three's own
    // context-loss listener was removed by dispose(), so this logs nothing.
    this.renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext();
  }
}
