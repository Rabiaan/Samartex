import { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Breadcrumbs, BreadcrumbCrumb } from './Breadcrumbs';
import { EDITORIAL_EASE, HairlineDraw } from './MotionPrimitives';

interface ShopDropdownHeroProps {
  title: string;
  imageSrc?: string;
  imageAlt?: string;
  breadcrumbs: BreadcrumbCrumb[];
  children?: ReactNode;
}

export function ShopDropdownHero({
  title,
  imageSrc = '/assets/images/shop-textile-chairs.webp',
  imageAlt = 'Curated armchair and indoor botanical vignette',
  breadcrumbs,
  children,
}: ShopDropdownHeroProps) {
  return (
    <section className="w-full bg-[#E4E1DC] relative overflow-hidden pt-12 pb-10 lg:pt-16 lg:pb-12">
      {/* Centered Vertical White Ribbon */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleY: 0, opacity: 0 }}
        animate={{ scaleY: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
        className="origin-top absolute inset-y-0 left-1/2 -translate-x-1/2 w-[90px] sm:w-[125px] lg:w-[140px] bg-white z-0"
      />

      <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 relative z-10 flex flex-col items-center">
        {/* Centered Oversized Category Title + Overlapping Cutout */}
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.68, delay: 0.06, ease: EDITORIAL_EASE }}
          className="font-main-heading text-[48px] sm:text-[92px] lg:text-[132px] font-bold tracking-[-0.01em] text-[#2B2927] leading-[0.88] text-center select-none relative z-10"
        >
          {title}
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 32, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.78, delay: 0.16, ease: EDITORIAL_EASE }}
          className="w-full max-w-[960px] -mt-5 sm:-mt-10 lg:-mt-16 relative z-20 flex justify-center"
        >
          <img
            src={imageSrc}
            alt={imageAlt}
            className="w-full max-w-[880px] h-auto object-contain"
          />
        </motion.div>

        {/* Crisp Dark Hairline Rule Beneath Hero Visual */}
        <HairlineDraw
          inView={false}
          origin="center"
          delay={0.28}
          className="w-full max-w-[1060px] h-[1px] bg-[#4E4944] mt-3 sm:mt-4"
        />

        {/* Breadcrumbs & Optional Toolbar below the hero hairline */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.25, ease: EDITORIAL_EASE }}
          className="w-full mt-6 relative z-20"
        >
          <Breadcrumbs items={breadcrumbs} />
          {children}
        </motion.div>
      </div>
    </section>
  );
}
