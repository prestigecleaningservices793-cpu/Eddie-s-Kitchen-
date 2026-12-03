import { useState } from 'react';
import { ArrowRight, Clock, MapPin, Phone, Truck } from 'lucide-react';
import type { BasketItem, MenuItem, PageRoute, RestaurantDetails } from '../types';
import { MenuCard } from '../components/MenuCard';

interface HomePageProps {
  restaurant: RestaurantDetails;
  menu: MenuItem[];
  basket: BasketItem[];
  onAdd: (item: MenuItem) => void;
  onUpdateQuantity: (menuItemId: string, delta: number) => void;
  onNavigate: (page: PageRoute) => void;
}

export function HomePage({
  restaurant,
  menu,
  basket,
  onAdd,
  onUpdateQuantity,
  onNavigate,
}: HomePageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const availableMenu = menu.filter((item) => item.available);
  const featuredItems = availableMenu.slice(0, 6);

  const getQty = (id: string) => basket.find((b) => b.menuItem.id === id)?.quantity ?? 0;

  return (
    <div>
      {/* Storefront Hero */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-medium text-[#9B731A]">
              Nigerian Home Cooking · Leicester, LE1 6FA
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-[#13241B] sm:text-5xl [text-wrap:balance] leading-[1.12]">
              Warm, authentic Nigerian dishes cooked fresh every day.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#52635A] sm:text-lg">
              {restaurant.tagline} Enjoy smoky party Jollof Rice, rich Egusi Soup, tender Asun
              Peppered Meat, and hand-steamed Moi Moi — ready for delivery across Leicester or
              collection from our kitchen.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#14452F] px-6 py-3 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#0D3020] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5962C]"
              >
                <span>Explore Our Menu</span>
                <ArrowRight className="h-4 w-4 text-[#E6C56B]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('order')}
                className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-[#14452F] px-6 py-3 text-sm font-semibold text-[#14452F] transition-colors hover:bg-[#F2ECE0] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5962C]"
              >
                Order Food Now
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E5DEC9] pt-6 text-sm text-[#52635A]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#9B731A]" />
                {restaurant.openingHours}
              </span>
              <span aria-hidden="true" className="text-[#C5962C]">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-[#9B731A]" />
                Delivery &amp; Collection
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] overflow-hidden rounded-2xl border border-[#E5DEC9] bg-[#EFE8D8]">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_nigerian_feast_1796301955516.jpg"
                  alt="Authentic Nigerian feast at Eddie's Kitchen featuring Jollof rice, fried plantain, Egusi soup, Moi Moi, and Asun meat"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover lg:h-full"
                />
              ) : (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-[#14452F] p-8 text-center text-[#FAF7F0]">
                  <p className="font-display text-3xl font-bold">{restaurant.name}</p>
                  <p className="mt-2 text-sm text-[#E6C56B]">Fresh Nigerian Cuisine in Leicester</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Dishes Section */}
      <section className="border-t border-[#E5DEC9] bg-[#F4EFE4]/60 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-[#9B731A]">Fresh From Our Pots</p>
              <h2 className="mt-1 font-display text-3xl font-bold text-[#13241B]">
                Favourite Kitchen Dishes
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14452F] underline decoration-[#C5962C] underline-offset-4 hover:text-[#0D3020] self-start sm:self-auto"
            >
              <span>View Full Menu ({availableMenu.length} dishes)</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredItems.map((item) => (
              <MenuCard
                key={item.id}
                item={item}
                quantityInBasket={getQty(item.id)}
                onAdd={onAdd}
                onUpdateQuantity={onUpdateQuantity}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Kitchen Hospitality & Easy WhatsApp Ordering Band */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 rounded-2xl bg-[#14452F] p-8 text-[#FAF7F0] sm:p-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#E6C56B]">Simple &amp; Personal Ordering</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white [text-wrap:balance]">
              Prepared to order in Leicester, confirmed directly on WhatsApp.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#E3DDD0]">
              Pick your meals, choose delivery or collection, and send your order straight to our
              kitchen on WhatsApp. No accounts or complicated checkout forms required.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => onNavigate('order')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#C5962C] px-5 py-2.5 text-sm font-semibold text-[#13241B] transition-colors hover:bg-[#D7A93D] whitespace-nowrap shrink-0"
              >
                Start Your Order
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#E6C56B]/50 px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#1D543B] whitespace-nowrap shrink-0"
              >
                Contact &amp; Directions
              </button>
            </div>
          </div>

          <div className="space-y-4 border-t border-[#245C42] pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#E6C56B]" />
              <div>
                <p className="font-semibold text-white">Kitchen Address</p>
                <p className="text-[#E3DDD0]">{restaurant.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#E6C56B]" />
              <div>
                <p className="font-semibold text-white">Telephone &amp; WhatsApp</p>
                <p className="text-[#E3DDD0]">{restaurant.phone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#E6C56B]" />
              <div>
                <p className="font-semibold text-white">Opening Hours</p>
                <p className="text-[#E3DDD0]">{restaurant.openingHours}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
