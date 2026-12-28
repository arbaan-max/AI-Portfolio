import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Screen } from '../../data/portfolio';
import { ease } from '../../lib/motion';

type ScreenGalleryProps = {
  screens: Screen[];
  /** CSS aspect-ratio of the screenshots, e.g. "1552 / 771". */
  aspect: string;
  accent: string;
  /** Text colour of the panel the gallery sits in. */
  fg: string;
  /** Panel background, used for the active tab's text. */
  bg: string;
  chrome: { kind: 'browser'; url: string } | { kind: 'window'; title: string };
  name: string;
};

const slide = {
  enter: (direction: number) => ({ x: direction * 60, opacity: 0, scale: 0.985 }),
  center: { x: 0, opacity: 1, scale: 1 },
  exit: (direction: number) => ({ x: direction * -60, opacity: 0, scale: 0.985 }),
};

/** Real product screens in a browser or app frame, stepped through by tab, arrow keys or swipe. */
export function ScreenGallery({ screens, aspect, accent, fg, bg, chrome, name }: ScreenGalleryProps) {
  const [[index, direction], setState] = useState<[number, number]>([0, 0]);
  const panelId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = screens[index];

  // Direction comes from the unwrapped step, so "next" from the last screen still slides forward.
  const goTo = (next: number, moveFocus = false) => {
    const wrapped = (next + screens.length) % screens.length;
    const direction = next >= index ? 1 : -1;
    setState([wrapped, direction]);
    if (moveFocus) {
      // Roving focus: the arrow keys move both the screen and the focused tab.
      requestAnimationFrame(() => tabRefs.current[wrapped]?.focus());
    }
  };

  // Warm the cache for the neighbouring screens so stepping never waits on the network.
  useEffect(() => {
    [index + 1, index - 1].forEach((i) => {
      const screen = screens[(i + screens.length) % screens.length];
      const img = new Image();
      img.src = screen.src;
    });
  }, [index, screens]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Leave browser shortcuts such as Alt+Left (back) alone.
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const inTabs = (event.target as HTMLElement).getAttribute('role') === 'tab';
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(index + 1, inTabs);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(index - 1, inTabs);
    } else if (inTabs && event.key === 'Home') {
      event.preventDefault();
      goTo(0, true);
    } else if (inTabs && event.key === 'End') {
      event.preventDefault();
      goTo(screens.length - 1, true);
    }
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -60) {
      goTo(index + 1);
    } else if (info.offset.x > 60) {
      goTo(index - 1);
    }
  };

  const groups = screens.reduce<{ group?: string; items: { screen: Screen; i: number }[] }[]>((list, screen, i) => {
    const last = list[list.length - 1];
    if (last && last.group === screen.group) {
      last.items.push({ screen, i });
    } else {
      list.push({ group: screen.group, items: [{ screen, i }] });
    }
    return list;
  }, []);

  return (
    <div onKeyDown={onKeyDown}>
      <div
        className="overflow-hidden rounded-[18px] shadow-[0_40px_80px_-40px_rgba(0,0,0,0.65)] ring-1"
        style={{ ['--tw-ring-color' as string]: `${fg}26`, backgroundColor: '#1b1e22' }}
      >
        <div className="flex items-center gap-3 px-4 py-2.5" aria-hidden="true">
          <span className="flex gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <i className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <i className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="min-w-0 flex-1 truncate rounded-full bg-white/10 px-3 py-1 text-center text-[0.72rem] tracking-wide text-white/70">
            {chrome.kind === 'browser' ? chrome.url : chrome.title}
          </span>
          <span className="w-10 text-right text-[0.72rem] tabular-nums text-white/50">
            {index + 1}/{screens.length}
          </span>
        </div>

        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={`${panelId}-tab-${index}`}
          className="relative overflow-hidden bg-white"
          style={{ aspectRatio: aspect }}
        >
          <AnimatePresence initial={false} custom={direction} mode="popLayout">
            <motion.img
              key={current.src}
              src={current.src}
              alt={`${name}, ${current.label.toLowerCase()} screen. Private details are blurred.`}
              custom={direction}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.55, ease: ease.soft }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={onDragEnd}
              draggable={false}
              className="absolute inset-0 h-full w-full cursor-grab select-none object-cover object-top active:cursor-grabbing"
            />
          </AnimatePresence>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden justify-end gap-2 p-3 sm:flex">
            <StepButtons onStep={(step) => goTo(index + step)} controls={panelId} />
          </div>
        </div>
      </div>

      {/* On phones the arrows sit under the screen instead of covering it. */}
      <div className="mt-3 flex items-center justify-between gap-3 sm:hidden">
        <span className="label tabular-nums opacity-90">
          {index + 1} / {screens.length}
        </span>
        <span className="flex gap-2">
          <StepButtons onStep={(step) => goTo(index + step)} controls={panelId} />
        </span>
      </div>

      <p className="sr-only" aria-live="polite">
        Screen {index + 1} of {screens.length}: {current.label}
      </p>

      <div role="tablist" aria-label={`${name} screens`} className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2">
        {groups.map(({ group, items }) => (
          <div key={group ?? 'all'} className="contents">
            {group && (
              <span aria-hidden="true" className="label mr-1 opacity-80 [&:not(:first-child)]:ml-3">
                {group}
              </span>
            )}
            {items.map(({ screen, i }) => {
              const selected = i === index;
              return (
                <button
                  key={screen.src}
                  ref={(node) => {
                    tabRefs.current[i] = node;
                  }}
                  id={`${panelId}-tab-${i}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={panelId}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => goTo(i)}
                  className="relative rounded-full px-3.5 py-2 text-sm transition-colors duration-300"
                  style={{ color: selected ? bg : fg }}
                >
                  {selected && (
                    <motion.span
                      layoutId={`${panelId}-tab`}
                      className="absolute inset-0 rounded-full"
                      style={{ backgroundColor: accent }}
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  {!selected && (
                    <span aria-hidden="true" className="absolute inset-0 rounded-full border" style={{ borderColor: `${fg}33` }} />
                  )}
                  <span className="relative">
                    {screen.group && <span className="sr-only">{screen.group}: </span>}
                    {screen.label}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** What each part of a product does, as a grid of small cards. */
export function ModuleGrid({ modules, accent, title }: { modules: { title: string; items: string[] }[]; accent: string; title: string }) {
  return (
    <div className="mt-12">
      <h4 className="label" style={{ color: accent }}>
        {title}
      </h4>
      <motion.ul
        className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.35 } } }}
      >
        {modules.map((module) => (
          <motion.li
            key={module.title}
            variants={{
              hidden: { opacity: 0, y: 14 },
              show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: ease.soft } },
            }}
            className="rounded-[20px] p-5"
            style={{ backgroundColor: 'rgb(127 127 127 / 0.13)' }}
          >
            <h5 className="font-display text-[1.6rem] font-medium leading-tight">{module.title}</h5>
            <ul className="mt-3 space-y-2">
              {module.items.map((item) => (
                <li key={item} className="flex gap-2.5 text-[0.95rem] leading-snug opacity-85">
                  <span aria-hidden="true" className="mt-[0.5em] h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: accent }} />
                  {item}
                </li>
              ))}
            </ul>
          </motion.li>
        ))}
      </motion.ul>
    </div>
  );
}

function StepButtons({ onStep, controls }: { onStep: (step: number) => void; controls: string }) {
  return (
    <>
      {[
        { label: 'Previous screen', step: -1, Icon: ChevronLeft },
        { label: 'Next screen', step: 1, Icon: ChevronRight },
      ].map(({ label, step, Icon }) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          aria-controls={controls}
          onClick={() => onStep(step)}
          className="gallery-nav pointer-events-auto grid h-11 w-11 place-items-center rounded-full bg-[#1b1e22]/85 text-white shadow-lg transition-[transform,background-color] duration-300 hover:-translate-y-0.5 hover:bg-[#1b1e22] active:scale-95"
        >
          <Icon size={18} strokeWidth={2} />
        </button>
      ))}
    </>
  );
}
