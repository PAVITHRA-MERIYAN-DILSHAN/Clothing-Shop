export interface User { id: number; name: string; email: string; phone?: string | null; address?: string | null; avatar_url?: string | null; role: 'user' | 'staff' | 'admin'; }
export interface Category { id: number; name: string; }
export interface Variant { size: string; color: string; stock: number; }
export interface Product {
  id: number; name: string; description: string; price: number; discount_price: number | null;
  category_id: number | null; category_name?: string; brand: string | null;
  gender: 'men' | 'women' | 'kids' | 'unisex'; sizes: string[] | null; colors: string[] | null;
  images: string[] | null; stock: number; is_watchlisted?: number | boolean;
  rating_avg?: number | null; rating_count?: number; variants?: Variant[]; related?: Product[];
}
export interface Review { id: number; user_id: number; rating: number; comment: string | null; image_url: string | null; created_at: string; user_name: string; }
export interface ReviewData { avg: number; count: number; items: Review[]; mine: Review | null; canReview: boolean; }

export interface OrderItem { id: number; product_id: number | null; name: string; price: number; size: string | null; color: string | null; qty: number; }
export interface OrderEvent { code: string; note: string | null; created_at: string; }
export type DeliveryStatus = 'processing' | 'shipped' | 'delivered';
export interface Order {
  id: number; subtotal: number; discount: number; delivery_fee: number; total: number; coupon_code: string | null;
  status: 'pending' | 'paid' | 'failed' | 'cancelled'; delivery_status: DeliveryStatus;
  refund_status: 'none' | 'pending' | 'refunded'; cancel_reason: string | null;
  district: string | null; created_at: string; shipping_address: string; phone?: string;
  items: OrderItem[]; events?: OrderEvent[];
}
export interface AdminOrder extends Order { customer_name: string; customer_email: string; }
export interface Quote { subtotal: number; discount: number; deliveryFee: number; total: number; coupon: string | null; district: string; }
export interface Notification { id: number; title: string; body: string; data: any; is_read: number; created_at: string; }

export interface Stats {
  revenue: number; paidOrders: number; today: { orders: number; revenue: number }; toShip: number; refundsPending: number;
  byStatus: Record<string, number>; customers: number; products: number;
  lowStock: { id: number; name: string; stock: number }[];
  topProducts: { product_id: number; name: string; sold: number }[];
  week: { date: string; label: string; revenue: number }[];
}
