# Feature Flag: Checkout Disabled

## Current State
**Checkout is DISABLED** — Users can only:
- Browse products
- Add to cart
- Add to wishlist
- View cart/wishlist

## How to Re-enable Checkout

Edit `src/config/features.ts`:

```ts
export const FEATURES = {
  checkout: true,   // ← Change from false to true
  wishlist: true,
  cart: true,
  browse: true,
} as const;
```

## What This Disables
- "Proceed to Checkout" button in CartDrawer
- Checkout form (name, phone, address)
- Order confirmation flow
- Order number generation

## What Still Works
- Cart (add/remove/update quantity)
- Wishlist (add/remove/move to cart)
- Product browsing & filtering
- Product modal (add to cart from modal)
- Customizer modal (bespoke requests)
- All other site functionality

## Files Modified
- `src/config/features.ts` — Feature flag configuration
- `src/components/DrawersAndModals.tsx` — CartDrawer respects `FEATURES.checkout`

## To Revert
1. Set `checkout: true` in `src/config/features.ts`
2. Deploy/restart the dev server
3. Checkout flow will be fully functional again