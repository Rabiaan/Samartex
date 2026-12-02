import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  HairlineDraw,
  VIEWPORT_CONFIG,
  staggerContainerVariants,
  staggerItemVariants,
} from './MotionPrimitives';

interface FooterProps {
  onOpenInfoModal: (type: 'story' | 'contact' | 'privacy' | 'terms') => void;
}

export function Footer({ onOpenInfoModal }: FooterProps) {
  return (
    <footer id="footer" className="w-full bg-white pt-4">
      <div className="max-w-[1300px] mx-auto px-6 sm:px-10">
        {/* Top Tan Hairline Divider */}
        <HairlineDraw className="w-full h-[1px] bg-[#DFC7B0]" />

        {/* 4-Column Footer Links */}
        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_CONFIG}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 py-14"
        >
          {/* Column 1: Brand & Address */}
          <motion.div variants={staggerItemVariants} className="lg:col-span-5">
            <h3 className="text-[24px] font-bold text-[#1F1B18] tracking-tight mb-5">
              Samar Tex
            </h3>
            <div className="space-y-2 text-[13px] text-[#3B332C] leading-relaxed">
              <p>Samar Tex</p>
              <p>
                <a
                  href="mailto:connect.samartex@gmail.com"
                  className="hover:text-[#B89476] transition-colors"
                >
                  connect.samartex@gmail.com
                </a>
              </p>
              <p>Plot No 188-B, Sec 6G Mehran Town Korangi, Karachi,</p>
              <p>+92 321-8748873, +92 307-2225315.</p>
            </div>
          </motion.div>

          {/* Column 2: About Us */}
          <motion.div variants={staggerItemVariants} className="lg:col-span-2">
            <h4 className="text-[15px] font-bold text-[#1F1B18] mb-4">About Us</h4>
            <ul className="space-y-3 text-[13px] text-[#3B332C]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('story')}
                  className="hover:text-[#B89476] transition-colors cursor-pointer"
                >
                  Our Story
                </button>
              </li>
              <li>
                <Link
                  to="/catalogs"
                  className="hover:text-[#B89476] transition-colors"
                >
                  Catalogs
                </Link>
              </li>
              <li>
                <Link
                  to="/catalogs/furnishing-fabrics"
                  className="hover:text-[#B89476] transition-colors"
                >
                  Furnishing Fabrics
                </Link>
              </li>
              <li>
                <Link
                  to="/catalogs/home-textile"
                  className="hover:text-[#B89476] transition-colors"
                >
                  Home Textile
                </Link>
              </li>
            </ul>
          </motion.div>

          {/* Column 3: Customer Service */}
          <motion.div variants={staggerItemVariants} className="lg:col-span-2">
            <h4 className="text-[15px] font-bold text-[#1F1B18] mb-4">
              Customer Service
            </h4>
            <ul className="space-y-3 text-[13px] text-[#3B332C]">
              <li>
                <Link
                  to="/contact"
                  className="hover:text-[#B89476] transition-colors"
                >
                  Contact
                </Link>
              </li>
              <li>
                <Link
                  to="/catalogs/furniture"
                  className="hover:text-[#B89476] transition-colors"
                >
                  Furniture
                </Link>
              </li>
              <li>
                <Link
                  to="/catalogs/home-decor"
                  className="hover:text-[#B89476] transition-colors"
                >
                  Home Decor
                </Link>
              </li>
              <li>
                <Link
                  to="/account"
                  className="hover:text-[#B89476] transition-colors"
                >
                  My Account
                </Link>
              </li>
            </ul>
          </motion.div>

          {/* Column 4: Legal Information */}
          <motion.div variants={staggerItemVariants} className="lg:col-span-3">
            <h4 className="text-[15px] font-bold text-[#1F1B18] mb-4">
              Legal Information
            </h4>
            <ul className="space-y-3 text-[13px] text-[#3B332C]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('privacy')}
                  className="hover:text-[#B89476] transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('terms')}
                  className="hover:text-[#B89476] transition-colors cursor-pointer"
                >
                  Terms of Service
                </button>
              </li>
            </ul>
          </motion.div>
        </motion.div>
      </div>

      {/* Bottom Copyright Strip */}
      <div className="w-full bg-[#CFAF93] py-3 relative">
        <p className="text-center text-[12.5px] font-medium text-white tracking-wide">
          Crafted By CodeHills.official
        </p>
      </div>
    </footer>
  );
}
