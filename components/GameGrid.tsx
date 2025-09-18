'use client';

import { useState } from 'react';
import { FaFire, FaStar, FaChevronDown } from 'react-icons/fa';

interface Game {
  id: string;
  name: string;
  image: string;
  discount?: number;
  badge?: string;
  isNew?: boolean;
}

interface GameSection {
  id: string;
  title: string;
  icon: React.ReactNode;
  games: Game[];
}

const gameSections: GameSection[] = [
  {
    id: 'trending',
    title: 'Trending',
    icon: <FaFire className="w-5 h-5 text-orange-500" />,
    games: [
      { id: '1', name: 'Mobile Legends', image: '/api/placeholder/80/80', discount: 8 },
      { id: '2', name: 'Destiny Rising', image: '/api/placeholder/80/80' },
      { id: '3', name: 'Mobile Legends First Top Up', image: '/api/placeholder/80/80', badge: 'Double Diamond' },
      { id: '4', name: 'Ragnarok Origin Global', image: '/api/placeholder/80/80', discount: 18 },
      { id: '5', name: 'Genshin Impact', image: '/api/placeholder/80/80', discount: 24 },
      { id: '6', name: 'Valorant', image: '/api/placeholder/80/80' },
      { id: '7', name: 'Steam Gift Card', image: '/api/placeholder/80/80', discount: 18 },
      { id: '8', name: 'Voucher Razer Gold', image: '/api/placeholder/80/80', badge: 'GOLD' },
      { id: '9', name: 'PUBG Mobile', image: '/api/placeholder/80/80', discount: 18 },
    ]
  },
  {
    id: 'topup-direct',
    title: 'Top Up Direct',
    icon: <FaStar className="w-5 h-5 text-blue-500" />,
    games: [
      { id: '10', name: 'Immortal Kingdom M', image: '/api/placeholder/80/80' },
      { id: '11', name: 'Goddess of Victory - Nikke', image: '/api/placeholder/80/80', badge: '1st Anniversary' },
      { id: '12', name: 'Wuthering Waves', image: '/api/placeholder/80/80' },
      { id: '13', name: 'AFK Journey', image: '/api/placeholder/80/80' },
      { id: '14', name: 'Revelation Mobile', image: '/api/placeholder/80/80' },
      { id: '15', name: 'Reversible Stars Music', image: '/api/placeholder/80/80' },
      { id: '16', name: 'Soul M SPA', image: '/api/placeholder/80/80' },
      { id: '17', name: 'Lila', image: '/api/placeholder/80/80' },
      { id: '18', name: 'The Ants', image: '/api/placeholder/80/80' },
      { id: '19', name: 'Tower of Fantasy', image: '/api/placeholder/80/80' },
    ]
  },
  {
    id: 'new-releases',
    title: 'New Releases',
    icon: <FaStar className="w-5 h-5 text-green-500" />,
    games: [
      { id: '20', name: 'Age of Empires Mobile', image: '/api/placeholder/80/80', isNew: true },
      { id: '21', name: 'Civilization Eras and Allies', image: '/api/placeholder/80/80', isNew: true },
      { id: '22', name: 'Dream and Lethe Record', image: '/api/placeholder/80/80', isNew: true },
      { id: '23', name: 'ETK Chronicle via Login', image: '/api/placeholder/80/80', badge: 'via Login' },
      { id: '24', name: 'Haikyuu!! Fly High', image: '/api/placeholder/80/80', isNew: true },
      { id: '25', name: 'Magic Chess Go Go', image: '/api/placeholder/80/80', isNew: true },
      { id: '26', name: 'Modern Warships', image: '/api/placeholder/80/80', isNew: true },
      { id: '27', name: 'Reverie 5 The Phantom X', image: '/api/placeholder/80/80', badge: '5v5' },
      { id: '28', name: 'Ragnarok Back to Story', image: '/api/placeholder/80/80', isNew: true },
      { id: '29', name: 'Ragnarok Idle Adventure', image: '/api/placeholder/80/80', isNew: true },
    ]
  },
  {
    id: 'topup-login',
    title: 'Top Up Login',
    icon: <FaStar className="w-5 h-5 text-purple-500" />,
    games: [
      { id: '30', name: 'Infinity Nikki', image: '/api/placeholder/80/80', badge: 'via Login' },
      { id: '31', name: 'Capybara Go!', image: '/api/placeholder/80/80', badge: 'via Login' },
      { id: '32', name: 'Etheria: Restart', image: '/api/placeholder/80/80', badge: 'via Login' },
      { id: '33', name: 'Flame of Valhalla', image: '/api/placeholder/80/80', badge: 'via Login' },
      { id: '34', name: 'King of Kings', image: '/api/placeholder/80/80', badge: 'via Login' },
      { id: '35', name: 'Love and Deepspace', image: '/api/placeholder/80/80', badge: 'via Login' },
      { id: '36', name: 'MIR4', image: '/api/placeholder/80/80', badge: 'via Login' },
      { id: '37', name: 'Mir M', image: '/api/placeholder/80/80', badge: 'via Login' },
      { id: '38', name: 'The Ragnarok', image: '/api/placeholder/80/80', badge: 'via Login' },
    ]
  },
  {
    id: 'voucher',
    title: 'Voucher',
    icon: <FaStar className="w-5 h-5 text-yellow-500" />,
    games: [
      { id: '39', name: 'UpPhone', image: '/api/placeholder/80/80' },
      { id: '40', name: 'Garena Shells', image: '/api/placeholder/80/80', badge: 'Voucher' },
      { id: '41', name: 'Crossfire - Gameclub eCoins', image: '/api/placeholder/80/80', badge: 'PH' },
      { id: '42', name: 'Monster Hunter World', image: '/api/placeholder/80/80', badge: 'Steam CD Keys' },
      { id: '43', name: 'VIU', image: '/api/placeholder/80/80' },
      { id: '44', name: 'Call of Duty Mobile', image: '/api/placeholder/80/80', discount: 13, badge: 'Voucher' },
      { id: '45', name: 'Target Gift Card', image: '/api/placeholder/80/80' },
      { id: '46', name: 'PlayStation Store Gift Card', image: '/api/placeholder/80/80' },
      { id: '47', name: 'Palworld', image: '/api/placeholder/80/80' },
      { id: '48', name: 'Minecraft', image: '/api/placeholder/80/80', badge: 'Voucher' },
    ]
  },
  {
    id: 'entertainment',
    title: 'Entertainment',
    icon: <FaStar className="w-5 h-5 text-pink-500" />,
    games: [
      { id: '49', name: 'Bilibili', image: '/api/placeholder/80/80' },
      { id: '50', name: 'Kumu', image: '/api/placeholder/80/80' },
      { id: '51', name: 'Yalla Live Gold', image: '/api/placeholder/80/80' },
      { id: '52', name: 'Douyu', image: '/api/placeholder/80/80' },
      { id: '53', name: 'Huajiao Live', image: '/api/placeholder/80/80' },
      { id: '54', name: 'Haya Live', image: '/api/placeholder/80/80' },
      { id: '55', name: 'IMO', image: '/api/placeholder/80/80', badge: 'Free Calls' },
      { id: '56', name: 'Kwai', image: '/api/placeholder/80/80', badge: 'CN' },
      { id: '57', name: 'Mange Live', image: '/api/placeholder/80/80' },
      { id: '58', name: 'Mico Live Coins', image: '/api/placeholder/80/80', badge: 'MENA' },
    ]
  }
];

export default function GameGrid() {
  const [activeSection, setActiveSection] = useState('trending');
  const [showAll, setShowAll] = useState<{ [key: string]: boolean }>({});

  const currentSection = gameSections.find(section => section.id === activeSection);
  const displayedGames = currentSection ? 
    (showAll[activeSection] ? currentSection.games : currentSection.games.slice(0, 9)) : [];

  const toggleShowAll = (sectionId: string) => {
    setShowAll(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  return (
    <div className="w-full bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-4">
        {/* Section Header */}
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <div className="flex items-center space-x-1 sm:space-x-2">
            {currentSection?.icon}
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">{currentSection?.title}</h2>
          </div>
        </div>

        {/* Games Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3 mb-6">
          {displayedGames.map((game) => (
            <div
              key={game.id}
              className="bg-white rounded-lg p-2 sm:p-3 md:p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer group"
            >
              <div className="relative mb-2 sm:mb-3">
                <div className="w-full h-12 sm:h-16 md:h-20 bg-gray-200 rounded-lg flex items-center justify-center">
                  <span className="text-gray-500 text-xs">Game Icon</span>
                </div>
                {game.discount && (
                  <div className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 bg-red-500 text-white text-xs px-1 py-0.5 sm:px-2 sm:py-1 rounded-full font-bold">
                    {game.discount}%
                  </div>
                )}
                {game.isNew && (
                  <div className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 bg-green-500 text-white text-xs px-1 py-0.5 sm:px-2 sm:py-1 rounded-full font-bold">
                    NEW
                  </div>
                )}
              </div>
              <div className="text-center">
                <h3 className="text-xs sm:text-sm font-medium text-gray-900 mb-1 sm:mb-2 line-clamp-2">
                  {game.name}
                </h3>
                {game.badge && (
                  <span className="inline-block bg-blue-100 text-blue-800 text-xs px-1 py-0.5 sm:px-2 sm:py-1 rounded-full">
                    {game.badge}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Show More Button - Hidden on mobile */}
        {currentSection && currentSection.games.length > 9 && (
          <div className="text-center hidden sm:block">
            <button
              onClick={() => toggleShowAll(activeSection)}
              className="flex items-center space-x-2 mx-auto bg-white border border-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <span>{showAll[activeSection] ? 'Show Less' : 'Show More'}</span>
              <FaChevronDown className={`w-4 h-4 transition-transform ${showAll[activeSection] ? 'rotate-180' : ''}`} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
