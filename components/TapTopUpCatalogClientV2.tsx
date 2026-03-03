'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

interface TapTopUpSecondaryForm {
  value: string;
  name: string;
}

export interface TapTopUpCatalogClientGameV2 {
  code: string;
  name: string;
  category: string;
  status: string;
  imageUrl: string;
  secondaryForm?: TapTopUpSecondaryForm[];
  skus: Array<{
    gameCode: string;
    sku: string;
    skuName: string;
    status: string;
    price: number;
  }>;
}

interface TapTopUpCatalogClientV2Props {
  games: TapTopUpCatalogClientGameV2[];
  sourceUrl: string;
}

interface SelectedSku {
  game: TapTopUpCatalogClientGameV2;
  sku: {
    gameCode: string;
    sku: string;
    skuName: string;
    status: string;
    price: number;
  };
}

export default function TapTopUpCatalogClientV2({
  games,
  sourceUrl,
}: TapTopUpCatalogClientV2Props) {
  const router = useRouter();
  const [selectedGame, setSelectedGame] = useState<TapTopUpCatalogClientGameV2 | null>(null);
  const [selectedSku, setSelectedSku] = useState<SelectedSku | null>(null);
  const [isOrdering, setIsOrdering] = useState(false);
  const [orderResult, setOrderResult] = useState<{ success: boolean; message?: string; error?: string } | null>(null);
  const [formData, setFormData] = useState({
    userId: '',
    secondaryForm: '',
  });

  const handleGameClick = (game: TapTopUpCatalogClientGameV2) => {
    // Navigate to Codashop-style page instead of showing modal
    router.push(`/homepage-v2/${game.code}`);
  };

  const handleBuyClick = (game: TapTopUpCatalogClientGameV2, sku: typeof game.skus[0]) => {
    console.log('🛒 [Homepage V2] Buy button clicked:', {
      game: game.name,
      gameCode: game.code,
      sku: sku.sku,
      skuName: sku.skuName,
      price: sku.price,
      timestamp: new Date().toISOString()
    });
    setSelectedSku({ game, sku });
    setOrderResult(null);
    setFormData({ userId: '', secondaryForm: '' });
  };

  const handleCreateOrder = async () => {
    if (!selectedSku) return;

    const { game, sku } = selectedSku;
    
    if (!formData.userId.trim()) {
      console.warn('⚠️ [Homepage V2] User ID is required');
      setOrderResult({
        success: false,
        error: 'User ID is required'
      });
      return;
    }

    setIsOrdering(true);
    setOrderResult(null);

    // Generate unique merchant transaction ID
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 11).toUpperCase();
    const merchantTxnId = `TTU${timestamp}${randomStr}`;

    // Get the selected zone name for logging
    const selectedZone = game.secondaryForm?.find(z => z.value === formData.secondaryForm);
    
    const orderPayload = {
      sku: Number(sku.sku),
      userId: formData.userId.trim(),
      secondaryForm: formData.secondaryForm.trim() || '',
      price: sku.price || 0,
      merchantTxnId: merchantTxnId,
    };

    console.log('🚀 [Homepage V2] Creating order:', {
      game: game.name,
      gameCode: game.code,
      sku: sku.sku,
      skuName: sku.skuName,
      userId: formData.userId.trim(),
      zone: selectedZone ? `${selectedZone.name} (${selectedZone.value})` : 'None',
      zoneValue: formData.secondaryForm || '(empty)',
      payload: orderPayload,
      timestamp: new Date().toISOString()
    });

    try {
      // Call our API route which proxies to TapTopUp
      const apiRouteUrl = '/api/taptopup/order';
      
      console.log('🌐 [Homepage V2] Calling API route:', {
        url: apiRouteUrl,
        payload: orderPayload,
        timestamp: new Date().toISOString()
      });

      const response = await fetch(apiRouteUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderPayload),
      });

      const data = await response.json();

      console.log('📦 [Homepage V2] Order response:', {
        status: response.status,
        success: data.success,
        message: data.message,
        response: data.response,
        error: data.error,
        timestamp: new Date().toISOString()
      });

      // Handle TapTopUp response (may have success: false for business logic like "Not enough balance")
      if (data.success) {
        console.log('✅ [Homepage V2] Order created successfully:', {
          merchantTxnId: data.merchantTxnId,
          orderId: data.response?.orderId,
          uuid: data.response?.uuid,
          status: data.response?.status
        });
        setOrderResult({
          success: true,
          message: data.message || 'Order created successfully!'
        });
        // Reset form after successful order
        setTimeout(() => {
          setFormData({ userId: '', secondaryForm: '' });
          setSelectedSku(null);
        }, 3000);
      } else {
        // TapTopUp returned success: false (e.g., "Not enough balance")
        // This is a valid business logic response, not an error
        console.log('⚠️ [Homepage V2] Order response (success: false):', {
          message: data.message,
          error: data.error,
          response: data.response
        });
        setOrderResult({
          success: false,
          error: data.message || data.error?.message || 'Order request was not successful'
        });
      }
    } catch (error: any) {
      console.error('💥 [Homepage V2] Network error:', {
        error: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString()
      });
      setOrderResult({
        success: false,
        error: error.message || 'Failed to create order'
      });
    } finally {
      setIsOrdering(false);
    }
  };

  return (
    <section className="py-12">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        <header className="text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
            TapTopUp Catalogue V2
          </p>
          <h2 className="mt-2 text-3xl font-bold text-gray-900 sm:text-4xl">All Games &amp; SKUs</h2>
          <p className="mt-3 text-base text-gray-600">
            Live data pulled from TapTopUp. Create orders without login required.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {games.map((game) => {
            const skuCount = game.skus.length;
            const activeSkuCount = game.skus.filter(
              (sku) => sku.status.toLowerCase() === 'on'
            ).length;

            return (
              <article
                key={game.code}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-lg cursor-pointer"
                onClick={() => handleGameClick(game)}
              >
                <div className="relative h-44 w-full bg-gray-100">
                  <Image
                    src={game.imageUrl}
                    alt={game.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between space-y-4 p-6">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 cursor-pointer" onClick={() => handleGameClick(game)}>
                        <h3 className="text-xl font-semibold text-gray-900 hover:text-blue-600 transition-colors">{game.name}</h3>
                        <p className="mt-1 text-sm text-gray-500">
                          Code: <span className="font-mono text-gray-700">{game.code}</span>
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                          game.status.toLowerCase() === 'on'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {game.status}
                      </span>
                    </div>

                    <p className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      {game.category}
                    </p>

                    {game.secondaryForm && game.secondaryForm.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs font-medium text-gray-600">Available Zones:</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {game.secondaryForm.length} zone{game.secondaryForm.length !== 1 ? 's' : ''} available
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <span>
                      {activeSkuCount} active SKU{activeSkuCount === 1 ? '' : 's'}
                    </span>
                    <span>{skuCount} total</span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleGameClick(game);
                    }}
                    className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  >
                    Top Up Now
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <footer className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-center text-xs text-gray-500">
          Data source: TapTopUp API ({sourceUrl})
        </footer>
      </div>

      {/* SKU Modal */}
      {selectedGame && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <header className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {selectedGame.name}
                </h3>
                <p className="text-sm text-gray-500">
                  SKU catalogue for code <span className="font-mono">{selectedGame.code}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGame(null)}
                className="rounded-full p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                aria-label="Close"
              >
                ×
              </button>
            </header>

            <div className="overflow-y-auto px-6 py-4">
              {selectedGame.skus.length === 0 ? (
                <p className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
                  No SKUs available for this game.
                </p>
              ) : (
                <ul className="space-y-3">
                  {selectedGame.skus.map((sku) => (
                    <li
                      key={`${selectedGame.code}-${sku.sku}`}
                      className="rounded-xl border border-gray-200 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex-1">
                          <h4 className="text-base font-semibold text-gray-900">{sku.skuName}</h4>
                          <p className="text-xs text-gray-500">
                            SKU: <span className="font-mono">{sku.sku}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-sm font-semibold text-blue-600">
                              ₱ {sku.price.toLocaleString('id-ID')}
                            </p>
                            <span
                              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                                sku.status.toLowerCase() === 'on'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-gray-200 text-gray-600'
                              }`}
                            >
                              {sku.status}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleBuyClick(selectedGame, sku)}
                            disabled={sku.status.toLowerCase() !== 'on'}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:bg-gray-300 disabled:cursor-not-allowed"
                          >
                            Buy
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <footer className="flex items-center justify-end gap-3 border-t border-gray-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setSelectedGame(null)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Close
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Order Modal */}
      {selectedSku && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <header className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Complete Purchase</h3>
                <p className="text-sm text-gray-500">
                  {selectedSku.game.name} - {selectedSku.sku.skuName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSku(null)}
                className="rounded-full p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                aria-label="Close"
              >
                ×
              </button>
            </header>

            <div className="overflow-y-auto px-6 py-4">
              <div className="space-y-6">
                {/* Product Info */}
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-gray-900">{selectedSku.sku.skuName}</p>
                      <p className="text-sm text-gray-500">Code: {selectedSku.sku.sku}</p>
                    </div>
                    <p className="text-xl font-bold text-blue-600">
                      ₱ {selectedSku.sku.price.toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>

                {/* Order Result */}
                {orderResult && (
                  <div
                    className={`rounded-lg border p-4 ${
                      orderResult.success
                        ? 'border-green-200 bg-green-50 text-green-800'
                        : 'border-red-200 bg-red-50 text-red-800'
                    }`}
                  >
                    <p className="font-semibold">
                      {orderResult.success ? '✅ Success!' : '❌ Error'}
                    </p>
                    <p className="text-sm">{orderResult.message || orderResult.error}</p>
                  </div>
                )}

                {/* Form Fields */}
                <div className="space-y-4">
                  <div>
                    <label htmlFor="userId" className="block text-sm font-medium text-gray-700">
                      Player ID <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="userId"
                      value={formData.userId}
                      onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                      placeholder="Enter your Player ID"
                      className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500"
                      disabled={isOrdering}
                    />
                  </div>

                  <div>
                    <label htmlFor="secondaryForm" className="block text-sm font-medium text-gray-700">
                      Server ID <span className="text-gray-500">(Optional)</span>
                    </label>
                    {selectedSku.game.secondaryForm && selectedSku.game.secondaryForm.length > 0 ? (
                      <>
                        <select
                          id="secondaryForm"
                          value={formData.secondaryForm}
                          onChange={(e) => setFormData({ ...formData, secondaryForm: e.target.value })}
                          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 bg-white"
                          disabled={isOrdering}
                        >
                          <option value="">Select Server ID (Optional)</option>
                          {selectedSku.game.secondaryForm.map((zone, index) => (
                            <option key={index} value={zone.value}>
                              {zone.name}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1 text-xs text-gray-500">
                          Select your game server ID from the list above, or leave empty if not required
                        </p>
                      </>
                    ) : (
                      <>
                        <input
                          type="text"
                          id="secondaryForm"
                          value={formData.secondaryForm}
                          onChange={(e) => setFormData({ ...formData, secondaryForm: e.target.value })}
                          placeholder="Enter Server ID (if required)"
                          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500"
                          disabled={isOrdering}
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          Enter your game server ID manually, or leave empty if not required
                        </p>
                      </>
                    )}
                  </div>

                  <p className="text-xs text-gray-500">
                    Note: Orders are created without login. Check console for order details.
                  </p>
                </div>
              </div>
            </div>

            <footer className="flex items-center justify-end gap-3 border-t border-gray-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setSelectedSku(null)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                disabled={isOrdering}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateOrder}
                disabled={isOrdering || !formData.userId.trim()}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {isOrdering ? 'Creating...' : '$ Complete Purchase'}
              </button>
            </footer>
          </div>
        </div>
      )}
    </section>
  );
}

