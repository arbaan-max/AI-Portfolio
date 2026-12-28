import { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { webProjects, type CompanionApp, type WebProject } from '../data/portfolio';
import { ease, tileEntrance } from '../lib/motion';
import { orderedStories, storeAppCount } from './Apps';
import { ChapterBand } from './ui/ChapterBand';
import { DetailPanel, TILE_RADIUS } from './ui/DetailPanel';
import { ModuleGrid, ScreenGallery } from './ui/ScreenGallery';
import { SectionHead } from './ui/SectionHead';

/** Grid placement and screenshot size per project. */
const small = 'w-[68%] translate-y-[36%] sm:w-[44%] sm:translate-y-[30%]';
const layout: Record<string, { span: string; text: string; img: string }> = {
  traped: {
    span: 'lg:col-span-8 lg:row-span-2',
    text: 'lg:max-w-[34%]',
    // Landscape lobby screenshot.
    img: 'w-[90%] translate-y-[14%] rounded-[14px] sm:w-[72%] lg:w-[64%] lg:translate-y-[8%]',
  },
  'lily-eve': {
    span: 'lg:col-span-4 lg:row-span-2',
    text: '',
    img: 'w-[68%] translate-y-[24%] sm:w-[52%] lg:w-[80%] lg:translate-y-[22%]',
  },
  // Same client as Traped, so it sits right under it.
  'trapped-inn': {
    span: 'lg:col-span-5',
    text: 'sm:max-w-[46%]',
    img: 'w-[92%] translate-y-[22%] rounded-[12px] sm:w-[52%] sm:translate-y-[16%]',
  },
  maktob: { span: 'lg:col-span-5', text: 'sm:max-w-[46%]', img: small },
  // Landscape ERP screenshot.
  orvia: { span: 'lg:col-span-7', text: 'sm:max-w-[46%]', img: 'w-[92%] translate-y-[18%] rounded-[12px] sm:w-[50%] sm:translate-y-[12%]' },
  // Landscape home screen; with Tekrio and the Flutter tile stacked beside it.
  choicemeal: {
    span: 'lg:col-span-7 lg:row-span-2',
    text: 'lg:max-w-[70%]',
    img: 'w-[90%] translate-y-[14%] rounded-[14px] sm:w-[72%] lg:w-[84%] lg:translate-y-[10%]',
  },
  // Pushed lower so the screenshot starts under the header row and its arrow chip.
  tekrio: { span: 'lg:col-span-5', text: 'sm:max-w-[46%]', img: 'w-[68%] translate-y-[40%] sm:w-[44%] sm:translate-y-[48%]' },
};

function ProjectTile({ project, index, onOpen }: { project: WebProject; index: number; onOpen: () => void }) {
  const { span, text, img } = layout[project.id];
  const { bg, fg, accent } = project.tile;

  return (
    <motion.div {...tileEntrance(index)} className={`min-h-[460px] md:min-h-[400px] lg:min-h-0 ${span}`}>
      <motion.button
        type="button"
        layoutId={`work-${project.id}`}
        onClick={onOpen}
        data-cursor="View"
        aria-label={`${project.name}, ${project.kind}. Open details`}
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.985 }}
        transition={{ duration: 0.5, ease: ease.soft }}
        className="group relative flex h-full w-full flex-col overflow-hidden p-7 text-left sm:p-8"
        style={{ backgroundColor: bg, color: fg, borderRadius: TILE_RADIUS }}
      >
        <span className="relative z-10 flex w-full items-start justify-between gap-4">
          <span className="label opacity-85">
            {project.origin} · {project.market}
          </span>
          <span
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform duration-500 ease-soft group-hover:rotate-45"
            style={{ backgroundColor: accent, color: bg }}
          >
            <ArrowUpRight size={17} strokeWidth={2} />
          </span>
        </span>

        <span className={`relative z-10 mt-4 block ${text}`}>
          <span className="block font-display text-[clamp(1.9rem,2.7vw,2.7rem)] font-medium leading-[1.04]">
            {project.name}
          </span>
          <span className="mt-2 block font-display text-xl italic" style={{ color: accent }}>
            {project.kind}
          </span>
        </span>

        <img
          src={project.tileImage ?? project.plate}
          alt=""
          loading="lazy"
          decoding="async"
          className={`absolute bottom-0 right-6 rounded-t-[16px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55)] transition-transform duration-700 ease-soft group-hover:-translate-y-3 group-hover:scale-[1.02] ${img}`}
        />
      </motion.button>
    </motion.div>
  );
}

/** For products with captured screens: a header, the screen gallery and what each module does. */
function GalleryDetail({ project }: { project: WebProject }) {
  const { fg, accent, bg } = project.tile;
  return (
    <div className="p-5 sm:p-9 lg:p-12">
      <div className="grid gap-6 pr-12 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:items-end md:gap-10">
        <div>
          <p className="label opacity-85">
            {project.origin} · {project.market}
          </p>
          <h3 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.4rem)] font-medium leading-none">{project.name}</h3>
          <p className="mt-3 font-display text-2xl italic" style={{ color: accent }}>
            {project.kind}
          </p>
        </div>
        <div>
          <p className="text-body-lg opacity-90">{project.summary}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a
              href={project.url}
              target="_blank"
              rel="noreferrer"
              className="label inline-flex items-center gap-3 whitespace-nowrap rounded-full px-6 py-4 transition-transform duration-300 hover:-translate-y-0.5 active:scale-95"
              style={{ backgroundColor: accent, color: bg }}
            >
              <span className="sm:hidden">Visit live site</span>
              <span className="hidden sm:inline">Visit {project.displayUrl}</span>
              <ArrowUpRight size={15} strokeWidth={2} />
            </a>
            <span className="label opacity-85">Built with {project.builtWith}</span>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <ScreenGallery
          screens={project.gallery ?? []}
          aspect={project.galleryAspect ?? '16 / 10'}
          accent={accent}
          fg={fg}
          bg={bg}
          chrome={{ kind: 'browser', url: project.displayUrl }}
          name={project.name}
        />
      </div>

      {project.modules && <ModuleGrid modules={project.modules} accent={accent} title="What it does" />}

      <p className="mt-10 text-sm opacity-85">
        Screens from the live system. Names, document numbers and amounts are blurred for privacy.
      </p>
    </div>
  );
}

/** A platform's own mobile app: store links and the store screenshots. */
function CompanionApps({ app, fg, accent, bg }: { app: CompanionApp; fg: string; accent: string; bg: string }) {
  const store = 'label inline-flex items-center gap-2.5 whitespace-nowrap rounded-full px-5 py-3.5 transition-transform duration-300 hover:-translate-y-0.5 active:scale-95';
  return (
    <div className="mt-12 border-t pt-10" style={{ borderColor: `${fg}26` }}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-5">
        <img src={app.icon} alt="" decoding="async" className="h-14 w-14 rounded-[14px] bg-white" />
        <div className="min-w-0">
          <h4 className="font-display text-2xl font-medium leading-tight">The {app.name} app</h4>
          <p className="label mt-1 opacity-90">
            iOS and Android{app.downloads ? ` · ${app.downloads} downloads on Google Play` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 sm:ml-auto">
          {app.play && (
            <a href={app.play} target="_blank" rel="noreferrer" className={store} style={{ backgroundColor: accent, color: bg }}>
              Google Play <ArrowUpRight size={15} strokeWidth={2} />
            </a>
          )}
          {app.appStore && (
            <a href={app.appStore} target="_blank" rel="noreferrer" className={`${store} border`} style={{ borderColor: `${fg}66`, color: fg }}>
              App Store <ArrowUpRight size={15} strokeWidth={2} />
            </a>
          )}
        </div>
      </div>
      <div
        className="mt-7 flex gap-3 overflow-x-auto overscroll-x-contain pb-2"
        tabIndex={0}
        role="region"
        aria-label={`${app.name} app screens, scrollable`}
      >
        {app.shots.map((shot, index) => (
          <img
            key={shot}
            src={shot}
            alt={`${app.name} app, screen ${index + 1}`}
            loading="lazy"
            decoding="async"
            className="h-[340px] w-auto shrink-0 rounded-[16px] sm:h-[420px]"
          />
        ))}
      </div>
    </div>
  );
}

function ProjectDetail({ project }: { project: WebProject }) {
  const { fg, accent, bg } = project.tile;
  if (project.gallery) {
    return <GalleryDetail project={project} />;
  }
  return (
    <div className="p-5 sm:p-9">
    <div className="grid gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-10">
      <div
        className="aspect-[4/5] overflow-y-auto overscroll-contain rounded-[18px] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)]"
        tabIndex={0}
        role="region"
        aria-label={`${project.name} page, scrollable`}
      >
        <img src={project.tall} alt={`${project.name} website, full page`} decoding="async" className="block w-full" />
      </div>

      <div className="flex flex-col py-2 md:py-6 md:pr-10">
        <p className="label opacity-85">
          {project.origin} · {project.market}
        </p>
        <h3 className="mt-5 font-display text-[clamp(2.2rem,4vw,3.6rem)] font-medium leading-none">{project.name}</h3>
        <p className="mt-3 font-display text-2xl italic" style={{ color: accent }}>
          {project.kind}
        </p>
        <p className="mt-6 text-body-lg opacity-90">{project.summary}</p>
        <ul className="mt-7">
          {project.points.map((point) => (
            <li key={point} className="flex gap-3 border-t py-3 opacity-85" style={{ borderColor: `${fg}26` }}>
              <span aria-hidden="true" className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: accent }} />
              {point}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-8">
          <a
            href={project.url}
            target="_blank"
            rel="noreferrer"
            className="label inline-flex items-center gap-3 whitespace-nowrap rounded-full px-6 py-4 transition-transform duration-300 hover:-translate-y-0.5 active:scale-95"
            style={{ backgroundColor: accent, color: bg }}
          >
            Visit {project.displayUrl} <ArrowUpRight size={15} strokeWidth={2} />
          </a>
          <span className="label opacity-85">Built with {project.builtWith}</span>
        </div>
      </div>
    </div>
      {project.apps && <CompanionApps app={project.apps} fg={fg} accent={accent} bg={bg} />}
      {project.modules && <ModuleGrid modules={project.modules} accent={accent} title="What it does" />}
    </div>
  );
}

const storeIcons = orderedStories.flatMap((story) => story.apps ?? []);

export function Work() {
  const [openId, setOpenId] = useState<string | null>(null);
  const close = useCallback(() => setOpenId(null), []);
  const open = webProjects.find((project) => project.id === openId);

  return (
    <section id="work" tabIndex={-1} className="focus:outline-none">
      <ChapterBand
        index="01"
        label="Selected work"
        word="WORK"
        bg="rgb(var(--c-tile-saffron))"
        fg="rgb(var(--c-fg))"
        shape="rgb(var(--c-tile-blush))"
        layers={[
          { src: '/projects/traped-desktop-960.webp', className: 'left-[34%] top-[16%] w-[60vw] max-w-[460px] sm:left-[44%] sm:w-[36vw]', depth: 1.4, rotate: -4 },
          { src: '/projects/lily-eve-plate-480.webp', className: 'hidden md:block left-[78%] top-[34%] w-[13vw] max-w-[170px]', depth: 2.4, rotate: 6 },
          { src: '/projects/maktob-plate-480.webp', className: 'hidden lg:block left-[30%] top-[30%] w-[11vw] max-w-[140px]', depth: 0.8, rotate: -9 },
        ]}
      />
      <div className="px-gutter py-section">
      <div className="mx-auto max-w-page">
        <SectionHead eyebrow="Seven live products" title="Websites and *platforms*">
          Six built at VirtuProse and one freelance. Open a tile to scroll the real page or step through the
          product's screens.
        </SectionHead>

        <div className="mt-14 grid gap-4 md:grid-cols-2 lg:auto-rows-[300px] lg:grid-cols-12">
          {webProjects.map((project, index) => (
            <ProjectTile key={project.id} project={project} index={index} onOpen={() => setOpenId(project.id)} />
          ))}

          <motion.a
            {...tileEntrance(webProjects.length)}
            href="#apps"
            whileHover={{ y: -4 }}
            className="group relative flex min-h-[260px] flex-col justify-between bg-tile-saffron p-7 text-ink sm:p-8 lg:col-span-12 lg:min-h-0"
            style={{ borderRadius: TILE_RADIUS }}
          >
            <span className="flex items-start justify-between gap-4">
              <span className="label opacity-85">Flutter apps</span>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-tile-saffron transition-transform duration-500 ease-soft group-hover:translate-y-1">
                <ArrowDown size={17} strokeWidth={2} />
              </span>
            </span>
            <span className="block max-w-[30ch] font-display text-[clamp(1.9rem,2.7vw,2.7rem)] font-medium leading-[1.06]">
              {storeAppCount} apps live on Google Play, from school portals to <em>quick commerce</em>
            </span>
            {/* On the full-width banner every icon fits, larger, in the space to the right of the text. */}
            <span className="flex flex-wrap items-center gap-2 xl:absolute xl:bottom-8 xl:right-8 xl:gap-3">
              {storeIcons.map((app, index) => (
                <img
                  key={app.icon}
                  src={app.icon}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className={`h-11 w-11 rounded-[12px] bg-surface ring-1 ring-ink/10 transition-transform duration-500 ease-soft group-hover:-translate-y-1 xl:h-14 xl:w-14 xl:rounded-[15px] ${
                    index >= 6 ? 'hidden lg:block' : ''
                  }`}
                  style={{ transitionDelay: `${index * 40}ms` }}
                />
              ))}
              {storeIcons.length > 6 && (
                <span className="grid h-11 min-w-11 place-items-center rounded-[12px] bg-ink px-2 text-sm font-medium text-tile-saffron lg:hidden">
                  +{storeIcons.length - 6}
                </span>
              )}
            </span>
          </motion.a>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <DetailPanel
            key={open.id}
            layoutId={`work-${open.id}`}
            label={`${open.name} details`}
            bg={open.tile.bg}
            fg={open.tile.fg}
            onClose={close}
            size={open.gallery || open.modules ? 'wide' : 'default'}
          >
            <ProjectDetail project={open} />
          </DetailPanel>
        )}
      </AnimatePresence>
      </div>
    </section>
  );
}
