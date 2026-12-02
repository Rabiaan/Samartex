import { motion } from 'motion/react';
import { EDITORIAL_EASE, VIEWPORT_CONFIG } from './MotionPrimitives';

export function CustomizeBanner() {
  return (
    <section className="w-full relative overflow-hidden bg-[#E6DCD0] min-h-[360px] lg:min-h-[465px] flex items-center justify-center">
      {/* Full-bleed Interior Background */}
      <motion.img
        initial={{ scale: 1.06 }}
        whileInView={{ scale: 1 }}
        viewport={VIEWPORT_CONFIG}
        transition={{ duration: 1.15, ease: EDITORIAL_EASE }}
        src="/assets/images/customize-banner.webp"
        alt="Minimalist warm living room with sculptural vases and curved lounge chair"
        className="absolute inset-0 w-full h-full object-cover object-center"
        referrerPolicy="no-referrer"
      />

      {/* Soft Central Radial Highlight for Crisp Text Contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(240,231,220,0.68) 0%, rgba(240,231,220,0.3) 50%, rgba(240,231,220,0) 80%)',
        }}
      />

      {/* Centered Editorial Heading */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_CONFIG}
        transition={{ duration: 0.72, ease: EDITORIAL_EASE }}
        className="relative z-10 max-w-[1260px] mx-auto px-6 sm:px-10 py-14 text-center"
      >
        <h2 className="text-[28px] sm:text-[36px] lg:text-[42px] font-bold text-[#111111] leading-[1.24] tracking-tight max-w-[1040px] mx-auto">
          Customize Your Space with Complete Comfort from Samar Tex.
        </h2>

        <p className="mt-5 text-[15px] sm:text-[17px] text-[#231F1C] leading-[1.68] max-w-[540px] mx-auto">
          Tailor every detail, from Furniture to Curtains to Cushions, with our
          Personalized perfection, exclusively from Samar Tex.
        </p>
      </motion.div>
    </section>
  );
}
