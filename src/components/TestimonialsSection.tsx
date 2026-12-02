import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { TestimonialItem } from '../data/catalog';
import { EDITORIAL_EASE, RevealBlock } from './MotionPrimitives';

interface TestimonialsSectionProps {
  testimonials: TestimonialItem[];
}

export function TestimonialsSection({ testimonials }: TestimonialsSectionProps) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const current = testimonials[index];

  const handlePrev = () => {
    setDirection(-1);
    setIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  const handleNext = () => {
    setDirection(1);
    setIndex((prev) => (prev + 1) % testimonials.length);
  };

  return (
    <section className="w-full bg-white pt-6 pb-20 lg:pb-24 overflow-hidden">
      <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14">
        <RevealBlock>
          <h2 className="text-[24px] font-bold text-[#1F1B18] tracking-tight mb-10">
            Testimonials
          </h2>
        </RevealBlock>

        <div className="relative flex items-center justify-between max-w-[1380px] mx-auto">
          {/* Left Arrow */}
          <motion.button
            type="button"
            whileHover={{ x: -2 }}
            whileTap={{ scale: 0.92 }}
            onClick={handlePrev}
            aria-label="Previous testimonial"
            className="p-3 text-[#DAD5CE] hover:text-[#9E8772] transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-6 h-6 stroke-[1.75]" />
          </motion.button>

          {/* Active Testimonial */}
          <div className="flex-1 min-h-[260px] flex items-center justify-center overflow-hidden">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={current.id}
                custom={direction}
                initial={{ opacity: 0, x: direction * 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -28 }}
                transition={{ duration: 0.32, ease: EDITORIAL_EASE }}
                className="flex flex-col items-center text-center px-4 sm:px-8 max-w-[600px] mx-auto"
              >
                <div className="w-[110px] h-[110px] rounded-full overflow-hidden bg-[#EAE5DF] mb-6">
                  <img
                    src={current.avatar}
                    alt={current.author}
                    className="w-full h-full object-cover object-center"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <blockquote className="font-quote-serif italic text-[14.5px] leading-[1.68] text-[#2B241F] mb-5">
                  {current.quote}
                </blockquote>

                <cite className="not-italic font-quote-serif italic text-[14px] tracking-[0.04em] text-[#2B241F] uppercase">
                  {current.author}
                </cite>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Arrow */}
          <motion.button
            type="button"
            whileHover={{ x: 2 }}
            whileTap={{ scale: 0.92 }}
            onClick={handleNext}
            aria-label="Next testimonial"
            className="p-3 text-[#DAD5CE] hover:text-[#9E8772] transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-6 h-6 stroke-[1.75]" />
          </motion.button>
        </div>
      </div>
    </section>
  );
}
