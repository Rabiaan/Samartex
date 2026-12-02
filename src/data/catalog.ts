export interface ProductVariant {
  id: string;
  label: string;
  finish: string;
  price: number;
}

export type ProductMeasurementUnit = 'quantity' | 'length_width';

export interface Product {
  id: string;
  name: string;
  category: string;
  filterGroup: 'Furniture' | 'Home Decor' | 'Home Textile' | 'Furnishing Fabrics';
  image: string;
  rating: number;
  price?: number;
  originalPrice?: number;
  priceRange?: { min: number; max: number };
  onSale?: boolean;
  actionType: 'add' | 'options';
  measurementUnit?: ProductMeasurementUnit;
  description: string;
  dimensions: string;
  material: string;
  variants?: ProductVariant[];
}

export interface CategoryItem {
  id: string;
  name: 'Furniture' | 'Home Decor' | 'Home Textile' | 'Furnishing Fabrics';
  image: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  avatar: string;
}

export function getProductMeasurementUnit(product: Product): ProductMeasurementUnit {
  if (product.measurementUnit) return product.measurementUnit;
  if (
    product.filterGroup === 'Furnishing Fabrics' ||
    product.filterGroup === 'Home Textile'
  ) {
    return 'length_width';
  }
  return 'quantity';
}

export const FEATURED_PRODUCTS: Product[] = [
  {
    id: 'cushion-abstract',
    name: 'Cushion',
    category: 'Home Textile · Abstract',
    filterGroup: 'Home Textile',
    image: '/assets/images/product-cushion.webp',
    rating: 0,
    price: 450,
    actionType: 'add',
    measurementUnit: 'length_width',
    description:
      'Hand-finished woven linen and cotton throw cushion in warm sand and terracotta tones, tailored with concealed piping for everyday living room comfort.',
    dimensions: '45 cm Width × 45 cm Length',
    material: '100% Combed Cotton & Linen Slub',
  },
  {
    id: 'sofa-set-boucle',
    name: 'Sofa Set',
    category: 'Furniture',
    filterGroup: 'Furniture',
    image: '/assets/images/product-sofaset.webp',
    rating: 0,
    price: 14800,
    originalPrice: 15000,
    onSale: true,
    actionType: 'add',
    measurementUnit: 'quantity',
    description:
      'Sculpted organic lounge seating upholstered in textured ivory boucle over a kiln-dried solid hardwood frame for effortless modern interiors.',
    dimensions: '215 cm W × 94 cm D × 78 cm H',
    material: 'Heavyweight Ivory Boucle & Solid Oak',
  },
  {
    id: 'sofa-sectional',
    name: 'Sofa',
    category: 'Furniture',
    filterGroup: 'Furniture',
    image: '/assets/images/product-sofa.webp',
    rating: 0,
    price: 5000,
    actionType: 'add',
    measurementUnit: 'quantity',
    description:
      'Deep-seated contemporary modular sofa featuring plush high-resilience cushions and neutral oatmeal performance weave.',
    dimensions: '190 cm W × 90 cm D × 80 cm H',
    material: 'Oatmeal Performance Linen Blend',
  },
  {
    id: 'chair-wishbone',
    name: 'Chair',
    category: 'Furniture · Chairs Set',
    filterGroup: 'Furniture',
    image: '/assets/images/product-chair.webp',
    rating: 4,
    priceRange: { min: 2000, max: 2700 },
    onSale: true,
    actionType: 'options',
    measurementUnit: 'quantity',
    description:
      'Steam-bent solid ash dining and accent chair with hand-woven paper cord seat, crafted for both bedroom corners and formal drawing rooms.',
    dimensions: '55 cm W × 51 cm D × 76 cm H',
    material: 'Natural Solid Ash & Woven Cord',
    variants: [
      {
        id: 'chair-natural-ash',
        label: 'Natural Ash / Woven Cord',
        finish: 'Natural Matte',
        price: 2000,
      },
      {
        id: 'chair-warm-oak',
        label: 'Warm Oak / Linen Pad',
        finish: 'Warm Satin',
        price: 2350,
      },
      {
        id: 'chair-walnut-set',
        label: 'Smoked Walnut / Boucle Pad',
        finish: 'Smoked Finish',
        price: 2700,
      },
    ],
  },
];

export const PREMIER_CATEGORIES: CategoryItem[] = [
  {
    id: 'cat-furniture',
    name: 'Furniture',
    image: '/assets/images/cat-furniture.webp',
  },
  {
    id: 'cat-home-decor',
    name: 'Home Decor',
    image: '/assets/images/cat-decor.webp',
  },
  {
    id: 'cat-home-textile',
    name: 'Home Textile',
    image: '/assets/images/product-cushion.webp',
  },
  {
    id: 'cat-furnishing-fabrics',
    name: 'Furnishing Fabrics',
    image: '/assets/images/cat-furniture.webp',
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 't-1',
    quote:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Ut elit tellus, luctus nec ullamcorper mattis, pulvinar dapibus leo.',
    author: 'JOHN DOE',
    avatar: '/assets/images/testimonial-avatar.webp',
  },
  {
    id: 't-2',
    quote:
      'Samar Tex transformed our entire drawing room with bespoke upholstery and warm oak seating that feels timeless and remarkably comfortable.',
    author: 'AYESHA KHAN',
    avatar: '/assets/images/hero-arch.webp',
  },
  {
    id: 't-3',
    quote:
      'Exceptional tailoring on our custom curtains and boucle lounge chairs. Every stitch and finish reflects true craftsmanship.',
    author: 'TARIQ MAHMOOD',
    avatar: '/assets/images/product-sofa.webp',
  },
];

export function formatRs(amount: number): string {
  return `Rs ${amount.toLocaleString('en-US')}`;
}
