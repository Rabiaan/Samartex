import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import {
  FEATURED_PRODUCTS,
  Product,
  ProductVariant,
  getProductMeasurementUnit,
} from './data/catalog';
import { fetchFeaturedProducts } from './lib/catalogApi';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import {
  CartDrawer,
  CartItem,
  CartMeasurement,
  InfoModal,
} from './components/DrawersAndModals';
import { FavoritesDrawer } from './components/FavoritesDrawer';
import { useFavorites } from './lib/favorites';
import { HomePage } from './pages/HomePage';
import { CatalogsOverviewPage } from './pages/CatalogsOverviewPage';
import { CategoryPage } from './pages/CategoryPage';
import { CatalogDetailPage } from './pages/CatalogDetailPage';
import { HomeDecorComingSoonPage } from './pages/HomeDecorComingSoonPage';
import { AdminPage } from './pages/AdminPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AccountPage } from './pages/AccountPage';
import { AuthProvider } from './lib/auth';
import { ScrollToTopButton } from './components/ScrollToTopButton';
import { EDITORIAL_EASE } from './components/MotionPrimitives';

function ScrollToTopOnNavigate() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function AppShell() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>(FEATURED_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<'story' | 'contact' | 'privacy' | 'terms' | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const location = useLocation();
  const { favorites, removeFavorite } = useFavorites();

  useEffect(() => {
    let active = true;
    fetchFeaturedProducts()
      .then((products) => {
        if (active && products.length > 0) setFeaturedProducts(products);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleAddToCart = (
    product: Product,
    variant?: ProductVariant,
    amount = 1,
    measurement?: CartMeasurement
  ) => {
    const unitPrice = variant?.price ?? product.price ?? 0;
    const isLengthWidth = getProductMeasurementUnit(product) === 'length_width';
    const resolvedMeasurement: CartMeasurement | undefined = isLengthWidth
      ? measurement ?? { lengthMeters: amount, widthLabel: product.dimensions }
      : undefined;
    const key = variant
      ? `${product.id}-${variant.id}`
      : resolvedMeasurement
      ? `${product.id}-${resolvedMeasurement.widthLabel}`
      : product.id;

    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + amount } : item
        );
      }
      return [
        ...prev,
        {
          key,
          product,
          variant,
          measurement: resolvedMeasurement,
          quantity: amount,
          unitPrice,
        },
      ];
    });
    const unitTag = isLengthWidth ? ` (${amount} m)` : amount > 1 ? ` (×${amount})` : '';
    showToast(`${product.name}${variant ? ` — ${variant.label}` : ''}${unitTag} added to cart`);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const nextQty = Math.round((item.quantity + delta) * 10) / 10;
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const productName =
        featuredProducts.find((p) => p.id === productId)?.name ?? 'Item';
      showToast(
        exists
          ? `${productName} removed from wishlist`
          : `${productName} added to wishlist`
      );
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const cartCount = cart.length;

  return (
    <div className="min-h-screen bg-white text-[#2B241F] flex flex-col">
      <ScrollToTopOnNavigate />
      <Header
        cartCount={cartCount}
        favoritesCount={favorites.length}
        onOpenCart={() => setCartOpen(true)}
        onOpenFavorites={() => setFavoritesOpen(true)}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
          >
            <Routes location={location}>
              <Route
                path="/"
                element={
                  <HomePage
                    featuredProducts={featuredProducts}
                    onAddToCart={handleAddToCart}
                    onOpenStory={() => setInfoModal('story')}
                    wishlistIds={wishlistIds}
                    onToggleWishlist={handleToggleWishlist}
                  />
                }
              />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/catalogs" element={<CatalogsOverviewPage />} />
              <Route path="/catalogs/home-decor" element={<HomeDecorComingSoonPage />} />
              <Route path="/catalogs/:category" element={<CategoryPage />} />
              <Route path="/catalogs/:category/:catalog" element={<CatalogDetailPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onOpenInfoModal={(type) => setInfoModal(type)} />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage}
            role="status"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#2B241F] text-white text-[13px] px-5 py-2.5 shadow-lg rounded-[2px]"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCartItem}
        onClearCart={() => setCart([])}
      />

      <FavoritesDrawer
        isOpen={favoritesOpen}
        favorites={favorites}
        onClose={() => setFavoritesOpen(false)}
        onRemove={removeFavorite}
      />

      <InfoModal type={infoModal} onClose={() => setInfoModal(null)} />

      <ScrollToTopButton />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
