import { useCallback, useEffect, useState } from 'react';
import { BasketDrawer } from './components/BasketDrawer';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AdminPage } from './pages/AdminPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { OrderPage } from './pages/OrderPage';
import type {
  BasketItem,
  MenuItem,
  PageRoute,
  RestaurantDetails,
  StorefrontData,
} from './types';
import { calculateBasketSummary } from './utils/format';

const DEFAULT_RESTAURANT: RestaurantDetails = {
  name: "Eddie's Kitchen",
  tagline: 'Authentic Nigerian home cooking freshly prepared in Leicester.',
  address: 'Flat 3, 1 Chatham, Leicester, LE1 6FA',
  phone: '07440 022013',
  whatsappNumber: '447440022013',
  openingHours: 'Daily, 9:00am–9:00pm',
  deliveryNote: 'Delivery available across Leicester · Collection welcome',
};

function getInitialRoute(): PageRoute {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'menu' || hash === 'order' || hash === 'contact' || hash === 'admin') {
    return hash;
  }
  return 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>(getInitialRoute);
  const [restaurant, setRestaurant] = useState<RestaurantDetails>(DEFAULT_RESTAURANT);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [basket, setBasket] = useState<BasketItem[]>([]);
  const [basketDrawerOpen, setBasketDrawerOpen] = useState(false);

  const fetchStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) throw new Error('Failed to load storefront');
      const data = (await res.json()) as StorefrontData;
      setRestaurant(data.restaurant);
      setMenu(data.menu);
      setLoadError('');

      // Sync basket items with latest prices & availability
      setBasket((prev) =>
        prev
          .map((entry) => {
            const latest = data.menu.find((m) => m.id === entry.menuItem.id);
            if (!latest || !latest.available) return null;
            return { menuItem: latest, quantity: entry.quantity };
          })
          .filter((x): x is BasketItem => x !== null)
      );
    } catch {
      setLoadError('Unable to load menu right now. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStorefront();
  }, [fetchStorefront]);

  useEffect(() => {
    const onHashChange = () => setCurrentPage(getInitialRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (page: PageRoute) => {
    setCurrentPage(page);
    window.location.hash = page === 'home' ? '' : page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToBasket = (item: MenuItem) => {
    setBasket((prev) => {
      const existing = prev.find((b) => b.menuItem.id === item.id);
      if (existing) {
        return prev.map((b) =>
          b.menuItem.id === item.id ? { ...b, quantity: Math.min(99, b.quantity + 1) } : b
        );
      }
      return [...prev, { menuItem: item, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (menuItemId: string, delta: number) => {
    setBasket((prev) =>
      prev
        .map((b) =>
          b.menuItem.id === menuItemId ? { ...b, quantity: b.quantity + delta } : b
        )
        .filter((b) => b.quantity > 0)
    );
  };

  const handleRemoveItem = (menuItemId: string) => {
    setBasket((prev) => prev.filter((b) => b.menuItem.id !== menuItemId));
  };

  const handleClearBasket = () => {
    setBasket([]);
  };

  const { totalCount } = calculateBasketSummary(basket);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F0] text-[#13241B]">
      <Navbar
        businessName={restaurant.name}
        currentPage={currentPage}
        basketCount={totalCount}
        onNavigate={navigate}
        onOpenBasket={() => setBasketDrawerOpen(true)}
      />

      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-6xl px-4 py-20 text-center text-base text-[#52635A]">
            Loading Eddie&apos;s Kitchen menu...
          </div>
        ) : loadError ? (
          <div className="mx-auto max-w-xl px-4 py-16 text-center">
            <p className="font-display text-2xl font-semibold text-[#13241B]">Menu Unavailable</p>
            <p className="mt-2 text-sm text-[#52635A]">{loadError}</p>
            <button
              type="button"
              onClick={fetchStorefront}
              className="mt-5 inline-flex min-h-[42px] items-center rounded-lg bg-[#14452F] px-5 py-2 text-sm font-semibold text-[#FAF7F0]"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            {currentPage === 'home' && (
              <HomePage
                restaurant={restaurant}
                menu={menu}
                basket={basket}
                onAdd={handleAddToBasket}
                onUpdateQuantity={handleUpdateQuantity}
                onNavigate={navigate}
              />
            )}
            {currentPage === 'menu' && (
              <MenuPage
                menu={menu}
                basket={basket}
                onAdd={handleAddToBasket}
                onUpdateQuantity={handleUpdateQuantity}
                onNavigate={navigate}
              />
            )}
            {currentPage === 'order' && (
              <OrderPage
                restaurant={restaurant}
                menu={menu}
                basket={basket}
                onAdd={handleAddToBasket}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveItem={handleRemoveItem}
                onClearBasket={handleClearBasket}
              />
            )}
            {currentPage === 'contact' && (
              <ContactPage restaurant={restaurant} onNavigate={navigate} />
            )}
            {currentPage === 'admin' && <AdminPage onStoreUpdated={fetchStorefront} />}
          </>
        )}
      </main>

      <Footer restaurant={restaurant} onNavigate={navigate} />

      <BasketDrawer
        open={basketDrawerOpen}
        basket={basket}
        onClose={() => setBasketDrawerOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onProceedToOrder={() => {
          setBasketDrawerOpen(false);
          navigate('order');
        }}
      />
    </div>
  );
}
