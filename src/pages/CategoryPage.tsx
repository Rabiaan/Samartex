import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { fetchCategoryCatalogs } from '../lib/catalogApi';
import { getCategoryStructureMeta } from '../lib/categoryMeta';
import { CategoryRecord, CatalogRecord } from '../types/catalog';
import { ShopDropdownHero } from '../components/ShopDropdownHero';
import { PageMeta } from '../components/PageMeta';
import { HomeDecorComingSoonPage } from './HomeDecorComingSoonPage';
import {
  EDITORIAL_EASE,
  staggerContainerVariants,
  staggerItemVariants,
} from '../components/MotionPrimitives';

export function CategoryPage() {
  const { category: categorySlug = '' } = useParams();
  const [category, setCategory] = useState<CategoryRecord | null>(null);
  const [catalogs, setCatalogs] = useState<
    (CatalogRecord & { category: CategoryRecord; colorCount: number })[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [query, setQuery] = useState('');
  const [selectedUseCase, setSelectedUseCase] = useState('');

  useEffect(() => {
    if (categorySlug === 'home-decor') return;
    let active = true;
    setLoading(true);
    setNotFound(false);
    setQuery('');
    setSelectedUseCase('');
    fetchCategoryCatalogs(categorySlug)
      .then((res) => {
        if (!active) return;
        setCategory(res.category);
        setCatalogs(res.catalogs);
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
  }, [categorySlug]);

  if (categorySlug === 'home-decor' || category?.is_coming_soon) {
    return <HomeDecorComingSoonPage category={category} />;
  }

  const meta = getCategoryStructureMeta(category?.slug || categorySlug);

  const allUseCases = Array.from(
    new Set(catalogs.flatMap((c) => c.use_cases || []))
  ).sort();

  const filtered = catalogs.filter((catlog) => {
    if (
      selectedUseCase &&
      !catlog.use_cases.some((u) => u.toLowerCase() === selectedUseCase.toLowerCase())
    ) {
      return false;
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        catlog.name.toLowerCase().includes(q) ||
        catlog.fabric_type.toLowerCase().includes(q) ||
        catlog.composition.toLowerCase().includes(q) ||
        catlog.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (notFound) {
    return (
      <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 py-20 text-center">
        <PageMeta
          title="Category Not Found — Samar Tex"
          description="Requested collection category was not found."
        />
        <h1 className="text-[26px] font-bold text-[#1F1B18]">Category Not Found</h1>
        <p className="mt-2 text-[14.5px] text-[#4E463F]">
          Browse our active fabric, home textile, and furniture collections.
        </p>
        <Link
          to="/catalogs"
          className="group inline-flex items-center gap-2 mt-6 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium px-7 py-3 rounded-[2px]"
        >
          <span>Back to Catalogs</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-[75vh]">
      <PageMeta
        title={
          category
            ? `${category.name} — ${meta.itemPlural} — Samar Tex`
            : 'Category — Samar Tex'
        }
        description={
          category?.description ||
          'Browse Samar Tex furnishing fabrics, home textiles, and handcrafted furniture.'
        }
      />

      <ShopDropdownHero
        title={category?.name || (loading ? 'Loading...' : 'Collection')}
        breadcrumbs={[
          { label: 'Catalogs', to: '/catalogs' },
          { label: category?.name || 'Loading...' },
        ]}
      >
        {!loading && (
          <div className="max-w-[780px] space-y-2 mb-6">
            <p className="text-[11.5px] uppercase tracking-[0.16em] font-semibold text-[#7A5C42]">
              {meta.itemPlural} · {meta.measurementBadge}
            </p>
            {category?.description && (
              <p className="text-[15px] leading-[1.68] text-[#4E463F]">
                {category.description}
              </p>
            )}
          </div>
        )}

        {/* Category Search + Filter */}
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between bg-white p-4 border border-[#DFD7CE]">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#8E8882] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={meta.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2 text-[13.5px] border border-[#DFD7CE] focus:outline-none focus:border-[#C4A58B]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedUseCase('')}
              className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-sm transition-colors cursor-pointer ${
                selectedUseCase === ''
                  ? 'bg-[#C4A58B] text-white'
                  : 'bg-[#F4F1EC] text-[#4E463F] hover:bg-[#EAE3DA]'
              }`}
            >
              {meta.allFilterLabel}
            </button>
            {allUseCases.map((uc) => (
              <button
                key={uc}
                type="button"
                onClick={() => setSelectedUseCase(uc)}
                className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-sm capitalize transition-colors cursor-pointer ${
                  selectedUseCase === uc
                    ? 'bg-[#C4A58B] text-white'
                    : 'bg-[#F4F1EC] text-[#4E463F] hover:bg-[#EAE3DA]'
                }`}
              >
                {uc}
              </button>
            ))}
          </div>
        </div>
      </ShopDropdownHero>

      <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 py-14">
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
        ) : filtered.length === 0 ? (
          <div className="p-10 border border-[#EAE3DB] bg-[#FAF8F5] text-center">
            <p className="text-[15px] text-[#4E463F]">
              No {meta.itemPlural.toLowerCase()} matched your search or filter.
            </p>
          </div>
        ) : (
          <motion.div
            variants={staggerContainerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-3 gap-7"
          >
            {filtered.map((catlog) => {
              const showSwatches = meta.hasCatalogSwatches && catlog.colorCount > 0;
              return (
                <motion.div
                  key={catlog.id}
                  variants={staggerItemVariants}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                >
                  <Link
                    to={`/catalogs/${categorySlug}/${catlog.slug}`}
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
                          {catlog.fabric_type}
                        </p>
                        <h2 className="text-[20px] font-bold text-[#1F1B18] mt-1 group-hover:text-[#7A5C42] transition-colors">
                          {catlog.name}
                        </h2>
                        <p className="text-[13.5px] leading-relaxed text-[#4E463F] mt-2">
                          {catlog.description}
                        </p>
                        <p className="text-[12px] text-[#6D645C] mt-3">
                          <span className="font-semibold text-[#2B241F]">
                            {meta.materialLabel}:
                          </span>{' '}
                          {catlog.composition}
                        </p>
                        <p className="text-[12px] text-[#7A7168] mt-1.5 capitalize">
                          {catlog.use_cases.join(' · ')}
                        </p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-[#EFEAE4] flex items-center justify-between gap-3 text-[12.5px]">
                        <span className="text-[#6D645C] tabular-nums">
                          {showSwatches
                            ? `${catlog.colorCount} Colors · ${catlog.colorCount * 3} Designs`
                            : `${catlog.width || meta.unitSummary}`}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#7A5C42] group-hover:text-[#2B241F] whitespace-nowrap shrink-0">
                          <span>{meta.ctaLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>
    </div>
  );
}
