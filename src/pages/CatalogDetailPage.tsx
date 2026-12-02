import { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, MessageCircle, Minus, Plus } from 'lucide-react';
import { fetchCatalogDetail } from '../lib/catalogApi';
import { getCategoryStructureMeta } from '../lib/categoryMeta';
import { buildWhatsAppGeneralUrl } from '../lib/whatsapp';
import { CatalogDetail, slugifyValue } from '../types/catalog';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { PageMeta } from '../components/PageMeta';
import { ColorDesignsModal } from '../components/ColorDesignsModal';
import { DesignLightbox } from '../components/DesignLightbox';
import { useFavorites } from '../lib/favorites';
import {
  EDITORIAL_EASE,
  HeroEntrance,
  staggerContainerVariants,
  staggerItemVariants,
} from '../components/MotionPrimitives';

export function CatalogDetailPage() {
  const { category: categorySlug = '', catalog: catalogSlug = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeColorParam = searchParams.get('color') || '';

  const [detail, setDetail] = useState<CatalogDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [colorFamilyFilter, setColorFamilyFilter] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [furnitureQty, setFurnitureQty] = useState(1);

  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setFurnitureQty(1);
    fetchCatalogDetail(categorySlug, catalogSlug)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categorySlug, catalogSlug]);

  const meta = getCategoryStructureMeta(detail?.category.slug || categorySlug);
  const showSwatchesSection = meta.hasCatalogSwatches;

  const colorFamilies = useMemo(() => {
    if (!detail) return [];
    return Array.from(new Set(detail.colors.map((c) => c.color_family))).sort();
  }, [detail]);

  const filteredColors = useMemo(() => {
    if (!detail) return [];
    if (!colorFamilyFilter) return detail.colors;
    return detail.colors.filter((c) => c.color_family === colorFamilyFilter);
  }, [detail, colorFamilyFilter]);

  const activeColor = useMemo(() => {
    if (!detail || !activeColorParam) return null;
    return (
      detail.colors.find((c) => slugifyValue(c.name) === activeColorParam) || null
    );
  }, [detail, activeColorParam]);

  const openColorPanel = (colorName: string) => {
    setSearchParams({ color: slugifyValue(colorName) }, { replace: false });
  };

  const closeColorPanel = () => {
    setSearchParams({}, { replace: false });
    setLightboxIndex(null);
  };

  if (notFound) {
    return (
      <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 py-20 text-center">
        <PageMeta
          title="Item Not Found — Samar Tex"
          description="Requested item or catalog was not found."
        />
        <h1 className="text-[26px] font-bold text-[#1F1B18]">Item Not Found</h1>
        <Link
          to="/catalogs"
          className="group inline-flex items-center gap-2 mt-6 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium px-7 py-3 rounded-[2px]"
        >
          <span>Return to Catalogs</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    );
  }

  const furnitureWhatsappUrl = detail
    ? buildWhatsAppGeneralUrl(
        `Hi Samar Tex, I'm interested in ordering Furniture Piece: ${detail.name} (${detail.fabric_type}), Dimensions: ${detail.width}, Quantity: ${furnitureQty} ${
          furnitureQty === 1 ? 'piece' : 'pieces'
        }. Please share pricing, lead time, and upholstery options.`
      )
    : '#';

  return (
    <div className="bg-white min-h-[75vh]">
      <PageMeta
        title={
          detail
            ? `${detail.name} — ${detail.category.name} — Samar Tex`
            : 'Collection Detail — Samar Tex'
        }
        description={
          detail?.description ||
          'Browse Samar Tex collections, technical specifications, and custom ordering.'
        }
      />

      {/* Hero Summary */}
      <section className="bg-[#E4E1DC] py-10 lg:py-14">
        <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14">
          <Breadcrumbs
            items={[
              { label: 'Catalogs', to: '/catalogs' },
              {
                label: detail?.category.name || categorySlug,
                to: `/catalogs/${categorySlug}`,
              },
              { label: detail?.name || 'Loading...' },
            ]}
          />

          {loading || !detail ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
              <div className="lg:col-span-5 aspect-[4/3] bg-[#D4CFC7]" />
              <div className="lg:col-span-7 space-y-4">
                <div className="h-9 w-64 bg-[#D4CFC7]" />
                <div className="h-20 w-full bg-[#D4CFC7]" />
                <div className="h-24 w-full bg-[#D4CFC7]" />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <HeroEntrance className="lg:col-span-5 aspect-[4/3] bg-[#D8D3CC] overflow-hidden">
                <img
                  src={detail.cover_image}
                  alt={detail.name}
                  className="w-full h-full object-cover"
                />
              </HeroEntrance>

              <HeroEntrance delay={0.1} className="lg:col-span-7">
                <p className="text-[12px] uppercase tracking-wider text-[#6D5A47] font-semibold">
                  {detail.category.name} · {detail.fabric_type} · {meta.measurementBadge}
                </p>
                <h1 className="font-main-heading text-[32px] sm:text-[42px] text-[#3B2E26] mt-1 leading-tight">
                  {detail.name}
                </h1>
                <p className="mt-4 text-[14.5px] leading-[1.72] text-[#4E463F] max-w-[620px]">
                  {detail.description}
                </p>

                {/* Category-Specific Technical Specs */}
                <dl className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white/85 p-4 sm:p-5 border border-[#D8D1C8]">
                  <div>
                    <dt className="text-[11.5px] uppercase tracking-wider text-[#8E8882]">
                      {meta.materialLabel}
                    </dt>
                    <dd className="text-[13px] font-medium text-[#1F1B18] mt-1">
                      {detail.composition}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] uppercase tracking-wider text-[#8E8882]">
                      {meta.sizeLabel}
                    </dt>
                    <dd className="text-[13px] font-medium text-[#1F1B18] mt-1 tabular-nums">
                      {detail.width}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] uppercase tracking-wider text-[#8E8882]">
                      {meta.applicationsLabel}
                    </dt>
                    <dd className="text-[13px] font-medium text-[#1F1B18] mt-1 capitalize">
                      {detail.use_cases.join(', ')}
                    </dd>
                  </div>
                </dl>
              </HeroEntrance>
            </div>
          )}
        </div>
      </section>

      {/* Body Section: Swatch Book Grid for Fabrics/Textiles OR Piece Ordering for Furniture */}
      {showSwatchesSection ? (
        <section className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 py-14">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-[24px] font-bold text-[#1F1B18] tracking-tight">
                Color Swatches ({loading ? '…' : filteredColors.length})
              </h2>
              <p className="text-[13.5px] text-[#6D645C] mt-1">
                Select any shade to inspect its 3 woven designs and specify required length &amp; width.
              </p>
            </div>

            {/* Color Family Filter */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setColorFamilyFilter('')}
                className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-sm transition-colors cursor-pointer ${
                  colorFamilyFilter === ''
                    ? 'bg-[#C4A58B] text-white'
                    : 'bg-[#F4F1EC] text-[#4E463F] hover:bg-[#EAE3DA]'
                }`}
              >
                All Shades
              </button>
              {colorFamilies.map((fam) => (
                <button
                  key={fam}
                  type="button"
                  onClick={() => setColorFamilyFilter(fam)}
                  className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-sm capitalize transition-colors cursor-pointer ${
                    colorFamilyFilter === fam
                      ? 'bg-[#C4A58B] text-white'
                      : 'bg-[#F4F1EC] text-[#4E463F] hover:bg-[#EAE3DA]'
                  }`}
                >
                  {fam}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div key={n} className="animate-pulse space-y-2.5">
                  <div className="aspect-square bg-[#EFECE8]" />
                  <div className="h-4 w-1/2 bg-[#EFECE8]" />
                </div>
              ))}
            </div>
          ) : (
            <motion.div
              variants={staggerContainerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6"
            >
              {filteredColors.map((col) => (
                <motion.button
                  key={col.id}
                  variants={staggerItemVariants}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                  type="button"
                  onClick={() => openColorPanel(col.name)}
                  className="group text-left border border-[#EAE3DB] bg-white hover:border-[#C4A58B] transition-colors cursor-pointer"
                >
                  <div className="aspect-square bg-[#F4F1EC] overflow-hidden relative">
                    <img
                      src={col.swatch_image}
                      alt={`${detail?.name} ${col.name} swatch`}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {col.hex && (
                      <span
                        className="absolute bottom-3 left-3 w-5 h-5 rounded-full border-2 border-white shadow-xs"
                        style={{ backgroundColor: col.hex }}
                      />
                    )}
                  </div>

                  <div className="p-4 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[15px] font-semibold text-[#1F1B18] group-hover:text-[#B89476] transition-colors">
                        {col.name}
                      </h3>
                      <p className="text-[12px] text-[#7A7168] capitalize mt-0.5">
                        {col.color_family} · {col.designs.length} Designs
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#8E8882] group-hover:text-[#7A5C42] transition-transform group-hover:translate-x-0.5 shrink-0" />
                  </div>
                </motion.button>
              ))}
            </motion.div>
          )}
        </section>
      ) : (
        detail && (
          <section className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start bg-[#FAF8F5] border border-[#EAE2D8] p-7 sm:p-10">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[#7A5C42]">
                  Bespoke Furniture Craftsmanship · Quantity Ordering
                </p>
                <h2 className="font-main-heading text-[26px] sm:text-[32px] text-[#1F1B18] leading-tight">
                  Crafted to Order for Your Interior
                </h2>
                <p className="text-[14.5px] leading-[1.75] text-[#4E463F] max-w-[600px]">
                  Unlike our furnishing fabric lines, our furniture pieces are ordered by piece
                  quantity and built to your exact room layout in our Karachi workshop. You may
                  also pair any sofa or chair with a texture from our Furnishing Fabrics swatch
                  books.
                </p>

                <div className="pt-2">
                  <Link
                    to="/catalogs/furnishing-fabrics"
                    className="group inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#7A5C42] hover:text-[#2B241F] transition-colors"
                  >
                    <span>Browse Furnishing Fabric Swatch Catalogs</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-[#E0D2C4] p-6 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11.5px] uppercase tracking-wider font-semibold text-[#6D645C]">
                      Order Unit
                    </p>
                    <p className="text-[14px] font-semibold text-[#1F1B18] mt-0.5">
                      Quantity (Pieces)
                    </p>
                  </div>

                  <div className="inline-flex items-center border border-[#DDD5CC]">
                    <button
                      type="button"
                      onClick={() => setFurnitureQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease piece quantity"
                      className="p-2.5 text-[#4E463F] hover:bg-[#F5F2EE] cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-5 text-[14.5px] font-semibold tabular-nums">
                      {furnitureQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFurnitureQty((q) => Math.min(50, q + 1))}
                      aria-label="Increase piece quantity"
                      className="p-2.5 text-[#4E463F] hover:bg-[#F5F2EE] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <a
                    href={furnitureWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EB958] text-white text-[13.5px] font-medium px-6 py-3.5 rounded-[2px] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Inquire on WhatsApp ({furnitureQty} {furnitureQty === 1 ? 'piece' : 'pieces'})</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </a>

                  <Link
                    to={`/contact?catalog=${encodeURIComponent(detail.name)}`}
                    className="group w-full inline-flex items-center justify-center gap-2 bg-[#2B241F] hover:bg-[#C4A58B] text-white hover:text-[#1F1B18] text-[13.5px] font-medium px-6 py-3.5 rounded-[2px] transition-colors"
                  >
                    <span>Request Custom Upholstery Quote</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )
      )}

      {/* Shallow-routed Color Panel (?color=...) */}
      {detail && showSwatchesSection && (
        <ColorDesignsModal
          color={activeColor}
          categoryName={detail.category.name}
          catalogName={detail.name}
          fabricWidth={detail.width}
          isFavorite={isFavorite}
          onToggleFavorite={(des) => {
            if (!activeColor) return;
            toggleFavorite({
              designId: des.id,
              designCode: des.design_code,
              designNumber: des.design_number,
              thumbnailUrl: des.thumbnail_url,
              imageUrl: des.image_url,
              colorName: activeColor.name,
              colorSlug: slugifyValue(activeColor.name),
              catalogName: detail.name,
              catalogSlug: detail.slug,
              categoryName: detail.category.name,
              categorySlug: detail.category.slug,
            });
          }}
          onOpenLightbox={(idx) => setLightboxIndex(idx)}
          onClose={closeColorPanel}
        />
      )}

      {/* Full-Resolution Design Lightbox */}
      {detail && showSwatchesSection && (
        <DesignLightbox
          designs={activeColor?.designs ?? []}
          activeIndex={activeColor ? lightboxIndex : null}
          categoryName={detail.category.name}
          catalogName={detail.name}
          colorName={activeColor?.name ?? ''}
          isFavorite={isFavorite}
          onToggleFavorite={(des) => {
            if (!activeColor) return;
            toggleFavorite({
              designId: des.id,
              designCode: des.design_code,
              designNumber: des.design_number,
              thumbnailUrl: des.thumbnail_url,
              imageUrl: des.image_url,
              colorName: activeColor.name,
              colorSlug: slugifyValue(activeColor.name),
              catalogName: detail.name,
              catalogSlug: detail.slug,
              categoryName: detail.category.name,
              categorySlug: detail.category.slug,
            });
          }}
          onChangeIndex={(idx) => setLightboxIndex(idx)}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}
