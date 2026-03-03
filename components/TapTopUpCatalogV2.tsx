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

/**
 * Maps game names to their image filenames in /public/images
 * Note: Images should be in public/images/ at the root, not app/public/images/
 */
function getGameImagePath(gameName: string): string {
  // Normalize game name: lowercase, remove special characters, replace spaces with nothing
  const normalized = gameName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '')
    .trim();

  // Map of normalized game names to actual image filenames
  const imageMap: Record<string, string> = {
    'bloodstrike': '/images/bloodstrike.jpg',
    'blueprotocolstarresonance': '/images/blueprotocolstarresonance.png',
    'callofdutymobile': '/images/callofdutymobile.jpg',
    'crossfire': '/images/Crossfire.jpg',
    'crystalofatlan': '/images/CrystalofAtlan.jpg',
    'doublediamonds': '/images/DoubleDiamonds.jpg',
    'dragonnestmclassic': '/images/DragonNestMClassic.avif',
    'duetnightabyss': '/images/DuetNightAbyss.jpg',
    'freefire': '/images/FreeFire.jpg',
    'genshinimpact': '/images/GenshinImpact.jpg',
    'honkaistarrail': '/images/HonkaiStarRail.png',
    'legendofymirdroplink': '/images/LegendofYMIRDropLink.jpg',
    'lol': '/images/LOL.jpg',
    'leagueoflegends': '/images/LOL.jpg',
    'loveanddeepspace': '/images/LoveandDeepspace.webp',
    'magicchessgogo': '/images/MagicChessGoGo.jpg',
    'marvelrivals': '/images/MarvelRivals.jpg',
    'mobilelegends': '/images/mlbb.jpg',
    'mobilelegendsbangbang': '/images/mlbb.jpg',
    'mlbb': '/images/mlbb.jpg',
    'munewdawn': '/images/MUNewDawn.jpg',
    'muorigin2': '/images/MUOrigin2.jpg',
    'oncehuman': '/images/OnceHuman.jpg',
    'ragnarokidleadventureplus': '/images/RagnarokIdleAdventurePlus.jpg',
    'ragnarokmclassic': '/images/RagnarokMClassic.webp',
    'ragnaroktwilight': '/images/RagnarokTwilight.avif',
    'roblox': '/images/Roblox.jpg',
    'sevenknightsrebirthdroplink': '/images/SevenKnightsRebirth DropLink.jpg',
    'swordofjustice': '/images/SwordOfJustice.jpg',
    'theragnarok': '/images/TheRagnarok.avif',
    'wildrift': '/images/WildRift.jpg',
    'wutheringwaves': '/images/WutheringWaves.png',
    'zenlesszonezero': '/images/ZenlessZoneZero.png',
  };

  // Try exact match first
  if (imageMap[normalized]) {
    return imageMap[normalized];
  }

  // Try partial matches (for variations in naming)
  for (const [key, path] of Object.entries(imageMap)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return path;
    }
  }

  // Fallback to a default image or the ui-avatars if no match found
  return `/images/mlbb.jpg`; // Default fallback
}

function buildGameImageUrl(gameName: string) {
  return getGameImagePath(gameName);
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

