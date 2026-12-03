import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  claimInitialOwnerPassword,
  getAdminAuthMode,
  issueOwnerToken,
  requireOwnerAuth,
  verifyOwnerPassword,
} from './server/auth';
import {
  UPLOADS_DIR,
  ensureDirectories,
  inferIllustrationKey,
  readStore,
  sanitizeImageUrl,
  writeStore,
} from './server/store';
import type { MenuItem, OrderRecord } from './src/types';

const PORT = Number(process.env.PORT) || 3000;
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function parsePrice(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = typeof raw === 'number' ? raw : Number(String(raw).trim());
  if (!Number.isFinite(num) || num < 0 || num > 10000) {
    return null;
  }
  return Math.round(num * 100) / 100;
}

function slugifyId(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'dish'}-${suffix}`;
}

async function startServer() {
  ensureDirectories();
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // Serve uploaded dish images safely with path confinement
  app.get('/uploads/:filename', (req, res) => {
    const filename = req.params.filename;
    if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(filename)) {
      res.status(400).send('Invalid file name');
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).send('Not found');
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  // Public storefront endpoint
  app.get('/api/storefront', (_req, res) => {
    const store = readStore();
    res.json({
      restaurant: store.restaurant,
      menu: store.menu,
    });
  });

  // Public order recording endpoint (customer prepares WhatsApp order)
  app.post('/api/orders', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
    const orderType = body.orderType === 'collection' ? 'collection' : body.orderType === 'delivery' ? 'delivery' : null;
    const deliveryAddress = typeof body.deliveryAddress === 'string' ? body.deliveryAddress.trim() : '';
    const specialInstructions =
      typeof body.specialInstructions === 'string' ? body.specialInstructions.trim().slice(0, 500) : '';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || customerName.length > 100) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!customerPhone || customerPhone.length < 6 || customerPhone.length > 30) {
      res.status(400).json({ error: 'Please enter a valid phone number.' });
      return;
    }
    if (!orderType) {
      res.status(400).json({ error: 'Please choose delivery or collection.' });
      return;
    }
    if (orderType === 'delivery' && (!deliveryAddress || deliveryAddress.length < 4)) {
      res.status(400).json({ error: 'Please enter your delivery address.' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your basket is empty.' });
      return;
    }

    const store = readStore();
    const menuById = new Map(store.menu.map((m) => [m.id, m]));
    const validatedItems: OrderRecord['items'] = [];
    let configuredSubtotal = 0;
    let hasUnpricedItems = false;

    for (const entry of rawItems) {
      if (!entry || typeof entry !== 'object') continue;
      const itemObj = entry as { id?: unknown; quantity?: unknown };
      const id = typeof itemObj.id === 'string' ? itemObj.id : '';
      const qty = typeof itemObj.quantity === 'number' ? Math.floor(itemObj.quantity) : 0;
      const menuItem = menuById.get(id);
      if (!menuItem || !menuItem.available || qty < 1 || qty > 99) continue;

      validatedItems.push({
        id: menuItem.id,
        name: menuItem.name,
        quantity: qty,
        unitPrice: menuItem.price,
      });

      if (menuItem.price !== null) {
        configuredSubtotal += menuItem.price * qty;
      } else {
        hasUnpricedItems = true;
      }
    }

    if (validatedItems.length === 0) {
      res.status(400).json({ error: 'No available menu items were selected.' });
      return;
    }

    configuredSubtotal = Math.round(configuredSubtotal * 100) / 100;
    const orderRecord: OrderRecord = {
      id: `EK-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      createdAt: new Date().toISOString(),
      customerName,
      customerPhone,
      orderType,
      deliveryAddress: orderType === 'delivery' ? deliveryAddress : 'Collection from restaurant',
      specialInstructions,
      items: validatedItems,
      configuredSubtotal,
      hasUnpricedItems,
    };

    store.orders = [orderRecord, ...store.orders].slice(0, 100);
    writeStore(store);

    res.status(201).json({ order: orderRecord });
  });

  // Admin auth status
  app.get('/api/admin/status', (_req, res) => {
    res.json({ mode: getAdminAuthMode() });
  });

  // First-run owner password claim (only works when unclaimed and ADMIN_PASSWORD env is unset)
  app.post('/api/admin/setup', (req, res) => {
    const mode = getAdminAuthMode();
    if (mode !== 'unclaimed') {
      res.status(409).json({ error: 'Owner password is already configured.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }
    const ok = claimInitialOwnerPassword(password);
    if (!ok) {
      res.status(409).json({ error: 'Owner password is already configured.' });
      return;
    }
    const token = issueOwnerToken();
    res.json({ token });
  });

  // Owner login
  app.post('/api/admin/login', (req, res) => {
    const mode = getAdminAuthMode();
    if (mode === 'unclaimed') {
      res.status(400).json({ error: 'Please create an owner password first.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || !verifyOwnerPassword(password)) {
      res.status(401).json({ error: 'Incorrect owner password.' });
      return;
    }
    const token = issueOwnerToken();
    res.json({ token });
  });

  // Protected admin endpoints
  app.get('/api/admin/dashboard', requireOwnerAuth, (_req, res) => {
    const store = readStore();
    res.json({
      restaurant: store.restaurant,
      menu: store.menu,
      orders: store.orders,
    });
  });

  app.put('/api/admin/restaurant', requireOwnerAuth, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const store = readStore();

    const name = typeof body.name === 'string' ? body.name.trim() : store.restaurant.name;
    const tagline = typeof body.tagline === 'string' ? body.tagline.trim() : store.restaurant.tagline;
    const address = typeof body.address === 'string' ? body.address.trim() : store.restaurant.address;
    const phone = typeof body.phone === 'string' ? body.phone.trim() : store.restaurant.phone;
    const rawWhatsapp =
      typeof body.whatsappNumber === 'string' ? body.whatsappNumber.replace(/\D/g, '') : store.restaurant.whatsappNumber;
    const openingHours =
      typeof body.openingHours === 'string' ? body.openingHours.trim() : store.restaurant.openingHours;
    const deliveryNote =
      typeof body.deliveryNote === 'string' ? body.deliveryNote.trim() : store.restaurant.deliveryNote;

    if (!name || !address || !phone || !openingHours || !rawWhatsapp) {
      res.status(400).json({ error: 'Name, address, phone, WhatsApp number, and opening hours are required.' });
      return;
    }

    store.restaurant = {
      name: name.slice(0, 100),
      tagline: tagline.slice(0, 200),
      address: address.slice(0, 200),
      phone: phone.slice(0, 40),
      whatsappNumber: rawWhatsapp.slice(0, 20),
      openingHours: openingHours.slice(0, 100),
      deliveryNote: deliveryNote.slice(0, 160),
    };
    writeStore(store);
    res.json({ restaurant: store.restaurant });
  });

  app.post('/api/admin/menu', requireOwnerAuth, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const category = typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'Main Dishes';
    const price = parsePrice(body.price);
    const imageUrl = sanitizeImageUrl(typeof body.imageUrl === 'string' ? body.imageUrl : '');

    if (!name || name.length > 80) {
      res.status(400).json({ error: 'Dish name is required (max 80 characters).' });
      return;
    }

    const store = readStore();
    const newItem: MenuItem = {
      id: slugifyId(name),
      name,
      description: description.slice(0, 300) || 'Freshly prepared to order at Eddie’s Kitchen.',
      price,
      category: category.slice(0, 50),
      imageUrl,
      illustrationKey: inferIllustrationKey(name),
      available: true,
    };

    store.menu.push(newItem);
    writeStore(store);
    res.status(201).json({ item: newItem, menu: store.menu });
  });

  app.put('/api/admin/menu/:id', requireOwnerAuth, (req, res) => {
    const id = req.params.id;
    const body = req.body as Record<string, unknown>;
    const store = readStore();
    const idx = store.menu.findIndex((m) => m.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }

    const existing = store.menu[idx];
    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 80) : existing.name;
    const description =
      typeof body.description === 'string' ? body.description.trim().slice(0, 300) : existing.description;
    const category =
      typeof body.category === 'string' && body.category.trim() ? body.category.trim().slice(0, 50) : existing.category;
    const price = body.price !== undefined ? parsePrice(body.price) : existing.price;
    const imageUrl =
      body.imageUrl !== undefined
        ? sanitizeImageUrl(typeof body.imageUrl === 'string' ? body.imageUrl : '')
        : existing.imageUrl;
    const available = typeof body.available === 'boolean' ? body.available : existing.available;

    const updated: MenuItem = {
      ...existing,
      name,
      description,
      category,
      price,
      imageUrl,
      available,
    };

    store.menu[idx] = updated;
    writeStore(store);
    res.json({ item: updated, menu: store.menu });
  });

  app.delete('/api/admin/menu/:id', requireOwnerAuth, (req, res) => {
    const id = req.params.id;
    const store = readStore();
    const before = store.menu.length;
    store.menu = store.menu.filter((m) => m.id !== id);
    if (store.menu.length === before) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }
    writeStore(store);
    res.json({ menu: store.menu });
  });

  // Safe image upload for dish photos
  app.post('/api/admin/upload', requireOwnerAuth, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Please upload a JPG, PNG, or WebP image.' });
      return;
    }
    const mime = match[1];
    const ext = ALLOWED_MIME[mime];
    if (!ext) {
      res.status(400).json({ error: 'Unsupported image format.' });
      return;
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'Image must be smaller than 4 MB.' });
      return;
    }

    const filename = `dish_${crypto.randomUUID()}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  // Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Eddie's Kitchen running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
