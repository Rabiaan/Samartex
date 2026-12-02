import { Link } from 'react-router-dom';
import { X, Heart, MessageCircle, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FavoriteDesignItem } from '../types/catalog';
import { buildWhatsAppFavoritesUrl } from '../lib/whatsapp';
import { safeImageUrl } from '../lib/urlSafety';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface FavoritesDrawerProps {
  isOpen: boolean;
  favorites: FavoriteDesignItem[];
  onClose: () => void;
  onRemove: (designId: string) => void;
}

export function FavoritesDrawer({
  isOpen,
  favorites,
  onClose,
  onRemove,
}: FavoritesDrawerProps) {
  const whatsappHref =
    favorites.length > 0 ? buildWhatsAppFavoritesUrl(favorites) : '#';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#EAE3DB]">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-[#C4A58B] fill-[#C4A58B]" />
                <h3 className="text-[18px] font-bold text-[#1F1B18]">
                  Saved Fabric Favorites ({favorites.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close favorites"
                className="p-1.5 text-[#6D645C] hover:text-[#1F1B18] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {favorites.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <p className="text-[15px] font-medium text-[#2B241F]">
                    No favorite designs saved yet
                  </p>
                  <p className="text-[13.5px] text-[#7A7168] leading-relaxed">
                    Explore any catalog color and tap the heart on a design to save it for
                    a single WhatsApp inquiry.
                  </p>
                  <Link
                    to="/catalogs"
                    onClick={onClose}
                    className="inline-block mt-3 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13px] font-medium px-6 py-2.5 rounded-[2px] transition-colors"
                  >
                    Browse Catalogs
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {favorites.map((item) => (
                    <div
                      key={item.designId}
                      className="flex gap-4 pb-4 border-b border-[#EFEAE4] items-center"
                    >
                      <Link
                        to={`/catalogs/${item.categorySlug}/${item.catalogSlug}?color=${encodeURIComponent(
                          item.colorSlug
                        )}`}
                        onClick={onClose}
                        className="w-20 h-20 bg-[#F4F1EC] overflow-hidden shrink-0"
                      >
                        <img
                          src={safeImageUrl(item.thumbnailUrl)}
                          alt={`${item.catalogName} ${item.colorName} ${item.designCode}`}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </Link>

                      <div className="flex-1 min-w-0">
                        <p className="text-[11.5px] uppercase tracking-wider text-[#8E8882]">
                          {item.categoryName} · {item.catalogName}
                        </p>
                        <Link
                          to={`/catalogs/${item.categorySlug}/${item.catalogSlug}?color=${encodeURIComponent(
                            item.colorSlug
                          )}`}
                          onClick={onClose}
                          className="block text-[14.5px] font-semibold text-[#1F1B18] hover:text-[#B89476] truncate mt-0.5"
                        >
                          {item.colorName} — {item.designCode}
                        </Link>
                        <p className="text-[12px] text-[#6D645C] mt-0.5">
                          Design #{item.designNumber}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemove(item.designId)}
                        aria-label={`Remove ${item.designCode} from favorites`}
                        className="p-2 text-[#8E8882] hover:text-[#D94B38] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {favorites.length > 0 && (
              <div className="p-6 border-t border-[#EAE3DB] bg-[#FAF8F5] space-y-3">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EB958] text-white text-[14px] font-medium py-3.5 px-5 rounded-[2px] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send favorites on WhatsApp ({favorites.length})</span>
                </a>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
