export type ScreenId = 'listing' | 'bag' | 'coupons' | 'checkout' | 'success';

export type ProductCategory = 'Audio' | 'Lighting' | 'Desk' | 'Objects';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount-desc';

export type ArtworkShape =
  | 'turntable'
  | 'synthesizer'
  | 'speaker'
  | 'headphones'
  | 'cantilever-lamp'
  | 'monolith-lamp'
  | 'desk-clock'
  | 'mechanical-keypad'
  | 'machined-pen'
  | 'pour-kettle'
  | 'ceramic-vessel'
  | 'incense-tray'
  | 'carafe-set'
  | 'desk-mat';

export interface ProductVariant {
  id: string;
  label: string;
  swatchHex: string;
  accentHex: string;
  priceDelta?: number;
  skuSuffix: string;
}

export interface ProductReview {
  id: string;
  author: string;
  city: string;
  rating: number;
  variantLabel: string;
  date: string;
  title: string;
  body: string;
}

export interface Product {
  id: string;
  brand: string;
  name: string;
  subtitle: string;
  description: string;
  category: ProductCategory;
  price: number;
  mrp: number;
  artwork: ArtworkShape;
  editionTag?: string;
  specs: string;
  dimensions: string;
  weight: string;
  materials: string;
  origin: string;
  warranty: string;
  inBox: string[];
  rating: number;
  reviewCount: number;
  reviews: ProductReview[];
  variants: ProductVariant[];
}

export interface BagItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export type CouponType = 'flat' | 'percentage';

export interface Coupon {
  code: string;
  title: string;
  description: string;
  type: CouponType;
  value: number;
  maxDiscount?: number;
  minOrder: number;
  expiry: string;
  isExpired?: boolean;
  requiredCategory?: ProductCategory;
  terms: string[];
}

export interface BagLineResolved {
  product: Product;
  variant: ProductVariant;
  quantity: number;
  unitPrice: number;
  unitMrp: number;
  linePrice: number;
  lineMrp: number;
  lineDiscount: number;
}

export interface BagTotals {
  itemCount: number;
  totalMrp: number;
  productDiscount: number;
  subtotal: number;
  couponDiscount: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  amountForFreeDelivery: number;
  hasFreeDelivery: boolean;
  amountPayable: number;
  totalSavings: number;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export type PaymentMethodType = 'upi' | 'card' | 'netbanking' | 'cod';

export type CardNetwork = 'Visa' | 'Mastercard' | 'RuPay' | 'Unknown';

export type DeliverySlot = 'standard' | 'express' | 'evening';

export interface SavedCard {
  id: string;
  network: CardNetwork;
  last4: string;
  label: string;
  expiry: string;
}

export interface OrderReceipt {
  orderId: string;
  status: 'success' | 'failed';
  failureReason?: string;
  placedAtIso: string;
  estimatedDelivery: string;
  deliverySlotLabel: string;
  address: Address;
  paymentMethodLabel: string;
  paymentMethodType: PaymentMethodType;
  items: BagLineResolved[];
  totals: BagTotals;
  appliedCouponCode: string | null;
}

export type AuthProviderKind = 'google' | 'password';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  preferredCity: string;
  photoURL: string;
  authProvider: AuthProviderKind;
  wishlistIds: string[];
  bagItems: BagItem[];
  addresses: Address[];
  selectedAddressId: string;
  lastPaymentMethod: PaymentMethodType;
  deliverySlot: DeliverySlot;
  appliedCouponCode: string;
}

export interface UserOrderRecord {
  uid: string;
  orderId: string;
  status: 'success' | 'failed';
  placedAtIso: string;
  estimatedDelivery: string;
  deliverySlotLabel: string;
  paymentMethodLabel: string;
  amountPayable: number;
  itemCount: number;
  appliedCouponCode: string;
  items: {
    productId: string;
    name: string;
    variantLabel: string;
    quantity: number;
    linePrice: number;
  }[];
}

