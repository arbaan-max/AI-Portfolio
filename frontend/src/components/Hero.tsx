import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type MouseEvent } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { profile, webProjects } from '../data/portfolio';
import { ease } from '../lib/motion';
import { storeAppCount } from './Apps';
import type { DeviceSceneProps } from './three/DeviceScene';
import { supportsWebGL } from './three/webgl';
import { DeviceFallback, type FallbackScreen } from './ui/DeviceFallback';
import { LetterRoll } from './ui/LetterRoll';
import { MorphBlob } from './ui/MorphBlob';
import { RevealText } from './ui/RevealText';
import { Wash } from './ui/Wash';

export const PHONE_SCREENS = [
  '/apps/tingting-2.webp',
  '/apps/choicemeal-2.webp',
  '/apps/growon-student-1.webp',
  '/apps/back2basics-1.webp',
  '/apps/tekrio-store-1.webp',
  '/apps/peoplewire-1.webp',
];

/** Every website, as a 16:10 home screen: the laptop steps through them like the phones step through apps. */
const LAPTOP_SITES = ['traped', 'trapped-inn', 'lily-eve', 'choicemeal', 'maktob', 'orvia', 'tekrio'];
export const LAPTOP_SCREENS = LAPTOP_SITES.map((site) => `/projects/laptop/${site}.webp`);
const LAPTOP_FALLBACK: FallbackScreen[] = LAPTOP_SITES.map((site) => ({
  src: `/projects/laptop/${site}.webp`,
  srcSet: `/projects/laptop/${site}-640.webp 640w, /projects/laptop/${site}.webp 1280w`,
}));
export const LAPTOP_SIZES = '(min-width: 1024px) 620px, (min-width: 640px) 52vw, 82vw';

/** Each letter of the name lights up in one of the tile colours. */
const GLOWS = ['#244880', '#C98A12', '#175A62', '#9E3B26', '#2A9BB0', '#6F5540'];

/** Flutter apps in the Apps section plus the platforms' own apps (Choice Meal). */
const playStoreApps = storeAppCount + webProjects.filter((project) => project.apps?.play).length;

const stats = [
  { value: '5+', label: 'years shipping' },
  { value: '15+', label: 'apps built' },
  { value: String(playStoreApps), label: 'on Play Store & App Store', spoken: 'apps on Play Store and App Store' },
  { value: '3', label: 'countries' },
];

/** Floating labels, each on its own depth, placed so each touches at most one object. */
const pills = [
  { text: 'Flutter · Next.js · Node', className: 'left-[5%] top-[62%]', depth: 1.6 },
  { text: 'Live on Google Play', className: 'right-[3%] top-[46%]', depth: 2.2 },
  { text: 'ZATCA e-invoicing', className: 'right-[5%] bottom-[10%]', depth: 1.2 },
];

const LIGHT_SIZE = 1100;

/** three.js is a large download: it is fetched only after the hero has settled, and only where it can run well. */
const DeviceScene = lazy(async (): Promise<{ default: ComponentType<DeviceSceneProps> }> => {
  try {
    return await import('./three/DeviceScene');
  } catch {
    // Offline, or an old tab after a redeploy removed the chunk: keep the CSS devices instead.
    return { default: () => null };
  }
});

function wantsScene() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !connection?.saveData && window.matchMedia('(min-width: 1024px)').matches && supportsWebGL();
}

export function Hero({ ready }: { ready: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });

  // Scroll parallax: every layer moves at its own speed, so the stage has depth.
  const still = <T extends number | string>(values: T[]) => (reduced ? values.map(() => values[0]) : values);
  const wordX = useTransform(scrollYProgress, [0, 1], still(['0%', '-10%']));
  const wordY = useTransform(scrollYProgress, [0, 1], still([0, 50]));
  const blobY = useTransform(scrollYProgress, [0, 1], still([0, 60]));
  const blobScale = useTransform(scrollYProgress, [0, 1], still([1, 1.08]));
  const devicesY = useTransform(scrollYProgress, [0, 1], still([0, -80]));
  const copyY = useTransform(scrollYProgress, [0, 1], still([0, -30]));

  // Cinematic key light: a warm pool that trails the pointer. It is moved with transforms only,
  // and the section's offset is cached so pointer moves never trigger a layout read.
  const offset = useRef({ left: 0, top: 0 });
  const lightX = useMotionValue(0);
  const lightY = useMotionValue(0);
  const springX = useSpring(lightX, { stiffness: 40, damping: 20 });
  const springY = useSpring(lightY, { stiffness: 40, damping: 20 });

  useEffect(() => {
    const measure = () => {
      const section = ref.current;
      if (!section) {
        return;
      }
      const rect = section.getBoundingClientRect();
      offset.current = { left: rect.left + window.scrollX, top: rect.top + window.scrollY };
      lightX.set(rect.width * 0.62 - LIGHT_SIZE / 2);
      lightY.set(rect.height * 0.35 - LIGHT_SIZE / 2);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [lightX, lightY]);

  // The WebGL product render replaces the CSS devices once its first frame is ready.
  const [mountScene, setMountScene] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  // WCAG 2.2.2: the screens keep stepping, so the visitor can pause them.
  const [motionPaused, setMotionPaused] = useState(false);

  useEffect(() => {
    if (!ready || reduced || !wantsScene()) {
      return;
    }
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => setMountScene(true), { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setMountScene(true), 800);
    return () => window.clearTimeout(id);
  }, [ready, reduced]);

  const handleMove = (event: MouseEvent<HTMLElement>) => {
    if (reduced) {
      return;
    }
    lightX.set(event.pageX - offset.current.left - LIGHT_SIZE / 2);
    lightY.set(event.pageY - offset.current.top - LIGHT_SIZE / 2);
  };

  const fade = (delay: number) => ({
    initial: { opacity: 0, y: 18 },
    animate: ready ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: 0.9, ease: ease.soft, delay },
  });

  return (
    <section
      id="home"
      ref={ref}
      onMouseMove={handleMove}
      className="relative overflow-hidden pt-24 lg:min-h-[100svh] lg:pt-[5.5rem]"
    >
      <Wash />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 rounded-full"
        style={{
          x: springX,
          y: springY,
          width: LIGHT_SIZE,
          height: LIGHT_SIZE,
          background: 'radial-gradient(closest-side, rgb(255 222 176 / 0.6), rgb(255 222 176 / 0.18) 55%, transparent)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(130%_90%_at_50%_10%,transparent_58%,rgb(var(--c-fg)/0.12)_100%)]"
      />

      <div className="wrap relative z-20 flex items-center justify-between gap-4">
        <motion.p {...fade(0.05)} className="label text-muted">
          {profile.role} · {profile.location}
        </motion.p>
        <div className="flex items-center gap-4">
          <motion.p {...fade(0.1)} className="label hidden items-center gap-2.5 text-ink sm:inline-flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 animate-[ping_1.6s_cubic-bezier(0,0,0.2,1)_3] rounded-full bg-[#2f9e5b] opacity-60" />
              <span className="relative h-2 w-2 rounded-full bg-[#2f9e5b]" />
            </span>
            Open to new projects
          </motion.p>
          <motion.button
            {...fade(0.15)}
            type="button"
            onClick={() => setMotionPaused((paused) => !paused)}
            aria-pressed={motionPaused}
            aria-label={motionPaused ? 'Play the device animation' : 'Pause the device animation'}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface/90 text-ink shadow-[0_8px_20px_-10px_rgb(var(--c-fg)/0.5)] ring-1 ring-ink/10 transition-transform duration-300 hover:-translate-y-0.5"
          >
            {motionPaused ? <Play size={14} strokeWidth={2} /> : <Pause size={14} strokeWidth={2} />}
          </motion.button>
        </div>
      </div>

      {/* Stage: colour-block blob, oversized name, devices and pills, each on its own depth. */}
      <div className="relative mt-3 h-[clamp(300px,46vh,420px)] sm:h-[clamp(340px,50vh,560px)]">
        <div className="absolute left-1/2 top-[48%] w-[min(88vw,560px)] -translate-x-1/2 -translate-y-1/2">
          <motion.div style={{ y: blobY, scale: blobScale }}>
            <MorphBlob color="rgb(var(--c-tile-saffron))" className="h-auto w-full" progress={scrollYProgress} />
          </motion.div>
        </div>

        <motion.div className="absolute inset-x-0 top-[2%] flex justify-center" style={{ x: wordX, y: wordY }}>
          <LetterRoll
            word="ARBAAN"
            start={ready}
            delay={0.05}
            glows={GLOWS}
            className="font-display text-[22vw] font-semibold leading-none tracking-[-0.03em] text-ink lg:text-[17vw] 2xl:text-[270px]"
          />
        </motion.div>

        <motion.div className="pointer-events-none absolute inset-0" style={{ y: devicesY }}>
          <motion.div
            className="h-full w-full"
            initial={{ opacity: 0, y: 40 }}
            animate={ready ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 1.1, ease: ease.soft, delay: 0.2 }}
          >
            {/* Fades out over the same 1.2 s the scene takes to fade in. */}
            <div
              className={`h-full w-full transition-opacity duration-[1200ms] ease-soft ${sceneReady ? 'opacity-0' : 'opacity-100'}`}
            >
              <DeviceFallback
                laptops={LAPTOP_FALLBACK}
                laptopSizes={LAPTOP_SIZES}
                phones={PHONE_SCREENS}
                paused={reduced || motionPaused || sceneReady}
              />
            </div>
          </motion.div>
          {mountScene && (
            <Suspense fallback={null}>
              <DeviceScene
                // From 1280px the scene box drops lower and runs into the gap between the headline and the
                // intro, so the devices grow and overlap only the lower part of the name. From 1536px the
                // stage itself is taller, so the box stays shorter to keep the laptop clear of the headline.
                className="absolute inset-0 xl:-bottom-[28%] xl:top-[14%] 2xl:-bottom-[16%] 2xl:top-[16%]"
                phoneScreens={PHONE_SCREENS}
                laptopScreens={LAPTOP_SCREENS}
                onReady={() => setSceneReady(true)}
                onLost={() => setSceneReady(false)}
                paused={motionPaused}
              />
            </Suspense>
          )}
        </motion.div>

        {pills.map((pill, index) => (
          <Pill key={pill.text} {...pill} index={index} ready={ready} progress={scrollYProgress} reduced={reduced} />
        ))}
      </div>

      <div className="wrap relative grid gap-8 pb-12 pt-6 lg:grid-cols-12 lg:items-end lg:pb-14">
        <motion.div className="lg:col-span-7" style={{ y: copyY }}>
          <RevealText
            as="h1"
            start={ready}
            delay={0.15}
            stagger={0.05}
            text={profile.headline}
            className="display max-w-[22ch] text-[clamp(2.1rem,3.5vw,3.3rem)]"
          />
          <motion.div {...fade(0.45)} className="mt-7 flex flex-wrap items-center gap-x-9 gap-y-5">
            <a href="#contact" className="btn">
              Start a project <ArrowUpRight size={15} strokeWidth={2} />
            </a>
            <a href="#work" className="label link text-ink">
              See the work
            </a>
          </motion.div>
        </motion.div>

        <div className="lg:col-span-4 lg:col-start-9">
          <motion.p {...fade(0.55)} className="max-w-[40ch] text-body-lg text-muted">
            {profile.intro}
          </motion.p>
          <motion.dl
            {...fade(0.65)}
            className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-ink/15 pt-5 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4"
          >
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="sr-only">{stat.spoken ?? stat.label}</dt>
                <dd>
                  <span className="block font-display text-[2.4rem] font-medium leading-none text-ink">{stat.value}</span>
                  {/* The <dt> already names the figure for screen readers. */}
                  <span aria-hidden="true" className="mt-1.5 block max-w-[13ch] text-[0.85rem] leading-snug text-muted">
                    {stat.label}
                  </span>
                </dd>
              </div>
            ))}
          </motion.dl>
        </div>
      </div>
    </section>
  );
}

type PillProps = {
  text: string;
  className: string;
  depth: number;
  index: number;
  ready: boolean;
  reduced: boolean;
  progress: MotionValue<number>;
};

/** A floating label on its own depth: it drifts further on scroll the nearer it is. */
function Pill({ text, className, depth, index, ready, reduced, progress }: PillProps) {
  const y = useTransform(progress, [0, 1], reduced ? [0, 0] : [0, -120 * depth]);
  return (
    <motion.span aria-hidden="true" className={`absolute hidden xl:block ${className}`} style={{ y }}>
      <motion.span
        className="label inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2.5 text-ink shadow-[0_18px_40px_-18px_rgb(var(--c-fg)/0.45)] ring-1 ring-ink/10"
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={ready ? { opacity: 1, scale: 1, y: 0 } : undefined}
        transition={{ duration: 0.8, ease: ease.soft, delay: 0.6 + index * 0.12 }}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
        {text}
      </motion.span>
    </motion.span>
  );
}
