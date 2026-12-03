import type { BasketItem, RestaurantDetails } from '../types';

export function formatPrice(price: number | null): string {
  if (price === null || !Number.isFinite(price)) {
    return 'Price TBC';
  }
  return `£${price.toFixed(2)}`;
}

export function calculateBasketSummary(basket: BasketItem[]) {
  let configuredSubtotal = 0;
  let hasUnpricedItems = false;
  let totalCount = 0;

  for (const entry of basket) {
    totalCount += entry.quantity;
    if (entry.menuItem.price !== null) {
      configuredSubtotal += entry.menuItem.price * entry.quantity;
    } else {
      hasUnpricedItems = true;
    }
  }

  return {
    configuredSubtotal: Math.round(configuredSubtotal * 100) / 100,
    hasUnpricedItems,
    totalCount,
  };
}

export function buildWhatsAppOrderMessage(params: {
  orderId?: string;
  restaurantName: string;
  customerName: string;
  customerPhone: string;
  orderType: 'delivery' | 'collection';
  deliveryAddress: string;
  specialInstructions: string;
  basket: BasketItem[];
}): string {
  const {
    orderId,
    restaurantName,
    customerName,
    customerPhone,
    orderType,
    deliveryAddress,
    specialInstructions,
    basket,
  } = params;

  const { configuredSubtotal, hasUnpricedItems } = calculateBasketSummary(basket);

  const lines: string[] = [
    `Hello ${restaurantName}, I would like to place an order:`,
    '',
  ];

  if (orderId) {
    lines.push(`Order Ref: ${orderId}`);
  }
  lines.push(`Name: ${customerName}`);
  lines.push(`Phone: ${customerPhone}`);
  lines.push(`Order Type: ${orderType === 'delivery' ? 'Delivery' : 'Collection'}`);
  if (orderType === 'delivery') {
    lines.push(`Delivery Address: ${deliveryAddress}`);
  }
  lines.push('');
  lines.push('Selected Food:');

  for (const entry of basket) {
    const { menuItem, quantity } = entry;
    if (menuItem.price !== null) {
      const lineTotal = (menuItem.price * quantity).toFixed(2);
      lines.push(`- ${quantity}x ${menuItem.name} (£${lineTotal})`);
    } else {
      lines.push(`- ${quantity}x ${menuItem.name} (Price TBC)`);
    }
  }

  if (specialInstructions.trim()) {
    lines.push('');
    lines.push(`Special Instructions: ${specialInstructions.trim()}`);
  }

  lines.push('');
  if (configuredSubtotal > 0 && !hasUnpricedItems) {
    lines.push(`Total Amount: £${configuredSubtotal.toFixed(2)}`);
  } else if (configuredSubtotal > 0 && hasUnpricedItems) {
    lines.push(`Configured Items Subtotal: £${configuredSubtotal.toFixed(2)} (+ TBC items)`);
  } else {
    lines.push('Total Amount: Please confirm total');
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(restaurant: RestaurantDetails, message: string): string {
  const digits = (restaurant.whatsappNumber || '447440022013').replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
