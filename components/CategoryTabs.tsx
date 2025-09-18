'use client';

import { useState } from 'react';
import { FaFire, FaGamepad, FaStar, FaSignInAlt, FaTicketAlt, FaMusic } from 'react-icons/fa';

interface Tab {
  id: string;
  label: string;
  icon: React.ReactNode;
  isActive?: boolean;
}

const tabs: Tab[] = [
  { id: 'trending', label: 'Trending', icon: <FaFire className="w-4 h-4" />, isActive: true },
  { id: 'topup-direct', label: 'Top Up Direct', icon: <FaGamepad className="w-4 h-4" /> },
  { id: 'new-releases', label: 'New Releases', icon: <FaStar className="w-4 h-4" /> },
  { id: 'topup-login', label: 'Top Up Login', icon: <FaSignInAlt className="w-4 h-4" /> },
  { id: 'voucher', label: 'Voucher', icon: <FaTicketAlt className="w-4 h-4" /> },
  { id: 'entertainment', label: 'Entertainment', icon: <FaMusic className="w-4 h-4" /> },
];

export default function CategoryTabs() {
  const [activeTab, setActiveTab] = useState('trending');

  return (
    <div className="w-full bg-white border-b border-gray-200 sticky top-0 z-40 hidden md:block">
      <div className="max-w-7xl mx-auto px-3 sm:px-4">
        <div className="flex overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-1 sm:space-x-2 px-2 sm:px-4 py-3 sm:py-4 whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-purple-500 text-purple-500 bg-purple-50'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              {tab.icon}
              <span className="text-xs sm:text-sm font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
