export type IllustrationKey = 'beans' | 'swallow' | 'spaghetti' | 'default';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number | null;
  category: string;
  imageUrl: string;
  illustrationKey?: IllustrationKey;
  available: boolean;
}

export interface RestaurantDetails {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  openingHours: string;
  deliveryNote: string;
}

export interface BasketItem {
  menuItem: MenuItem;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  orderType: 'delivery' | 'collection';
  deliveryAddress: string;
  specialInstructions: string;
  items: {
    id: string;
    name: string;
    quantity: number;
    unitPrice: number | null;
  }[];
  configuredSubtotal: number;
  hasUnpricedItems: boolean;
}

export interface StorefrontData {
  restaurant: RestaurantDetails;
  menu: MenuItem[];
}

export type AdminAuthMode = 'env' | 'claimed' | 'unclaimed';

export type PageRoute = 'home' | 'menu' | 'order' | 'contact' | 'admin';
