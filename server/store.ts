import fs from 'fs';
import path from 'path';
import type { IllustrationKey, MenuItem, OrderRecord, RestaurantDetails } from '../src/types';

export interface AdminCredential {
  salt: string;
  hash: string;
}

export interface StoreData {
  restaurant: RestaurantDetails;
  menu: MenuItem[];
  orders: OrderRecord[];
  adminCredential: AdminCredential | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

function createInitialStore(): StoreData {
  return {
    restaurant: {
      name: "Eddie's Kitchen",
      tagline: 'Authentic Nigerian home cooking freshly prepared in Leicester.',
      address: 'Flat 3, 1 Chatham, Leicester, LE1 6FA',
      phone: '07440 022013',
      whatsappNumber: '447440022013',
      openingHours: 'Daily, 9:00am–9:00pm',
      deliveryNote: 'Delivery available across Leicester · Collection welcome',
    },
    menu: [
      {
        id: 'jollof-rice',
        name: 'Jollof Rice',
        description:
          'Smoky party-style long-grain rice slow-cooked in a rich tomato, red pepper, and aromatic spice sauce.',
        price: null,
        category: 'Rice Dishes',
        imageUrl: '/src/assets/images/dish_jollof_rice_1796301955629.jpg',
        illustrationKey: 'default',
        available: true,
      },
      {
        id: 'egusi-soup',
        name: 'Egusi Soup',
        description:
          'Traditional ground melon seed soup simmered with leafy greens, rich palm oil, and Nigerian seasonings.',
        price: null,
        category: 'Soups & Swallows',
        imageUrl: '/src/assets/images/dish_egusi_soup_1796301957338.jpg',
        illustrationKey: 'default',
        available: true,
      },
      {
        id: 'beans',
        name: 'Beans',
        description:
          'Slow-simmered honey beans cooked until tender in a rich, savoury palm oil and pepper sauce.',
        price: null,
        category: 'Traditional Classics',
        imageUrl: '',
        illustrationKey: 'beans',
        available: true,
      },
      {
        id: 'moi-moi',
        name: 'Moi Moi',
        description:
          'Silky steamed black-eyed bean pudding blended with sweet red peppers, onions, and traditional spices.',
        price: null,
        category: 'Sides & Small Plates',
        imageUrl: '/src/assets/images/dish_moi_moi_1796301956559.jpg',
        illustrationKey: 'default',
        available: true,
      },
      {
        id: 'fried-rice',
        name: 'Fried Rice',
        description:
          'Fragrant seasoned rice stir-fried with sweet carrots, crisp green peas, sweetcorn, and garden herbs.',
        price: null,
        category: 'Rice Dishes',
        imageUrl: '/src/assets/images/dish_fried_rice_1796301957153.jpg',
        illustrationKey: 'default',
        available: true,
      },
      {
        id: 'asun-peppered-meat',
        name: 'Asun Peppered Meat',
        description:
          'Tender roasted goat meat tossed in smoky scotch bonnet pepper sauce, sweet red onions, and bell peppers.',
        price: null,
        category: 'Grills & Peppers',
        imageUrl: '/src/assets/images/dish_asun_meat_1796301956408.jpg',
        illustrationKey: 'default',
        available: true,
      },
      {
        id: 'semolina-and-eba',
        name: 'Semolina and Eba',
        description:
          'Smooth, warm hand-turned semolina or golden garri eba, freshly prepared to pair with our signature soups.',
        price: null,
        category: 'Soups & Swallows',
        imageUrl: '',
        illustrationKey: 'swallow',
        available: true,
      },
      {
        id: 'spaghetti',
        name: 'Spaghetti',
        description:
          'Nigerian-style jollof spaghetti tossed in rich spiced tomato and pepper sauce with savoury herbs.',
        price: null,
        category: 'Pasta & Specials',
        imageUrl: '',
        illustrationKey: 'spaghetti',
        available: true,
      },
    ],
    orders: [],
    adminCredential: null,
  };
}

export function ensureDirectories(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function readStore(): StoreData {
  ensureDirectories();
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    writeStore(initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const defaults = createInitialStore();
    return {
      restaurant: { ...defaults.restaurant, ...(parsed.restaurant ?? {}) },
      menu: Array.isArray(parsed.menu) ? parsed.menu : defaults.menu,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      adminCredential: parsed.adminCredential ?? null,
    };
  } catch {
    const fallback = createInitialStore();
    writeStore(fallback);
    return fallback;
  }
}

export function writeStore(data: StoreData): void {
  ensureDirectories();
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, STORE_PATH);
}

export function sanitizeImageUrl(input: string | undefined): string {
  if (!input) return '';
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/images/') || trimmed.startsWith('/uploads/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function inferIllustrationKey(name: string): IllustrationKey {
  const lower = name.toLowerCase();
  if (lower.includes('bean')) return 'beans';
  if (lower.includes('semolina') || lower.includes('eba') || lower.includes('fufu') || lower.includes('amala')) {
    return 'swallow';
  }
  if (lower.includes('spaghetti') || lower.includes('pasta')) return 'spaghetti';
  return 'default';
}
