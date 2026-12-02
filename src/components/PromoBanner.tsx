import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { EDITORIAL_EASE, VIEWPORT_CONFIG } from './MotionPrimitives';

interface PromoBannerProps {
  onExploreSale: () => void;
}

export function PromoBanner({ onExploreSale }: PromoBannerProps) {
  return (
    <section className="w-full relative overflow-hidden bg-[#D5C3AE] min-h-[420px] lg:min-h-[520px] flex items-center">
      {/* Full-bleed Sofa Background */}
      <motion.img
        initial={{ scale: 1.07 }}
        whileInView={{ scale: 1 }}
        viewport={VIEWPORT_CONFIG}
        transition={{ duration: 1.15, ease: EDITORIAL_EASE }}
        src="/assets/images/promo-banner.webp"
        alt="Modern cream upholstered sofa in warm sunlit interior"
        className="absolute inset-0 w-full h-full object-cover object-right"
        referrerPolicy="no-referrer"
      />

      {/* Subtle Left Gradient Scrim for Guaranteed Legibility */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(203,182,158,0.88) 0%, rgba(215,198,179,0.72) 38%, rgba(215,198,179,0.12) 60%, rgba(215,198,179,0) 75%)',
        }}
      />

      {/* Content */}
      <div className="relative z-10 w-full max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 py-14 lg:py-16">
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_CONFIG}
          transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
          className="max-w-[660px]"
        >
          <p className="text-[36px] sm:text-[42px] font-semibold text-[#111111] tracking-tight leading-none mb-4">
            30% OFF
          </p>

          <h2 className="text-[28px] sm:text-[34px] font-semibold text-[#111111] leading-[1.24] mb-5">
            Transforming Your Home into a
            <br />
            Haven of Timeless Elegance
          </h2>

          <p className="text-[15px] font-semibold text-[#1F1B18] mb-2">
            Get here what you want
          </p>

          <p className="text-[13px] text-[#2F2720] mb-7">
            Unveil unbeatable savings and elevate your space with our exclusive furniture sale at Samar Tex
          </p>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onExploreSale}
            className="group inline-flex items-center gap-2 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium px-8 py-3 rounded-[2px] transition-colors duration-150 cursor-pointer"
          >
            <span>Explore More</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
}
