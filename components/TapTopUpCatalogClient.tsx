'use client';

import { useState } from 'react';
import Image from 'next/image';

interface TapTopUpSecondaryForm {
  value: string;
  name: string;
}

export interface TapTopUpCatalogClientGame {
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

interface TapTopUpCatalogClientProps {
  games: TapTopUpCatalogClientGame[];
  sourceUrl: string;
}

export default function TapTopUpCatalogClient({
  games,
  sourceUrl,
}: TapTopUpCatalogClientProps) {
  const [selectedGame, setSelectedGame] = useState<TapTopUpCatalogClientGame | null>(null);

  return (
    <section className="py-12">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        <header className="text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
            TapTopUp Catalogue
          </p>
          <h2 className="mt-2 text-3xl font-bold text-gray-900 sm:text-4xl">All Games &amp; SKUs</h2>
          <p className="mt-3 text-base text-gray-600">
            Live data pulled from TapTopUp. Click “View SKUs” to inspect every product variant.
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
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-lg"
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
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900">{game.name}</h3>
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
                      <p className="text-xs text-gray-500">
                        Zones: {game.secondaryForm.map((form) => form.name).join(', ')}
                      </p>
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
                    onClick={() => setSelectedGame(game)}
                    className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  >
                    View SKUs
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
                        <div>
                          <h4 className="text-base font-semibold text-gray-900">{sku.skuName}</h4>
                          <p className="text-xs text-gray-500">
                            SKU: <span className="font-mono">{sku.sku}</span>
                          </p>
                        </div>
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
    </section>
  );
}






