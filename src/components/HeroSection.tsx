import { useState, useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface HeroSectionProps {
  onExplore: () => void;
}

const HERO_ARCH_SLIDES = [
  {
    src: '/assets/images/hero-arch.webp',
    alt: 'Warm cream upholstered wooden-frame lounge chair beside terracotta vase',
  },
  {
    src: '/assets/images/about-story-arch.webp',
    alt: 'Sunlit interior with sculpted wood-framed sofa and ceramic vessels',
  },
  {
    src: '/assets/images/about-vision-arch.webp',
    alt: 'Sculpted ivory boucle armchairs beside tapered candles and linen drapery',
  },
  {
    src: '/assets/images/cat-furniture.webp',
    alt: 'Curated timber and upholstered living room seating',
  },
];

const HERO_COLUMN_VARIANTS = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.11,
      delayChildren: 0.16,
    },
  },
};

const HERO_ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.72,
      ease: EDITORIAL_EASE,
    },
  },
};

export function HeroSection({ onExplore }: HeroSectionProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const headingScale = useTransform(scrollYProgress, [0, 1], [1, 1.18]);
  const headingY = useTransform(scrollYProgress, [0, 1], [0, 18]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_ARCH_SLIDES.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [paused]);

  const currentSlide = HERO_ARCH_SLIDES[activeSlide];

  return (
    <section
      ref={heroRef}
      id="top"
      className="w-full bg-[#E4E1DC] relative z-20 overflow-x-clip pt-3 pb-10 lg:pb-0 min-h-[calc(100svh-88px)]"
      style={{ minHeight: 'calc(100svh - 88px)' }}
    >
      {/* Right-aligned Boucle Chair Image (40% width of hero section, editorial curtain unveil) */}
      <motion.div
        initial={
          shouldReduceMotion
            ? { opacity: 1 }
            : { opacity: 0, clipPath: 'inset(0% 0% 0% 24%)', scale: 1.07 }
        }
        animate={
          shouldReduceMotion
            ? { opacity: 1 }
            : { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }
        }
        transition={{ duration: 1.05, delay: 0.24, ease: EDITORIAL_EASE }}
        className="hidden lg:block absolute right-0 top-[185px] xl:top-[205px] bottom-0 w-[40%] z-10 overflow-hidden will-change-transform"
      >
        <img
          src="/assets/images/hero-boucle.webp"
          alt="Textured cream boucle lounge chair beside wooden console and pampas grass"
          className="w-full h-full object-cover object-left-top"
          referrerPolicy="no-referrer"
        />
      </motion.div>

      {/* Full-Width Centered Display Title in Cinzel (Clip-Mask Unveil + Scroll Scale-Up) */}
      <div className="w-full px-2 sm:px-5 lg:px-8 relative z-20 pt-1 lg:pt-2 overflow-hidden">
        <motion.div
          style={{
            scale: shouldReduceMotion ? 1 : headingScale,
            y: shouldReduceMotion ? 0 : headingY,
          }}
          className="origin-center will-change-transform"
        >
          <div className="overflow-hidden">
            <motion.h1
              initial={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: '85%', letterSpacing: '0.07em' }
              }
              animate={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, y: '0%', letterSpacing: '0.025em' }
              }
              transition={{ duration: 0.88, delay: 0.05, ease: EDITORIAL_EASE }}
              className="w-full font-display-serif text-[#3B2E26] font-medium leading-[1.05] text-center select-none text-[clamp(2rem,7.2vw,9rem)] whitespace-normal lg:whitespace-nowrap break-words [text-wrap:balance] pb-2"
            >
              <span className="text-[1.12em]">P</span>REMIUM{' '}
              <span className="text-[1.12em]">C</span>OLLECTION
            </motion.h1>
          </div>
        </motion.div>

        {/* Subtle Architectural Rule Reveal Beneath Display Title */}
        <motion.div
          initial={shouldReduceMotion ? { scaleX: 1, opacity: 0.5 } : { scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 0.6 }}
          transition={{ duration: 0.9, delay: 0.28, ease: EDITORIAL_EASE }}
          className="mx-auto mt-[clamp(0.5rem,1vw,1.25rem)] lg:mt-[clamp(0.75rem,1.2vw,1.5rem)] h-[1px] w-[min(92%,1420px)] bg-[#C7B7A5] origin-center"
        />
      </div>

      {/* Main Content Container */}
      <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 relative">
        {/* Two-Column Hero Lower Composition */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-start mt-[clamp(1.25rem,2vw,3rem)] lg:mt-[clamp(2rem,3vw,4rem)] xl:mt-[clamp(2.5rem,3.5vw,5rem)] relative">
          {/* Left Column: Orchestrated Stagger Entry */}
          <motion.div
            variants={HERO_COLUMN_VARIANTS}
            initial={shouldReduceMotion ? 'visible' : 'hidden'}
            animate="visible"
            className="lg:col-span-4 relative z-30 pt-1 lg:pt-4"
          >
            <motion.h2
              variants={HERO_ITEM_VARIANTS}
              className="font-main-heading text-[#3B2E26] font-normal tracking-[0.03em] leading-[1.08] text-[clamp(1.75rem,4vw,4.5rem)] pb-2"
            >
              <span className="text-[1.26em]">C</span>OMFORT
            </motion.h2>

            <motion.p
              variants={HERO_ITEM_VARIANTS}
              className="mt-[clamp(0.75rem,1vw,1.5rem)] lg:ml-10 max-w-[34rem] text-[clamp(1rem,1.2vw,1.25rem)] leading-[1.65] text-[#4E463F]"
            >
              Homes are essential pieces designed for comfort and support. From classic
              elegance to modern innovation, We serve as functional and stylish elements
              in homes, offices, and public spaces.
            </motion.p>

            <motion.div variants={HERO_ITEM_VARIANTS} className="mt-[clamp(1rem,1.5vw,2rem)] lg:ml-10">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={onExplore}
                className="group inline-flex items-center gap-2 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium px-8 py-3 rounded-[2px] transition-colors duration-150 cursor-pointer"
              >
                <span>Explore More</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
              </motion.button>
            </motion.div>

            {/* Ambient Scroll Cue */}
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0.8 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 0.85, y: 0 }}
              transition={{ duration: 0.65, delay: 0.72, ease: EDITORIAL_EASE }}
              className="hidden lg:flex items-center gap-3 mt-14 lg:ml-10 text-[11px] uppercase tracking-[0.18em] text-[#7A5C42]"
            >
              <motion.span
                animate={shouldReduceMotion ? undefined : { scaleX: [0.6, 1, 0.6] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                className="block w-8 h-[1px] bg-[#B89476] origin-left"
              />
              <span>Scroll to explore</span>
            </motion.div>
          </motion.div>

          {/* Center-Right Arch Framed Auto-Slider (Architectural Vertical Unveil + Overhang) */}
          <motion.div
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 42, scale: 0.95 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.92, delay: 0.18, ease: EDITORIAL_EASE }}
            className="lg:col-span-6 flex justify-center relative z-30 lg:translate-x-8 xl:translate-x-12 lg:mt-[clamp(1.5rem,2.5vw,4rem)] xl:mt-[clamp(2rem,3vw,5rem)] lg:-mb-[clamp(2rem,3vw,4rem)] xl:-mb-[clamp(2.5rem,3.5vw,5rem)]"
          >
            <div
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              className="w-[270px] sm:w-[320px] lg:w-[355px] xl:w-[385px] bg-[#E4E1DC] p-3.5 sm:p-4 lg:p-5 rounded-t-full shadow-[0_14px_38px_rgba(43,36,31,0.08)]"
            >
              <motion.div
                initial={
                  shouldReduceMotion
                    ? { clipPath: 'inset(0% 0% 0% 0%)' }
                    : { clipPath: 'inset(18% 0% 0% 0%)' }
                }
                animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
                transition={{ duration: 0.95, delay: 0.24, ease: EDITORIAL_EASE }}
                className="w-full aspect-[400/520] rounded-t-full overflow-hidden bg-[#DDD6CE] relative"
                aria-roledescription="carousel"
                aria-label="Featured interior collection slider"
                style={{
                  maxHeight: 'calc(100svh - 88px - 160px)',
                }}
              >
                <AnimatePresence initial={false} mode="sync">
                  <motion.img
                    key={currentSlide.src}
                    src={currentSlide.src}
                    alt={currentSlide.alt}
                    referrerPolicy="no-referrer"
                    initial={{ opacity: 0, scale: 1.07 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.9, ease: EDITORIAL_EASE }}
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                </AnimatePresence>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Mobile/Tablet Boucle Showcase */}
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.72, delay: 0.28, ease: EDITORIAL_EASE }}
          className="mt-8 lg:hidden rounded-sm overflow-hidden max-w-md mx-auto aspect-[4/3]"
        >
          <img
            src="/assets/images/hero-boucle.webp"
            alt="Textured cream boucle lounge chair"
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </motion.div>
      </div>
    </section>
  );
}