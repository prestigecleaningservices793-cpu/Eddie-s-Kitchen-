import type { PageRoute, RestaurantDetails } from '../types';

interface FooterProps {
  restaurant: RestaurantDetails;
  onNavigate: (page: PageRoute) => void;
}

export function Footer({ restaurant, onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#1D543B] bg-[#14452F] text-[#FAF7F0]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#FAF7F0]">{restaurant.name}</h2>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#E3DDD0]">
              {restaurant.tagline}
            </p>
          </div>

          <div className="text-sm leading-relaxed text-[#E3DDD0]">
            <h3 className="font-semibold text-[#E6C56B]">Visit &amp; Opening Hours</h3>
            <p className="mt-3">{restaurant.address}</p>
            <p className="mt-1">{restaurant.openingHours}</p>
            <p className="mt-1">
              Telephone:{' '}
              <a
                href={`tel:${restaurant.phone.replace(/\s+/g, '')}`}
                className="underline decoration-[#C5962C] underline-offset-4 hover:text-white"
              >
                {restaurant.phone}
              </a>
            </p>
            <p className="mt-1 text-[#E6C56B]">{restaurant.deliveryNote}</p>
          </div>

          <div className="text-sm">
            <h3 className="font-semibold text-[#E6C56B]">Quick Links</h3>
            <ul className="mt-3 space-y-2 text-[#E3DDD0]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-white hover:underline underline-offset-4"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="hover:text-white hover:underline underline-offset-4"
                >
                  Our Menu
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('order')}
                  className="hover:text-white hover:underline underline-offset-4"
                >
                  Order Food
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-white hover:underline underline-offset-4"
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#245C42] pt-6 text-xs text-[#C7C1B2] sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} {restaurant.name}. All rights reserved.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="font-medium text-[#E6C56B] hover:text-white hover:underline underline-offset-4"
          >
            Owner Dashboard
          </button>
        </div>
      </div>
    </footer>
  );
}
