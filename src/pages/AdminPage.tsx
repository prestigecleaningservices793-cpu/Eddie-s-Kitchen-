import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  ImagePlus,
  Lock,
  LogOut,
  Plus,
  Save,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import type {
  AdminAuthMode,
  MenuItem,
  OrderRecord,
  RestaurantDetails,
} from '../types';
import { DishVisual } from '../components/DishVisual';
import { formatPrice } from '../utils/format';

interface AdminPageProps {
  onStoreUpdated: () => Promise<void>;
}

type AdminTab = 'menu' | 'restaurant' | 'orders';

interface MenuDraft {
  name: string;
  description: string;
  category: string;
  priceText: string;
  imageUrl: string;
  available: boolean;
}

function toDraft(item: MenuItem): MenuDraft {
  return {
    name: item.name,
    description: item.description,
    category: item.category,
    priceText: item.price !== null ? item.price.toFixed(2) : '',
    imageUrl: item.imageUrl,
    available: item.available,
  };
}

export function AdminPage({ onStoreUpdated }: AdminPageProps) {
  const [authMode, setAuthMode] = useState<AdminAuthMode | null>(null);
  const [token, setToken] = useState<string>('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('menu');
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [drafts, setDrafts] = useState<Record<string, MenuDraft>>({});
  const [restaurant, setRestaurant] = useState<RestaurantDetails | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add new dish state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Main Dishes');
  const [newPriceText, setNewPriceText] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [addingDish, setAddingDish] = useState(false);

  useEffect(() => {
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: { mode?: AdminAuthMode }) => {
        setAuthMode(data.mode ?? 'claimed');
      })
      .catch(() => setAuthMode('claimed'));
  }, []);

  const flashSuccess = (msg: string) => {
    setErrorMessage('');
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 3500);
  };

  const loadDashboard = async (bearerToken: string) => {
    const res = await fetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${bearerToken}` },
    });
    if (res.status === 401) {
      setToken('');
      return;
    }
    const data = (await res.json()) as {
      restaurant: RestaurantDetails;
      menu: MenuItem[];
      orders: OrderRecord[];
    };
    setRestaurant(data.restaurant);
    setMenu(data.menu);
    const nextDrafts: Record<string, MenuDraft> = {};
    for (const item of data.menu) {
      nextDrafts[item.id] = toDraft(item);
    }
    setDrafts(nextDrafts);
    setOrders(data.orders);
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (authMode === 'unclaimed') {
      if (password.length < 6) {
        setAuthError('Please choose a password of at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthLoading(true);
    try {
      const endpoint = authMode === 'unclaimed' ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setToken(data.token);
      setPassword('');
      setConfirmPassword('');
      setAuthMode('claimed');
      await loadDashboard(data.token);
    } catch {
      setAuthError('Unable to reach the server. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const uploadPhotoFile = async (file: File): Promise<string | null> => {
    if (file.size > 4 * 1024 * 1024) {
      setErrorMessage('Please choose an image smaller than 4 MB.');
      return null;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ dataUrl }),
    });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      setErrorMessage(data.error || 'Photo upload failed.');
      return null;
    }
    return data.url;
  };

  const handleDraftChange = (id: string, patch: Partial<MenuDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }));
  };

  const handlePhotoUploadForItem = async (id: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    const uploadedUrl = await uploadPhotoFile(file);
    if (uploadedUrl) {
      handleDraftChange(id, { imageUrl: uploadedUrl });
      flashSuccess('Photo uploaded. Click "Save Dish" to publish it.');
    }
  };

  const handlePhotoUploadForNew = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    const uploadedUrl = await uploadPhotoFile(file);
    if (uploadedUrl) {
      setNewImageUrl(uploadedUrl);
      flashSuccess('Photo ready for your new dish.');
    }
  };

  const handleSaveDish = async (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setErrorMessage('');
    setSavingId(id);

    const parsedPrice =
      draft.priceText.trim() === '' ? null : Number(draft.priceText.trim());
    if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
      setErrorMessage(`Please enter a valid price for "${draft.name}".`);
      setSavingId(null);
      return;
    }

    try {
      const res = await fetch(`/api/admin/menu/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: draft.name,
          description: draft.description,
          category: draft.category,
          price: parsedPrice,
          imageUrl: draft.imageUrl,
          available: draft.available,
        }),
      });
      const data = (await res.json()) as { menu?: MenuItem[]; error?: string };
      if (!res.ok || !data.menu) {
        setErrorMessage(data.error || 'Failed to save dish.');
        return;
      }
      setMenu(data.menu);
      const nextDrafts: Record<string, MenuDraft> = {};
      for (const m of data.menu) nextDrafts[m.id] = toDraft(m);
      setDrafts(nextDrafts);
      await onStoreUpdated();
      flashSuccess(`Saved "${draft.name}".`);
    } catch {
      setErrorMessage('Network error while saving changes.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteDish = async (id: string) => {
    setErrorMessage('');
    try {
      const res = await fetch(`/api/admin/menu/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { menu?: MenuItem[]; error?: string };
      if (!res.ok || !data.menu) {
        setErrorMessage(data.error || 'Could not remove dish.');
        return;
      }
      setMenu(data.menu);
      const nextDrafts: Record<string, MenuDraft> = {};
      for (const m of data.menu) nextDrafts[m.id] = toDraft(m);
      setDrafts(nextDrafts);
      setConfirmDeleteId(null);
      await onStoreUpdated();
      flashSuccess('Dish removed from menu.');
    } catch {
      setErrorMessage('Network error while removing dish.');
    }
  };

  const handleAddDish = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!newName.trim()) {
      setErrorMessage('Please enter a dish name.');
      return;
    }

    const parsedPrice = newPriceText.trim() === '' ? null : Number(newPriceText.trim());
    if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
      setErrorMessage('Please enter a valid numeric price or leave it blank.');
      return;
    }

    setAddingDish(true);
    try {
      const res = await fetch('/api/admin/menu', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newName.trim(),
          category: newCategory.trim() || 'Main Dishes',
          price: parsedPrice,
          description: newDescription.trim(),
          imageUrl: newImageUrl.trim(),
        }),
      });
      const data = (await res.json()) as { menu?: MenuItem[]; error?: string };
      if (!res.ok || !data.menu) {
        setErrorMessage(data.error || 'Could not add dish.');
        return;
      }
      setMenu(data.menu);
      const nextDrafts: Record<string, MenuDraft> = {};
      for (const m of data.menu) nextDrafts[m.id] = toDraft(m);
      setDrafts(nextDrafts);
      setNewName('');
      setNewPriceText('');
      setNewDescription('');
      setNewImageUrl('');
      setShowAddForm(false);
      await onStoreUpdated();
      flashSuccess('New dish added to the menu.');
    } catch {
      setErrorMessage('Network error while adding dish.');
    } finally {
      setAddingDish(false);
    }
  };

  const handleSaveRestaurant = async (e: FormEvent) => {
    e.preventDefault();
    if (!restaurant) return;
    setErrorMessage('');
    try {
      const res = await fetch('/api/admin/restaurant', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(restaurant),
      });
      const data = (await res.json()) as { restaurant?: RestaurantDetails; error?: string };
      if (!res.ok || !data.restaurant) {
        setErrorMessage(data.error || 'Could not update restaurant details.');
        return;
      }
      setRestaurant(data.restaurant);
      await onStoreUpdated();
      flashSuccess('Restaurant details updated.');
    } catch {
      setErrorMessage('Network error while saving restaurant details.');
    }
  };

  if (authMode === null) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-[#52635A]">
        Loading Owner Dashboard...
      </div>
    );
  }

  // Unauthenticated view: First-run password claim OR Sign-in form
  if (!token) {
    return (
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-[#E5DEC9] bg-white p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F2ECE0] text-[#14452F]">
            <Lock className="h-5 w-5" />
          </div>

          <h1 className="mt-5 font-display text-2xl font-bold text-[#13241B]">
            {authMode === 'unclaimed' ? 'Create Owner Password' : 'Owner Dashboard Sign In'}
          </h1>
          <p className="mt-2 text-sm text-[#52635A]">
            {authMode === 'unclaimed'
              ? 'Choose a private password to protect your menu, prices, and restaurant settings.'
              : 'Enter your owner password to update menu prices, photos, and opening hours.'}
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="ownerPassword" className="block text-sm font-medium text-[#13241B]">
                Password
              </label>
              <input
                id="ownerPassword"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={authMode === 'unclaimed' ? 'At least 6 characters' : 'Enter password'}
                className="mt-1.5 h-11 w-full rounded-lg border border-[#D9CFB8] bg-[#FAF7F0]/50 px-3.5 text-sm text-[#13241B] focus:border-[#14452F] focus:bg-white focus:outline-none"
              />
            </div>

            {authMode === 'unclaimed' && (
              <div>
                <label
                  htmlFor="confirmOwnerPassword"
                  className="block text-sm font-medium text-[#13241B]"
                >
                  Confirm Password
                </label>
                <input
                  id="confirmOwnerPassword"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#D9CFB8] bg-[#FAF7F0]/50 px-3.5 text-sm text-[#13241B] focus:border-[#14452F] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#14452F] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#0D3020] disabled:opacity-50"
            >
              {authLoading
                ? 'Please wait...'
                : authMode === 'unclaimed'
                  ? 'Save Password & Open Dashboard'
                  : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5DEC9] pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-[#9B731A]">Eddie&apos;s Kitchen</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#13241B]">
            Owner Dashboard
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setToken('')}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D9CFB8] bg-white px-4 py-2 text-sm font-medium text-[#13241B] hover:bg-[#F2ECE0] self-start sm:self-auto"
        >
          <LogOut className="h-4 w-4 text-[#52635A]" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-1.5 rounded-xl bg-[#EFE8D8] p-1.5 sm:inline-flex">
        <button
          type="button"
          onClick={() => setActiveTab('menu')}
          className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'menu' ? 'bg-white text-[#14452F] shadow-sm' : 'text-[#52635A] hover:text-[#13241B]'
          }`}
        >
          Menu &amp; Prices ({menu.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('restaurant')}
          className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'restaurant'
              ? 'bg-white text-[#14452F] shadow-sm'
              : 'text-[#52635A] hover:text-[#13241B]'
          }`}
        >
          Restaurant Info &amp; Hours
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'orders' ? 'bg-white text-[#14452F] shadow-sm' : 'text-[#52635A] hover:text-[#13241B]'
          }`}
        >
          Recent Orders ({orders.length})
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="mt-5 flex items-center gap-2 rounded-lg border border-[#14452F]/30 bg-[#EBF5EE] px-4 py-3 text-sm font-medium text-[#14452F]"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]"
        >
          {errorMessage}
        </div>
      )}

      {/* TAB 1: MENU & PRICES */}
      {activeTab === 'menu' && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[#52635A]">
              Enter a price in pounds (for example <span className="font-semibold text-[#13241B]">12.50</span>) and
              click <span className="font-semibold text-[#13241B]">Save Dish</span>. Leave price blank to show
              &ldquo;Price TBC&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#14452F] px-4 py-2 text-sm font-semibold text-[#FAF7F0] hover:bg-[#0D3020]"
            >
              <Plus className="h-4 w-4 text-[#E6C56B]" />
              <span>{showAddForm ? 'Close Add Form' : 'Add New Dish'}</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddDish}
              className="rounded-xl border border-[#14452F]/30 bg-white p-6"
            >
              <h2 className="font-display text-xl font-semibold text-[#13241B]">
                Add a New Food Item
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label htmlFor="newDishName" className="block text-xs font-medium text-[#52635A]">
                    Dish Name *
                  </label>
                  <input
                    id="newDishName"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Yam Porridge"
                    className="mt-1 h-10 w-full rounded-lg border border-[#D9CFB8] px-3 text-sm text-[#13241B]"
                  />
                </div>
                <div>
                  <label htmlFor="newDishCat" className="block text-xs font-medium text-[#52635A]">
                    Category
                  </label>
                  <input
                    id="newDishCat"
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="e.g. Rice Dishes"
                    className="mt-1 h-10 w-full rounded-lg border border-[#D9CFB8] px-3 text-sm text-[#13241B]"
                  />
                </div>
                <div>
                  <label htmlFor="newDishPrice" className="block text-xs font-medium text-[#52635A]">
                    Price (£) — Optional
                  </label>
                  <input
                    id="newDishPrice"
                    type="number"
                    step="0.01"
                    min="0"
                    value={newPriceText}
                    onChange={(e) => setNewPriceText(e.target.value)}
                    placeholder="Leave blank for TBC"
                    className="mt-1 h-10 w-full rounded-lg border border-[#D9CFB8] px-3 text-sm text-[#13241B] tabular-nums"
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="newDishDesc" className="block text-xs font-medium text-[#52635A]">
                    Short Description
                  </label>
                  <textarea
                    id="newDishDesc"
                    rows={2}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Describe ingredients or portion style..."
                    className="mt-1 w-full rounded-lg border border-[#D9CFB8] px-3 py-2 text-sm text-[#13241B]"
                  />
                </div>
                <div>
                  <label htmlFor="newDishImg" className="block text-xs font-medium text-[#52635A]">
                    Food Photograph (Upload or Paste URL)
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      id="newDishImg"
                      type="text"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="/uploads/... or https://..."
                      className="h-10 flex-1 rounded-lg border border-[#D9CFB8] px-3 text-sm text-[#13241B]"
                    />
                    <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#14452F] px-3 text-xs font-semibold text-[#14452F] hover:bg-[#F2ECE0] whitespace-nowrap">
                      <ImagePlus className="h-4 w-4" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePhotoUploadForNew}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium text-[#52635A] hover:text-[#13241B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingDish}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#14452F] px-5 py-2 text-sm font-semibold text-[#FAF7F0] hover:bg-[#0D3020] disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  <span>{addingDish ? 'Adding...' : 'Add Dish to Menu'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="space-y-4">
            {menu.map((item) => {
              const draft = drafts[item.id] ?? toDraft(item);
              const isConfirmingDelete = confirmDeleteId === item.id;
              return (
                <div
                  key={item.id}
                  className="grid gap-5 rounded-xl border border-[#E5DEC9] bg-white p-5 md:grid-cols-12"
                >
                  <div className="md:col-span-3">
                    <DishVisual
                      imageUrl={draft.imageUrl}
                      illustrationKey={item.illustrationKey}
                      name={draft.name}
                      className="aspect-[4/3] w-full rounded-lg border border-[#EFE8D8]"
                    />
                    <label className="mt-2.5 flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#D9CFB8] bg-[#FAF7F0] px-3 py-1.5 text-xs font-semibold text-[#14452F] hover:bg-[#EFE8D8]">
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>Change Photo</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handlePhotoUploadForItem(item.id, e)}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="space-y-3 md:col-span-9">
                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <label className="block text-xs font-medium text-[#52635A]">Dish Name</label>
                        <input
                          type="text"
                          value={draft.name}
                          onChange={(e) => handleDraftChange(item.id, { name: e.target.value })}
                          className="mt-1 h-10 w-full rounded-lg border border-[#D9CFB8] px-3 text-sm font-semibold text-[#13241B]"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-xs font-medium text-[#52635A]">Category</label>
                        <input
                          type="text"
                          value={draft.category}
                          onChange={(e) => handleDraftChange(item.id, { category: e.target.value })}
                          className="mt-1 h-10 w-full rounded-lg border border-[#D9CFB8] px-3 text-sm text-[#13241B]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-medium text-[#52635A]">Price (£)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={draft.priceText}
                          onChange={(e) =>
                            handleDraftChange(item.id, { priceText: e.target.value })
                          }
                          placeholder="TBC"
                          className="mt-1 h-10 w-full rounded-lg border border-[#D9CFB8] px-3 text-sm font-semibold text-[#14452F] tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-7">
                        <label className="block text-xs font-medium text-[#52635A]">
                          Description
                        </label>
                        <input
                          type="text"
                          value={draft.description}
                          onChange={(e) =>
                            handleDraftChange(item.id, { description: e.target.value })
                          }
                          className="mt-1 h-10 w-full rounded-lg border border-[#D9CFB8] px-3 text-sm text-[#13241B]"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label className="block text-xs font-medium text-[#52635A]">
                          Photo URL (optional)
                        </label>
                        <input
                          type="text"
                          value={draft.imageUrl}
                          onChange={(e) =>
                            handleDraftChange(item.id, { imageUrl: e.target.value })
                          }
                          placeholder="Uses dish illustration if blank"
                          className="mt-1 h-10 w-full rounded-lg border border-[#D9CFB8] px-3 text-xs text-[#52635A]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE8D8] pt-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#13241B]">
                        <input
                          type="checkbox"
                          checked={draft.available}
                          onChange={(e) =>
                            handleDraftChange(item.id, { available: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-[#D9CFB8] accent-[#14452F]"
                        />
                        <span>Available on customer menu</span>
                      </label>

                      <div className="flex flex-wrap items-center gap-2">
                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-[#991B1B]">
                              Remove permanently?
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteDish(item.id)}
                              className="min-h-[36px] rounded-lg bg-[#991B1B] px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              Yes, Remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] rounded-lg border border-[#D9CFB8] px-3 py-1.5 text-xs font-medium text-[#52635A]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E5DEC9] px-3 py-1.5 text-xs font-medium text-[#7A3B2E] hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={savingId === item.id}
                          onClick={() => handleSaveDish(item.id)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#14452F] px-4 py-1.5 text-xs font-semibold text-[#FAF7F0] hover:bg-[#0D3020] disabled:opacity-50"
                        >
                          <Save className="h-3.5 w-3.5 text-[#E6C56B]" />
                          <span>{savingId === item.id ? 'Saving...' : 'Save Dish'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: RESTAURANT INFO & HOURS */}
      {activeTab === 'restaurant' && restaurant && (
        <form
          onSubmit={handleSaveRestaurant}
          className="mt-6 max-w-2xl rounded-xl border border-[#E5DEC9] bg-white p-6 sm:p-8"
        >
          <h2 className="font-display text-2xl font-semibold text-[#13241B]">
            Restaurant Contact &amp; Hours
          </h2>
          <p className="mt-1 text-sm text-[#52635A]">
            Changes saved here update your Home, Contact Us, and WhatsApp order settings immediately.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#13241B]">Business Name</label>
              <input
                type="text"
                required
                value={restaurant.name}
                onChange={(e) => setRestaurant({ ...restaurant, name: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D9CFB8] px-3.5 text-sm text-[#13241B]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#13241B]">Short Tagline</label>
              <input
                type="text"
                value={restaurant.tagline}
                onChange={(e) => setRestaurant({ ...restaurant, tagline: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D9CFB8] px-3.5 text-sm text-[#13241B]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#13241B]">Address</label>
              <input
                type="text"
                required
                value={restaurant.address}
                onChange={(e) => setRestaurant({ ...restaurant, address: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D9CFB8] px-3.5 text-sm text-[#13241B]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-[#13241B]">
                  Display Telephone
                </label>
                <input
                  type="text"
                  required
                  value={restaurant.phone}
                  onChange={(e) => setRestaurant({ ...restaurant, phone: e.target.value })}
                  className="mt-1 h-11 w-full rounded-lg border border-[#D9CFB8] px-3.5 text-sm text-[#13241B]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#13241B]">
                  WhatsApp International Number
                </label>
                <input
                  type="text"
                  required
                  value={restaurant.whatsappNumber}
                  onChange={(e) =>
                    setRestaurant({ ...restaurant, whatsappNumber: e.target.value })
                  }
                  placeholder="447440022013"
                  className="mt-1 h-11 w-full rounded-lg border border-[#D9CFB8] px-3.5 text-sm text-[#13241B] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#13241B]">Opening Hours</label>
              <input
                type="text"
                required
                value={restaurant.openingHours}
                onChange={(e) => setRestaurant({ ...restaurant, openingHours: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D9CFB8] px-3.5 text-sm text-[#13241B]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#13241B]">Delivery Note</label>
              <input
                type="text"
                value={restaurant.deliveryNote}
                onChange={(e) => setRestaurant({ ...restaurant, deliveryNote: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D9CFB8] px-3.5 text-sm text-[#13241B]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#14452F] px-6 py-2.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#0D3020]"
          >
            <Save className="h-4 w-4 text-[#E6C56B]" />
            <span>Save Restaurant Details</span>
          </button>
        </form>
      )}

      {/* TAB 3: RECENT ORDERS */}
      {activeTab === 'orders' && (
        <div className="mt-6">
          {orders.length === 0 ? (
            <div className="rounded-xl border border-[#E5DEC9] bg-white p-10 text-center">
              <UtensilsCrossed className="mx-auto h-8 w-8 text-[#52635A]" />
              <p className="mt-3 font-display text-lg font-semibold text-[#13241B]">
                No orders prepared yet
              </p>
              <p className="mt-1 text-sm text-[#52635A]">
                When customers click Place Order, their order summary will appear here as well as
                opening in WhatsApp.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border border-[#E5DEC9] bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE8D8] pb-3">
                    <div className="text-sm">
                      <span className="font-bold text-[#14452F] tabular-nums">{order.id}</span>
                      <span className="mx-2 text-[#C5962C]">·</span>
                      <span className="font-semibold text-[#13241B]">{order.customerName}</span>
                      <span className="mx-2 text-[#C5962C]">·</span>
                      <span className="text-[#52635A] tabular-nums">{order.customerPhone}</span>
                    </div>
                    <div className="text-xs text-[#52635A] tabular-nums">
                      {order.orderType === 'delivery' ? 'Delivery' : 'Collection'} ·{' '}
                      {new Date(order.createdAt).toLocaleString('en-GB')}
                    </div>
                  </div>

                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <ul className="space-y-1 text-sm text-[#13241B]">
                      {order.items.map((item) => (
                        <li key={item.id} className="tabular-nums">
                          {item.quantity}x {item.name}{' '}
                          <span className="text-[#52635A]">
                            ({item.unitPrice !== null ? formatPrice(item.unitPrice * item.quantity) : 'TBC'})
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="text-sm text-[#52635A]">
                      <p>
                        <span className="font-medium text-[#13241B]">Address:</span>{' '}
                        {order.deliveryAddress}
                      </p>
                      {order.specialInstructions && (
                        <p className="mt-1">
                          <span className="font-medium text-[#13241B]">Notes:</span>{' '}
                          {order.specialInstructions}
                        </p>
                      )}
                      <p className="mt-2 font-semibold text-[#14452F] tabular-nums">
                        Total:{' '}
                        {order.configuredSubtotal > 0
                          ? `${formatPrice(order.configuredSubtotal)}${order.hasUnpricedItems ? ' (+ TBC items)' : ''}`
                          : 'Price TBC'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
