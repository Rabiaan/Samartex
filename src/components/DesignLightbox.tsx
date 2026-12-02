import { useState, useEffect } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Heart,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DesignRecord } from '../types/catalog';
import {
  buildWhatsAppOrderUrl,
  buildWhatsAppSampleUrl,
} from '../lib/whatsapp';
import { safeImageUrl } from '../lib/urlSafety';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface DesignLightboxProps {
  designs: DesignRecord[];
  activeIndex: number | null;
  categoryName: string;
  catalogName: string;
  colorName: string;
  isFavorite: (designId: string) => boolean;
  onToggleFavorite: (design: DesignRecord) => void;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
}

export function DesignLightbox({
  designs,
  activeIndex,
  categoryName,
  catalogName,
  colorName,
  isFavorite,
  onToggleFavorite,
  onChangeIndex,
  onClose,
}: DesignLightboxProps) {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % designs.length);
      }
      if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + designs.length) % designs.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, designs.length, onChangeIndex, onClose]);

  const design =
    activeIndex !== null && designs[activeIndex] ? designs[activeIndex] : null;
  const fav = design ? isFavorite(design.id) : false;

  const orderUrl = design
    ? buildWhatsAppOrderUrl({
        category: categoryName,
        catalog: catalogName,
        color: colorName,
        designCode: design.design_code,
      })
    : '#';

  const sampleUrl = design
    ? buildWhatsAppSampleUrl({
        category: categoryName,
        catalog: catalogName,
        color: colorName,
        designCode: design.design_code,
      })
    : '#';

  return (
    <AnimatePresence>
      {design && activeIndex !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`${catalogName} ${colorName} ${design.design_code}`}
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            className="absolute top-4 right-4 z-20 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Prev / Next Navigation */}
          {designs.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeIndex((activeIndex - 1 + designs.length) % designs.length);
                }}
                aria-label="Previous design"
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 p-3 bg-white/10 hover:bg-white/25 text-white rounded-full transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeIndex((activeIndex + 1) % designs.length);
                }}
                aria-label="Next design"
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 p-3 bg-white/10 hover:bg-white/25 text-white rounded-full transition-colors cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          {/* Main Lightbox Frame */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 overflow-hidden shadow-2xl max-h-[92vh]"
          >
            {/* Full Image Canvas with Zoom */}
            <div className="lg:col-span-8 bg-[#F4F1EC] relative overflow-auto flex items-center justify-center min-h-[320px] sm:min-h-[460px] max-h-[65vh] lg:max-h-[85vh]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={design.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  src={safeImageUrl(design.image_url)}
                  alt={`${catalogName} ${colorName} ${design.design_code}`}
                  onClick={() => setZoomed((z) => !z)}
                  className={`transition-transform duration-300 select-none cursor-zoom-in ${
                    zoomed
                      ? 'scale-[1.75] cursor-zoom-out'
                      : 'w-full h-full object-contain'
                  }`}
                />
              </AnimatePresence>

              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="absolute bottom-4 right-4 bg-white/95 hover:bg-white text-[#2B241F] text-[12px] font-medium px-3.5 py-2 rounded-full shadow-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                {zoomed ? (
                  <>
                    <ZoomOut className="w-3.5 h-3.5" />
                    <span>Reset Zoom</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Zoom Texture</span>
                  </>
                )}
              </button>
            </div>

            {/* Details & WhatsApp Actions */}
            <div className="lg:col-span-4 p-6 sm:p-8 flex flex-col justify-between bg-white">
              <div>
                <p className="text-[12px] uppercase tracking-wider text-[#8E8882]">
                  {categoryName} · {catalogName}
                </p>
                <h3 className="text-[22px] font-bold text-[#1F1B18] mt-1">
                  {colorName}
                </h3>

                <div className="mt-4 py-3 px-4 bg-[#FAF8F5] border border-[#EAE2D8]">
                  <p className="text-[11.5px] uppercase tracking-wider text-[#7A7168]">
                    Design Code
                  </p>
                  <p className="text-[18px] font-bold text-[#1F1B18] tracking-wide mt-0.5 tabular-nums">
                    {design.design_code}
                  </p>
                  <p className="text-[12.5px] text-[#6D645C] mt-1">
                    Design {design.design_number} of {designs.length}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(design)}
                  className={`mt-5 w-full inline-flex items-center justify-center gap-2 border px-4 py-2.5 text-[13.5px] font-medium rounded-[2px] transition-colors cursor-pointer ${
                    fav
                      ? 'border-[#C4A58B] bg-[#FAF6F1] text-[#8E6A4C]'
                      : 'border-[#DDD5CC] text-[#2B241F] hover:border-[#C4A58B]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${fav ? 'fill-[#C4A58B] text-[#C4A58B]' : ''}`} />
                  <span>{fav ? 'Saved to Favorites' : 'Save to Favorites'}</span>
                </button>
              </div>

              <div className="mt-8 space-y-3">
                <a
                  href={orderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EB958] text-white text-[14px] font-medium py-3.5 px-5 rounded-[2px] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Order on WhatsApp</span>
                </a>

                <a
                  href={sampleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[14px] font-medium py-3.5 px-5 rounded-[2px] transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Request Sample</span>
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
