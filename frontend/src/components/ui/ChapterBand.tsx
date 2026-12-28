import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { ease } from '../../lib/motion';
import { MorphBlob } from './MorphBlob';

export type BandLayer = {
  src: string;
  alt?: string;
  /** Position and size, as Tailwind classes. */
  className: string;
  /** How far the layer travels on scroll: bigger is nearer the viewer. */
  depth: number;
  rotate?: number;
  frame?: 'phone' | 'plain';
};

type ChapterBandProps = {
  index: string;
  label: string;
  word: string;
  bg: string;
  fg: string;
  /** A tonal shape colour from the band's own family, so the block never clashes with itself. */
  shape: string;
  layers?: BandLayer[];
  /** Which edge the oversized word hangs from. */
  align?: 'left' | 'right';
  /** A shorter band for sections that open with text. */
  compact?: boolean;
};

/**
 * A full-bleed colour block that opens a section: an oversized word that slides with the scroll,
 * a morphing shape behind it and screenshots layered in front at different depths.
 */
export function ChapterBand({
  index,
  label,
  word,
  bg,
  fg,
  shape,
  layers = [],
  align = 'left',
  compact = false,
}: ChapterBandProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const travel = align === 'left' ? ['10%', '-18%'] : ['-10%', '14%'];
  const wordX = useTransform(scrollYProgress, [0, 1], reduced ? ['0%', '0%'] : travel);
  const shapeY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [90, -90]);

  return (
    <div ref={ref} className="relative overflow-hidden" style={{ backgroundColor: bg, color: fg }}>
      <div
        className={
          compact
            ? 'relative h-[clamp(220px,36vh,420px)]'
            : 'relative h-[clamp(240px,44vh,560px)] sm:h-[clamp(280px,56vh,560px)]'
        }
      >
        <motion.div
          className={`absolute top-[8%] w-[min(58vw,460px)] ${align === 'left' ? 'right-[-8%] sm:right-[4%]' : 'left-[-8%] sm:left-[4%]'}`}
          style={{ y: shapeY }}
        >
          <MorphBlob color={shape} progress={scrollYProgress} period={24} className="h-auto w-full" />
        </motion.div>

        <motion.p
          aria-hidden="true"
          className={`absolute bottom-[-0.14em] whitespace-nowrap font-display font-semibold leading-[0.8] tracking-[-0.035em] text-[clamp(6rem,29vw,25rem)] ${
            align === 'left' ? 'left-0 pl-[3vw]' : 'right-0 pr-[3vw]'
          }`}
          style={{ x: wordX }}
        >
          {word}
        </motion.p>

        {layers.map((layer) => (
          <BandLayerImage key={layer.src} layer={layer} progress={scrollYProgress} reduced={reduced} />
        ))}

        <div className={`wrap relative flex items-start pt-8 sm:pt-10 ${align === 'left' ? 'justify-start' : 'justify-end'}`}>
          <motion.p
            className="label"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: ease.soft }}
          >
            {index} — {label}
          </motion.p>
        </div>
      </div>
    </div>
  );
}

function BandLayerImage({ layer, progress, reduced }: { layer: BandLayer; progress: MotionValue<number>; reduced: boolean }) {
  const y = useTransform(progress, [0, 1], reduced ? [0, 0] : [60 * layer.depth, -60 * layer.depth]);
  const base = layer.rotate ?? 0;
  const rotate = useTransform(progress, [0, 1], reduced ? [base, base] : [base - 2, base + 2]);

  return (
    <motion.div aria-hidden="true" className={`absolute ${layer.className}`} style={{ y, rotate }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: '0px 0px -10% 0px' }}
        transition={{ duration: 1, ease: ease.soft }}
        className={
          layer.frame === 'phone'
            ? 'rounded-[24px] bg-[#16181b] p-[5%] shadow-[0_40px_70px_-24px_rgba(0,0,0,0.55)]'
            : 'overflow-hidden rounded-[14px] shadow-[0_40px_70px_-24px_rgba(0,0,0,0.55)] ring-1 ring-black/10'
        }
      >
        <img
          src={layer.src}
          alt={layer.alt ?? ''}
          loading="lazy"
          decoding="async"
          className={layer.frame === 'phone' ? 'block w-full rounded-[18px]' : 'block w-full'}
        />
      </motion.div>
    </motion.div>
  );
}
