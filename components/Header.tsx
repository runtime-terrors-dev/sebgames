'use client';

import { useState } from 'react';
import { FaSearch, FaTimes, FaBars } from 'react-icons/fa';
import ThemeSwitch from "./ThemeSwitch";
import { useMobileMenu } from "./MobileMenuContext";

export default function Header() {
  const [searchQuery, setSearchQuery] = useState('');
  const { toggleMenu } = useMobileMenu();

  return (
    <>
      {/* Top Banner */}
      <div className="bg-blue-900 text-white py-2 text-sm">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
          <span className="text-sm">Top up in a flash by installing SEB GAMES on your computer</span>
          <div className="flex items-center space-x-3">
            <button className="bg-purple-600 text-white px-4 py-1 rounded text-xs font-semibold hover:bg-purple-700 transition-colors">
              Install
            </button>
            <button className="text-white hover:text-gray-200">
              <FaTimes className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-blue-600 rounded flex items-center justify-center">
                <div className="w-4 h-4 bg-white rounded-sm"></div>
              </div>
              <span className="text-xl font-bold text-gray-800">SEB GAMES</span>
            </div>

            {/* Search Bar - Hidden on mobile */}
            <div className="hidden md:flex flex-1 max-w-2xl mx-8">
              <div className="relative w-full">
                <input
                  type="text"
                  placeholder="Search For Games"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 bg-gray-100 border-0 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                />
                <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <button className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <FaTimes className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Side */}
            <div className="flex items-center space-x-3">
              {/* Mobile Search Button */}
              <button className="md:hidden text-gray-600 hover:text-gray-900 p-2">
                <FaSearch className="w-5 h-5" />
              </button>

              {/* Sign In Button */}
              <button className="bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-purple-700 transition-colors">
                Sign In
              </button>

              {/* Mobile Menu Button */}
              <button
                onClick={toggleMenu}
                className="lg:hidden text-gray-600 hover:text-gray-900 p-2 cursor-pointer"
                type="button"
                style={{ minWidth: '44px', minHeight: '44px' }}
              >
                <FaBars className="w-5 h-5" />
              </button>
            </div>
          </div>

        </div>
      </header>
    </>
  );
}
