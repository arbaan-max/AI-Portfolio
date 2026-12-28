import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export type FallbackScreen = {
  src: string;
  /** Optional responsive sources, so phones fetch a small copy. */
  srcSet?: string;
};

type DeviceFallbackProps = {
  laptops: FallbackScreen[];
  laptopSizes?: string;
  phones: string[];
  /** Stops the screens from stepping (pause control, reduced motion, or the 3D scene has taken over). */
  paused?: boolean;
  className?: string;
};

const LAPTOP_PERIOD = 4200;
const PHONE_PERIOD = 3400;

/** React 18 passes an unknown attribute through only when it is spelled in lower case. */
const HIGH_PRIORITY = { fetchpriority: 'high' } as Record<string, string>;

/** Steps through a list on a timer; holds still while paused or when there is only one item. */
function useStep(length: number, period: number, paused: boolean) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (paused || length < 2) {
      return;
    }
    const id = window.setInterval(() => setIndex((current) => (current + 1) % length), period);
    return () => window.clearInterval(id);
  }, [length, period, paused]);
  return index;
}

/** Warms the cache for the next screen so the crossfade never shows a half-loaded image. */
function usePreload(src: string | undefined, srcSet?: string, sizes?: string) {
  useEffect(() => {
    if (!src) {
      return;
    }
    const image = new Image();
    if (srcSet) {
      image.srcset = srcSet;
      if (sizes) image.sizes = sizes;
    }
    image.src = src;
  }, [src, srcSet, sizes]);
}

const fade = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.9, ease: 'easeInOut' as const },
};

/**
 * The hero's devices drawn with CSS 3D transforms: a laptop and a phone stepping through real screens.
 * Shown while the WebGL scene loads, and instead of it on small screens, without WebGL or with reduced motion.
 */
export function DeviceFallback({ laptops, laptopSizes, phones, paused = false, className = '' }: DeviceFallbackProps) {
  const laptopIndex = useStep(laptops.length, LAPTOP_PERIOD, paused);
  const phoneIndex = useStep(phones.length, PHONE_PERIOD, paused);
  const laptop = laptops[laptopIndex];
  const phone = phones[phoneIndex];
  const nextLaptop = laptops[(laptopIndex + 1) % laptops.length];
  usePreload(paused ? undefined : nextLaptop?.src, nextLaptop?.srcSet, laptopSizes);
  usePreload(paused ? undefined : phones[(phoneIndex + 1) % phones.length]);

  return (
    <div aria-hidden="true" className={`relative h-full w-full [perspective:1600px] ${className}`}>
      <div className="absolute left-1/2 top-[56%] w-[82%] -translate-x-[56%] -translate-y-1/2 [transform-style:preserve-3d] sm:top-[64%] sm:w-[52%] sm:-translate-x-[58%] lg:w-[min(54%,620px)]">
        <div className="[transform:rotateX(8deg)_rotateY(16deg)_rotateZ(-1deg)]">
          <div className="rounded-[14px] bg-[#1d2024] p-[1.6%] shadow-[0_50px_80px_-30px_rgba(38,35,33,0.55)] ring-1 ring-black/40">
            <div className="relative overflow-hidden rounded-[6px] bg-white" style={{ aspectRatio: '16 / 10' }}>
              <AnimatePresence initial={false}>
                <motion.img
                  key={laptop.src}
                  src={laptop.src}
                  srcSet={laptop.srcSet}
                  sizes={laptopSizes}
                  alt=""
                  decoding="async"
                  {...(laptopIndex === 0 ? HIGH_PRIORITY : {})}
                  className="absolute inset-0 h-full w-full object-cover object-left-top"
                  {...fade}
                />
              </AnimatePresence>
            </div>
          </div>
          <div className="mx-auto h-[10px] w-[112%] -translate-x-[5%] rounded-b-[18px] bg-gradient-to-b from-[#c9c6c0] to-[#8f8b84] shadow-[0_24px_40px_-18px_rgba(38,35,33,0.6)]" />
        </div>
      </div>
      <div className="absolute left-1/2 top-[60%] w-[27%] -translate-y-1/2 translate-x-[62%] sm:top-[68%] sm:w-[16%] sm:translate-x-[100%] lg:w-[min(16%,180px)]">
        <div className="rounded-[26px] bg-[#16181b] p-[5%] shadow-[0_50px_70px_-28px_rgba(38,35,33,0.65)] ring-1 ring-black/50 [transform:rotateY(-14deg)_rotateX(6deg)_rotateZ(3deg)]">
          <div className="relative overflow-hidden rounded-[20px] bg-white" style={{ aspectRatio: '9 / 19.5' }}>
            <AnimatePresence initial={false}>
              <motion.img
                key={phone}
                src={phone}
                alt=""
                decoding="async"
                {...(phoneIndex === 0 ? HIGH_PRIORITY : {})}
                className="absolute inset-0 h-full w-full object-cover object-top"
                {...fade}
              />
            </AnimatePresence>
          </div>
        </div>
      </div>
      <div className="absolute bottom-[8%] left-1/2 h-[10%] w-[70%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(38,35,33,0.28),transparent)] blur-md" />
    </div>
  );
}
