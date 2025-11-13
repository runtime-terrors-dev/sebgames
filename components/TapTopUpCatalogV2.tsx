import TapTopUpCatalogClientV2, {
  TapTopUpCatalogClientGameV2,
} from "./TapTopUpCatalogClientV2";

interface TapTopUpSecondaryForm {
  value: string;
  name: string;
}

interface TapTopUpGame {
  code: string;
  name: string;
  category: string;
  status: string;
  secondaryForm?: TapTopUpSecondaryForm[];
}

interface TapTopUpSku {
  gameCode: string;
  sku: string;
  skuName: string;
  status: string;
  price: number;
}

interface GameWithSkus extends TapTopUpGame {
  skus: TapTopUpSku[];
}

const API_BASE = "https://taptopup.net/api";

async function fetchTapTopUp<T>(path: string, apiKey: string): Promise<{ data: T; usedUrl: string }> {
  const url = `${API_BASE}${path}`;
  
  try {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
      success: boolean;
      message?: string;
      response?: T;
      error?: { message?: string };
    };

    if (!payload.success || !payload.response) {
      throw new Error(payload.error?.message ?? payload.message ?? "TapTopUp request failed");
    }

    return { data: payload.response, usedUrl: url };
  } catch (error) {
    throw error ?? new Error("TapTopUp request failed");
  }
}

function buildGameImageUrl(gameName: string) {
  const initials = encodeURIComponent(gameName);
  // Using ui-avatars for quick placeholder images per game
  return `https://ui-avatars.com/api/?name=${initials}&background=random&color=ffffff&size=256`;
}

export default async function TapTopUpCatalogV2() {
  const apiKey = process.env.TAPTOPUP_API_KEY;

  if (!apiKey) {
    return (
      <section className="py-12 text-center">
        <div className="mx-auto max-w-3xl rounded-xl border border-yellow-200 bg-yellow-50 p-6 text-sm text-yellow-800">
          <h2 className="mb-2 text-xl font-semibold">TapTopUp API key missing</h2>
          <p>
            Set <code className="font-mono">TAPTOPUP_API_KEY</code> in your environment to display the
            games catalogue on the homepage.
          </p>
        </div>
      </section>
    );
  }

  try {
    const gamesResult = await fetchTapTopUp<TapTopUpGame[]>("/games", apiKey);
    const skusResult = await fetchTapTopUp<TapTopUpSku[]>("/skus", apiKey);

    const skusByGame = new Map<string, TapTopUpSku[]>();
    for (const sku of skusResult.data) {
      if (!skusByGame.has(sku.gameCode)) {
        skusByGame.set(sku.gameCode, []);
      }
      skusByGame.get(sku.gameCode)?.push(sku);
    }

    const games: TapTopUpCatalogClientGameV2[] = gamesResult.data
      .map((game) => ({
        ...game,
        skus: (skusByGame.get(game.code) ?? []).sort((a, b) => a.skuName.localeCompare(b.skuName)),
        imageUrl: buildGameImageUrl(game.name),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return (
      <TapTopUpCatalogClientV2 games={games} sourceUrl={gamesResult.usedUrl} />
    );
  } catch (error) {
    return (
      <section className="py-12">
        <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          <h2 className="mb-2 text-xl font-semibold">Failed to load TapTopUp catalogue</h2>
          <p className="mb-2">
            {error instanceof Error ? error.message : "Unexpected error occurred while fetching games."}
          </p>
          <p>
            Verify that your IP is whitelisted and the <code className="font-mono">TAPTOPUP_API_KEY</code>{" "}
            environment variable is correct.
          </p>
        </div>
      </section>
    );
  }
}

