'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { FaSearch, FaTimes, FaBars, FaWallet, FaSignOutAlt, FaUser, FaSpinner } from 'react-icons/fa';
import ThemeSwitch from "./ThemeSwitch";
import { useMobileMenu } from "./MobileMenuContext";

interface WalletBalanceProps {
  balance: number;
}

function WalletBalance({ balance }: WalletBalanceProps) {
  const [convertedAmount, setConvertedAmount] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConversion = async () => {
      try {
        const response = await fetch(`/api/currency/convert?amount=${balance}&currency=IDR`);
        if (response.ok) {
          const data = await response.json();
          setConvertedAmount(data.display.dual); // This now returns PHP-only format
        }
      } catch (error) {
        console.error('Error converting currency:', error);
        setConvertedAmount(`₱ ${(balance * 0.0035).toFixed(2)}`);
      } finally {
        setLoading(false);
      }
    };

    fetchConversion();
  }, [balance]);

  if (loading) {
    return <FaSpinner className="animate-spin inline w-3 h-3 mr-1" />;
  }

  return <span className="text-sm font-medium text-green-700">{convertedAmount}</span>;
}
import { useCustomerAuth } from "./CustomerAuthContext";

export default function Header() {
  const [searchQuery, setSearchQuery] = useState('');
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const { toggleMenu } = useMobileMenu();
  const { customer, loading, logout } = useCustomerAuth();

  // Check if banner was dismissed in session storage on component mount
  useEffect(() => {
    const dismissed = sessionStorage.getItem('banner-dismissed') === 'true';
    setBannerDismissed(dismissed);
  }, []);

  const handleBannerDismiss = () => {
    setBannerDismissed(true);
    // Store dismissal in session storage to persist across page refreshes
    sessionStorage.setItem('banner-dismissed', 'true');
  };

  return (
    <>
      {/* Top Banner */}
      {!bannerDismissed && (
        <div className="bg-blue-900 text-white py-2 text-sm">
          <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
            <span className="text-sm">Top up in a flash by installing SEB GAMES on your computer</span>
            <div className="flex items-center space-x-3">
              <button className="bg-purple-600 text-white px-4 py-1 rounded text-xs font-semibold hover:bg-purple-700 transition-colors">
                Install
              </button>
              <button 
                onClick={handleBannerDismiss}
                className="text-white hover:text-gray-200 transition-colors"
                title="Dismiss"
              >
                <FaTimes className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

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
            <div className="flex items-center space-x-2 min-w-0">
              {/* Mobile Search Button */}
              <button className="md:hidden text-gray-600 hover:text-gray-900 p-2 flex-shrink-0">
                <FaSearch className="w-5 h-5" />
              </button>

              {/* Authentication Section */}
              {loading ? (
                <div className="w-20 h-10 bg-gray-200 rounded-lg animate-pulse"></div>
              ) : customer ? (
                <div className="flex items-center space-x-2">
                  {/* Desktop: Show user info and wallet balance */}
                  <div className="hidden lg:flex items-center space-x-3">
                    {/* User Info */}
                    <div className="flex items-center space-x-2 bg-gray-100 px-3 py-2 rounded-lg">
                      <FaUser className="w-4 h-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">
                        {customer.name || customer.email}
                      </span>
                    </div>
                    
                    {/* Wallet Balance */}
                    <div className="flex items-center space-x-2 bg-green-100 px-3 py-2 rounded-lg">
                      <FaWallet className="w-4 h-4 text-green-600" />
                      <WalletBalance balance={customer.wallet?.balance || 0} />
                    </div>
                  </div>

                  {/* Dashboard Link - Show on all screens */}
                  <Link
                    href="/iamareseller/dashboard"
                    className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    Dashboard
                  </Link>
                  
                  {/* Logout Button */}
                  <button
                    onClick={logout}
                    className="text-gray-600 hover:text-red-600 p-2 transition-colors"
                    title="Logout"
                  >
                    <FaSignOutAlt className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/iamareseller/login"
                  className="bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-purple-700 transition-colors"
                >
                  Sign In
                </Link>
              )}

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
