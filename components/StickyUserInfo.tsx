'use client';

import { useState, useEffect } from 'react';
import { FaWallet, FaUser, FaSpinner } from 'react-icons/fa';
import { useCustomerAuth } from './CustomerAuthContext';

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

  return <span className="text-sm font-medium text-white">{convertedAmount}</span>;
}

export default function StickyUserInfo() {
  const { customer } = useCustomerAuth();

  // Don't show if no customer is logged in
  if (!customer) {
    return null;
  }

  return (
    <>
      {/* Mobile Sticky Bottom Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 px-4 shadow-lg z-50">
        <div className="flex items-center justify-center">
          {/* User Info Section - Centered */}
          <div className="flex items-center space-x-6">
            {/* Username */}
            <div className="flex items-center space-x-2">
              <FaUser className="w-4 h-4 text-white" />
              <span className="text-sm font-medium text-white max-w-[100px] truncate">
                {customer.name || customer.email}
              </span>
            </div>
            
            {/* Wallet Balance */}
            <div className="flex items-center space-x-2">
              <FaWallet className="w-4 h-4 text-white" />
              <WalletBalance balance={customer.wallet?.balance || 0} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
