import { NextRequest, NextResponse } from 'next/server';

interface RawGame {
  code: string;
  name: string;
  category: string;
  status: string;
  imageUrl?: string;
  secondaryForm?: Array<{ value: string; name: string }>;
}

interface RawSku {
  gameCode: string;
  sku: string;
  skuName: string;
  status: string;
  price: number;
}

const GAMES_ENDPOINTS = [
  'https://taptopup.net/api/games',
  'https://taptopup.net/api/development/games',
];

const SKUS_ENDPOINTS = [
  'https://taptopup.net/api/skus',
  'https://taptopup.net/api/development/skus',
];

async function fetchWithFallback<T>(urls: string[], token: string) {
  let lastError: unknown;

  for (const url of urls) {
    try {
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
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

  throw lastError ?? new Error('Request failed');
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ gameCode: string }> }
) {
  try {
    const apiKey = process.env.TAPTOPUP_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: 'TAPTOPUP_API_KEY is not configured.' },
        { status: 500 }
      );
    }

    const { gameCode } = await params;

    // Fetch games
    const gamesResult = await fetchWithFallback<{
      success: boolean;
      message?: string;
      response?: RawGame[];
      error?: { message?: string };
    }>(GAMES_ENDPOINTS, apiKey);

    if (!gamesResult.data.success || !gamesResult.data.response) {
      return NextResponse.json(
        {
          error:
            gamesResult.data.error?.message ??
            gamesResult.data.message ??
            'Unable to load games.',
        },
        { status: 500 }
      );
    }

    // Find the specific game
    const foundGame = gamesResult.data.response.find((g) => g.code === gameCode);
    if (!foundGame) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 });
    }

    // Fetch SKUs
    const skusResult = await fetchWithFallback<{
      success: boolean;
      message?: string;
      response?: RawSku[];
      error?: { message?: string };
    }>(SKUS_ENDPOINTS, apiKey);

    if (!skusResult.data.success || !skusResult.data.response) {
      return NextResponse.json(
        {
          error:
            skusResult.data.error?.message ??
            skusResult.data.message ??
            'Unable to load SKUs.',
        },
        { status: 500 }
      );
    }

    // Filter SKUs for this game
    const gameSkus = skusResult.data.response
      .filter((sku) => sku.gameCode === gameCode)
      .map((sku) => ({
        sku: sku.sku,
        skuName: sku.skuName,
        status: sku.status,
        price: sku.price,
      }));

    /**
     * Maps game names to their image filenames in /public/images
     * Note: Images should be in public/images/ at the root, not app/public/images/
     */
    const getGameImagePath = (gameName: string): string => {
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

      // Fallback to a default image if no match found
      return '/images/mlbb.jpg'; // Default fallback
    };

    const buildGameImageUrl = (gameName: string) => {
      return getGameImagePath(gameName);
    };

    return NextResponse.json({
      success: true,
      game: {
        ...foundGame,
        imageUrl: buildGameImageUrl(foundGame.name),
        skus: gameSkus,
      },
    });
  } catch (error) {
    console.error('Error fetching game:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Failed to load game information.',
      },
      { status: 500 }
    );
  }
}

