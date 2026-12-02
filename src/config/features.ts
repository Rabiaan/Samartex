export const FEATURES = {
  checkout: false,
  wishlist: true,
  cart: true,
  browse: true,
} as const;

export type FeatureKey = keyof typeof FEATURES;