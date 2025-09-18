'use client';

import React, { useState } from 'react';
import { FaHome, FaGamepad, FaReceipt, FaGift, FaTrophy, FaTimes, FaFire, FaStar, FaSignInAlt, FaTicketAlt, FaMusic } from 'react-icons/fa';
import { useMobileMenu } from './MobileMenuContext';

interface SidebarItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  isActive?: boolean;
}

interface CategoryTab {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const sidebarItems: SidebarItem[] = [
  { id: 'home', label: 'Home', icon: <FaHome className="w-5 h-5" />, isActive: true },
  { id: 'topup', label: 'Top Up', icon: <FaGamepad className="w-5 h-5" /> },
  { id: 'transaction', label: 'Transaction', icon: <FaReceipt className="w-5 h-5" /> },
  { id: 'promo', label: 'Promo', icon: <FaGift className="w-5 h-5" /> },
  { id: 'rewards', label: 'Rewards', icon: <FaTrophy className="w-5 h-5" /> },
];

const categoryTabs: CategoryTab[] = [
  { id: 'trending', label: 'Trending', icon: <FaFire className="w-4 h-4" /> },
  { id: 'topup-direct', label: 'Top Up Direct', icon: <FaGamepad className="w-4 h-4" /> },
  { id: 'new-releases', label: 'New Releases', icon: <FaStar className="w-4 h-4" /> },
  { id: 'topup-login', label: 'Top Up Login', icon: <FaSignInAlt className="w-4 h-4" /> },
  { id: 'voucher', label: 'Voucher', icon: <FaTicketAlt className="w-4 h-4" /> },
  { id: 'entertainment', label: 'Entertainment', icon: <FaMusic className="w-4 h-4" /> },
];

export default function Sidebar() {
  const { isOpen, closeMenu } = useMobileMenu();
  const [activeItem, setActiveItem] = useState('home');
  const [activeCategory, setActiveCategory] = useState('trending');

  return (
    <>
      {/* Mobile Overlay - Only on mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-[9998] lg:hidden"
          onClick={closeMenu}
        />
      )}

      {/* Mobile Sidebar - Only on mobile */}
      {isOpen && (
        <div className="fixed left-0 top-0 h-screen w-80 bg-white shadow-lg z-[9999] lg:hidden">
          {/* Close Button */}
          <div className="flex justify-end p-4">
            <button
              onClick={closeMenu}
              className="text-gray-600 hover:text-gray-900"
            >
              <FaTimes className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="px-4 py-6">
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Main Menu</h3>
              <ul className="space-y-1">
                {sidebarItems.map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => {
                        setActiveItem(item.id);
                        closeMenu();
                      }}
                      className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                        activeItem === item.id
                          ? 'bg-purple-100 text-purple-700'
                          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                      }`}
                    >
                      {item.icon}
                      <span className="font-medium text-sm">{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Category Tabs */}
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Categories</h3>
              <ul className="space-y-1">
                {categoryTabs.map((tab) => (
                  <li key={tab.id}>
                    <button
                      onClick={() => {
                        setActiveCategory(tab.id);
                        closeMenu();
                      }}
                      className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                        activeCategory === tab.id
                          ? 'bg-purple-100 text-purple-700'
                          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                      }`}
                    >
                      {tab.icon}
                      <span className="font-medium text-sm">{tab.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>
      )}

      {/* Desktop Sidebar - Only show on large screens */}
      <div className="hidden lg:block w-full h-full">
        {/* Navigation Items */}
        <nav className="px-2 py-6">
          <ul className="space-y-2">
            {sidebarItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => {
                    setActiveItem(item.id);
                  }}
                  className={`w-full flex flex-col items-center justify-center space-y-1 px-2 py-3 rounded-lg transition-colors ${
                    activeItem === item.id
                      ? 'bg-purple-100 text-purple-700 border-r-4 border-purple-600'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  {item.icon}
                  <span className="font-medium text-xs">{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
