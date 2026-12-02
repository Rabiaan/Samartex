import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ShoppingCart, Heart, User, X, Search, MessageCircle, Phone } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EDITORIAL_EASE } from './MotionPrimitives';
import { useAuth } from '../lib/auth';
import { fetchCategories } from '../lib/catalogApi';
import { buildWhatsAppGeneralUrl } from '../lib/whatsapp';
import type { CategoryRecord } from '../types/catalog';

interface HeaderProps {
  cartCount: number;
  favoritesCount: number;
  onOpenCart: () => void;
  onOpenFavorites: () => void;
}

const MOBILE_BREAKPOINT = 768;

const MOBILE_NAV_ITEMS = [
  { label: 'Home', to: '/', hasSubmenu: false as const },
  { label: 'About Us', to: '/about', hasSubmenu: false as const },
  { label: 'Shop', to: '/catalogs', hasSubmenu: true as const },
  { label: 'Contact Us', to: '/contact', hasSubmenu: false as const },
] as const;

export function Header({
  cartCount,
  favoritesCount,
  onOpenCart,
  onOpenFavorites,
}: HeaderProps) {
  const [shopOpen, setShopOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileShopOpen, setMobileShopOpen] = useState(false);
  const [mobileCategories, setMobileCategories] = useState<CategoryRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [siteSettings, setSiteSettings] = useState<Record<string, string>>({});
  const dropdownRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isCatalogActive = location.pathname.startsWith('/catalogs');
  const prefersReducedMotion = typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const openShop = useCallback(() => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setShopOpen(true);
  }, []);

  const closeShop = useCallback(() => {
    hoverTimeoutRef.current = setTimeout(() => {
      setShopOpen(false);
      hoverTimeoutRef.current = null;
    }, 150);
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShopOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setShopOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (mobileMenuOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement;
      menuButtonRef.current?.focus();

      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          closeMobileMenu();
        } else if (e.key === 'Tab' && drawerRef.current) {
          const focusableElements = drawerRef.current.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          );
          const firstElement = focusableElements[0];
          const lastElement = focusableElements[focusableElements.length - 1];

          if (e.shiftKey && document.activeElement === firstElement) {
            e.preventDefault();
            lastElement?.focus();
          } else if (!e.shiftKey && document.activeElement === lastElement) {
            e.preventDefault();
            firstElement?.focus();
          }
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        document.body.style.overflow = '';
        document.body.style.touchAction = '';
        previousActiveElement.current?.focus();
      };
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= MOBILE_BREAKPOINT) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    fetchCategories().then(setMobileCategories).catch(() => {});
  }, []);

  useEffect(() => {
    fetch('/api/site-settings')
      .then(r => r.json())
      .then(data => setSiteSettings(data.settings || {}))
      .catch(() => {});
  }, []);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
    setMobileShopOpen(false);
    setSearchQuery('');
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = searchQuery.trim();
    if (term) {
      navigate(`/catalogs?q=${encodeURIComponent(term)}`);
    }
    closeMobileMenu();
  };

  const whatsappUrl = buildWhatsAppGeneralUrl(
    'Hi Samar Tex, I\'d like to chat about your products.'
  );

  const phoneNumber = siteSettings.brand_phone || '+92 321-8748873, +92 307-2225315';
  const showroomHours = siteSettings.showroom_hours || 'Mon–Sat 10:00–19:00';

  return (
    <motion.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
      className="w-full bg-[#E4E1DC] relative z-40"
    >
      <div className="max-w-[1540px] mx-auto px-5 sm:px-10 lg:px-14 h-[78px] sm:h-[84px] lg:h-[88px] flex items-center justify-between gap-4 sm:gap-6">
        {/* Left: Brand Logo */}
        <Link
          to="/"
          aria-label="Samar Tex — Home"
          className="flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-[#C4A58B] rounded-sm"
        >
          <img
            src="/assets/images/logo-crest.webp"
            alt=""
            aria-hidden="true"
            className="md:hidden h-[36px] sm:h-[40px] w-auto object-contain"
          />
          <img
            src="/assets/images/logo.webp"
            alt="Samar Tex — Since 1981"
            className="hidden md:block h-[44px] lg:h-[52px] xl:h-[56px] w-auto object-contain"
          />
        </Link>

        {/* Center: Primary Navigation */}
        <nav className="hidden md:flex items-center gap-8 lg:gap-10 text-[13.5px] font-medium">
          <Link
            to="/"
            className={`whitespace-nowrap shrink-0 transition-colors ${
              location.pathname === '/'
                ? 'text-[#B89476]'
                : 'text-[#2B241F] hover:text-[#B89476]'
            }`}
          >
            Home
          </Link>

          <Link
            to="/about"
            className={`whitespace-nowrap shrink-0 transition-colors ${
              location.pathname === '/about'
                ? 'text-[#B89476]'
                : 'text-[#2B241F] hover:text-[#B89476]'
            }`}
          >
            About Us
          </Link>

          <div className="relative" ref={dropdownRef} onMouseEnter={openShop} onMouseLeave={closeShop}>
            <button
              type="button"
              onClick={() => setShopOpen((prev) => !prev)}
              onMouseEnter={openShop}
              aria-expanded={shopOpen}
              className={`flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isCatalogActive
                  ? 'text-[#B89476]'
                  : 'text-[#2B241F] hover:text-[#B89476]'
              }`}
            >
              <span>Shop</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  shopOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {shopOpen && (
                <motion.div
                  onMouseEnter={openShop}
                  onMouseLeave={closeShop}
                  initial={{ opacity: 0, y: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                  className="absolute left-0 top-full mt-3 w-56 bg-white border border-[#E6DED6] shadow-lg py-2 z-50 origin-top"
                >
                  <Link
                    to="/catalogs"
                    onClick={() => setShopOpen(false)}
                    className="block px-4 py-2 text-[13px] font-semibold text-[#2B241F] hover:bg-[#F5F2EE] hover:text-[#B89476] transition-colors"
                  >
                    All Catalogs
                  </Link>
                  <Link
                    to="/catalogs/furnishing-fabrics"
                    onClick={() => setShopOpen(false)}
                    className="block px-4 py-2 text-[13px] text-[#2B241F] hover:bg-[#F5F2EE] hover:text-[#B89476] transition-colors"
                  >
                    Furnishing Fabrics
                  </Link>
                  <Link
                    to="/catalogs/home-textile"
                    onClick={() => setShopOpen(false)}
                    className="block px-4 py-2 text-[13px] text-[#2B241F] hover:bg-[#F5F2EE] hover:text-[#B89476] transition-colors"
                  >
                    Home Textile
                  </Link>
                  <Link
                    to="/catalogs/furniture"
                    onClick={() => setShopOpen(false)}
                    className="block px-4 py-2 text-[13px] text-[#2B241F] hover:bg-[#F5F2EE] hover:text-[#B89476] transition-colors"
                  >
                    Furniture
                  </Link>
                  <Link
                    to="/catalogs/home-decor"
                    onClick={() => setShopOpen(false)}
                    className="flex items-center justify-between px-4 py-2 text-[13px] text-[#2B241F] hover:bg-[#F5F2EE] hover:text-[#B89476] transition-colors"
                  >
                    <span>Home Decor</span>
                    <span className="text-[10.5px] text-[#A7823B]">Soon</span>
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link
            to="/catalogs"
            className="text-[#2B241F] hover:text-[#B89476] whitespace-nowrap shrink-0 transition-colors"
          >
            Gallery
          </Link>

          <Link
            to="/contact"
            className={`whitespace-nowrap shrink-0 transition-colors ${
              location.pathname === '/contact'
                ? 'text-[#B89476]'
                : 'text-[#2B241F] hover:text-[#B89476]'
            }`}
          >
            Contact Us
          </Link>
        </nav>

        {/* Right: Cart, Favorites, Account & Animated Mobile Menu Toggle */}
        <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={onOpenCart}
            aria-label={`Shopping cart with ${cartCount} items`}
            className="relative p-2 text-[#6D5A47] hover:text-[#2B241F] transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-[22px] h-[22px] stroke-[1.75]" />
            <motion.span
              key={cartCount}
              initial={{ scale: 0.75 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24 }}
              className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D94B38] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums leading-none"
            >
              {cartCount}
            </motion.span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={onOpenFavorites}
            aria-label={`Favorites with ${favoritesCount} saved designs`}
            className="relative p-2 text-[#6D5A47] hover:text-[#2B241F] transition-colors cursor-pointer"
          >
            <Heart className="w-[22px] h-[22px] stroke-[1.75]" />
            <AnimatePresence>
              {favoritesCount > 0 && (
                <motion.span
                  key={favoritesCount}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                  className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#C4A58B] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums leading-none"
                >
                  {favoritesCount}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          <Link
            to="/account"
            aria-label={
              user ? `My Account — signed in as ${user.fullName}` : 'Account sign in or sign up'
            }
            title={user ? `Account (${user.fullName})` : 'Sign in / Create account'}
            className={`relative p-2 transition-colors ${
              location.pathname === '/account'
                ? 'text-[#2B241F]'
                : 'text-[#6D5A47] hover:text-[#2B241F]'
            }`}
          >
            <User className="w-[21px] h-[21px] stroke-[1.75]" />
            {user && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#2B241F] ring-2 ring-[#E4E1DC]"
              />
            )}
          </Link>

          <motion.button
            ref={menuButtonRef}
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            className="md:hidden relative w-10 h-10 flex items-center justify-center text-[#2B241F] rounded-[2px] hover:bg-[#D8D3CC]/50 transition-colors cursor-pointer"
          >
            <span className="sr-only">
              {mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            </span>
            <span className="w-5 h-4 relative flex flex-col justify-between items-center">
              <motion.span
                aria-hidden="true"
                animate={
                  mobileMenuOpen
                    ? { y: 7, rotate: 45 }
                    : { y: 0, rotate: 0 }
                }
                transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                className="w-5 h-[2px] bg-[#2B241F] rounded-full origin-center block"
              />
              <motion.span
                aria-hidden="true"
                animate={
                  mobileMenuOpen
                    ? { opacity: 0, scaleX: 0 }
                    : { opacity: 1, scaleX: 1 }
                }
                transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                className="w-5 h-[2px] bg-[#2B241F] rounded-full origin-center block"
              />
              <motion.span
                aria-hidden="true"
                animate={
                  mobileMenuOpen
                    ? { y: -7, rotate: -45 }
                    : { y: 0, rotate: 0 }
                }
                transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                className="w-5 h-[2px] bg-[#2B241F] rounded-full origin-center block"
              />
            </span>
          </motion.button>
        </div>
      </div>

      {/* Mobile Navigation Drawer - Full Height Panel */}
      <AnimatePresence initial={false}>
        {mobileMenuOpen && (
          <motion.nav
            ref={drawerRef}
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={prefersReducedMotion ? { opacity: 1, x: 0 } : { opacity: 0, x: '100%' }}
            animate={prefersReducedMotion ? { opacity: 1, x: 0 } : { opacity: 1, x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0, x: '100%' } : { opacity: 0, x: '100%' }}
            transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
            className="fixed inset-0 md:hidden z-50 flex flex-col bg-white shadow-xl"
          >
            {/* Top Bar - 72px */}
            <div className="flex items-center justify-between h-[72px] px-4 bg-[#E4E1DC] border-b border-[#E8D8C8] shrink-0">
              <Link
                to="/"
                aria-label="Samar Tex — Home"
                className="flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-[#C4A58B] rounded-sm"
                onClick={closeMobileMenu}
              >
                <img
                  src="/assets/images/logo-crest.webp"
                  alt=""
                  aria-hidden="true"
                  className="h-[36px] w-auto object-contain"
                />
              </Link>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { onOpenFavorites(); closeMobileMenu(); }}
                  aria-label={`Favorites with ${favoritesCount} saved designs`}
                  className="w-[44px] h-[44px] flex items-center justify-center text-[#2B241F] hover:text-[#B89476] rounded-[2px] hover:bg-[#E8D8C8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C4A58B]"
                >
                  <Heart className="w-[22px] h-[22px] stroke-[1.75]" />
                  {favoritesCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#C4A58B] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums leading-none">
                      {favoritesCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={closeMobileMenu}
                  aria-label="Close navigation menu"
                  className="w-[44px] h-[44px] flex items-center justify-center text-[#2B241F] hover:text-[#B89476] rounded-[2px] hover:bg-[#E8D8C8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C4A58B]"
                >
                  <X className="w-[22px] h-[22px] stroke-[1.75]" />
                </button>
              </div>
            </div>

            {/* Search Field - 48px */}
            <form onSubmit={handleSearchSubmit} className="px-4 py-3 bg-white border-b border-[#E8D8C8] shrink-0">
              <label htmlFor="mobile-search" className="sr-only">Search catalogs or design code</label>
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8E8882] pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="mobile-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search catalogs or design code"
                  className="w-full h-[48px] pl-10 pr-4 bg-[#FAF8F5] border border-[#E8D8C8] rounded-[2px] text-[15px] text-[#2B241F] placeholder-[#8E8882] focus:outline-none focus:border-[#C4A58B] focus:bg-white transition-colors"
                  autoComplete="off"
                  autoFocus
                />
              </div>
            </form>

            {/* Navigation List */}
            <nav aria-label="Mobile" className="flex-1 overflow-y-auto bg-white">
              <ul className="divide-y divide-[#E8D8C8]">
                {MOBILE_NAV_ITEMS.map((item, index) => {
                  const isActive = location.pathname === item.to || (item.hasSubmenu && isCatalogActive);
                  const isShop = item.hasSubmenu;

                  if (isShop) {
                    return (
                      <li key={item.label}>
                        <button
                          type="button"
                          onClick={() => setMobileShopOpen((prev) => !prev)}
                          aria-expanded={mobileShopOpen}
                          aria-controls="mobile-shop-submenu"
                          className={`w-full flex items-center justify-between px-4 py-4 text-left text-[24px] font-medium transition-colors ${
                            isActive ? 'text-[#7A5C42]' : 'text-[#2B241F] hover:text-[#7A5C42]'
                          }`}
                          style={{ fontFamily: 'Lora, serif', fontWeight: 500 }}
                        >
                          <span style={{ minHeight: '56px', display: 'flex', alignItems: 'center' }}>
                            {item.label}
                          </span>
                          <motion.span
                            animate={{ rotate: mobileShopOpen ? 180 : 0 }}
                            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                            className="inline-flex items-center justify-center"
                          >
                            <ChevronDown className="w-5 h-5 text-[#8E8882]" />
                          </motion.span>
                        </button>

                        <AnimatePresence initial={false}>
                          {mobileShopOpen && (
                            <motion.div
                              id="mobile-shop-submenu"
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                              className="overflow-hidden pl-4 pb-2 space-y-1 border-l border-[#C4A58B]/60 ml-1 bg-[#FAF8F5]"
                            >
                              {mobileCategories
                                .filter(c => c.is_active)
                                .map((cat) => (
                                  <Link
                                    key={cat.id}
                                    to={`/catalogs/${cat.slug}`}
                                    onClick={closeMobileMenu}
                                    className="block px-4 py-3 text-[16px] text-[#2B241F] hover:text-[#7A5C42] hover:bg-[#E8D8C8] rounded-[2px] transition-colors flex items-center justify-between"
                                  >
                                    <span>{cat.name}</span>
                                    {cat.is_coming_soon && (
                                      <span className="text-[10.5px] uppercase tracking-wider text-[#A7823B] bg-[#E8D8C8] px-2 py-0.5 rounded">
                                        COMING SOON
                                      </span>
                                    )}
                                  </Link>
                                ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </li>
                    );
                  }

                  return (
                    <li key={item.label}>
                      <Link
                        to={item.to}
                        onClick={closeMobileMenu}
                        aria-current={isActive ? 'page' : undefined}
                        className={`block px-4 py-4 text-[24px] font-medium transition-colors ${
                          isActive ? 'text-[#7A5C42]' : 'text-[#2B241F] hover:text-[#7A5C42]'
                        }`}
                        style={{ fontFamily: 'Lora, serif', fontWeight: 500, minHeight: '56px', display: 'flex', alignItems: 'center' }}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Bottom Block - WhatsApp & Contact Info */}
            <div className="px-4 pb-6 pt-4 border-t border-[#E8D8C8] bg-[#FAF8F5] shrink-0" style={{ marginTop: 'auto' }}>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-[52px] flex items-center justify-center gap-2 bg-[#2B241F] text-white text-[15px] font-medium rounded-[2px] hover:bg-[#1F1B18] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C4A58B] focus-visible:outline-offset-2"
              >
                <MessageCircle className="w-5 h-5" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>

              <div className="mt-4 text-center text-[13px] text-[#6D645C] leading-relaxed">
                <p className="flex items-center justify-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{phoneNumber}</span>
                </p>
                <p className="mt-1">{showroomHours}</p>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}