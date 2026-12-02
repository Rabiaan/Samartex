import { motion } from 'motion/react';
import { PageMeta } from '../components/PageMeta';
import {
  EDITORIAL_EASE,
  VIEWPORT_CONFIG,
  HairlineDraw,
  RevealBlock,
  staggerContainerVariants,
  staggerItemVariants,
} from '../components/MotionPrimitives';

export function AboutPage() {
  return (
    <div className="bg-white text-[#2B241F]">
      <PageMeta
        title="About Us — Samar Tex"
        description="Samar Tex — where comfort, quality, and creativity come together to transform houses into homes."
      />

      {/* 1. Hero Section with Centered White Vertical Ribbon, "ABOUT", and Floating Sofa */}
      <section className="w-full bg-[#E4E1DC] relative overflow-hidden pt-10 pb-8 lg:pt-12 lg:pb-10">
        {/* Centered Vertical White Strip */}
        <motion.div
          aria-hidden="true"
          initial={{ scaleY: 0, opacity: 0 }}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={{ duration: 0.72, ease: EDITORIAL_EASE }}
          className="origin-top absolute inset-y-0 left-1/2 -translate-x-1/2 w-[90px] sm:w-[130px] lg:w-[140px] bg-white z-0"
        />

        <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 relative z-10 flex flex-col items-center">
          {/* Oversized Bold ABOUT Title */}
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.68, delay: 0.06, ease: EDITORIAL_EASE }}
            className="font-main-heading text-[76px] sm:text-[130px] lg:text-[175px] font-bold tracking-[0.06em] text-[#2B2927] leading-[0.82] select-none text-center"
          >
            ABOUT
          </motion.h1>

          {/* Overlapping Sofa Cutout */}
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.16, ease: EDITORIAL_EASE }}
            className="w-full max-w-[1260px] -mt-8 sm:-mt-14 lg:-mt-20 relative z-20 flex justify-center"
          >
            <img
              src="/assets/aistudio/banner-img1_217f659c.webp"
              alt="Modern sculpted light blue sofa with terracotta accent cushion"
              className="w-full max-w-[1160px] h-auto object-contain"
            />
          </motion.div>

          {/* Subtle Bottom Hero Hairline */}
          <HairlineDraw
            inView={false}
            origin="center"
            delay={0.28}
            className="w-full max-w-[1440px] h-[1px] bg-[#9B968F] mt-4"
          />
        </div>
      </section>

      {/* 2. Brand Introduction, Our Story & Our Promise + Arched Interior */}
      <section className="w-full bg-white pt-14 pb-16 lg:pt-16 lg:pb-20 overflow-hidden">
        <div className="max-w-[1500px] mx-auto px-6 sm:px-10 lg:px-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
            {/* Left Editorial Column */}
            <div className="lg:col-span-6 space-y-6">
              <RevealBlock>
                <h2 className="text-[26px] sm:text-[32px] font-medium text-[#1F1B18] leading-[1.28] tracking-tight max-w-[660px]">
                  Samar Tex — where comfort, quality, and creativity come together to
                  transform houses into homes
                </h2>
                <HairlineDraw className="w-full h-[1px] bg-[#DFC7B0] mt-7" />
              </RevealBlock>

              <RevealBlock delay={0.08}>
                <p className="text-[14.5px] leading-[1.72] text-[#3B332C]">
                  At Samar Tex, we believe that a truly beautiful home reflects not just
                  style, but warmth, comfort, and personality. Our passion lies in helping
                  you create spaces that feel inviting and lived-in through an exclusive
                  collection of{' '}
                  <strong className="font-semibold text-[#1F1B18]">
                    furnishing fabrics, furniture, home décor, and home textile items
                  </strong>{' '}
                  that blend elegance with everyday functionality.
                </p>
              </RevealBlock>

              {/* Our Story */}
              <RevealBlock delay={0.1} className="pt-6">
                <h3 className="text-[24px] sm:text-[26px] font-medium text-[#1F1B18] tracking-tight">
                  Our Story
                </h3>
                <HairlineDraw className="w-full h-[1px] bg-[#DFC7B0] mt-3 mb-6" />

                <div className="space-y-5 text-[14.5px] leading-[1.72] text-[#3B332C]">
                  <p>
                    Founded with a vision to redefine home living,{' '}
                    <strong className="font-semibold text-[#1F1B18]">Samar Tex</strong>{' '}
                    began as a humble venture driven by a love for texture, design, and
                    craftsmanship. Over the years, we have grown into a trusted name in
                    the home furnishing industry, offering timeless pieces and innovative
                    designs that cater to both modern and traditional tastes.
                  </p>

                  <p>
                    From local beginnings to a growing presence across markets, our
                    journey has always been guided by one mission{' '}
                    <strong className="font-semibold text-[#1F1B18]">
                      to make every house a comfortable home.
                    </strong>
                  </p>

                  <p>
                    At Samar Tex, we believe that a truly beautiful home reflects not just
                    style, but warmth, comfort, and personality. Our passion lies in
                    helping you create spaces that feel inviting and lived-in through an
                    exclusive collection of{' '}
                    <strong className="font-semibold text-[#1F1B18]">
                      furnishing fabrics, furniture, home décor, and home textile items
                    </strong>{' '}
                    that blend elegance with everyday functionality.
                  </p>
                </div>
              </RevealBlock>

              {/* Our Promise */}
              <RevealBlock delay={0.1} className="pt-6">
                <h3 className="text-[24px] sm:text-[26px] font-medium text-[#1F1B18] tracking-tight">
                  Our Promise
                </h3>
                <HairlineDraw className="w-full h-[1px] bg-[#DFC7B0] mt-3 mb-6" />

                <ul className="space-y-1.5 text-[14.5px] leading-[1.7] text-[#3B332C] list-disc pl-5 mb-5">
                  <li>
                    Exceptional{' '}
                    <strong className="font-semibold text-[#1F1B18]">
                      quality and craftsmanship
                    </strong>
                  </li>
                  <li>
                    Designs that{' '}
                    <strong className="font-semibold text-[#1F1B18]">
                      blend tradition with modern living
                    </strong>
                  </li>
                  <li>
                    A commitment to{' '}
                    <strong className="font-semibold text-[#1F1B18]">
                      customer satisfaction
                    </strong>{' '}
                    and timeless style
                  </li>
                </ul>

                <p className="text-[14.5px] leading-[1.72] text-[#3B332C]">
                  Whether you’re redecorating a single room or designing your dream home,{' '}
                  <strong className="font-semibold text-[#1F1B18]">Samar Tex</strong> is
                  here to inspire you helping you turn every space into a story of
                  comfort, style, and love.
                </p>
              </RevealBlock>
            </div>

            {/* Right Arched Interior Showcase */}
            <motion.div
              initial={{ opacity: 0, y: 34 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_CONFIG}
              transition={{ duration: 0.8, delay: 0.14, ease: EDITORIAL_EASE }}
              className="lg:col-span-6 flex justify-center lg:justify-end lg:pt-24"
            >
              <div className="w-full max-w-[680px] rounded-t-full overflow-hidden bg-[#EFECE8]">
                <img
                  src="/assets/images/about-story-arch.webp"
                  alt="Sunlit interior with sculpted wood-framed sofa and ceramic vessels"
                  loading="lazy"
                  className="w-full h-auto object-cover transition-transform duration-500 hover:scale-[1.02]"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. Our Vission 3-Column Mosaic */}
      <section className="w-full bg-white py-12 lg:py-16">
        <div className="max-w-[1500px] mx-auto px-6 sm:px-10 lg:px-14">
          <motion.div
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_CONFIG}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-9 items-start"
          >
            {/* Column 1: Heading + Subheading + Arched Chairs */}
            <motion.div variants={staggerItemVariants} className="lg:col-span-4 space-y-5">
              <h2 className="text-[24px] font-bold text-[#1F1B18] tracking-tight">
                Our Vission
              </h2>
              <h3 className="text-[21px] sm:text-[23px] font-medium text-[#231F1C] leading-[1.32] max-w-[300px]">
                Elevating Homes with Timeless Comfort and Style
              </h3>

              <div className="pt-2">
                <div className="w-full rounded-t-full overflow-hidden bg-[#EFECE8]">
                  <img
                    src="/assets/images/about-vision-arch.webp"
                    alt="Sculpted ivory boucle armchairs beside tapered candles and linen drapery"
                    loading="lazy"
                    className="w-full h-auto object-cover transition-transform duration-500 hover:scale-[1.03]"
                  />
                </div>
              </div>
            </motion.div>

            {/* Column 2: Paragraph + Cactus & Boucle Stool Photo */}
            <motion.div variants={staggerItemVariants} className="lg:col-span-4 space-y-7">
              <p className="text-[14px] leading-[1.72] text-[#3B332C]">
                At SamarTex, our vission transcends mere house; we aspire to elevate the
                essence of homes. With a commitment to timeless comfort and style, we
                envision crafting living spaces that are not just functional but imbued
                with a unique narrative. We strive to be the architects of warmth and
                elegance. Our vission is a testament to the belief that the right material
                can transform not just rooms, but entire lifestyles, fostering a sense of
                sanctuary and curated perfection in every corner. Welcome to a vission
                where homes breathe with enduring comfort and distinctive style.
              </p>

              <div className="w-full overflow-hidden bg-[#EFECE8]">
                <img
                  src="/assets/images/about-vision-cactus.webp"
                  alt="Minimalist boucle lounge stool beside indoor cactus and ceramic branch vase"
                  loading="lazy"
                  className="w-full h-auto object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
              </div>
            </motion.div>

            {/* Column 3: Dining Table Photo + Paragraph */}
            <motion.div variants={staggerItemVariants} className="lg:col-span-4 space-y-6">
              <div className="w-full overflow-hidden bg-[#EFECE8]">
                <img
                  src="/assets/images/about-vision-dining.webp"
                  alt="Fluted round oak dining table with sculpted wooden chairs over woven rug"
                  loading="lazy"
                  className="w-full h-auto object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
              </div>

              <p className="text-[14px] leading-[1.72] text-[#3B332C]">
                In this pursuit of a transcendent vission, SamarTex endeavors to go
                beyond the ordinary, seeking to create a living experiences. Our
                commitment extends to the very core of your home, aiming to evoke emotions
                and memories through each meticulously crafted piece. As architects of
                ambiance, we understand that a home is a canvas, and our vission is to
                paint it with the strokes of enduring comfort and distinctive style.
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* 4. 4-Column Metrics / Trust Strip */}
      <section className="w-full bg-white py-12 lg:py-16">
        <div className="max-w-[1360px] mx-auto px-6 sm:px-10">
          <motion.div
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_CONFIG}
            className="grid grid-cols-2 lg:grid-cols-4 gap-y-8"
          >
            <motion.div
              variants={staggerItemVariants}
              className="text-center px-4 border-r border-[#DFC7B0]"
            >
              <p className="text-[32px] sm:text-[38px] font-bold text-[#1F1B18] tabular-nums leading-tight">
                120 +
              </p>
              <p className="text-[13px] text-[#4E463F] mt-1">Cities</p>
            </motion.div>

            <motion.div
              variants={staggerItemVariants}
              className="text-center px-4 lg:border-r border-[#DFC7B0]"
            >
              <p className="text-[32px] sm:text-[38px] font-bold text-[#1F1B18] tabular-nums leading-tight">
                4 Lakh +
              </p>
              <p className="text-[13px] text-[#4E463F] mt-1">Trusted Customers</p>
            </motion.div>

            <motion.div
              variants={staggerItemVariants}
              className="text-center px-4 border-r border-[#DFC7B0]"
            >
              <p className="text-[32px] sm:text-[38px] font-bold text-[#1F1B18] tabular-nums leading-tight">
                85 Years +
              </p>
              <p className="text-[13px] text-[#4E463F] mt-1">Industry Experience</p>
            </motion.div>

            <motion.div
              variants={staggerItemVariants}
              className="text-center px-4 lg:border-r border-[#DFC7B0]"
            >
              <p className="text-[32px] sm:text-[38px] font-bold text-[#1F1B18] tabular-nums leading-tight">
                5 Lakh +
              </p>
              <p className="text-[13px] text-[#4E463F] mt-1">Homes Built</p>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
