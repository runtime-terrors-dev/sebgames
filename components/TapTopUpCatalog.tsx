import TapTopUpCatalogClient, {
  TapTopUpCatalogClientGame,
} from "./TapTopUpCatalogClient";
import { getStorefrontGames, RAZER_CATALOG_SOURCE } from "@/lib/razer-catalog";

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

export default async function TapTopUpCatalog() {
  // The storefront catalogue now comes from the Razer Gold Distribution Hub, not TapTopUp.
  try {
    const games: TapTopUpCatalogClientGame[] = await getStorefrontGames();

    return (
      <TapTopUpCatalogClient games={games} sourceUrl={RAZER_CATALOG_SOURCE} />
    );
  } catch (error) {
    return (
      <section className="py-12">
        <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          <h2 className="mb-2 text-xl font-semibold">Failed to load the games catalogue</h2>
          <p className="mb-2">
            {error instanceof Error ? error.message : "Unexpected error occurred while fetching games."}
          </p>
          <p>
            The Razer session may have expired. Run{" "}
            <code className="font-mono">npm run razer -- seed-session</code> to sign in again.
          </p>
        </div>
      </section>
    );
  }
}
