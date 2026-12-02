import { useState, useEffect } from 'react';
import { X, ZoomIn, Heart, MessageCircle, Maximize2, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ColorRecord, DesignRecord } from '../types/catalog';
import { buildWhatsAppOrderUrl, buildWhatsAppSampleUrl } from '../lib/whatsapp';
import { safeImageUrl } from '../lib/urlSafety';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface ColorDesignsModalProps {
  color: (ColorRecord & { designs: DesignRecord[] }) | null;
  categoryName: string;
  catalogName: string;
  fabricWidth?: string;
  isFavorite: (designId: string) => boolean;
  onToggleFavorite: (design: DesignRecord) => void;
  onOpenLightbox: (designIndex: number) => void;
  onClose: () => void;
}

export function ColorDesignsModal({
  color,
  categoryName,
  catalogName,
  fabricWidth = '54 inches (137 cm)',
  isFavorite,
  onToggleFavorite,
  onOpenLightbox,
  onClose,
}: ColorDesignsModalProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [lengthMeters, setLengthMeters] = useState('4');

  useEffect(() => {
    setSelectedIdx(0);
    setZoomed(false);
    setLengthMeters('4');
  }, [color?.id]);

  const designs = color?.designs ?? [];
  const activeDesign = designs[selectedIdx] ?? designs[0];

  return (
    <AnimatePresence>
      {color && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`${catalogName} ${color.name} designs`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white max-w-5xl w-full shadow-2xl overflow-hidden my-auto"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAE3DB] bg-[#FAF8F5]">
              <div className="flex items-center gap-3">
                {color.hex && (
                  <span
                    className="w-6 h-6 rounded-full border border-black/10 shrink-0"
                    style={{ backgroundColor: color.hex }}
                  />
                )}
                <div>
                  <p className="text-[11.5px] uppercase tracking-wider text-[#8E8882]">
                    {categoryName} · {catalogName} · {color.color_family}
                  </p>
                  <h3 className="text-[19px] font-bold text-[#1F1B18]">
                    {color.name} — 3 Design Variations
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close color panel"
                className="p-2 text-[#6D645C] hover:text-[#1F1B18] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Large Zoomable Selected Preview */}
              {activeDesign && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-[#F9F7F4] p-4 sm:p-5 border border-[#ECE6DF]">
                  <div className="lg:col-span-7 relative overflow-hidden aspect-[16/10] bg-[#EAE4DC] flex items-center justify-center">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={activeDesign.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        src={safeImageUrl(activeDesign.image_url)}
                        alt={`${catalogName} ${color.name} ${activeDesign.design_code}`}
                        loading="lazy"
                        onClick={() => setZoomed((z) => !z)}
                        className={`w-full h-full object-cover transition-transform duration-300 cursor-zoom-in ${
                          zoomed ? 'scale-150 cursor-zoom-out' : ''
                        }`}
                      />
                    </AnimatePresence>
                    <div className="absolute bottom-3 right-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setZoomed((z) => !z)}
                        className="bg-white/95 hover:bg-white text-[#2B241F] text-[12px] font-medium px-3 py-1.5 rounded-full shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                        <span>{zoomed ? 'Reset' : 'Zoom'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenLightbox(selectedIdx)}
                        className="bg-[#2B241F]/90 hover:bg-[#2B241F] text-white text-[12px] font-medium px-3 py-1.5 rounded-full shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Lightbox</span>
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-4">
                    <div>
                      <span className="text-[12px] uppercase tracking-wider text-[#8E8882]">
                        Active Design
                      </span>
                      <h4 className="text-[22px] font-bold text-[#1F1B18] tabular-nums mt-0.5">
                        {activeDesign.design_code}
                      </h4>
                      <p className="text-[13.5px] text-[#4E463F] mt-1">
                        {catalogName} · {color.name} (Pattern {activeDesign.design_number} of 3)
                      </p>
                    </div>

                    {/* Length & Width Measurement Inputs */}
                    <div className="grid grid-cols-2 gap-3 bg-white p-3.5 border border-[#E5DDD4]">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider font-semibold text-[#7A7168]">
                          Standard Width
                        </p>
                        <p className="text-[13px] font-medium text-[#1F1B18] mt-1 tabular-nums">
                          {fabricWidth}
                        </p>
                      </div>
                      <div>
                        <label
                          htmlFor="modal-fabric-length"
                          className="block text-[11px] uppercase tracking-wider font-semibold text-[#7A7168]"
                        >
                          Length (Meters)
                        </label>
                        <input
                          id="modal-fabric-length"
                          type="number"
                          min={1}
                          max={500}
                          step={0.5}
                          value={lengthMeters}
                          onChange={(e) => setLengthMeters(e.target.value)}
                          className="mt-1 w-full border border-[#DDD5CC] px-2.5 py-1 text-[13px] tabular-nums focus:outline-none focus:border-[#2B241F]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <a
                        href={buildWhatsAppOrderUrl({
                          category: categoryName,
                          catalog: catalogName,
                          color: color.name,
                          designCode: activeDesign.design_code,
                          width: fabricWidth,
                          length: lengthMeters ? `${lengthMeters} meters` : undefined,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EB958] text-white text-[13px] font-medium px-4 py-2.5 rounded-[2px] transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Order on WhatsApp</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </a>

                      <a
                        href={buildWhatsAppSampleUrl({
                          category: categoryName,
                          catalog: catalogName,
                          color: color.name,
                          designCode: activeDesign.design_code,
                          width: fabricWidth,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13px] font-medium px-4 py-2.5 rounded-[2px] transition-colors"
                      >
                        <span>Request Sample</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(activeDesign)}
                      className="inline-flex items-center gap-2 text-[13px] text-[#3B332C] hover:text-[#B89476] cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isFavorite(activeDesign.id)
                            ? 'fill-[#C4A58B] text-[#C4A58B]'
                            : ''
                        }`}
                      />
                      <span>
                        {isFavorite(activeDesign.id)
                          ? 'Saved to Favorites'
                          : 'Add to Favorites'}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* 3 Designs Side by Side */}
              <div>
                <p className="text-[13px] font-semibold text-[#1F1B18] mb-3">
                  All 3 Designs in {color.name} (Click a design to preview or open lightbox)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {designs.map((des, idx) => {
                    const isSelected = idx === selectedIdx;
                    const fav = isFavorite(des.id);
                    return (
                      <div
                        key={des.id}
                        className={`border transition-all bg-white ${
                          isSelected
                            ? 'border-[#C4A58B] ring-1 ring-[#C4A58B]'
                            : 'border-[#E6DED5] hover:border-[#C4A58B]'
                        }`}
                      >
                        <div
                          onClick={() => {
                            setSelectedIdx(idx);
                            onOpenLightbox(idx);
                          }}
                          className="aspect-square bg-[#F4F1EC] overflow-hidden relative cursor-pointer group"
                        >
                          <img
                            src={safeImageUrl(des.thumbnail_url)}
                            alt={`${catalogName} ${color.name} ${des.design_code}`}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <span className="absolute bottom-2 right-2 bg-white/90 text-[#2B241F] text-[11px] font-medium px-2.5 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                            Open Lightbox
                          </span>
                        </div>

                        <div className="p-3 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedIdx(idx)}
                            className="text-left cursor-pointer"
                          >
                            <p className="text-[13.5px] font-bold text-[#1F1B18] tabular-nums">
                              {des.design_code}
                            </p>
                            <p className="text-[11.5px] text-[#7A7168]">
                              Design {des.design_number}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleFavorite(des)}
                            aria-label={`Favorite ${des.design_code}`}
                            className="p-1.5 text-[#6D645C] hover:text-[#C4A58B] cursor-pointer"
                          >
                            <Heart
                              className={`w-4 h-4 ${
                                fav ? 'fill-[#C4A58B] text-[#C4A58B]' : ''
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
