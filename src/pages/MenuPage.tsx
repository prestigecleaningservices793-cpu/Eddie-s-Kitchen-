import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { BasketItem, MenuItem, PageRoute } from '../types';
import { MenuCard } from '../components/MenuCard';
import { calculateBasketSummary, formatPrice } from '../utils/format';

interface MenuPageProps {
  menu: MenuItem[];
  basket: BasketItem[];
  onAdd: (item: MenuItem) => void;
  onUpdateQuantity: (menuItemId: string, delta: number) => void;
  onNavigate: (page: PageRoute) => void;
}

export function MenuPage({
  menu,
  basket,
  onAdd,
  onUpdateQuantity,
  onNavigate,
}: MenuPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const availableMenu = useMemo(() => menu.filter((item) => item.available), [menu]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(availableMenu.map((m) => m.category).filter(Boolean)));
    return ['All', ...unique];
  }, [availableMenu]);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableMenu.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [availableMenu, selectedCategory, searchQuery]);

  const hasAnyUnpriced = availableMenu.some((item) => item.price === null);
  const { totalCount, configuredSubtotal } = calculateBasketSummary(basket);
  const getQty = (id: string) => basket.find((b) => b.menuItem.id === id)?.quantity ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-col justify-between gap-6 border-b border-[#E5DEC9] pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-[#9B731A]">Eddie&apos;s Kitchen</p>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#13241B]">Our Menu</h1>
          <p className="mt-2 max-w-2xl text-base text-[#52635A]">
            Choose your preferred Nigerian meals below and add them to your basket.
            {hasAnyUnpriced &&
              ' Dishes marked "Price TBC" will have their exact price confirmed when you send your WhatsApp order.'}
          </p>
        </div>

        {totalCount > 0 && (
          <button
            type="button"
            onClick={() => onNavigate('order')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#14452F] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#0D3020] whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>
              Go to Checkout ({totalCount} {totalCount === 1 ? 'item' : 'items'}
              {configuredSubtotal > 0 ? ` · ${formatPrice(configuredSubtotal)}` : ''})
            </span>
            <ArrowRight className="h-4 w-4 text-[#E6C56B]" />
          </button>
        )}
      </div>

      {/* Interactive Category Tabs + Search */}
      <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EFE8D8] p-1.5">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#14452F] shadow-sm font-semibold'
                    : 'text-[#52635A] hover:text-[#13241B]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#52635A]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search dishes..."
            aria-label="Search menu dishes"
            className="h-11 w-full rounded-lg border border-[#D9CFB8] bg-white pr-4 pl-10 text-sm text-[#13241B] placeholder:text-[#7A877F] focus:border-[#14452F] focus:outline-none"
          />
        </div>
      </div>

      {filteredMenu.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#E5DEC9] bg-white p-10 text-center">
          <p className="font-display text-xl font-semibold text-[#13241B]">No matching dishes found</p>
          <p className="mt-2 text-sm text-[#52635A]">
            Try clearing your search or switching back to all dishes.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-[#14452F] px-4 py-2 text-sm font-semibold text-[#FAF7F0]"
          >
            Show All Dishes
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMenu.map((item) => (
            <MenuCard
              key={item.id}
              item={item}
              quantityInBasket={getQty(item.id)}
              onAdd={onAdd}
              onUpdateQuantity={onUpdateQuantity}
            />
          ))}
        </div>
      )}
    </div>
  );
}
