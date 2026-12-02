import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PREMIER_CATEGORIES,
  TESTIMONIALS,
  Product,
  ProductVariant,
} from '../data/catalog';
import { HeroSection } from '../components/HeroSection';
import { AboutSection } from '../components/AboutSection';
import { FeaturedSection } from '../components/FeaturedSection';
import { PromoBanner } from '../components/PromoBanner';
import { CategoriesSection } from '../components/CategoriesSection';
import { CustomizeBanner } from '../components/CustomizeBanner';
import { CustomizeSplitSection } from '../components/CustomizeSplitSection';
import { TestimonialsSection } from '../components/TestimonialsSection';
import { PageMeta } from '../components/PageMeta';
import {
  CartMeasurement,
  ProductModal,
  CustomizerModal,
} from '../components/DrawersAndModals';

interface HomePageProps {
  featuredProducts: Product[];
  onAddToCart: (
    product: Product,
    variant?: ProductVariant,
    amount?: number,
    measurement?: CartMeasurement
  ) => void;
  onOpenStory: () => void;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
}

export function HomePage({
  featuredProducts,
  onAddToCart,
  onOpenStory,
  wishlistIds,
  onToggleWishlist,
}: HomePageProps) {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <PageMeta
        title="Samar Tex — Premium Collection Comfort"
        description="Premium Collection Comfort — Furnishing fabrics, home textiles, furniture, and bespoke interior catalogs by Samar Tex."
      />

      <HeroSection onExplore={() => navigate('/catalogs')} />

      <AboutSection onKnowMore={onOpenStory} />

      <FeaturedSection
        products={featuredProducts}
        activeCategory={null}
        wishlistIds={wishlistIds}
        onClearCategory={() => {}}
        onAddToCart={(product) => onAddToCart(product)}
        onSelectOptions={(product) => setSelectedProduct(product)}
        onQuickView={(product) => setSelectedProduct(product)}
        onToggleWishlist={onToggleWishlist}
      />

      <PromoBanner onExploreSale={() => navigate('/catalogs')} />

      <CategoriesSection categories={PREMIER_CATEGORIES} />

      <CustomizeBanner />

      <CustomizeSplitSection onOpenCustomizer={() => setCustomizerOpen(true)} />

      <TestimonialsSection testimonials={TESTIMONIALS} />

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={onAddToCart}
      />

      <CustomizerModal
        isOpen={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
      />
    </>
  );
}
