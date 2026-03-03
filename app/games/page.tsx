import { Metadata } from "next";

interface RawGame {
  code: string;
  name: string;
  category: string;
  status: string;
  secondaryForm?: Array<{ value: string; name: string }>;
}

interface RawSku {
  gameCode: string;
  sku: string;
  skuName: string;
  status: string;
  price: number;
}

interface GameWithSkus extends RawGame {
  skus: Array<{
    sku: string;
    skuName: string;
    status: string;
    price: number;
  }>;
}

const GAMES_ENDPOINTS = [
  "https://taptopup.net/api/games",
  "https://taptopup.net/api/development/games",
];

const SKUS_ENDPOINTS = [
  "https://taptopup.net/api/skus",
  "https://taptopup.net/api/development/skus",
];

export const metadata: Metadata = {
  title: "Games & SKUs",
};

async function fetchWithFallback<T>(urls: string[], token: string) {
  let lastError: unknown;

  for (const url of urls) {
    try {
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const data = (await response.json()) as T;
      return { data, url };
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError ?? new Error("Request failed");
}

async function loadGamesAndSkus() {
  const apiKey = process.env.TAPTOPUP_API_KEY;

  if (!apiKey) {
    throw new Error("TAPTOPUP_API_KEY is not configured.");
  }

  const gamesResult = await fetchWithFallback<{
    success: boolean;
    message?: string;
    response?: RawGame[];
    error?: { message?: string };
  }>(GAMES_ENDPOINTS, apiKey);

  if (!gamesResult.data.success || !gamesResult.data.response) {
    throw new Error(
      gamesResult.data.error?.message ??
        gamesResult.data.message ??
        "Unable to load games."
    );
  }

  const skusResult = await fetchWithFallback<{
    success: boolean;
    message?: string;
    response?: RawSku[];
    error?: { message?: string };
  }>(SKUS_ENDPOINTS, apiKey);

  if (!skusResult.data.success || !skusResult.data.response) {
    throw new Error(
      skusResult.data.error?.message ??
        skusResult.data.message ??
        "Unable to load SKUs."
    );
  }

  const gameMap = new Map<string, GameWithSkus>();

  for (const game of gamesResult.data.response) {
    gameMap.set(game.code, {
      ...game,
      skus: [],
    });
  }

  for (const sku of skusResult.data.response) {
    const game = gameMap.get(sku.gameCode);
    if (!game) continue;

    game.skus.push({
      sku: sku.sku,
      skuName: sku.skuName,
      status: sku.status,
      price: sku.price,
    });
  }

  const items = Array.from(gameMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  return {
    items,
    totals: {
      games: items.length,
      skus: items.reduce((total, game) => total + game.skus.length, 0),
    },
  };
}

export default async function GamesPage() {
  let items: GameWithSkus[] = [];
  let totals = { games: 0, skus: 0 };
  let errorMessage: string | null = null;

  try {
    const result = await loadGamesAndSkus();
    items = result.items;
    totals = result.totals;
  } catch (error) {
    errorMessage =
      error instanceof Error ? error.message : "Failed to load games.";
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold text-gray-900">Games & SKUs</h1>
        <p className="text-sm text-gray-600">
          Combined view of all TAPTOPUP games and their available SKUs.
        </p>
      </header>

      {errorMessage ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {errorMessage}
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <p className="text-sm font-medium text-gray-500">Total Games</p>
              <p className="mt-1 text-2xl font-semibold text-gray-900">
                {totals.games}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <p className="text-sm font-medium text-gray-500">Total SKUs</p>
              <p className="mt-1 text-2xl font-semibold text-gray-900">
                {totals.skus}
              </p>
            </div>
          </section>

          <section className="space-y-6">
            {items.map((game) => (
              <div
                key={game.code}
                className="rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="border-b border-gray-200 bg-gray-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex-1">
                      <a
                        href={`/games/${game.code}`}
                        className="block group"
                      >
                        <h2 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                          {game.name}
                        </h2>
                      </a>
                      <p className="text-sm text-gray-600">
                        Code: {game.code} · Category: {game.category}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          game.status === "On"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {game.status}
                      </span>
                      <a
                        href={`/games/${game.code}`}
                        className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
                      >
                        Top Up →
                      </a>
                    </div>
                  </div>

                  {game.secondaryForm && game.secondaryForm.length > 0 ? (
                    <p className="mt-2 text-xs text-gray-500">
                      Server options:{" "}
                      {game.secondaryForm.map((form) => form.name).join(", ")}
                    </p>
                  ) : null}
                </div>

                {game.skus.length === 0 ? (
                  <p className="p-4 text-sm text-gray-500">No SKUs available.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left font-medium text-gray-500">
                            SKU
                          </th>
                          <th className="px-4 py-2 text-left font-medium text-gray-500">
                            Name
                          </th>
                          <th className="px-4 py-2 text-left font-medium text-gray-500">
                            Status
                          </th>
                          <th className="px-4 py-2 text-right font-medium text-gray-500">
                            Price
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 bg-white">
                        {game.skus.map((sku) => (
                          <tr key={sku.sku}>
                            <td className="px-4 py-2 font-mono text-gray-700">
                              {sku.sku}
                            </td>
                            <td className="px-4 py-2 text-gray-700">
                              {sku.skuName}
                            </td>
                            <td className="px-4 py-2">
                              <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                  sku.status === "On"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-gray-200 text-gray-700"
                                }`}
                              >
                                {sku.status}
                              </span>
                            </td>
                            <td className="px-4 py-2 text-right text-gray-700">
                              {sku.price.toLocaleString("en-US", {
                                style: "currency",
                                currency: "PHP",
                                minimumFractionDigits: 2,
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}


