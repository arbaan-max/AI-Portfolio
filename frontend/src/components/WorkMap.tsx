import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import {
  animate,
  motion,
  useAnimationControls,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';
import {
  CITY_LENS,
  COUNTRY_DOTS,
  COUNTRY_OUTLINES,
  KUWAIT_LENS,
  MAP_VIEWBOX,
  project,
  type CountryKey,
  type LensShape,
} from '../data/placeDots';
import { ease, useMediaQuery } from '../lib/motion';
import { LocationLens, WAVE } from './ui/LocationLens';
import { SectionHead } from './ui/SectionHead';

type Point = [number, number];
type PlaceId = 'bangalore' | 'udupi' | 'kuwait' | 'riyadh';

/**
 * A card's image. With `crop`, a square window onto a screenshot: left, top and side in the image's
 * own pixels, `size` being its width and height. Without, the image fills the square (app icons).
 */
type Thumb = { src: string; size?: Point; crop?: [number, number, number] };

type Work = { name: string; kind: string; thumb?: Thumb };

type Place = {
  id: PlaceId;
  /** Short name beside the pin, below 1024px. */
  short: string;
  /** Heading over the place's cards. */
  label: string;
  country: CountryKey;
  at: Point;
  works: Work[];
  /** Below 1024px: where the short name sits around the pin. */
  nameAt: 'left' | 'right' | 'below';
  /** Seconds after the map comes into view that the work reaches this place. */
  arrive: number;
  /**
   * From 1024px, in viewBox units: the point the leader line runs to, whether the heading reads
   * away from it to the right (`left`) or ends at it (`right`), the width of the cards, and columns.
   */
  callout: { at: Point; align: 'left' | 'right'; width: number; columns?: 2 };
  /** From 1024px: the hairline from the pin to the heading. */
  leader: string;
  /** From 1024px: where the cards fly in from, in px, and their tilt. */
  from: { x: number; y: number; rotate: number };
  /** The place drawn large in a round lens that pops out of the pin (viewBox units). */
  lens?: { shape: LensShape; center: Point; r: number; name: string };
};

const W = MAP_VIEWBOX.width;
const H = MAP_VIEWBOX.height;
const round = ([x, y]: Point): Point => [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
const xy = ([x, y]: Point) => `${x} ${y}`;

/**
 * The visible window onto the map. From 1024px the whole canvas, cards and lenses included;
 * below, a crop to the three countries, since the cards move under the map.
 */
type Frame = { x: number; y: number; w: number; h: number };
const FULL: Frame = { x: 0, y: 0, w: W, h: H };
const COUNTRIES_ONLY: Frame = { x: 12, y: 40, w: 920, h: 448 };
const pct = (value: number, start: number, span: number) => `${(((value - start) / span) * 100).toFixed(3)}%`;

/**
 * The map is dark, so each country takes a lighter tint of its tile colour for dots, pins and
 * lines; the colour blocks underneath use the tile colour itself. India and Kuwait share saffron.
 */
const TINTS = {
  '--tint-saffron': 'rgb(var(--c-tile-saffron))',
  '--tint-teal': 'color-mix(in oklch, rgb(var(--c-tile-teal)) 55%, rgb(var(--c-surface)))',
} as CSSProperties;

const COUNTRIES: Record<
  CountryKey,
  { tint: string; swatch: string; dots: string; block: string; blockOpacity: number }
> = {
  india: {
    tint: 'var(--tint-saffron)',
    swatch: 'bg-[color:var(--tint-saffron)]',
    dots: 'stroke-[color:var(--tint-saffron)]',
    block: 'fill-tile-saffron',
    blockOpacity: 0.13,
  },
  kuwait: {
    tint: 'var(--tint-saffron)',
    swatch: 'bg-[color:var(--tint-saffron)]',
    dots: 'stroke-[color:var(--tint-saffron)]',
    block: 'fill-tile-saffron',
    blockOpacity: 0.6,
  },
  saudi: {
    tint: 'var(--tint-teal)',
    swatch: 'bg-[color:var(--tint-teal)]',
    dots: 'stroke-[color:var(--tint-teal)]',
    block: 'fill-tile-teal',
    blockOpacity: 0.55,
  },
};

const PLATE: Point = [1000, 1250];
const BANGALORE = round(project(77.5946, 12.9716));
const UDUPI = round(project(74.7421, 13.3409));
const SALMIYA = round(project(48.0758, 29.3375));
const RIYADH = round(project(46.6753, 24.7136));

const PLACES: Place[] = [
  {
    id: 'bangalore',
    short: 'Bangalore',
    label: 'Built from Bangalore',
    country: 'india',
    at: BANGALORE,
    arrive: 0,
    works: [
      { name: 'Tekrio', kind: 'Marketplace', thumb: { src: '/apps/tekrio-store-icon.webp' } },
      { name: 'TingTing', kind: 'App', thumb: { src: '/apps/tingting-icon.webp' } },
      { name: 'GrowOn', kind: 'App', thumb: { src: '/apps/growon-student-icon.webp' } },
      { name: 'ThePeople Wire', kind: 'App', thumb: { src: '/apps/peoplewire-icon.webp' } },
      { name: 'BACK2BASICS', kind: 'App', thumb: { src: '/apps/back2basics-icon.webp' } },
      {
        name: 'OneSpa',
        kind: 'Desktop app',
        thumb: { src: '/projects/onespa/01-dashboard.webp', size: [1386, 838], crop: [8, 12, 46] },
      },
      { name: 'Playzo', kind: 'App' },
    ],
    nameAt: 'right',
    callout: { at: [692, 380], align: 'left', width: 308, columns: 2 },
    // A short kink up, so the heading clears the Andaman Islands' dots; the cards sit over them.
    leader: `M${xy(BANGALORE)}L${BANGALORE[0] + 20.4} 380H692`,
    from: { x: 120, y: 40, rotate: 9 },
    lens: { shape: CITY_LENS, center: [520, 540], r: 58, name: 'Bengaluru' },
  },
  {
    id: 'udupi',
    short: 'Udupi',
    label: 'Udupi · Pqube',
    country: 'india',
    at: UDUPI,
    arrive: 0.85,
    works: [{ name: 'Udupi app', kind: 'App' }],
    nameAt: 'left',
    callout: { at: [575, UDUPI[1]], align: 'right', width: 170 },
    leader: `M${xy(UDUPI)}H575`,
    from: { x: -100, y: 40, rotate: -9 },
  },
  {
    id: 'kuwait',
    short: 'Kuwait',
    label: 'Kuwait · VirtuProse',
    country: 'kuwait',
    at: SALMIYA,
    arrive: 1.7,
    works: [
      {
        name: 'Traped',
        kind: 'Website',
        thumb: { src: '/projects/traped-plate.webp', size: PLATE, crop: [360, 560, 300] },
      },
      {
        name: 'Trapped Inn',
        kind: 'Website',
        thumb: { src: '/projects/trapped-inn-plate.webp', size: PLATE, crop: [370, 400, 320] },
      },
      {
        name: 'Lily Eve & Eucalyptus',
        kind: 'Store',
        thumb: { src: '/projects/lily-eve-plate.webp', size: PLATE, crop: [390, 400, 220] },
      },
      {
        name: 'Maktob Holding',
        kind: 'Website',
        thumb: { src: '/projects/maktob-plate.webp', size: PLATE, crop: [40, 240, 200] },
      },
      { name: 'Choice Meal', kind: 'Delivery platform', thumb: { src: '/apps/choicemeal-icon.webp' } },
    ],
    nameAt: 'left',
    callout: { at: [300, 12], align: 'left', width: 205 },
    leader: `M${xy(SALMIYA)}V12H300`,
    from: { x: 130, y: -30, rotate: 9 },
    lens: { shape: KUWAIT_LENS, center: [125, 72], r: 60, name: 'Kuwait' },
  },
  {
    id: 'riyadh',
    short: 'Riyadh',
    label: 'Saudi Arabia · ORVIA ERP',
    country: 'saudi',
    at: RIYADH,
    arrive: 1.85,
    works: [
      {
        name: 'ORVIA ERP',
        kind: 'Web app',
        thumb: { src: '/projects/orvia/01-start.webp', size: [1552, 771], crop: [0, 0, 52] },
      },
    ],
    nameAt: 'below',
    callout: { at: [RIYADH[0], 372], align: 'left', width: 175 },
    leader: `M${xy(RIYADH)}V372`,
    from: { x: -60, y: 70, rotate: -9 },
  },
];

const byId = (id: PlaceId) => PLACES.find((place) => place.id === id) as Place;
const HOME = byId('bangalore');

/** The place whose pin each country's dots ripple out from. */
const ORIGIN: Record<CountryKey, Place> = { india: HOME, kuwait: byId('kuwait'), saudi: byId('riyadh') };

/** Largest distance from a point to any point of a path built from M, m, L and l moves. */
function reach(d: string, from: Point) {
  let x = 0;
  let y = 0;
  let max = 0;
  for (const [, cmd, a, b] of d.matchAll(/([MmLl])(-?[\d.]+)[ ,](-?[\d.]+)/g)) {
    if (cmd === 'M' || cmd === 'L') {
      x = +a;
      y = +b;
    } else {
      x += +a;
      y += +b;
    }
    max = Math.max(max, Math.hypot(x - from[0], y - from[1]));
  }
  return max;
}

/** Radius of each country's reveal disc: solid to 84% of it, so the soft edge clears every dot. */
const REVEAL = (Object.keys(ORIGIN) as CountryKey[]).reduce(
  (acc, key) => {
    const from = ORIGIN[key].at;
    acc[key] = (Math.max(reach(COUNTRY_DOTS[key], from), reach(COUNTRY_OUTLINES[key], from)) + 8) / 0.84;
    return acc;
  },
  {} as Record<CountryKey, number>,
);
/** How long each country takes to ripple in, seconds. */
const RIPPLE: Record<CountryKey, number> = { india: 1.4, kuwait: 0.8, saudi: 1.3 };

/** Cubic curve helpers: a point at a fraction of the curve's length, for the light on its tip. */
function cubicAlong(p0: Point, p1: Point, p2: Point, p3: Point, steps = 64) {
  const points: Point[] = [];
  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const d = t * t * t;
    const p: Point = [
      a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
      a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
    ];
    if (i > 0) {
      total += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]);
    }
    points.push(p);
    lengths.push(total);
  }
  return (fraction: number): Point => {
    const target = Math.min(Math.max(fraction, 0), 1) * total;
    let i = 1;
    while (i < steps && lengths[i] < target) {
      i += 1;
    }
    const k = (target - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
    return [
      points[i - 1][0] + (points[i][0] - points[i - 1][0]) * k,
      points[i - 1][1] + (points[i][1] - points[i - 1][1]) * k,
    ];
  };
}

/**
 * Lines from home. Each leaves Bangalore heading north, then swings west, so it arrives at the
 * Gulf from below and clears the cards above it. Control points are offsets from the two ends.
 */
const ROUTES = (
  [
    { to: 'udupi', start: 0.35, duration: 0.5, out: [-10, -30], back: [10, -30] },
    { to: 'kuwait', start: 0.55, duration: 1.15, out: [-30, -150], back: [60, 110] },
    { to: 'riyadh', start: 0.7, duration: 1.15, out: [-25, -110], back: [85, 75] },
  ] as const
).map(({ to, start, duration, out, back }) => {
  const place = byId(to);
  const a = HOME.at;
  const b = place.at;
  const c1: Point = [a[0] + out[0], a[1] + out[1]];
  const c2: Point = [b[0] + back[0], b[1] + back[1]];
  return {
    to,
    place,
    start,
    duration,
    d: `M${xy(a)}C${xy(c1)} ${xy(c2)} ${xy(b)}`,
    along: cubicAlong(a, c1, c2, b),
  };
});
type RouteShape = (typeof ROUTES)[number];

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function Route({
  route,
  go,
  still,
  gradientId,
  glintId,
}: {
  route: RouteShape;
  go: boolean;
  still: boolean;
  gradientId: string;
  glintId: string;
}) {
  const drawn = useMotionValue(still ? 1 : 0);
  useEffect(() => {
    if (still) {
      drawn.set(1);
      return;
    }
    if (!go) {
      return;
    }
    const controls = animate(drawn, 1, { duration: route.duration, delay: route.start, ease: easeInOut });
    return () => controls.stop();
  }, [go, still, drawn, route]);

  // A zero-length dash with a round cap still paints a dot, so the line stays hidden until it starts.
  const lineOpacity = useTransform(drawn, [0, 0.004], [0, 1]);
  const tipX = useTransform(drawn, (v) => route.along(v)[0]);
  const tipY = useTransform(drawn, (v) => route.along(v)[1]);
  const tipOpacity = useTransform(drawn, [0, 0.03, 0.9, 1], [0, 1, 1, 0]);

  return (
    <g>
      <path
        d={route.d}
        fill="none"
        strokeLinecap="round"
        strokeDasharray="0.5 9"
        className="stroke-surface/25 [stroke-width:3px] lg:[stroke-width:1.6px]"
      />
      <motion.path
        d={route.d}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeLinecap="round"
        className="[stroke-width:3.6px] lg:[stroke-width:2.2px]"
        style={{ pathLength: drawn, opacity: lineOpacity }}
      />
      {!still && (
        <>
          <motion.circle cx={tipX} cy={tipY} r={15} fill={`url(#${glintId})`} style={{ opacity: tipOpacity }} />
          <motion.circle cx={tipX} cy={tipY} r={3.2} className="fill-surface" style={{ opacity: tipOpacity }} />
        </>
      )}
    </g>
  );
}

/** Thumbnail: a cropped window onto a screenshot, an app icon, or an initial. */
function ThumbImage({
  work,
  country,
  live,
  className,
}: {
  work: Work;
  country: CountryKey;
  live: ReturnType<typeof useAnimationControls>;
  className: string;
}) {
  // An image that fails to load (a new icon not deployed yet) falls back to the initial.
  const [broken, setBroken] = useState(false);
  const thumb = broken ? undefined : work.thumb;
  if (!thumb) {
    return (
      <span
        aria-hidden="true"
        className={`${className} relative grid shrink-0 place-items-center overflow-hidden rounded-full font-display font-medium leading-none text-ink ${COUNTRIES[country].swatch}`}
      >
        <motion.span className="block text-[1.25em]" animate={live}>
          {work.name.charAt(0)}
        </motion.span>
      </span>
    );
  }
  // Scale the screenshot so the window's side fills the square, then shift the window into view.
  const crop: CSSProperties | undefined =
    thumb.crop && thumb.size
      ? {
          width: `${(thumb.size[0] / thumb.crop[2]) * 100}%`,
          left: `${(-thumb.crop[0] / thumb.crop[2]) * 100}%`,
          top: `${(-thumb.crop[1] / thumb.crop[2]) * 100}%`,
        }
      : undefined;
  return (
    <span className={`${className} relative block shrink-0 overflow-hidden rounded-[26%] bg-band ring-1 ring-ink/10`}>
      {/* The live-photo motion scales this square about its own centre, not the whole screenshot. */}
      <motion.span className="absolute inset-0 block" animate={live}>
        <img
          src={thumb.src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setBroken(true)}
          className={crop ? 'absolute h-auto max-w-none' : 'h-full w-full object-cover'}
          style={crop}
        />
      </motion.span>
    </span>
  );
}

const CARD_SHADOW = 'shadow-[0_22px_40px_-18px_rgb(0_0_0/0.75),0_2px_8px_rgb(0_0_0/0.3)]';

/** A slow push-in with a little drift, like a live photo, then back to rest. Never loops. */
const LIVE = { duration: 3, ease: 'easeInOut' as const };

function Card({
  work,
  place,
  index,
  landed,
  desktop,
  still,
}: {
  work: Work;
  place: Place;
  index: number;
  landed: boolean;
  desktop: boolean;
  still: boolean;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const live = useAnimationControls();
  const lift = useAnimationControls();
  const halo = useAnimationControls();
  const playing = useRef(false);

  const play = useCallback(
    (wait = 0) => {
      if (still || playing.current) {
        return;
      }
      playing.current = true;
      void Promise.all([
        live.start({
          scale: [1, 1.08, 1.06, 1],
          x: [0, -2.5, 1.5, 0],
          y: [0, -1.5, 1, 0],
          transition: { ...LIVE, delay: wait, times: [0, 0.45, 0.8, 1] },
        }),
        lift.start({ y: [0, -3, -3, 0], transition: { ...LIVE, delay: wait, times: [0, 0.22, 0.74, 1] } }),
        halo.start({ opacity: [0, 1, 1, 0], transition: { ...LIVE, delay: wait, times: [0, 0.22, 0.74, 1] } }),
      ]).then(() => {
        playing.current = false;
      });
    },
    [still, live, lift, halo],
  );

  const delay = (desktop ? place.arrive + 0.15 : 0.05) + index * 0.07;
  // Plays once as the card lands (or, below the map on small screens, as it scrolls into view).
  useEffect(() => {
    if (landed && seen) {
      play(delay + 0.45);
    }
  }, [landed, seen, play, delay]);

  const odd = index % 2 === 1;
  return (
    <motion.li
      ref={ref}
      className="list-none"
      initial={false}
      animate={landed ? 'pinned' : 'away'}
      variants={{
        away: desktop
          ? {
              opacity: 0,
              x: place.from.x,
              y: place.from.y + index * 10,
              rotate: place.from.rotate,
              scale: 0.85,
              transition: { duration: 0.3, ease: [0.4, 0, 1, 1] },
            }
          : { opacity: 0, x: odd ? 36 : -36, y: 8, rotate: odd ? 4 : -4, scale: 0.97 },
        pinned: {
          opacity: 1,
          x: 0,
          y: 0,
          rotate: 0,
          scale: 1,
          transition: {
            type: 'spring',
            stiffness: 150,
            damping: 17,
            mass: 0.9,
            delay,
            opacity: { duration: 0.35, delay },
          },
        },
      }}
      onHoverStart={() => play()}
      onFocus={() => play()}
    >
      <motion.div
        animate={lift}
        className={`relative flex h-full items-center gap-3 rounded-2xl bg-surface p-1.5 pr-4 text-ink ${CARD_SHADOW} lg:gap-[calc(var(--pad)*1.8)] lg:rounded-[calc(var(--pad)+var(--thumb)*0.26)] lg:p-[var(--pad)] lg:pr-[calc(var(--pad)*2.4)]`}
      >
        <motion.span
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={halo}
          className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[0_30px_46px_-16px_rgb(0_0_0/0.85)]"
        />
        <ThumbImage
          work={work}
          country={place.country}
          live={live}
          className="h-11 w-11 text-[0.95rem] lg:h-[var(--thumb)] lg:w-[var(--thumb)] lg:text-[length:var(--name)]"
        />
        <span className="relative min-w-0">
          <span className="block text-[0.95rem] font-medium leading-tight lg:text-[length:var(--name)]">{work.name}</span>
          <span className="sr-only">, </span>
          <span className="label mt-1 block text-[0.6rem] leading-tight text-muted lg:mt-[0.3em] lg:text-[length:var(--kind)]">
            {work.kind}
          </span>
        </span>
      </motion.div>
    </motion.li>
  );
}

/** A place's heading and its cards: on the map from 1024px, under it below. */
function PlaceGroup({ place, go, desktop, still }: { place: Place; go: boolean; desktop: boolean; still: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { once: true, amount: 0.15 });
  const landed = still || go || near;
  // Below 1024px the lens sits beside the heading and ripples in when it is itself on screen.
  const headRef = useRef<HTMLDivElement>(null);
  const headSeen = useInView(headRef, { once: true, amount: 0.6 });
  const { at, align, width, columns } = place.callout;
  const right = align === 'right';
  const vars = {
    '--x': right ? pct(at[0], W, -W) : pct(at[0], 0, W),
    '--y': pct(at[1], 0, H),
    '--w': pct(width, 0, W),
  } as CSSProperties;
  const swatch = COUNTRIES[place.country].swatch;

  return (
    <div
      ref={ref}
      style={vars}
      className={`lg:absolute lg:top-[calc(var(--y)-var(--head)/2)] lg:w-[var(--w)] ${
        right ? 'lg:right-[var(--x)]' : 'lg:left-[var(--x)]'
      }`}
    >
      {/* Below 1024px the lens leaves the map and sits beside the heading. */}
      <div ref={headRef} className="flex items-center gap-4 lg:block">
        {place.lens && (
          <LocationLens
            shape={place.lens.shape}
            play={headSeen}
            still={still}
            tint={COUNTRIES[place.country].tint}
            className="h-24 w-24 shrink-0 sm:h-28 sm:w-28 lg:hidden"
          />
        )}
        <motion.h3
          className={`label flex items-center gap-2 text-surface/80 lg:h-[var(--head)] lg:whitespace-nowrap lg:text-[length:var(--kind)] ${
            right ? 'lg:flex-row-reverse lg:pr-[0.9em]' : 'lg:pl-[0.9em]'
          }`}
          initial={false}
          animate={landed ? { opacity: 1, x: 0 } : { opacity: 0, x: right ? 10 : -10 }}
          transition={{ duration: 0.6, ease: ease.soft, delay: still ? 0 : desktop ? place.arrive + 0.1 : 0 }}
        >
          <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full lg:h-[0.75em] lg:w-[0.75em] ${swatch}`} />
          {place.label}
        </motion.h3>
      </div>
      {/* role="list": Safari drops list semantics from lists styled without bullets. */}
      <ul
        role="list"
        className={`mt-4 grid gap-2.5 lg:mt-[var(--gap)] lg:gap-[var(--gap)] ${columns === 2 ? 'lg:grid-cols-2' : ''}`}
      >
        {place.works.map((work, index) => (
          <Card
            key={work.name}
            work={work}
            place={place}
            index={index}
            landed={landed}
            desktop={desktop}
            still={still}
          />
        ))}
      </ul>
    </div>
  );
}

const NAME_AT = {
  left: 'right-3 top-0 -translate-y-1/2 sm:right-4',
  right: 'left-3 top-0 -translate-y-1/2 sm:left-4',
  below: 'left-0 top-2.5 -translate-x-1/2 sm:top-3.5',
} as const;

const RINGS = [0.15, 0.45, 0.75];

/** Pin: drops in when the work reaches it, with a few rings. Short names sit beside pins below 1024px. */
function Pin({ place, go, still, frame }: { place: Place; go: boolean; still: boolean; frame: Frame }) {
  const home = place.id === 'bangalore';
  const swatch = COUNTRIES[place.country].swatch;
  const on = still || go;
  const delay = still ? 0 : place.arrive;
  return (
    <div
      className="absolute"
      style={{ left: pct(place.at[0], frame.x, frame.w), top: pct(place.at[1], frame.y, frame.h) }}
    >
      <motion.span
        className="absolute left-0 top-0 block"
        initial={false}
        animate={on ? { y: 0, opacity: 1 } : { y: -18, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 22, delay, opacity: { duration: 0.2, delay } }}
      >
        <span
          className={`absolute grid place-items-center rounded-full ${
            home
              ? '-left-[7px] -top-[7px] h-3.5 w-3.5 sm:-left-2.5 sm:-top-2.5 sm:h-5 sm:w-5'
              : '-left-[5px] -top-[5px] h-2.5 w-2.5 sm:-left-2 sm:-top-2 sm:h-4 sm:w-4'
          }`}
        >
          {!still &&
            RINGS.map((wait) => (
              <motion.span
                key={wait}
                className={`absolute inset-0 rounded-full ${swatch}`}
                initial={false}
                animate={on ? { scale: [1, 3.6], opacity: [0.55, 0] } : { scale: 1, opacity: 0 }}
                transition={{ duration: 1.4, ease: 'easeOut', delay: delay + wait }}
              />
            ))}
          <span className={`absolute inset-0 rounded-full ring-2 ring-ink ${swatch}`} />
          {home && <span className="relative h-1 w-1 rounded-full bg-ink sm:h-2 sm:w-2" />}
        </span>
      </motion.span>
      <span
        className={`label absolute whitespace-nowrap text-[0.5rem] tracking-[0.16em] text-surface/90 [text-shadow:0_0_5px_rgb(var(--c-fg)),0_0_2px_rgb(var(--c-fg))] sm:text-[0.6rem] lg:hidden ${NAME_AT[place.nameAt]}`}
      >
        {place.short}
      </span>
    </div>
  );
}

/** From 1024px: the hairline from a pin to its heading, drawn as the cards land. */
function Leader({ place, go, still }: { place: Place; go: boolean; still: boolean }) {
  const on = still || go;
  const delay = still ? 0 : place.arrive + 0.05;
  const [x, y] = place.callout.at;
  return (
    <g className="hidden lg:inline">
      <motion.path
        d={place.leader}
        fill="none"
        className="stroke-surface/50 [stroke-width:1.2px]"
        initial={false}
        animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
        transition={{ duration: 0.5, ease: ease.soft, delay }}
      />
      <motion.circle
        cx={x}
        cy={y}
        r={2.2}
        className="fill-surface/70"
        initial={false}
        animate={{ opacity: on ? 1 : 0 }}
        transition={{ duration: 0.3, delay: still ? 0 : delay + 0.4 }}
      />
    </g>
  );
}

/** Where the line from a pin meets its lens's rim. */
function rimPoint(place: Place): Point {
  const lens = place.lens as NonNullable<Place['lens']>;
  const dx = place.at[0] - lens.center[0];
  const dy = place.at[1] - lens.center[1];
  const length = Math.hypot(dx, dy) || 1;
  return round([lens.center[0] + (dx / length) * lens.r, lens.center[1] + (dy / length) * lens.r]);
}

/** When a lens pops out of its pin, seconds after the map comes into view. */
const lensAt = (place: Place) => place.arrive + 0.35;

/** From 1024px: the stem from a pin to its lens. */
function Stem({ place, go, still }: { place: Place; go: boolean; still: boolean }) {
  const on = still || go;
  const delay = still ? 0 : lensAt(place) - 0.15;
  const rim = rimPoint(place);
  return (
    <g className="hidden lg:inline">
      <motion.path
        d={`M${xy(place.at)}L${xy(rim)}`}
        fill="none"
        strokeLinecap="round"
        style={{ stroke: COUNTRIES[place.country].tint }}
        className="[stroke-opacity:0.6] [stroke-width:1.3px]"
        initial={false}
        animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
        transition={{ duration: 0.3, ease: ease.soft, delay }}
      />
    </g>
  );
}

/** From 1024px: the lens itself, growing out of its pin. */
function MapLens({ place, go, still }: { place: Place; go: boolean; still: boolean }) {
  const lens = place.lens as NonNullable<Place['lens']>;
  const left = lens.center[0] - lens.r;
  const top = lens.center[1] - lens.r;
  const side = lens.r * 2;
  const on = still || go;
  const delay = still ? 0 : lensAt(place);
  const origin = `${(((place.at[0] - left) / side) * 100).toFixed(1)}% ${(((place.at[1] - top) / side) * 100).toFixed(1)}%`;
  return (
    <motion.div
      className="absolute hidden rounded-full shadow-[0_24px_50px_-20px_rgb(0_0_0/0.9)] lg:block"
      style={{
        left: pct(left, 0, W),
        top: pct(top, 0, H),
        width: pct(side, 0, W),
        aspectRatio: '1',
        transformOrigin: origin,
      }}
      initial={false}
      animate={on ? { scale: 1, opacity: 1 } : { scale: 0.08, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 170, damping: 20, delay, opacity: { duration: 0.25, delay } }}
    >
      <LocationLens
        shape={lens.shape}
        play={on}
        delay={delay + 0.2}
        still={still}
        tint={COUNTRIES[place.country].tint}
        className="h-full w-full"
      />
      <span className="label absolute right-full top-1/2 mr-[0.9em] -translate-y-1/2 whitespace-nowrap text-[length:var(--kind)] text-surface/70">
        {lens.name}
      </span>
    </motion.div>
  );
}

/** Callout sizes follow the map's width (cqw), so the layout holds in viewBox units at every size. */
const MAP_VARS = {
  containerType: 'inline-size',
  '--thumb': 'min(3.2cqw, 40px)',
  '--pad': 'min(0.45cqw, 5.5px)',
  '--gap': 'min(0.55cqw, 7px)',
  '--head': 'min(1.6cqw, 20px)',
  '--name': 'clamp(11.5px, 1.25cqw, 15px)',
  '--kind': 'clamp(8.5px, 0.9cqw, 10px)',
} as CSSProperties;

const DOT_SIZE = '[stroke-width:5px] sm:[stroke-width:4.4px] lg:[stroke-width:4px]';
const LAYER = 'absolute inset-0 h-full w-full overflow-visible';
const DRAW_ORDER: CountryKey[] = ['saudi', 'kuwait', 'india'];

export function WorkMap() {
  const mapRef = useRef<HTMLDivElement>(null);
  const still = !!useReducedMotion();
  const desktop = useMediaQuery('(min-width: 1024px)');
  const uid = useId().replace(/:/g, '');
  // Starts once half the map is on screen, so the story opens where the reader is looking.
  const seen = useInView(mapRef, { once: true, amount: 0.5 });
  const go = still || seen;
  const frame = desktop ? FULL : COUNTRIES_ONLY;
  const viewBox = `${frame.x} ${frame.y} ${frame.w} ${frame.h}`;

  return (
    <section
      id="map"
      className="on-dark relative overflow-hidden bg-ink px-gutter py-[clamp(4rem,6vw,6rem)] text-surface"
      style={TINTS}
    >
      {/* Low light pooled over the Gulf and India, the way a stage is lit. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(50% 50% at 66% 66%, rgb(var(--c-tile-saffron) / 0.07), transparent 70%), radial-gradient(38% 40% at 22% 50%, rgb(var(--c-tile-teal) / 0.12), transparent 70%)',
        }}
      />

      <div className="relative mx-auto max-w-page">
        <div className="[&_.text-accent]:text-gold">
          <SectionHead eyebrow="04 — Where my work runs" title="From Bangalore to the *Gulf*" className="max-w-3xl">
            <span className="block [text-wrap:pretty]">
              I build from Bangalore for teams in India, Kuwait and Saudi Arabia.
            </span>
          </SectionHead>
        </div>

        <div
          className="relative mx-auto mt-10 w-full lg:mt-12 lg:max-w-[min(100%,calc((100vh_-_6rem)*5/3))]"
          style={MAP_VARS}
        >
          <div
            ref={mapRef}
            aria-hidden="true"
            className="relative -mx-gutter select-none sm:mx-0"
            style={{ aspectRatio: `${frame.w} / ${frame.h}` }}
          >
            {/* Layers, back to front: lights, the countries, then lines, lenses and pins. */}
            <svg viewBox={viewBox} className={LAYER}>
              <defs>
                {(['india', 'saudi'] as CountryKey[]).map((key) => (
                  <radialGradient key={key} id={`${uid}-light-${key}`}>
                    <stop offset="0" style={{ stopColor: COUNTRIES[key].tint, stopOpacity: 0.3 }} />
                    <stop offset="1" style={{ stopColor: COUNTRIES[key].tint, stopOpacity: 0 }} />
                  </radialGradient>
                ))}
              </defs>
              {PLACES.filter((place) => place.id !== 'udupi').map((place) => (
                <motion.circle
                  key={place.id}
                  cx={place.at[0]}
                  cy={place.at[1]}
                  r={place.id === 'bangalore' ? 190 : 115}
                  fill={`url(#${uid}-light-${place.country === 'saudi' ? 'saudi' : 'india'})`}
                  initial={false}
                  animate={{ opacity: go ? 1 : 0 }}
                  transition={{ duration: 1.4, ease: ease.soft, delay: still ? 0 : place.arrive }}
                />
              ))}
            </svg>

            <svg viewBox={viewBox} className={LAYER}>
              <defs>
                <radialGradient id={`${uid}-reveal`}>
                  <stop offset="0.84" stopColor="#fff" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </radialGradient>
                <radialGradient id={`${uid}-crest`}>
                  <stop offset="0.8" stopColor="#fff" stopOpacity="0" />
                  <stop offset="0.87" stopColor="#fff" stopOpacity="0.85" />
                  <stop offset="0.94" stopColor="#fff" stopOpacity="0" />
                </radialGradient>
                {!still &&
                  DRAW_ORDER.flatMap((key) =>
                    (['in', 'crest'] as const).map((kind) => (
                      <mask
                        key={`${key}-${kind}`}
                        id={`${uid}-${kind}-${key}`}
                        maskUnits="userSpaceOnUse"
                        x={-50}
                        y={-50}
                        width={W + 100}
                        height={H + 100}
                      >
                        <motion.circle
                          cx={ORIGIN[key].at[0]}
                          cy={ORIGIN[key].at[1]}
                          r={REVEAL[key]}
                          fill={`url(#${uid}-${kind === 'in' ? 'reveal' : 'crest'})`}
                          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                          initial={false}
                          animate={{ scale: go ? 1 : 0 }}
                          transition={{ duration: RIPPLE[key], ease: WAVE, delay: ORIGIN[key].arrive + 0.1 }}
                        />
                      </mask>
                    )),
                  )}
              </defs>
              {DRAW_ORDER.map((key) => {
                const delay = still ? 0 : ORIGIN[key].arrive;
                return (
                  <g key={key}>
                    <g mask={still ? undefined : `url(#${uid}-in-${key})`}>
                      <path
                        d={COUNTRY_OUTLINES[key]}
                        className={COUNTRIES[key].block}
                        style={{ fillOpacity: COUNTRIES[key].blockOpacity }}
                      />
                      <path
                        d={COUNTRY_DOTS[key]}
                        fill="none"
                        strokeLinecap="round"
                        className={`${COUNTRIES[key].dots} ${DOT_SIZE}`}
                      />
                    </g>
                    {!still && (
                      <motion.g
                        mask={`url(#${uid}-crest-${key})`}
                        initial={false}
                        animate={{ opacity: go ? [1, 1, 0] : 0 }}
                        transition={{ duration: RIPPLE[key] + 0.3, times: [0, 0.75, 1], delay: delay + 0.1 }}
                      >
                        <path
                          d={COUNTRY_DOTS[key]}
                          fill="none"
                          strokeLinecap="round"
                          className="stroke-surface [stroke-width:5.5px] lg:[stroke-width:4.8px]"
                        />
                      </motion.g>
                    )}
                    {key !== 'kuwait' && (
                      <motion.path
                        d={COUNTRY_OUTLINES[key]}
                        fill="none"
                        strokeLinejoin="round"
                        style={{ stroke: COUNTRIES[key].tint }}
                        className="[stroke-opacity:0.45] [stroke-width:1.1px]"
                        initial={false}
                        animate={{ pathLength: go ? 1 : 0, opacity: go ? 1 : 0 }}
                        transition={{
                          pathLength: { duration: 1.35, ease: ease.inOut, delay: delay + 0.15 },
                          opacity: { duration: 0.2, delay: delay + 0.15 },
                        }}
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Its own compositing layer, so drawing the lines never repaints the dots beneath. */}
            <svg viewBox={viewBox} className={`${LAYER} [will-change:transform]`}>
              <defs>
                {ROUTES.map((route) => (
                  <linearGradient
                    key={route.to}
                    id={`${uid}-route-${route.to}`}
                    gradientUnits="userSpaceOnUse"
                    x1={HOME.at[0]}
                    y1={HOME.at[1]}
                    x2={route.place.at[0]}
                    y2={route.place.at[1]}
                  >
                    <stop offset="0" style={{ stopColor: COUNTRIES[HOME.country].tint }} />
                    <stop offset="1" style={{ stopColor: COUNTRIES[route.place.country].tint }} />
                  </linearGradient>
                ))}
                <radialGradient id={`${uid}-glint`}>
                  <stop offset="0" style={{ stopColor: 'rgb(var(--c-surface))', stopOpacity: 0.95 }} />
                  <stop offset="0.3" style={{ stopColor: 'rgb(var(--c-tile-saffron))', stopOpacity: 0.4 }} />
                  <stop offset="1" style={{ stopColor: 'rgb(var(--c-tile-saffron))', stopOpacity: 0 }} />
                </radialGradient>
              </defs>

              {ROUTES.map((route) => (
                <Route
                  key={route.to}
                  route={route}
                  go={go}
                  still={still}
                  gradientId={`${uid}-route-${route.to}`}
                  glintId={`${uid}-glint`}
                />
              ))}
              {PLACES.filter((place) => place.lens).map((place) => (
                <Stem key={place.id} place={place} go={go} still={still} />
              ))}
              {PLACES.map((place) => (
                <Leader key={place.id} place={place} go={go} still={still} />
              ))}
            </svg>

            {PLACES.filter((place) => place.lens).map((place) => (
              <MapLens key={place.id} place={place} go={go} still={still} />
            ))}
            {PLACES.map((place) => (
              <Pin key={place.id} place={place} go={go} still={still} frame={frame} />
            ))}
          </div>

          {/* The places and their work: on the map from 1024px; below, Gulf and India side by side, then stacked. */}
          <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:contents">
            <div className="grid content-start gap-10 lg:contents">
              <PlaceGroup place={byId('kuwait')} go={go} desktop={desktop} still={still} />
              <PlaceGroup place={byId('riyadh')} go={go} desktop={desktop} still={still} />
            </div>
            <div className="grid content-start gap-10 lg:contents">
              <PlaceGroup place={HOME} go={go} desktop={desktop} still={still} />
              <PlaceGroup place={byId('udupi')} go={go} desktop={desktop} still={still} />
            </div>
          </div>
        </div>

        <p className="mt-8 text-[0.75rem] text-surface/60 lg:mt-6">
          Map data © OpenStreetMap contributors, Natural Earth.
        </p>
      </div>
    </section>
  );
}
