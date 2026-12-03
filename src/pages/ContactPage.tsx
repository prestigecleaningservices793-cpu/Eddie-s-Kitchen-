import { Clock, ExternalLink, MapPin, MessageCircle, Phone, Truck } from 'lucide-react';
import type { PageRoute, RestaurantDetails } from '../types';

interface ContactPageProps {
  restaurant: RestaurantDetails;
  onNavigate: (page: PageRoute) => void;
}

export function ContactPage({ restaurant, onNavigate }: ContactPageProps) {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(restaurant.address)}`;
  const whatsappUrl = `https://wa.me/${(restaurant.whatsappNumber || '447440022013').replace(/\D/g, '')}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-[#E5DEC9] pb-6">
        <p className="text-sm font-medium text-[#9B731A]">Visit or Message Us</p>
        <h1 className="mt-1 font-display text-4xl font-bold text-[#13241B]">Contact Us</h1>
        <p className="mt-2 max-w-2xl text-base text-[#52635A]">
          Questions about our dishes, large family trays, or delivery areas in Leicester? Call us
          or message us directly on WhatsApp.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-[#E5DEC9] bg-white p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-[#13241B]">
              {restaurant.name}
            </h2>

            <dl className="mt-6 space-y-5 text-sm">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F2ECE0] text-[#14452F]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <dt className="font-semibold text-[#13241B]">Address</dt>
                  <dd className="mt-0.5 text-[#52635A]">{restaurant.address}</dd>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 font-medium text-[#14452F] underline decoration-[#C5962C] underline-offset-4 hover:text-[#0D3020]"
                  >
                    <span>Open in Google Maps</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F2ECE0] text-[#14452F]">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <dt className="font-semibold text-[#13241B]">Telephone</dt>
                  <dd className="mt-0.5">
                    <a
                      href={`tel:${restaurant.phone.replace(/\s+/g, '')}`}
                      className="text-[#14452F] font-medium hover:underline underline-offset-4"
                    >
                      {restaurant.phone}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F2ECE0] text-[#14452F]">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <dt className="font-semibold text-[#13241B]">Opening Hours</dt>
                  <dd className="mt-0.5 text-[#52635A]">{restaurant.openingHours}</dd>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F2ECE0] text-[#14452F]">
                  <Truck className="h-5 w-5" />
                </div>
                <div>
                  <dt className="font-semibold text-[#13241B]">Delivery &amp; Collection</dt>
                  <dd className="mt-0.5 text-[#52635A]">{restaurant.deliveryNote}</dd>
                </div>
              </div>
            </dl>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl bg-[#14452F] p-6 text-[#FAF7F0] sm:p-8">
            <h2 className="font-display text-2xl font-bold text-white">
              Message Us on WhatsApp
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#E3DDD0]">
              For the quickest reply on meal availability, custom portions, or event catering in
              Leicester, reach our kitchen directly on WhatsApp.
            </p>

            <div className="mt-6 space-y-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#C5962C] px-5 py-3 text-sm font-semibold text-[#13241B] transition-colors hover:bg-[#D7A93D]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Chat on WhatsApp ({restaurant.phone})</span>
              </a>

              <a
                href={`tel:${restaurant.phone.replace(/\s+/g, '')}`}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-[#E6C56B]/50 px-5 py-3 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#1D543B]"
              >
                <Phone className="h-4 w-4 text-[#E6C56B]" />
                <span>Call {restaurant.phone}</span>
              </a>

              <button
                type="button"
                onClick={() => onNavigate('order')}
                className="flex min-h-[44px] w-full items-center justify-center rounded-lg px-5 py-2.5 text-sm font-medium text-[#E6C56B] underline underline-offset-4 hover:text-white"
              >
                Or build your food order online
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
