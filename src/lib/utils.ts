import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type UserRole = "customer" | "owner";

export interface UserProfile {
  uid: string;
  name: string;
  phone: string;
  address: string;
  role: UserRole;
  storeId?: string;
}

export interface Store {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  address: string;
  description?: string;
  imageUrl?: string;
}

export interface Product {
  id: string;
  storeId: string;
  name: string;
  description?: string;
  price: number;
  category?: string;
  imageUrls?: string[];
  stock?: number;
  sizes?: string[];
}

export interface OrderItem {
  id: string;
  productId: string;
  storeId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  selectedSize?: string;
}

export interface Order {
  id: string;
  customerId: string;
  storeId: string;
  customerName: string;
  customerAddress: string;
  customerPhone: string;
  items: OrderItem[];
  total: number;
  status: "pending" | "accepted" | "ready" | "shipped" | "completed" | "cancelled";
  paymentMethod: "cod" | "online";
  paymentStatus: "paid" | "unpaid";
  deliveryDate?: string;
  createdAt: any;
}
