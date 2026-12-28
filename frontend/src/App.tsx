import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { About } from './components/About';
import { Apps } from './components/Apps';
import { ContactSection, Footer } from './components/ContactSection';
import { Experience } from './components/Experience';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { Preloader } from './components/Preloader';
import { Work } from './components/Work';
import { WorkMap } from './components/WorkMap';
import { Cursor } from './components/ui/Cursor';

/** Eased wheel scrolling. Touch scrolling and reduced-motion visitors keep the native behaviour. */
function useSmoothScroll(enabled: boolean) {
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const lenis = new Lenis({ lerp: 0.11, anchors: true });
    let frame = requestAnimationFrame(function tick(time) {
      lenis.raf(time);
      frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, [enabled]);
}

/** The intro plays once per browser session; storage can be unavailable (private mode), so guard it. */
function introSeen() {
  try {
    return window.sessionStorage.getItem('intro-seen') === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [loading, setLoading] = useState(() => !introSeen());
  const finishLoading = useCallback(() => {
    setLoading(false);
    try {
      window.sessionStorage.setItem('intro-seen', '1');
    } catch {
      // Storage blocked: the intro simply plays again next time.
    }
  }, []);
  const reduced = useReducedMotion();
  useSmoothScroll(!loading && !reduced);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>{loading && <Preloader key="preloader" onDone={finishLoading} />}</AnimatePresence>
      <a href="#work" className="btn fixed left-4 top-4 z-[70] -translate-y-24 focus-visible:translate-y-0">
        Skip to work
      </a>
      {!loading && <Navbar />}
      <Cursor />
      <main>
        <Hero ready={!loading} />
        <Work />
        <Apps />
        <About />
        {/* Dark colour block between two cream sections: About ends cream, Experience starts cream. */}
        <WorkMap />
        <Experience />
        <ContactSection />
      </main>
      <Footer />
    </MotionConfig>
  );
}
