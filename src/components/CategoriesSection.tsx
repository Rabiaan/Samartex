import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { CategoryItem } from '../data/catalog';
import {
  RevealBlock,
  VIEWPORT_CONFIG,
  staggerContainerVariants,
  staggerItemVariants,
} from './MotionPrimitives';

interface CategoriesSectionProps {
  categories: CategoryItem[];
}

const CATEGORY_SLUG_MAP: Record<CategoryItem['name'], string> = {
  Furniture: 'furniture',
  'Home Decor': 'home-decor',
  'Home Textile': 'home-textile',
  'Furnishing Fabrics': 'furnishing-fabrics',
};

export function CategoriesSection({ categories }: CategoriesSectionProps) {
  return (
    <section id="categories" className="w-full bg-white py-16 lg:py-20">
      <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14">
        <RevealBlock>
          <h2 className="text-[24px] font-bold text-[#1F1B18] tracking-tight mb-8">
            Premier Categories
          </h2>
        </RevealBlock>

        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_CONFIG}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7"
        >
          {categories.map((cat) => {
            const slug = CATEGORY_SLUG_MAP[cat.name];
            const isComingSoon = cat.name === 'Home Decor';

            return (
              <motion.div key={cat.id} variants={staggerItemVariants}>
                <Link
                  to={`/catalogs/${slug}`}
                  className="group relative w-full aspect-[0.92/1] overflow-hidden bg-[#EAE4DC] text-left block focus-visible:outline-2 focus-visible:outline-[#C4A58B]"
                >
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.04]"
                    referrerPolicy="no-referrer"
                  />

                  {/* Top-centered White Pill Label */}
                  <div className="absolute top-6 inset-x-0 flex justify-center px-4">
                    <span className="bg-white group-hover:bg-[#FAF7F4] text-[#2B241F] text-[13px] font-medium px-6 py-2 rounded-full shadow-[0_4px_14px_rgba(0,0,0,0.08)] transition-all duration-200 group-hover:-translate-y-0.5 whitespace-nowrap">
                      {cat.name}
                    </span>
                  </div>

                  {isComingSoon && (
                    <div className="absolute bottom-5 inset-x-0 flex justify-center px-4">
                      <span className="bg-[#C4A58B] text-white text-[11.5px] font-medium px-3.5 py-1 rounded-[2px] shadow-sm">
                        Coming Soon
                      </span>
                    </div>
                  )}
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
