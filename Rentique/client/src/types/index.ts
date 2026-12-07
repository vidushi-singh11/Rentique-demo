export type UserRole = 'USER' | 'LISTER';

export interface ListerProfile {
  _id: string;
  user_id: string | { _id: string; full_name: string; avatar_url?: string };
  lister_type: 'INDIVIDUAL' | 'BUSINESS';
  business_name?: string;
  business_description?: string;
  public_location: string;
  verification_status: 'NOT_VERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';
  contact_visibility: 'PLATFORM_ONLY' | 'WHATSAPP' | 'PHONE' | 'ALL';
  completed_rentals_count: number;
  average_rating: number;
}

export interface User {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  avatar_url?: string;
  city: string;
  state: string;
  role: UserRole;
  email_verified: boolean;
  phone_verified: boolean;
  listerProfile?: ListerProfile | null;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface ProductImage {
  _id?: string;
  image_url: string;
  image_type: 'FRONT' | 'BACK' | 'SIDE' | 'DETAIL' | 'DAMAGE';
  is_primary: boolean;
  display_order: number;
}

export interface Product {
  _id: string;
  lister_id: ListerProfile;
  category_id: Category;
  title: string;
  description: string;
  brand?: string;
  gender_style: 'MEN' | 'WOMEN' | 'UNISEX';
  size: string;
  colour: string;
  material?: string;
  occasion: string[];
  condition: 'BRAND_NEW' | 'LIKE_NEW' | 'GENTLY_USED' | 'USED' | 'NEEDS_ATTENTION';
  usage_count: number;
  condition_notes?: string;
  rental_price_per_day: number; // paise
  security_deposit: number; // paise
  cleaning_fee: number; // paise
  delivery_fee: number; // paise
  late_fee_per_day: number; // paise
  min_duration: number;
  max_duration?: number;
  city: string;
  public_location: string;
  pickup_available: boolean;
  delivery_available: boolean;
  images: ProductImage[];
  status: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'INACTIVE';
  createdAt: string;
}

export interface PricingEstimate {
  rental_days: number;
  daily_price_snapshot: number;
  rental_amount: number;
  cleaning_fee: number;
  delivery_fee: number;
  additional_charges: number;
  security_deposit: number;
  total_amount: number;
  available: boolean;
  availability_reason?: string;
}

export interface RentalRequest {
  _id: string;
  product_id: Product;
  renter_id: { _id: string; full_name: string; city: string; avatar_url?: string };
  lister_id: ListerProfile;
  start_date: string;
  end_date: string;
  rental_days: number;
  rental_amount: number;
  security_deposit: number;
  additional_charges: number;
  total_amount: number;
  delivery_option: 'PICKUP' | 'DELIVERY';
  status: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  notification_type: string;
  is_read: boolean;
  createdAt: string;
}
