import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { EDITORIAL_EASE, VIEWPORT_CONFIG, HairlineDraw } from './MotionPrimitives';

interface AboutSectionProps {
  onKnowMore: () => void;
}

export function AboutSection({ onKnowMore }: AboutSectionProps) {
  return (
    <section id="about" className="w-full bg-white py-16 lg:py-24 overflow-hidden">
      <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left Overlapping Square + Circle Sofa Visual */}
          <div className="lg:col-span-6 relative">
            <div className="relative w-full max-w-[660px] pb-4">
              {/* Primary Sofa Image */}
              <motion.div
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_CONFIG}
                transition={{ duration: 0.72, ease: EDITORIAL_EASE }}
                className="w-[82%] sm:w-[80%] aspect-[1.18/1] overflow-hidden bg-[#EAE5DF]"
              >
                <img
                  src="/assets/images/product-sofa.webp"
                  alt="Plush neutral modular sofa in sunlit minimalist living room"
                  className="w-full h-full object-cover object-center"
                  referrerPolicy="no-referrer"
                />
              </motion.div>

              {/* Overlapping Circular Cutout */}
              <motion.div
                initial={{ opacity: 0, scale: 0.88, y: '-44%' }}
                whileInView={{ opacity: 1, scale: 1, y: '-50%' }}
                viewport={VIEWPORT_CONFIG}
                transition={{ duration: 0.78, delay: 0.16, ease: EDITORIAL_EASE }}
                className="absolute right-0 sm:right-2 top-1/2 w-[45%] aspect-square rounded-full overflow-hidden shadow-[0_8px_30px_rgba(43,36,31,0.12)] ring-4 ring-white/40 bg-[#EAE5DF]"
              >
                <img
                  src="/assets/images/product-sofa.webp"
                  alt="Detail view of Samar Tex upholstered sofa craftsmanship"
                  className="w-full h-full object-cover object-center scale-105"
                  referrerPolicy="no-referrer"
                />
              </motion.div>
            </div>
          </div>

          {/* Right Editorial Copy + Know More */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_CONFIG}
            transition={{ duration: 0.68, delay: 0.1, ease: EDITORIAL_EASE }}
            className="lg:col-span-6 lg:pl-4"
          >
            <h2 className="text-[24px] sm:text-[26px] font-bold text-[#1F1B18] tracking-tight mb-4">
              About Us
            </h2>

            <h3 className="text-[19px] sm:text-[21px] font-semibold text-[#231F1C] leading-[1.35] max-w-[420px] mb-5">
              Where Every Piece Tells Your Home’s Unique Story.
            </h3>

            <p className="text-[14px] sm:text-[14.5px] leading-[1.72] text-[#4E463F] mb-5 max-w-[540px]">
              Welcome to Samar Tex, where craftsmanship meets comfort. At Samar Tex,
              we are passionate about transforming houses into homes. Established with a
              commitment to quality and design, we curate a diverse collection that blends
              functionality with aesthetic appeal.
            </p>

            <p className="text-[14px] sm:text-[14.5px] leading-[1.72] text-[#4E463F] mb-8 max-w-[540px]">
              Our journey began with a vision to redefine the way people experience and
              interact with their living spaces. Each piece in our collection is a testament
              to our dedication to timeless design, utilizing premium materials and expert
              craftsmanship.
            </p>

            {/* Hairline Connector + Right-aligned Know More CTA */}
            <div className="flex items-center gap-4 pt-2">
              <HairlineDraw
                delay={0.22}
                className="hidden sm:block flex-1 h-[1px] bg-[#E8D8C8] lg:-ml-36"
              />
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={onKnowMore}
                className="group inline-flex items-center gap-2 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium px-8 py-3 rounded-[2px] transition-colors duration-150 shrink-0 cursor-pointer"
              >
                <span>Know More</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
              </motion.button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
