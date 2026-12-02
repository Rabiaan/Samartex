import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronUp } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EDITORIAL_EASE } from './MotionPrimitives';

export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    let rafId = 0;

    const getHeroThreshold = (): number => {
      const mainEl = document.querySelector('main');
      const heroSection = mainEl?.querySelector('section');
      if (heroSection) {
        const rect = heroSection.getBoundingClientRect();
        const absoluteBottom = rect.bottom + window.scrollY;
        if (absoluteBottom > 120) {
          return Math.min(Math.max(absoluteBottom - 80, 260), 760);
        }
      }
      return 400;
    };

    const updateVisibility = () => {
      rafId = 0;
      const threshold = getHeroThreshold();
      setVisible(window.scrollY > threshold);
    };

    const onScrollOrResize = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateVisibility);
    };

    updateVisibility();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [pathname]);

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          key="sticky-scroll-top"
          type="button"
          initial={{ opacity: 0, y: 16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.9 }}
          transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
          whileHover={{ y: -2, scale: 1.05 }}
          whileTap={{ scale: 0.94 }}
          onClick={handleScrollToTop}
          aria-label="Scroll to top"
          title="Back to top"
          className="fixed bottom-6 right-5 sm:right-8 z-40 w-11 h-11 rounded-full bg-[#2B241F] hover:bg-[#C4A58B] text-white hover:text-[#2B241F] border border-[#DFC7B0]/40 shadow-lg flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B241F]"
        >
          <ChevronUp className="w-5 h-5" aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
