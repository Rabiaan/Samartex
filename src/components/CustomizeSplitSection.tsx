import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { EDITORIAL_EASE, VIEWPORT_CONFIG, HairlineDraw } from './MotionPrimitives';

interface CustomizeSplitSectionProps {
  onOpenCustomizer: () => void;
}

export function CustomizeSplitSection({ onOpenCustomizer }: CustomizeSplitSectionProps) {
  return (
    <section id="customize-details" className="w-full bg-white py-16 lg:py-24 overflow-hidden">
      <div className="max-w-[1300px] mx-auto px-6 sm:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Arch + Overlapping Inset Composite */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={VIEWPORT_CONFIG}
            transition={{ duration: 0.72, ease: EDITORIAL_EASE }}
            className="lg:col-span-5 flex justify-center lg:justify-end"
          >
            <div className="w-full max-w-[460px] overflow-hidden">
              <img
                src="/assets/images/customize-split.webp"
                alt="Curated room vignette with sculpted wooden sofa, ceramic vases, and arched wall niche"
                className="w-full h-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
          </motion.div>

          {/* Right Narrative & Customize CTA */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_CONFIG}
            transition={{ duration: 0.7, delay: 0.1, ease: EDITORIAL_EASE }}
            className="lg:col-span-7 lg:pl-6"
          >
            <h3 className="text-[18px] sm:text-[19px] font-bold text-[#1F1B18] leading-[1.42] max-w-[460px] mb-5">
              Customize your room with Samar Tex for a unique blend of comfort and style
            </h3>

            <p className="text-[13.5px] sm:text-[14px] leading-[1.8] text-[#4E463F] max-w-[560px] mb-8">
              Step into the realm of personalized luxury with HomesteadHue, where we
              invite you to customize your room for a truly bespoke living experience.
              Embrace the freedom to curate your sanctuary, selecting from our exquisite
              collection of furniture that seamlessly blends comfort and style. From the
              plush embrace of customized sofas to the functional elegance of personalized
              storage solutions, every piece is a reflection of your distinct taste and
              lifestyle. Our commitment to craftsmanship ensures that each item is
              meticulously designed and crafted to elevate your space. Immerse yourself in
              the joy of tailoring every detail, and let HomesteadHue transform your room
              into an oasis that resonates with your individuality – where comfort meets
              curated perfection.
            </p>

            {/* Hairline Connector + Customize Button */}
            <div className="flex items-center gap-4 max-w-[560px]">
              <HairlineDraw
                delay={0.2}
                className="hidden sm:block flex-1 h-[1px] bg-[#E8D8C8] lg:-ml-28"
              />
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={onOpenCustomizer}
                className="group inline-flex items-center gap-2 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium px-8 py-3 rounded-[2px] transition-colors duration-150 shrink-0 cursor-pointer"
              >
                <span>Customize</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
              </motion.button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
