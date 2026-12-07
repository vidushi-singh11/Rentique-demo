import { api } from '../lib/api';
import type { Category, NotificationItem, PricingEstimate, Product, RentalRequest, User } from '../types';

export const authService = {
  register: async (payload: Record<string, unknown>) => {
    const res = await api.post<{
      data: { user: User; accessToken: string; devEmailVerifyToken?: string };
    }>('/auth/register', payload);
    return res.data.data;
  },
  login: async (payload: { email: string; password: string }) => {
    const res = await api.post<{ data: { user: User; accessToken: string } }>('/auth/login', payload);
    return res.data.data;
  },
  logout: async () => {
    await api.post('/auth/logout');
  },
  forgotPassword: async (email: string) => {
    const res = await api.post<{ data: { devResetToken?: string } }>('/auth/forgot-password', { email });
    return res.data.data;
  },
  resetPassword: async (payload: { token: string; password: string }) => {
    await api.post('/auth/reset-password', payload);
  },
  verifyEmail: async (token: string) => {
    await api.post('/auth/verify-email', { token });
  },
  sendOtp: async (phone: string) => {
    const res = await api.post<{ data: { devOtp?: string } }>('/auth/send-otp', { phone });
    return res.data.data;
  },
  verifyOtp: async (payload: { phone: string; otp: string }) => {
    await api.post('/auth/verify-otp', payload);
  },
  refreshAndMe: async () => {
    const refreshRes = await api.post<{ data: { accessToken: string } }>('/auth/refresh');
    const accessToken = refreshRes.data.data.accessToken;
    const meRes = await api.get<{ data: User }>('/auth/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return { user: meRes.data.data, accessToken };
  },
};

export const productService = {
  list: async (params: Record<string, string | number | undefined>) => {
    const res = await api.get<{
      data: Product[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>('/products', { params });
    return res.data;
  },
  getById: async (id: string) => {
    const res = await api.get<{ data: Product }>(`/products/${id}`);
    return res.data.data;
  },
  myListings: async () => {
    const res = await api.get<{ data: Product[] }>('/products/my-listings');
    return res.data.data;
  },
  getMyListingById: async (id: string) => {
    const res = await api.get<{ data: Product }>(`/products/my-listings/${id}`);
    return res.data.data;
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await api.post<{ data: Product }>('/products', payload);
    return res.data.data;
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await api.put<{ data: Product }>(`/products/${id}`, payload);
    return res.data.data;
  },
  deactivate: async (id: string) => {
    await api.delete(`/products/${id}`);
  },
  updateAvailability: async (
    id: string,
    blocked_dates: Array<{ start_date: string; end_date: string; status: 'BLOCKED' | 'MAINTENANCE' }>
  ) => {
    const res = await api.put(`/products/${id}/availability`, { blocked_dates });
    return res.data.data;
  },
  getCategories: async () => {
    const res = await api.get<{ data: Category[] }>('/categories');
    return res.data.data;
  },
  getAvailability: async (id: string) => {
    const res = await api.get<{
      data: {
        blocked_dates: Array<{ start_date: string; end_date: string; status: string }>;
        booked_dates: string[];
      };
    }>(`/products/${id}/availability`);
    return res.data.data;
  },
};

export const rentalService = {
  estimate: async (payload: {
    product_id: string;
    start_date: string;
    end_date: string;
    delivery_option: 'PICKUP' | 'DELIVERY';
  }) => {
    const res = await api.post<{ data: PricingEstimate }>('/rentals/estimate', payload);
    return res.data.data;
  },
  create: async (payload: {
    product_id: string;
    start_date: string;
    end_date: string;
    delivery_option: 'PICKUP' | 'DELIVERY';
    renter_note?: string;
  }) => {
    const res = await api.post<{ data: RentalRequest }>('/rentals', payload);
    return res.data.data;
  },
  sendInquiry: async (payload: {
    product_id: string;
    start_date?: string;
    end_date?: string;
    delivery_option: 'PICKUP' | 'DELIVERY';
    message: string;
  }) => {
    const res = await api.post('/inquiries', payload);
    return res.data.data;
  },
  myRequests: async () => {
    const res = await api.get<{ data: RentalRequest[] }>('/rentals/my-requests');
    return res.data.data;
  },
  myListingRequests: async () => {
    const res = await api.get<{ data: RentalRequest[] }>('/rentals/my-listings');
    return res.data.data;
  },
  updateStatus: async (id: string, status: string) => {
    const res = await api.patch<{ data: RentalRequest }>(`/rentals/${id}/status`, { status });
    return res.data.data;
  },
  cancel: async (id: string, reason?: string) => {
    const res = await api.post<{ data: RentalRequest }>(`/rentals/${id}/cancel`, { reason });
    return res.data.data;
  },
};

export const wishlistService = {
  list: async () => {
    const res = await api.get<{ data: Array<{ _id: string; product_id: Product }> }>('/wishlist');
    return res.data.data;
  },
  add: async (product_id: string) => {
    await api.post('/wishlist', { product_id });
  },
  remove: async (productId: string) => {
    await api.delete(`/wishlist/${productId}`);
  },
};

export const userService = {
  updateProfile: async (payload: {
    full_name?: string;
    phone?: string;
    avatar_url?: string;
    city?: string;
    state?: string;
  }) => {
    const res = await api.put<{ data: User }>('/users/profile', payload);
    return res.data.data;
  },
  createListerProfile: async (payload: Record<string, unknown>) => {
    const res = await api.post('/lister/profile', payload);
    return res.data.data;
  },
  getNotifications: async () => {
    const res = await api.get<{ data: NotificationItem[] }>('/notifications');
    return res.data.data;
  },
  markNotificationRead: async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
  },
  presignUpload: async (payload: {
    folder: 'product-images' | 'profile-images' | 'verification-documents' | 'condition-reports';
    content_type: string;
    file_name: string;
  }) => {
    const res = await api.post('/uploads/presign', payload);
    return res.data.data;
  },
};
