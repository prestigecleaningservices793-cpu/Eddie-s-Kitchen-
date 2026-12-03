import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { BasketItem } from '../types';
import { calculateBasketSummary, formatPrice } from '../utils/format';

interface BasketDrawerProps {
  open: boolean;
  basket: BasketItem[];
  onClose: () => void;
  onUpdateQuantity: (menuItemId: string, delta: number) => void;
  onRemoveItem: (menuItemId: string) => void;
  onProceedToOrder: () => void;
}

export function BasketDrawer({
  open,
  basket,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToOrder,
}: BasketDrawerProps) {
  if (!open) return null;

  const { configuredSubtotal, hasUnpricedItems, totalCount } = calculateBasketSummary(basket);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Your Basket">
      <div
        className="fixed inset-0 bg-[#0D3020]/40 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#FAF7F0] shadow-2xl border-l border-[#E5DEC9]">
        <div className="flex items-center justify-between border-b border-[#E5DEC9] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#14452F]" />
            <h2 className="font-display text-xl font-semibold text-[#13241B]">
              Your Basket <span className="text-base font-normal text-[#52635A] tabular-nums">({totalCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close basket"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#52635A] hover:bg-[#F2ECE0] hover:text-[#13241B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {basket.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F2ECE0] text-[#14452F]">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="mt-4 font-display text-lg font-semibold text-[#13241B]">Your basket is empty</p>
              <p className="mt-1.5 max-w-xs text-sm text-[#52635A]">
                Browse our freshly prepared Nigerian dishes and add your favourites to start your order.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5DEC9]">
              {basket.map(({ menuItem, quantity }) => (
                <li key={menuItem.id} className="flex items-start justify-between gap-4 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#13241B]">{menuItem.name}</p>
                    <p className="mt-0.5 text-sm text-[#52635A] tabular-nums">
                      {menuItem.price !== null
                        ? `${formatPrice(menuItem.price)} each`
                        : 'Price TBC (confirmed on WhatsApp)'}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <div className="inline-flex items-center rounded-lg border border-[#D9CFB8] bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(menuItem.id, -1)}
                          aria-label={`Decrease quantity of ${menuItem.name}`}
                          className="flex h-9 w-9 items-center justify-center text-[#14452F] hover:bg-[#F2ECE0] rounded-l-lg"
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
                          className="flex h-9 w-9 items-center justify-center text-[#14452F] hover:bg-[#F2ECE0] rounded-r-lg"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(menuItem.id)}
                        aria-label={`Remove ${menuItem.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#7A3B2E] hover:bg-[#F2ECE0]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="text-right text-sm font-semibold text-[#13241B] tabular-nums">
                    {menuItem.price !== null ? formatPrice(menuItem.price * quantity) : 'TBC'}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-[#E5DEC9] bg-[#F4EFE4] px-6 py-5">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium text-[#52635A]">Order Total</span>
            <span className="text-xl font-bold text-[#13241B] tabular-nums">
              {configuredSubtotal > 0 ? formatPrice(configuredSubtotal) : 'Price TBC'}
            </span>
          </div>
          {hasUnpricedItems && (
            <p className="mt-1 text-xs text-[#52635A]">
              Some items are awaiting menu price and will be confirmed via WhatsApp.
            </p>
          )}
          <button
            type="button"
            disabled={basket.length === 0}
            onClick={onProceedToOrder}
            className="mt-4 flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#14452F] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#0D3020] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Proceed to Checkout
          </button>
        </div>
      </aside>
    </div>
  );
}
