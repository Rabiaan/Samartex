import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal, ArrowRight, Heart, X } from 'lucide-react';
import { motion } from 'motion/react';
import {
  fetchCatalogOverview,
  searchCatalogsAndDesigns,
} from '../lib/catalogApi';
import { getCategoryStructureMeta } from '../lib/categoryMeta';
import {
  CategoryRecord,
  CatalogRecord,
  DesignSearchResult,
  slugifyValue,
} from '../types/catalog';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { PageMeta } from '../components/PageMeta';
import { useFavorites } from '../lib/favorites';
import {
  EDITORIAL_EASE,
  VIEWPORT_CONFIG,
  HeroEntrance,
  staggerContainerVariants,
  staggerItemVariants,
} from '../components/MotionPrimitives';

const COLOR_FAMILIES = [
  { value: '', label: 'All Color Families' },
  { value: 'blues', label: 'Blues' },
  { value: 'neutrals', label: 'Neutrals' },
  { value: 'greens', label: 'Greens' },
  { value: 'reds', label: 'Reds & Terracotta' },
  { value: 'browns', label: 'Browns' },
  { value: 'grays', label: 'Grays' },
];

const USE_CASES = [
  { value: '', label: 'All Use Cases / Rooms' },
  { value: 'curtains', label: 'Curtains' },
  { value: 'sofa covers', label: 'Sofa Covers' },
  { value: 'seat covers', label: 'Seat Covers' },
  { value: 'upholstery', label: 'Upholstery' },
  { value: 'cushions', label: 'Cushions' },
  { value: 'bedding', label: 'Bedding' },
  { value: 'living room', label: 'Living Room' },
  { value: 'drawing room', label: 'Drawing Room' },
];

export function CatalogsOverviewPage() {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [catalogs, setCatalogs] = useState<
    (CatalogRecord & { category?: CategoryRecord })[]
  >([]);
  const [colorCounts, setColorCounts] = useState<Record<string, number>>({});
  const [designResults, setDesignResults] = useState<DesignSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedColorFamily, setSelectedColorFamily] = useState('');
  const [selectedUseCase, setSelectedUseCase] = useState('');

  const { toggleFavorite, isFavorite } = useFavorites();

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchCatalogOverview()
      .then((data) => {
        if (!active) return;
        setCategories(data.categories);
        setCatalogs(data.catalogs);
        setColorCounts(data.colorCounts);
      })
      .catch(() => {
        if (!active) return;
        setCategories([]);
        setCatalogs([]);
        setColorCounts({});
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const hasActiveFilter = Boolean(
    query.trim() || selectedCategory || selectedColorFamily || selectedUseCase
  );

  useEffect(() => {
    if (!hasActiveFilter) {
      setDesignResults([]);
      return;
    }

    let active = true;
    const timer = setTimeout(() => {
      setSearching(true);
      searchCatalogsAndDesigns({
        q: query,
        category: selectedCategory,
        colorFamily: selectedColorFamily,
        useCase: selectedUseCase,
      })
        .then((res) => {
          if (!active) return;
          setCatalogs(res.catalogs);
          setDesignResults(res.designs);
        })
        .catch(() => {
          if (!active) return;
          setCatalogs([]);
          setDesignResults([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, selectedCategory, selectedColorFamily, selectedUseCase, hasActiveFilter]);

  const handleResetFilters = () => {
    setQuery('');
    setSelectedCategory('');
    setSelectedColorFamily('');
    setSelectedUseCase('');
    fetchCatalogOverview()
      .then((data) => {
        setCatalogs(data.catalogs);
        setColorCounts(data.colorCounts);
      })
      .catch(() => {});
  };

  return (
    <div className="bg-white min-h-[75vh]">
      <PageMeta
        title="Catalogs & Collections — Samar Tex"
        description="Browse Samar Tex furnishing fabric swatch catalogs (measured by length & width), home textiles, and handcrafted furniture pieces (ordered by quantity)."
      />

      {/* Warm Stone Page Header */}
      <section className="bg-[#E4E1DC] py-12 lg:py-16">
        <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14">
          <Breadcrumbs items={[{ label: 'Catalogs' }]} />
          <HeroEntrance className="max-w-[780px]">
            <h1 className="font-main-heading text-[32px] sm:text-[42px] text-[#3B2E26] tracking-[0.02em] leading-tight">
              <span className="text-[1.18em]">C</span>ATALOGS &amp;{' '}
              <span className="text-[1.18em]">C</span>OLLECTIONS
            </h1>
            <p className="mt-3 text-[15px] leading-[1.68] text-[#4E463F]">
              Explore architectural furnishing fabric swatch books (measured by length &amp;
              width), breathable home textile collections, and handcrafted furniture pieces
              (ordered by piece quantity).
            </p>
          </HeroEntrance>

          {/* Search & Multi-Filter Toolbar */}
          <HeroEntrance
            delay={0.12}
            y={16}
            className="mt-8 bg-white p-4 sm:p-5 border border-[#DFD7CE] shadow-xs"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-[#8E8882] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search catalog, furniture piece, or design code (e.g. VEL-NAV-02)"
                  className="w-full pl-10 pr-4 py-2.5 text-[13.5px] border border-[#DFD7CE] focus:outline-none focus:border-[#C4A58B] bg-white text-[#2B241F]"
                />
              </div>

              <div className="md:col-span-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  aria-label="Filter by category"
                  className="w-full px-3 py-2.5 text-[13px] border border-[#DFD7CE] bg-white text-[#2B241F] focus:outline-none focus:border-[#C4A58B]"
                >
                  <option value="">All Categories</option>
                  {categories
                    .filter((c) => !c.is_coming_soon)
                    .map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={selectedColorFamily}
                  onChange={(e) => setSelectedColorFamily(e.target.value)}
                  aria-label="Filter by fabric swatch color family"
                  disabled={selectedCategory === 'furniture'}
                  className="w-full px-3 py-2.5 text-[13px] border border-[#DFD7CE] bg-white text-[#2B241F] focus:outline-none focus:border-[#C4A58B] disabled:opacity-50"
                >
                  {COLOR_FAMILIES.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={selectedUseCase}
                  onChange={(e) => setSelectedUseCase(e.target.value)}
                  aria-label="Filter by use case or room"
                  className="w-full px-3 py-2.5 text-[13px] border border-[#DFD7CE] bg-white text-[#2B241F] focus:outline-none focus:border-[#C4A58B]"
                >
                  {USE_CASES.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-1 flex justify-end">
                {hasActiveFilter ? (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="w-full md:w-auto inline-flex items-center justify-center gap-1 px-3 py-2.5 text-[12.5px] font-medium text-[#6D645C] hover:text-[#1F1B18] border border-[#DFD7CE] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                ) : (
                  <div className="hidden md:flex items-center justify-center p-2.5 text-[#8E8882]">
                    <SlidersHorizontal className="w-4 h-4" />
                  </div>
                )}
              </div>
            </div>
          </HeroEntrance>
        </div>
      </section>

      <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 py-14 space-y-16">
        {/* Top-level Categories */}
        {!hasActiveFilter && (
          <section>
            <h2 className="text-[24px] font-bold text-[#1F1B18] tracking-tight mb-7">
              Browse by Category
            </h2>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="animate-pulse bg-[#EFECE8] aspect-[0.92/1]" />
                ))}
              </div>
            ) : (
              <motion.div
                variants={staggerContainerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7"
              >
                {categories.map((cat) => {
                  const catMeta = getCategoryStructureMeta(cat.slug);
                  return (
                    <motion.div key={cat.id} variants={staggerItemVariants}>
                      <Link
                        to={`/catalogs/${cat.slug}`}
                        className="group relative aspect-[0.92/1] overflow-hidden bg-[#EAE4DC] block"
                      >
                        <img
                          src={cat.cover_image}
                          alt={cat.name}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

                        <div className="absolute top-5 inset-x-0 flex justify-center px-4">
                          <span className="bg-white text-[#2B241F] text-[13px] font-medium px-5 py-2 rounded-full shadow-sm whitespace-nowrap">
                            {cat.name}
                          </span>
                        </div>

                        <div className="absolute bottom-4 inset-x-4 text-white space-y-1">
                          <p className="text-[11px] uppercase tracking-[0.1em] text-white/85">
                            {catMeta.measurementBadge}
                          </p>
                          {cat.is_coming_soon ? (
                            <span className="inline-block bg-[#C4A58B] text-white text-[11px] font-medium px-3 py-1 rounded-[2px]">
                              Coming Soon
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium">
                              <span>{catMeta.categoryCardCta}</span>
                              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                            </span>
                          )}
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </section>
        )}

        {/* Matching Design Codes when searching / filtering */}
        {hasActiveFilter && designResults.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-[22px] font-bold text-[#1F1B18]">
                Matching Fabric Designs ({searching ? '…' : designResults.length})
              </h2>
            </div>

            {searching ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="animate-pulse space-y-2">
                    <div className="aspect-square bg-[#EFECE8]" />
                    <div className="h-4 w-2/3 bg-[#EFECE8]" />
                  </div>
                ))}
              </div>
            ) : (
              <motion.div
                variants={staggerContainerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4"
              >
                {designResults.map(({ design, color, catalog, category }) => {
                  const colorSlug = slugifyValue(color.name);
                  const fav = isFavorite(design.id);
                  return (
                    <motion.div
                      key={design.id}
                      variants={staggerItemVariants}
                      className="border border-[#E8E0D7] bg-white group flex flex-col"
                    >
                      <Link
                        to={`/catalogs/${category.slug}/${catalog.slug}?color=${encodeURIComponent(
                          colorSlug
                        )}`}
                        className="aspect-square bg-[#F4F1EC] overflow-hidden block"
                      >
                        <img
                          src={design.thumbnail_url}
                          alt={`${catalog.name} ${color.name} ${design.design_code}`}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </Link>
                      <div className="p-3 flex items-start justify-between gap-2">
                        <Link
                          to={`/catalogs/${category.slug}/${catalog.slug}?color=${encodeURIComponent(
                            colorSlug
                          )}`}
                          className="min-w-0"
                        >
                          <p className="text-[13px] font-bold text-[#1F1B18] tabular-nums truncate">
                            {design.design_code}
                          </p>
                          <p className="text-[11.5px] text-[#7A7168] truncate">
                            {catalog.name} · {color.name}
                          </p>
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            toggleFavorite({
                              designId: design.id,
                              designCode: design.design_code,
                              designNumber: design.design_number,
                              thumbnailUrl: design.thumbnail_url,
                              imageUrl: design.image_url,
                              colorName: color.name,
                              colorSlug,
                              catalogName: catalog.name,
                              catalogSlug: catalog.slug,
                              categoryName: category.name,
                              categorySlug: category.slug,
                            })
                          }
                          aria-label={`Favorite ${design.design_code}`}
                          className="p-1 text-[#6D645C] hover:text-[#C4A58B] cursor-pointer shrink-0"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              fav ? 'fill-[#C4A58B] text-[#C4A58B]' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </section>
        )}

        {/* Catalogs & Pieces Grid */}
        <section>
          <h2 className="text-[24px] font-bold text-[#1F1B18] tracking-tight mb-7">
            {hasActiveFilter
              ? `Matching Items (${catalogs.length})`
              : 'All Fabric Catalogs, Textiles & Furniture'}
          </h2>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {[1, 2, 3].map((n) => (
                <div key={n} className="animate-pulse space-y-3">
                  <div className="aspect-[4/3] bg-[#EFECE8]" />
                  <div className="h-5 w-1/2 bg-[#EFECE8]" />
                  <div className="h-4 w-3/4 bg-[#EFECE8]" />
                </div>
              ))}
            </div>
          ) : catalogs.length === 0 ? (
            <div className="p-10 border border-[#EAE3DB] bg-[#FAF8F5] text-center">
              <p className="text-[15px] text-[#4E463F]">
                No items found for your selected filters.
              </p>
            </div>
          ) : (
            <motion.div
              variants={staggerContainerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_CONFIG}
              className="grid grid-cols-1 md:grid-cols-3 gap-7"
            >
              {catalogs.map((catlog) => {
                const catSlug = catlog.category?.slug || 'furnishing-fabrics';
                const catMeta = getCategoryStructureMeta(catSlug);
                const count = colorCounts[catlog.id] || 0;
                const hasSwatches = catMeta.hasCatalogSwatches && count > 0;
                return (
                  <motion.div
                    key={catlog.id}
                    variants={staggerItemVariants}
                    whileHover={{ y: -3 }}
                    transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                  >
                    <Link
                      to={`/catalogs/${catSlug}/${catlog.slug}`}
                      className="group border border-[#EAE3DB] bg-white hover:border-[#C4A58B] transition-colors flex flex-col h-full"
                    >
                      <div className="aspect-[4/3] bg-[#F4F1EC] overflow-hidden">
                        <img
                          src={catlog.cover_image}
                          alt={catlog.name}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-6 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="text-[11.5px] uppercase tracking-[0.08em] text-[#7A5C42] font-semibold">
                            {catlog.category?.name} · {catlog.fabric_type}
                          </p>
                          <h3 className="text-[19px] font-bold text-[#1F1B18] mt-1 group-hover:text-[#7A5C42] transition-colors">
                            {catlog.name}
                          </h3>
                          <p className="text-[13.5px] leading-relaxed text-[#4E463F] mt-2 line-clamp-2">
                            {catlog.description}
                          </p>
                        </div>

                        <div className="mt-5 pt-4 border-t border-[#EFEAE4] flex items-center justify-between gap-3 text-[12.5px]">
                          <span className="text-[#6D645C] tabular-nums">
                            {hasSwatches
                              ? `${count} Colors · ${count * 3} Designs`
                              : catlog.width || catMeta.unitSummary}
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#7A5C42] group-hover:text-[#2B241F] whitespace-nowrap shrink-0">
                            <span>{hasSwatches ? 'Open Book' : catMeta.ctaLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </section>
      </div>
    </div>
  );
}
