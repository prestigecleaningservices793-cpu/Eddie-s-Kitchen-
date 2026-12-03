import { useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type { BasketItem, MenuItem, RestaurantDetails } from '../types';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calculateBasketSummary,
  formatPrice,
} from '../utils/format';

interface OrderPageProps {
  restaurant: RestaurantDetails;
  menu: MenuItem[];
  basket: BasketItem[];
  onAdd: (item: MenuItem) => void;
  onUpdateQuantity: (menuItemId: string, delta: number) => void;
  onRemoveItem: (menuItemId: string) => void;
  onClearBasket: () => void;
}

interface PreparedOrderState {
  orderId: string;
  message: string;
  whatsappUrl: string;
}

export function OrderPage({
  restaurant,
  menu,
  basket,
  onAdd,
  onUpdateQuantity,
  onRemoveItem,
  onClearBasket,
}: OrderPageProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState<'delivery' | 'collection'>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [preparedOrder, setPreparedOrder] = useState<PreparedOrderState | null>(null);
  const [copied, setCopied] = useState(false);

  const availableMenu = menu.filter((item) => item.available);
  const { configuredSubtotal, hasUnpricedItems, totalCount } = calculateBasketSummary(basket);

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (basket.length === 0) {
      setErrorMsg('Please add at least one dish to your basket before placing an order.');
      return;
    }
    if (!customerName.trim()) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (customerPhone.trim().length < 6) {
      setErrorMsg('Please enter a valid phone number.');
      return;
    }
    if (orderType === 'delivery' && deliveryAddress.trim().length < 4) {
      setErrorMsg('Please enter your delivery address.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          orderType,
          deliveryAddress: orderType === 'delivery' ? deliveryAddress.trim() : '',
          specialInstructions: specialInstructions.trim(),
          items: basket.map((b) => ({ id: b.menuItem.id, quantity: b.quantity })),
        }),
      });

      const data = (await response.json()) as { order?: { id: string }; error?: string };
      if (!response.ok || !data.order) {
        setErrorMsg(data.error || 'Unable to prepare your order right now. Please try again.');
        return;
      }

      const message = buildWhatsAppOrderMessage({
        orderId: data.order.id,
        restaurantName: restaurant.name,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        orderType,
        deliveryAddress: deliveryAddress.trim(),
        specialInstructions: specialInstructions.trim(),
        basket,
      });

      const whatsappUrl = buildWhatsAppUrl(restaurant, message);
      setPreparedOrder({
        orderId: data.order.id,
        message,
        whatsappUrl,
      });
    } catch {
      setErrorMsg('Network error while preparing your order. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!preparedOrder) return;
    try {
      await navigator.clipboard.writeText(preparedOrder.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-[#E5DEC9] pb-6">
        <p className="text-sm font-medium text-[#9B731A]">WhatsApp Ordering</p>
        <h1 className="mt-1 font-display text-4xl font-bold text-[#13241B]">Order Food</h1>
        <p className="mt-2 max-w-2xl text-base text-[#52635A]">
          Select your meals, review your basket, and enter your details. Clicking{' '}
          <span className="font-semibold text-[#13241B]">Place Order</span> prepares your complete
          order message to review and send to Eddie&apos;s Kitchen on WhatsApp ({restaurant.phone}).
        </p>
      </div>

      {/* Review & Send WhatsApp Panel (shown after clicking Place Order) */}
      {preparedOrder && (
        <section
          aria-live="polite"
          className="mt-8 rounded-2xl border border-[#14452F] bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-[#14452F]">
                Order {preparedOrder.orderId} Ready for WhatsApp
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#13241B]">
                Review &amp; Send Your Order
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setPreparedOrder(null);
                onClearBasket();
              }}
              className="text-sm font-medium text-[#52635A] underline underline-offset-4 hover:text-[#13241B] self-start sm:self-auto"
            >
              Start a New Order
            </button>
          </div>

          <p className="mt-3 text-sm text-[#52635A]">
            Check your message below, then click{' '}
            <span className="font-semibold text-[#13241B]">Send Order on WhatsApp</span> to open
            WhatsApp with everything pre-filled.
          </p>

          <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-xl border border-[#E5DEC9] bg-[#FAF7F0] p-4 font-sans text-sm leading-relaxed text-[#13241B]">
            {preparedOrder.message}
          </pre>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href={preparedOrder.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#14452F] px-6 py-3 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#0D3020]"
            >
              <MessageCircle className="h-4 w-4 text-[#E6C56B]" />
              <span>Send Order on WhatsApp</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#E6C56B]" />
            </a>

            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-[#D9CFB8] bg-white px-5 py-3 text-sm font-semibold text-[#13241B] hover:bg-[#F2ECE0]"
            >
              {copied ? <Check className="h-4 w-4 text-[#14452F]" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Copied Message' : 'Copy Message'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPreparedOrder(null)}
              className="inline-flex min-h-[46px] items-center px-4 py-3 text-sm font-medium text-[#52635A] hover:text-[#13241B]"
            >
              Edit Order Details
            </button>
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left Column: Quick Meal Selector + Basket Summary */}
        <div className="space-y-8 lg:col-span-7">
          {/* Basket Summary */}
          <section className="rounded-xl border border-[#E5DEC9] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#EFE8D8] pb-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#14452F]" />
                <h2 className="font-display text-2xl font-semibold text-[#13241B]">
                  Order Summary <span className="text-base font-normal text-[#52635A] tabular-nums">({totalCount})</span>
                </h2>
              </div>
              {basket.length > 0 && (
                <button
                  type="button"
                  onClick={onClearBasket}
                  className="text-xs font-medium text-[#7A3B2E] hover:underline underline-offset-4"
                >
                  Clear Basket
                </button>
              )}
            </div>

            {basket.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-base font-medium text-[#13241B]">Your basket is currently empty.</p>
                <p className="mt-1 text-sm text-[#52635A]">
                  Add meals from the quick menu list below to start your order.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#EFE8D8]">
                {basket.map(({ menuItem, quantity }) => (
                  <li key={menuItem.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#13241B]">{menuItem.name}</p>
                      <p className="text-sm text-[#52635A] tabular-nums">
                        {menuItem.price !== null
                          ? `${formatPrice(menuItem.price)} each`
                          : 'Price TBC'}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center rounded-lg border border-[#D9CFB8] bg-[#FAF7F0]">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(menuItem.id, -1)}
                          aria-label={`Decrease quantity of ${menuItem.name}`}
                          className="flex h-10 w-9 items-center justify-center text-[#14452F] hover:bg-[#EFE8D8] rounded-l-lg"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold text-[#13241B] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(menuItem.id, 1)}
                          aria-label={`Increase quantity of ${menuItem.name}`}
                          className="flex h-10 w-9 items-center justify-center text-[#14452F] hover:bg-[#EFE8D8] rounded-r-lg"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="w-20 text-right text-sm font-semibold text-[#13241B] tabular-nums">
                        {menuItem.price !== null ? formatPrice(menuItem.price * quantity) : 'TBC'}
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(menuItem.id)}
                        aria-label={`Remove ${menuItem.name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#7A3B2E] hover:bg-[#F2ECE0]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 border-t border-[#E5DEC9] pt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-base font-medium text-[#52635A]">Order Total</span>
                <span className="text-2xl font-bold text-[#14452F] tabular-nums">
                  {configuredSubtotal > 0 ? formatPrice(configuredSubtotal) : 'Price TBC'}
                </span>
              </div>
              {hasUnpricedItems && (
                <p className="mt-1 text-xs text-[#52635A]">
                  Items without a configured price will be confirmed on WhatsApp.
                </p>
              )}
            </div>
          </section>

          {/* Quick Add Meals List */}
          <section className="rounded-xl border border-[#E5DEC9] bg-white p-6">
            <h2 className="font-display text-xl font-semibold text-[#13241B]">
              Add Meals to Your Basket
            </h2>
            <p className="mt-1 text-sm text-[#52635A]">
              Tap any dish below to include it in your order.
            </p>
            <div className="mt-4 divide-y divide-[#EFE8D8]">
              {availableMenu.map((item) => {
                const inBasket = basket.find((b) => b.menuItem.id === item.id);
                return (
                  <div key={item.id} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#13241B]">{item.name}</p>
                      <p className="truncate text-xs text-[#52635A]">{item.description}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-semibold text-[#14452F] tabular-nums">
                        {formatPrice(item.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onAdd(item)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#14452F] bg-[#FAF7F0] px-3 py-1.5 text-xs font-semibold text-[#14452F] transition-colors hover:bg-[#14452F] hover:text-[#FAF7F0] whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{inBasket ? `Add (${inBasket.quantity})` : 'Add'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Customer Details & Place Order Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handlePlaceOrder}
            className="sticky top-24 rounded-xl border border-[#E5DEC9] bg-white p-6"
          >
            <h2 className="font-display text-2xl font-semibold text-[#13241B]">Your Details</h2>
            <p className="mt-1 text-sm text-[#52635A]">
              Enter your contact and delivery preferences below.
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]"
              >
                {errorMsg}
              </div>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="customerName" className="block text-sm font-medium text-[#13241B]">
                  Your Name <span className="text-[#991B1B]">*</span>
                </label>
                <input
                  id="customerName"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Chinedu Okafor"
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#D9CFB8] bg-[#FAF7F0]/50 px-3.5 text-sm text-[#13241B] focus:border-[#14452F] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="customerPhone" className="block text-sm font-medium text-[#13241B]">
                  Phone Number <span className="text-[#991B1B]">*</span>
                </label>
                <input
                  id="customerPhone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 07700 900123"
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#D9CFB8] bg-[#FAF7F0]/50 px-3.5 text-sm text-[#13241B] focus:border-[#14452F] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-sm font-medium text-[#13241B]">Order Type</span>
                <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-lg bg-[#EFE8D8] p-1">
                  <button
                    type="button"
                    onClick={() => setOrderType('delivery')}
                    className={`min-h-[40px] rounded-md text-sm font-semibold transition-colors ${
                      orderType === 'delivery'
                        ? 'bg-[#14452F] text-[#FAF7F0] shadow-sm'
                        : 'text-[#52635A] hover:text-[#13241B]'
                    }`}
                  >
                    Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderType('collection')}
                    className={`min-h-[40px] rounded-md text-sm font-semibold transition-colors ${
                      orderType === 'collection'
                        ? 'bg-[#14452F] text-[#FAF7F0] shadow-sm'
                        : 'text-[#52635A] hover:text-[#13241B]'
                    }`}
                  >
                    Collection
                  </button>
                </div>
              </div>

              {orderType === 'delivery' ? (
                <div>
                  <label
                    htmlFor="deliveryAddress"
                    className="block text-sm font-medium text-[#13241B]"
                  >
                    Delivery Address <span className="text-[#991B1B]">*</span>
                  </label>
                  <textarea
                    id="deliveryAddress"
                    rows={3}
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House/Flat number, street name, Leicester postcode"
                    className="mt-1.5 w-full rounded-lg border border-[#D9CFB8] bg-[#FAF7F0]/50 px-3.5 py-2.5 text-sm text-[#13241B] focus:border-[#14452F] focus:bg-white focus:outline-none"
                  />
                </div>
              ) : (
                <div className="rounded-lg border border-[#E5DEC9] bg-[#FAF7F0] p-3.5 text-sm text-[#52635A]">
                  <p className="font-semibold text-[#13241B]">Collection Address</p>
                  <p className="mt-0.5">{restaurant.address}</p>
                  <p className="mt-0.5 text-xs">{restaurant.openingHours}</p>
                </div>
              )}

              <div>
                <label
                  htmlFor="specialInstructions"
                  className="block text-sm font-medium text-[#13241B]"
                >
                  Special Instructions (Optional)
                </label>
                <textarea
                  id="specialInstructions"
                  rows={2}
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Spice preference, allergies, delivery notes..."
                  className="mt-1.5 w-full rounded-lg border border-[#D9CFB8] bg-[#FAF7F0]/50 px-3.5 py-2.5 text-sm text-[#13241B] focus:border-[#14452F] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 border-t border-[#EFE8D8] pt-5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-[#52635A]">Items ({totalCount})</span>
                <span className="font-bold text-[#14452F] text-lg tabular-nums">
                  {configuredSubtotal > 0 ? formatPrice(configuredSubtotal) : 'Price TBC'}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting || basket.length === 0}
                className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#14452F] px-6 py-3 text-base font-semibold text-[#FAF7F0] transition-colors hover:bg-[#0D3020] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <MessageCircle className="h-5 w-5 text-[#E6C56B]" />
                <span>{submitting ? 'Preparing Order...' : 'PLACE ORDER'}</span>
              </button>
              <p className="mt-2.5 text-center text-xs text-[#52635A]">
                Prepares your order for review and sends via WhatsApp to {restaurant.phone}.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
