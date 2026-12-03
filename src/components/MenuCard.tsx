import { Minus, Plus } from 'lucide-react';
import type { MenuItem } from '../types';
import { formatPrice } from '../utils/format';
import { DishVisual } from './DishVisual';

interface MenuCardProps {
  item: MenuItem;
  quantityInBasket: number;
  onAdd: (item: MenuItem) => void;
  onUpdateQuantity: (menuItemId: string, delta: number) => void;
}

export function MenuCard({ item, quantityInBasket, onAdd, onUpdateQuantity }: MenuCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#E5DEC9] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <DishVisual
        imageUrl={item.imageUrl}
        illustrationKey={item.illustrationKey}
        name={item.name}
        className="aspect-[4/3] w-full shrink-0"
      />

      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-medium text-[#52635A]">{item.category}</p>
        <h3 className="mt-1 font-display text-xl font-semibold text-[#13241B]">{item.name}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#52635A]">{item.description}</p>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#EFE8D8] pt-4">
          <div>
            <span className="text-base font-bold text-[#14452F] tabular-nums">
              {formatPrice(item.price)}
            </span>
          </div>

          {quantityInBasket > 0 ? (
            <div className="inline-flex items-center rounded-lg border border-[#14452F] bg-[#FAF7F0]">
              <button
                type="button"
                onClick={() => onUpdateQuantity(item.id, -1)}
                aria-label={`Decrease quantity of ${item.name}`}
                className="flex h-10 w-9 items-center justify-center text-[#14452F] hover:bg-[#EFE8D8] rounded-l-lg"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[2rem] text-center text-sm font-semibold text-[#13241B] tabular-nums">
                {quantityInBasket}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(item.id, 1)}
                aria-label={`Increase quantity of ${item.name}`}
                className="flex h-10 w-9 items-center justify-center text-[#14452F] hover:bg-[#EFE8D8] rounded-r-lg"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAdd(item)}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#14452F] px-4 py-2 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#0D3020] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5962C]"
            >
              Add to Basket
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
