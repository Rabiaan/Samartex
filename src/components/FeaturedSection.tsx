import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Heart, X, ArrowRight, Eye, ShoppingCart } from 'lucide-react';
import { motion } from 'motion/react';
import {
  Product,
  formatRs,
  getProductMeasurementUnit,
} from '../data/catalog';
import { safeImageUrl } from '../lib/urlSafety';
import {
  RevealBlock,
  VIEWPORT_CONFIG,
  staggerContainerVariants,
  staggerItemVariants,
} from './MotionPrimitives';

interface FeaturedSectionProps {
  products: Product[];
  activeCategory: string | null;
  wishlistIds: string[];
  onClearCategory: () => void;
  onAddToCart: (product: Product) => void;
  onSelectOptions: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

export function FeaturedSection({
  products,
  activeCategory,
  wishlistIds,
  onClearCategory,
  onAddToCart,
  onSelectOptions,
  onQuickView,
  onToggleWishlist,
}: FeaturedSectionProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visibleProducts = activeCategory
    ? products.filter((p) => p.filterGroup === activeCategory)
    : products;

  const displayList = visibleProducts.length > 0 ? visibleProducts : products;

  return (
    <section id="featured" className="w-full bg-white pt-6 pb-20 lg:pb-24">
      <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14">
        {/* Heading Row */}
        <RevealBlock className="flex flex-wrap items-end justify-between gap-4 pb-6 mb-9 border-b border-[#EAE2D8]">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#7A5C42]">
              Curated Selection
            </p>
            <h2 className="font-main-heading text-[28px] sm:text-[34px] font-medium text-[#1F1B18] tracking-tight mt-1">
              Featured Items
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {activeCategory && (
              <button
                type="button"
                onClick={onClearCategory}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#6D5A47] hover:text-[#2B241F] border border-[#DFD5CA] px-3.5 py-2 rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Showing: {activeCategory}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            <Link
              to="/catalogs"
              className="group inline-flex items-center gap-2 text-[13.5px] font-medium text-[#2B241F] hover:text-[#7A5C42] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Explore Collections</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </RevealBlock>

        {/* Architectural 4-Column Product Grid */}
        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_CONFIG}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7"
        >
          {displayList.map((product) => {
            const isWishlisted = wishlistIds.includes(product.id);
            const isLengthWidth = getProductMeasurementUnit(product) === 'length_width';
            const unitLabel = isLengthWidth ? 'Length × Width' : 'Qty (Pieces)';
            const imgFailed = Boolean(failedImages[product.id]);
            const cartActionLabel =
              product.actionType === 'options'
                ? `Select finish & add ${product.name} to cart`
                : isLengthWidth
                ? `Select dimensions & add ${product.name} to cart`
                : `Add ${product.name} to cart`;

            return (
              <motion.article
                key={product.id}
                variants={staggerItemVariants}
                className="group flex flex-col h-full bg-[#FAF8F5] rounded-[16px] border border-[#DDD2C6] hover:border-[#B89476] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(43,36,31,0.07)]"
              >
                {/* Upper Product Media Frame (10px inset -> 6px concentric radius = 16px - 10px) */}
                <div className="p-2.5 pb-0">
                  <div className="relative w-full aspect-[4/3] bg-[#EFEBE5] rounded-[6px] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onQuickView(product)}
                      aria-label={`Inspect ${product.name}`}
                      className="w-full h-full block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2B241F]"
                    >
                      {imgFailed ? (
                        <div className="w-full h-full flex flex-col items-center justify-center px-4 text-center bg-gradient-to-br from-[#EFEAE3] to-[#E2DBD0] text-[#4E463F]">
                          <span className="text-[11px] uppercase tracking-[0.16em] text-[#7A5C42]">
                            {product.filterGroup}
                          </span>
                          <span className="mt-1 font-main-heading text-[18px] text-[#1F1B18]">
                            {product.name}
                          </span>
                        </div>
                      ) : (
                        <img
                          src={safeImageUrl(product.image)}
                          alt={product.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                          }
                          className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      )}
                    </button>

                    {product.onSale && (
                      <span className="absolute top-2.5 left-2.5 bg-[#2B241F] text-white text-[11px] font-semibold uppercase tracking-[0.12em] px-2.5 py-1 rounded-[4px]">
                        Sale
                      </span>
                    )}

                    {/* Bottom-Right Circular Icon-Only Quick View Button */}
                    <button
                      type="button"
                      onClick={() => onQuickView(product)}
                      aria-label={`Quick view ${product.name}`}
                      title={`Quick view ${product.name}`}
                      className="absolute bottom-2.5 right-2.5 w-9 h-9 bg-white/95 hover:bg-white text-[#2B241F] border border-[#DDD2C6] flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Editorial Card Content */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col">
                  {/* Unboxed Metadata with Typographic Separators */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] font-medium text-[#7A5C42] uppercase tracking-[0.09em]">
                    <span>{product.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{unitLabel}</span>
                  </div>

                  <div className="mt-1.5 flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onQuickView(product)}
                      className="text-left text-[18px] font-semibold text-[#1F1B18] group-hover:text-[#7A5C42] transition-colors leading-snug cursor-pointer"
                    >
                      {product.name}
                    </button>

                    {product.rating > 0 && (
                      <div
                        className="flex items-center gap-0.5 shrink-0 pt-1"
                        aria-label={`${product.rating} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((starIndex) => (
                          <Star
                            key={starIndex}
                            className={`w-3.5 h-3.5 ${
                              starIndex <= product.rating
                                ? 'fill-[#C88437] text-[#C88437]'
                                : 'fill-transparent text-[#D6C8B8]'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Admin-Editable Product Description */}
                  <p className="mt-2.5 text-[13.5px] leading-[1.6] text-[#4E463F] line-clamp-2">
                    {product.description}
                  </p>

                  {/* Material & Dimensions Metadata */}
                  <div className="mt-3.5 pt-3 border-t border-[#ECE4DA] space-y-1 text-[12px] text-[#6D645C]">
                    <p className="truncate">
                      <span className="font-semibold text-[#2B241F]">Material:</span>{' '}
                      {product.material}
                    </p>
                    <p className="truncate tabular-nums">
                      <span className="font-semibold text-[#2B241F]">
                        {isLengthWidth ? 'Size / Width:' : 'Dimensions:'}
                      </span>{' '}
                      {product.dimensions}
                    </p>
                  </div>

                  {/* Baseline Price + Circular Icon-Only Wishlist & Cart Buttons */}
                  <div className="mt-auto pt-4 mt-4 border-t border-[#E6DDD2] flex items-center justify-between gap-3">
                    <div className="text-[15.5px] font-semibold text-[#1F1B18] tabular-nums leading-tight">
                      {product.priceRange ? (
                        <span>
                          {formatRs(product.priceRange.min)} –{' '}
                          {formatRs(product.priceRange.max)}
                        </span>
                      ) : product.originalPrice && product.price ? (
                        <div className="flex flex-col">
                          <span className="line-through text-[#8E8882] font-normal text-[12px]">
                            {formatRs(product.originalPrice)}
                          </span>
                          <span>{formatRs(product.price)}</span>
                        </div>
                      ) : product.price ? (
                        <span>
                          {formatRs(product.price)}
                          {isLengthWidth && (
                            <span className="text-[11.5px] font-normal text-[#6D645C] ml-1">
                              / unit
                            </span>
                          )}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => onToggleWishlist(product.id)}
                        aria-label={
                          isWishlisted
                            ? `Remove ${product.name} from wishlist`
                            : `Add ${product.name} to wishlist`
                        }
                        title={
                          isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'
                        }
                        aria-pressed={isWishlisted}
                        className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                          isWishlisted
                            ? 'bg-[#F5ECE2] border-[#B89476] text-[#2B241F]'
                            : 'bg-white hover:bg-[#FAF6F1] border-[#DDD2C6] hover:border-[#B89476] text-[#2B241F]'
                        }`}
                      >
                        <Heart
                          className={`w-[18px] h-[18px] transition-transform ${
                            isWishlisted
                              ? 'fill-[#B89476] text-[#2B241F] scale-105'
                              : 'text-[#2B241F]'
                          }`}
                        />
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() =>
                          product.actionType === 'options' || isLengthWidth
                            ? onSelectOptions(product)
                            : onAddToCart(product)
                        }
                        aria-label={cartActionLabel}
                        title={
                          product.actionType === 'options'
                            ? 'Select options & add to cart'
                            : isLengthWidth
                            ? 'Select length & width'
                            : 'Add to cart'
                        }
                        className="w-10 h-10 rounded-full border border-[#2B241F] bg-[#2B241F] hover:bg-[#C4A58B] hover:border-[#B89476] text-white hover:text-[#1F1B18] flex items-center justify-center transition-colors duration-150 cursor-pointer"
                      >
                        <ShoppingCart className="w-[18px] h-[18px]" />
                      </motion.button>
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
