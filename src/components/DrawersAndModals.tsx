import { useState, useEffect } from 'react';
import { X, Plus, Minus, Trash2, Heart, CheckCircle2, Star, ArrowRight, Info } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Product,
  ProductVariant,
  formatRs,
  getProductMeasurementUnit,
} from '../data/catalog';
import { EDITORIAL_EASE } from './MotionPrimitives';
import { FEATURES } from '../config/features';

export interface CartMeasurement {
  lengthMeters: number;
  widthLabel: string;
}

export interface CartItem {
  key: string;
  product: Product;
  variant?: ProductVariant;
  measurement?: CartMeasurement;
  quantity: number;
  unitPrice: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onClearCart,
}: CartDrawerProps) {
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'form' | 'confirmed'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [orderNumber, setOrderNumber] = useState('');

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.floor(1000 + Math.random() * 9000);
    setOrderNumber(`ST-${num}`);
    setCheckoutStep('confirmed');
    onClearCart();
  };

  const handleClose = () => {
    setCheckoutStep('cart');
    onClose();
  };

  const checkoutEnabled = FEATURES.checkout;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={handleClose}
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
              <h3 className="text-[18px] font-bold text-[#1F1B18]">
                {checkoutStep === 'confirmed' ? 'Order Confirmed' : 'Shopping Cart'}
              </h3>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close cart"
                className="p-1.5 text-[#6D645C] hover:text-[#1F1B18] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {checkoutStep === 'confirmed' ? (
                <div className="text-center py-10 space-y-4">
                  <CheckCircle2 className="w-12 h-12 text-[#8F7054] mx-auto" />
                  <h4 className="text-[20px] font-semibold text-[#1F1B18]">
                    Order #{orderNumber} Confirmed
                  </h4>
                  <p className="text-[14px] text-[#4E463F] leading-relaxed">
                    Thank you, {customerName}. Our Karachi workshop team will reach out at{' '}
                    <span className="font-medium text-[#1F1B18]">{phone}</span> to confirm
                    delivery scheduling.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="group mt-4 inline-flex items-center gap-2 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium px-8 py-3 rounded-[2px] cursor-pointer"
                  >
                    <span>Continue Shopping</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <p className="text-[15px] font-medium text-[#2B241F]">Your cart is empty</p>
                  <p className="text-[13.5px] text-[#7A7168]">
                    Browse our Featured Items to add cushions, sofas, and handcrafted seating.
                  </p>
                </div>
              ) : checkoutStep === 'form' ? (
                checkoutEnabled ? (
                  <form onSubmit={handleCheckoutSubmit} className="space-y-4">
                    <p className="text-[13.5px] text-[#4E463F]">
                      Cash on Delivery (COD) & Direct Dispatch — Total:{' '}
                      <span className="font-semibold text-[#1F1B18] tabular-nums">
                        {formatRs(subtotal)}
                      </span>
                    </p>

                    <div>
                      <label className="block text-[12.5px] font-medium text-[#2B241F] mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Enter your name"
                        className="w-full border border-[#DDD5CC] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#C4A58B]"
                      />
                    </div>

                    <div>
                      <label className="block text-[12.5px] font-medium text-[#2B241F] mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+92 3XX-XXXXXXX"
                        className="w-full border border-[#DDD5CC] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#C4A58B]"
                      />
                    </div>

                    <div>
                      <label className="block text-[12.5px] font-medium text-[#2B241F] mb-1">
                        Delivery Address
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Street, sector, city"
                        className="w-full border border-[#DDD5CC] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#C4A58B]"
                      />
                    </div>

                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setCheckoutStep('cart')}
                        className="flex-1 border border-[#DDD5CC] text-[#2B241F] text-[13.5px] font-medium py-3 rounded-[2px] cursor-pointer"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        className="flex-1 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium py-3 rounded-[2px] cursor-pointer"
                      >
                        Confirm Order
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="text-center py-8 space-y-3">
                    <Info className="w-10 h-10 text-[#C4A58B] mx-auto" />
                    <p className="text-[15px] font-medium text-[#2B241F]">Checkout Temporarily Disabled</p>
                    <p className="text-[13.5px] text-[#7A7168]">
                      You can continue browsing, adding to cart, and saving items to your wishlist.
                    </p>
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('cart')}
                      className="mt-4 inline-flex items-center gap-2 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium px-6 py-2.5 rounded-[2px] cursor-pointer"
                    >
                      <span>Back to Cart</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </button>
                  </div>
                )
              ) : (
                <div className="space-y-5">
                  {items.map((item) => {
                    const isLengthWidth = getProductMeasurementUnit(item.product) === 'length_width';
                    const stepAmount = isLengthWidth ? 0.5 : 1;
                    return (
                      <div
                        key={item.key}
                        className="flex gap-4 pb-5 border-b border-[#EFEAE4] items-start"
                      >
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-20 h-20 object-cover bg-[#F4F1EC] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-[14.5px] font-semibold text-[#1F1B18]">
                            {item.product.name}
                          </h4>
                          {item.variant && (
                            <p className="text-[12px] text-[#7A7168] mt-0.5">
                              {item.variant.label}
                            </p>
                          )}
                          <p className="text-[12px] text-[#6D645C] mt-0.5">
                            {isLengthWidth
                              ? `Width / Size: ${item.measurement?.widthLabel || item.product.dimensions}`
                              : `Qty (${item.quantity === 1 ? '1 piece' : `${item.quantity} pieces`})`}
                          </p>
                          <p className="text-[13px] font-medium text-[#2B241F] mt-1 tabular-nums">
                            {formatRs(item.unitPrice * item.quantity)}
                            {isLengthWidth && (
                              <span className="text-[11.5px] font-normal text-[#7A7168] ml-1.5">
                                ({formatRs(item.unitPrice)} / unit)
                              </span>
                            )}
                          </p>

                          <div className="flex items-center justify-between mt-3">
                            <div className="inline-flex items-center border border-[#DDD5CC]">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.key, -stepAmount)}
                                aria-label={isLengthWidth ? 'Decrease length' : 'Decrease quantity'}
                                className="p-1.5 text-[#4E463F] hover:bg-[#F5F2EE] cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-3 text-[12.5px] tabular-nums">
                                {isLengthWidth ? `${item.quantity} m` : `${item.quantity} pc`}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.key, stepAmount)}
                                aria-label={isLengthWidth ? 'Increase length' : 'Increase quantity'}
                                className="p-1.5 text-[#4E463F] hover:bg-[#F5F2EE] cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => onRemove(item.key)}
                              aria-label="Remove item"
                              className="text-[#8E8882] hover:text-[#D94B38] p-1 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {checkoutStep === 'cart' && items.length > 0 && checkoutEnabled && (
              <div className="p-6 border-t border-[#EAE3DB] bg-[#FAF8F5] space-y-4">
                <div className="flex items-center justify-between text-[15px]">
                  <span className="text-[#4E463F]">Subtotal</span>
                  <span className="font-bold text-[#1F1B18] tabular-nums">
                    {formatRs(subtotal)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutStep('form')}
                  className="group w-full inline-flex items-center justify-center gap-2 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[14px] font-medium py-3.5 rounded-[2px] transition-colors cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            )}

            {checkoutStep === 'cart' && items.length > 0 && !checkoutEnabled && (
              <div className="p-6 border-t border-[#EAE3DB] bg-[#FAF8F5] space-y-3">
                <div className="flex items-center justify-between text-[15px]">
                  <span className="text-[#4E463F]">Subtotal</span>
                  <span className="font-bold text-[#1F1B18] tabular-nums">
                    {formatRs(subtotal)}
                  </span>
                </div>
                <p className="text-[13px] text-[#7A7168] text-center">
                  <Info className="w-4 h-4 inline-block mr-1.5 text-[#C4A58B]" />
                  Checkout is temporarily disabled. Your cart is saved — continue browsing or save items to wishlist.
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface WishlistDrawerProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onMoveToCart: (product: Product) => void;
}

export function WishlistDrawer({
  isOpen,
  products,
  onClose,
  onRemove,
  onMoveToCart,
}: WishlistDrawerProps) {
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
                <h3 className="text-[18px] font-bold text-[#1F1B18]">Your Wishlist</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close wishlist"
                className="p-1.5 text-[#6D645C] hover:text-[#1F1B18] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {products.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <p className="text-[15px] font-medium text-[#2B241F]">
                    No saved items yet
                  </p>
                  <p className="text-[13.5px] text-[#7A7168]">
                    Click “Add to Wishlist” on any product to save it here.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="flex gap-4 pb-5 border-b border-[#EFEAE4] items-start"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-20 h-20 object-cover bg-[#F4F1EC] shrink-0"
                      />
                      <div className="flex-1">
                        <h4 className="text-[14.5px] font-semibold text-[#1F1B18]">
                          {product.name}
                        </h4>
                        <p className="text-[12px] text-[#8E8882]">{product.category}</p>
                        <p className="text-[13px] font-medium text-[#2B241F] mt-1 tabular-nums">
                          {product.priceRange
                            ? `${formatRs(product.priceRange.min)} – ${formatRs(product.priceRange.max)}`
                            : product.price
                            ? formatRs(product.price)
                            : ''}
                        </p>
                        <div className="flex items-center gap-3 mt-3">
                          <button
                            type="button"
                            onClick={() => onMoveToCart(product)}
                            className="bg-[#C4A58B] hover:bg-[#B29074] text-white text-[12px] font-medium px-4 py-1.5 rounded-[2px] cursor-pointer"
                          >
                            {product.actionType === 'options' ? 'Select options' : 'Add to cart'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemove(product.id)}
                            className="text-[12px] text-[#7A7168] hover:text-[#D94B38] cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (
    product: Product,
    variant?: ProductVariant,
    amount?: number,
    measurement?: CartMeasurement
  ) => void;
}

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    product?.variants?.[0]?.id ?? ''
  );
  const [orderAmount, setOrderAmount] = useState<number>(1);
  const [customWidth, setCustomWidth] = useState<string>(product?.dimensions ?? '');

  useEffect(() => {
    setSelectedVariantId(product?.variants?.[0]?.id ?? '');
    setOrderAmount(1);
    setCustomWidth(product?.dimensions ?? '');
  }, [product?.id, product?.dimensions]);

  const activeVariant = product
    ? product.variants?.find((v) => v.id === selectedVariantId) ?? product.variants?.[0]
    : undefined;

  const activePrice = product ? activeVariant?.price ?? product.price ?? 0 : 0;
  const isLengthWidth = product
    ? getProductMeasurementUnit(product) === 'length_width'
    : false;
  const computedTotal = Math.round(activePrice * orderAmount);

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white max-w-2xl w-full grid grid-cols-1 md:grid-cols-2 overflow-hidden shadow-2xl relative"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute top-3 right-3 z-10 p-1.5 bg-white/90 text-[#2B241F] hover:text-[#B89476] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="aspect-square bg-[#F4F1EC]">
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <p className="text-[12px] uppercase tracking-[0.1em] text-[#7A5C42] font-semibold">
                  {product.filterGroup} · {product.category}
                </p>
                <h3 className="text-[22px] font-bold text-[#1F1B18] mt-1">{product.name}</h3>

                {product.rating > 0 && (
                  <div className="mt-2 flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i <= product.rating
                            ? 'fill-[#E69340] text-[#E69340]'
                            : 'fill-transparent text-[#E69340]'
                        }`}
                      />
                    ))}
                  </div>
                )}

                <div className="mt-3 text-[18px] font-semibold text-[#1F1B18] tabular-nums">
                  {product.originalPrice && !activeVariant && (
                    <span className="line-through text-[#8E8882] font-normal mr-2 text-[15px]">
                      {formatRs(product.originalPrice)}
                    </span>
                  )}
                  <span>{formatRs(activePrice)}</span>
                  <span className="text-[12px] font-normal text-[#6D645C] ml-1.5">
                    {isLengthWidth ? '/ meter or unit' : '/ piece'}
                  </span>
                </div>

                <p className="mt-3.5 text-[13.5px] leading-relaxed text-[#4E463F]">
                  {product.description}
                </p>

                <div className="mt-4 space-y-1 text-[12.5px] text-[#6D645C]">
                  <p>
                    <span className="font-semibold text-[#2B241F]">Material:</span>{' '}
                    {product.material}
                  </p>
                  <p>
                    <span className="font-semibold text-[#2B241F]">
                      {isLengthWidth ? 'Standard Width / Size:' : 'Dimensions:'}
                    </span>{' '}
                    {product.dimensions}
                  </p>
                </div>

                {product.variants && product.variants.length > 0 && (
                  <div className="mt-4">
                    <p className="text-[12.5px] font-semibold text-[#1F1B18] mb-2">
                      Select Finish & Option
                    </p>
                    <div className="space-y-2">
                      {product.variants.map((v) => {
                        const isSelected = (activeVariant?.id ?? '') === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setSelectedVariantId(v.id)}
                            className={`w-full flex items-center justify-between px-3 py-2 text-left text-[13px] border transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-[#C4A58B] bg-[#FAF6F1] text-[#1F1B18] font-medium'
                                : 'border-[#E5DDD4] text-[#4E463F] hover:border-[#C4A58B]'
                            }`}
                          >
                            <span>{v.label}</span>
                            <span className="tabular-nums">{formatRs(v.price)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Category-Specific Measurement Unit Input */}
                <div className="mt-4 pt-4 border-t border-[#EFEAE4] space-y-3">
                  {isLengthWidth ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11.5px] uppercase tracking-wider font-semibold text-[#6D645C] mb-1">
                          Length (Meters)
                        </label>
                        <input
                          type="number"
                          min={0.5}
                          max={100}
                          step={0.5}
                          value={orderAmount}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setOrderAmount(Number.isFinite(val) && val >= 0.5 ? Math.min(100, val) : 1);
                          }}
                          className="w-full border border-[#DDD5CC] px-3 py-2 text-[13.5px] tabular-nums focus:outline-none focus:border-[#2B241F]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] uppercase tracking-wider font-semibold text-[#6D645C] mb-1">
                          Width / Cut Spec
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={customWidth}
                          onChange={(e) => setCustomWidth(e.target.value)}
                          className="w-full border border-[#DDD5CC] px-3 py-2 text-[13.5px] focus:outline-none focus:border-[#2B241F]"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[12.5px] font-semibold text-[#1F1B18]">
                        Quantity (Pieces)
                      </span>
                      <div className="inline-flex items-center border border-[#DDD5CC]">
                        <button
                          type="button"
                          onClick={() => setOrderAmount((q) => Math.max(1, q - 1))}
                          aria-label="Decrease quantity"
                          className="p-2 text-[#4E463F] hover:bg-[#F5F2EE] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-4 text-[13.5px] font-medium tabular-nums">
                          {orderAmount}
                        </span>
                        <button
                          type="button"
                          onClick={() => setOrderAmount((q) => Math.min(50, q + 1))}
                          aria-label="Increase quantity"
                          className="p-2 text-[#4E463F] hover:bg-[#F5F2EE] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onAddToCart(
                    product,
                    activeVariant,
                    orderAmount,
                    isLengthWidth
                      ? { lengthMeters: orderAmount, widthLabel: customWidth || product.dimensions }
                      : undefined
                  );
                  onClose();
                }}
                className="group mt-6 w-full inline-flex items-center justify-center gap-2 bg-[#2B241F] hover:bg-[#C4A58B] text-white hover:text-[#1F1B18] text-[13.5px] font-medium py-3 rounded-[2px] transition-colors cursor-pointer"
              >
                <span>Add to cart — {formatRs(computedTotal)}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface CustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CustomizerModal({ isOpen, onClose }: CustomizerModalProps) {
  const [piece, setPiece] = useState('Custom Sofa');
  const [fabric, setFabric] = useState('Ivory Boucle');
  const [room, setRoom] = useState('Living Room');
  const [contact, setContact] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const handleClose = () => {
    setSubmitted(false);
    setContact('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white max-w-lg w-full p-7 shadow-2xl relative"
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close customizer"
              className="absolute top-4 right-4 text-[#6D645C] hover:text-[#1F1B18] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {submitted ? (
              <div className="text-center py-6 space-y-4">
                <CheckCircle2 className="w-11 h-11 text-[#8F7054] mx-auto" />
                <h3 className="text-[20px] font-bold text-[#1F1B18]">
                  Bespoke Request Received
                </h3>
                <p className="text-[14px] text-[#4E463F] leading-relaxed">
                  Our design studio will prepare fabric swatches and dimensions for your{' '}
                  <span className="font-medium text-[#1F1B18]">
                    {piece} ({fabric})
                  </span>{' '}
                  and contact you at <span className="font-medium">{contact}</span>.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium px-8 py-3 rounded-[2px] cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="text-[20px] font-bold text-[#1F1B18]">
                  Customize Your Room with Samar Tex
                </h3>
                <p className="text-[13.5px] text-[#4E463F]">
                  Tailor furniture, curtains, and cushions to your space measurements and finish palette.
                </p>

                <div>
                  <label className="block text-[12.5px] font-semibold text-[#1F1B18] mb-1.5">
                    Piece to Customize
                  </label>
                  <select
                    value={piece}
                    onChange={(e) => setPiece(e.target.value)}
                    className="w-full border border-[#DDD5CC] px-3 py-2.5 text-[13.5px] bg-white"
                  >
                    <option>Custom Sofa</option>
                    <option>Tailored Curtains</option>
                    <option>Accent Cushions Set</option>
                    <option>Lounge Armchair</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12.5px] font-semibold text-[#1F1B18] mb-1.5">
                      Fabric & Texture
                    </label>
                    <select
                      value={fabric}
                      onChange={(e) => setFabric(e.target.value)}
                      className="w-full border border-[#DDD5CC] px-3 py-2.5 text-[13.5px] bg-white"
                    >
                      <option>Ivory Boucle</option>
                      <option>Oatmeal Linen</option>
                      <option>Warm Cotton Twill</option>
                      <option>Velvet Sand</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12.5px] font-semibold text-[#1F1B18] mb-1.5">
                      Room Space
                    </label>
                    <select
                      value={room}
                      onChange={(e) => setRoom(e.target.value)}
                      className="w-full border border-[#DDD5CC] px-3 py-2.5 text-[13.5px] bg-white"
                    >
                      <option>Living Room</option>
                      <option>Drawing Room</option>
                      <option>Master Bedroom</option>
                      <option>Executive Office</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[12.5px] font-semibold text-[#1F1B18] mb-1.5">
                    Your Phone or Email
                  </label>
                  <input
                    type="text"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="+92 3XX-XXXXXXX or email@example.com"
                    className="w-full border border-[#DDD5CC] px-3.5 py-2.5 text-[13.5px]"
                  />
                </div>

                <button
                  type="submit"
                  className="group w-full inline-flex items-center justify-center gap-2 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium py-3 rounded-[2px] cursor-pointer"
                >
                  <span>Request Custom Consultation</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface InfoModalProps {
  type: 'story' | 'contact' | 'privacy' | 'terms' | null;
  onClose: () => void;
}

export function InfoModal({ type, onClose }: InfoModalProps) {
  const contentMap = {
    story: {
      title: 'Our Story — Samar Tex Since 2005',
      body: 'Founded in Karachi in 2005, Samar Tex brings together heritage textile weaving and modern architectural furniture design. From our workshop at Mehran Town Korangi, our artisans craft bespoke sofas, tailored curtains, upholstered seating, and natural home textiles built for enduring comfort.',
    },
    contact: {
      title: 'Contact Samar Tex',
      body: 'Visit or reach our Karachi showroom and manufacturing workshop:\n\nEmail: connect.samartex@gmail.com\nAddress: Plot No 188-B, Sec 6G Mehran Town Korangi, Karachi\nPhone: +92 321-8748873, +92 307-2225315',
    },
    privacy: {
      title: 'Privacy Policy',
      body: 'Samar Tex respects your privacy. Customer contact details and delivery addresses shared during orders or bespoke room consultations are used exclusively to fulfill your orders, arrange swatches, and coordinate delivery.',
    },
    terms: {
      title: 'Terms of Service',
      body: 'All handcrafted and customized Samar Tex pieces are inspected prior to dispatch. Standard collection items are eligible for exchange within 7 days in unused condition; custom-tailored upholstery and curtains are crafted to your exact specification.',
    },
  };

  const info = type ? contentMap[type] : null;

  return (
    <AnimatePresence>
      {info && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white max-w-md w-full p-7 shadow-2xl relative"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="absolute top-4 right-4 text-[#6D645C] hover:text-[#1F1B18] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-[20px] font-bold text-[#1F1B18] mb-4 pr-6">{info.title}</h3>
            <p className="text-[14px] leading-[1.7] text-[#4E463F] whitespace-pre-line">
              {info.body}
            </p>

            <button
              type="button"
              onClick={onClose}
              className="mt-6 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium px-7 py-2.5 rounded-[2px] cursor-pointer"
            >
              Close
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
