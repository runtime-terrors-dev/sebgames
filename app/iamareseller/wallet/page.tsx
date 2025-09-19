'use client';

import { useState, useEffect } from 'react';
import { 
  FaWallet, 
  FaArrowUp, 
  FaArrowDown, 
  FaSpinner,
  FaHistory,
  FaDollarSign
} from 'react-icons/fa';

interface TransactionAmountProps {
  amount: number;
  type: string;
}

function TransactionAmount({ amount, type }: TransactionAmountProps) {
  const [convertedAmount, setConvertedAmount] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConversion = async () => {
      try {
        const response = await fetch(`/api/currency/convert?amount=${Math.abs(amount)}&currency=IDR`);
        if (response.ok) {
          const data = await response.json();
          const prefix = type === 'CREDIT' ? '+' : type === 'DEBIT' ? '-' : '';
          setConvertedAmount(`${prefix}${data.display.dual}`); // This now returns PHP-only format
        } else {
          const prefix = type === 'CREDIT' ? '+' : type === 'DEBIT' ? '-' : '';
          const phpAmount = (Math.abs(amount) * 0.0035).toFixed(2);
          setConvertedAmount(`${prefix}₱ ${phpAmount}`);
        }
      } catch (error) {
        console.error('Error converting currency:', error);
        const prefix = type === 'CREDIT' ? '+' : type === 'DEBIT' ? '-' : '';
        const phpAmount = (Math.abs(amount) * 0.0035).toFixed(2);
        setConvertedAmount(`${prefix}₱ ${phpAmount}`);
      } finally {
        setLoading(false);
      }
    };

    fetchConversion();
  }, [amount, type]);

  if (loading) {
    return (
      <div className="text-sm font-medium text-gray-900">
        <FaSpinner className="animate-spin inline w-3 h-3 mr-1" />
        Loading...
      </div>
    );
  }

  return (
    <div className="text-sm font-medium text-gray-900">
      {convertedAmount}
    </div>
  );
}

interface WalletData {
  id: string;
  balance: number;
  isActive: boolean;
  transactions: {
    id: string;
    type: 'CREDIT' | 'DEBIT' | 'REFUND';
    amount: number;
    description?: string;
    reference?: string;
    createdAt: string;
  }[];
}

interface CurrencyDisplay {
  idr: string;
  php: string;
  dual: string;
  rate: number;
  lastUpdated: string;
}

export default function CustomerWallet() {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currencyDisplay, setCurrencyDisplay] = useState<CurrencyDisplay | null>(null);

  useEffect(() => {
    const fetchWalletData = async () => {
      try {
        const response = await fetch('/api/customer/wallet');
        if (response.ok) {
          const walletData = await response.json();
          setWallet(walletData);
          
          // Fetch currency conversion for balance
          if (walletData.balance > 0) {
            try {
              const currencyResponse = await fetch(`/api/currency/convert?amount=${walletData.balance}&currency=IDR`);
              if (currencyResponse.ok) {
                const currencyData = await currencyResponse.json();
                setCurrencyDisplay(currencyData.display);
              }
            } catch (error) {
              console.error('Currency conversion error:', error);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching wallet data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchWalletData();
  }, []);

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'CREDIT':
        return <FaArrowUp className="w-4 h-4 text-green-600" />;
      case 'DEBIT':
        return <FaArrowDown className="w-4 h-4 text-red-600" />;
      case 'REFUND':
        return <FaDollarSign className="w-4 h-4 text-blue-600" />;
      default:
        return <FaHistory className="w-4 h-4 text-gray-600" />;
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'CREDIT':
        return 'text-green-600';
      case 'DEBIT':
        return 'text-red-600';
      case 'REFUND':
        return 'text-blue-600';
      default:
        return 'text-gray-600';
    }
  };

  const formatAmount = (amount: number, type: string) => {
    const prefix = type === 'CREDIT' ? '+' : type === 'DEBIT' ? '-' : '';
    return `${prefix}Rp ${Math.abs(amount).toLocaleString()}`;
  };

  const formatAmountWithConversion = async (amount: number, type: string) => {
    const prefix = type === 'CREDIT' ? '+' : type === 'DEBIT' ? '-' : '';
    const idrAmount = `${prefix}Rp ${Math.abs(amount).toLocaleString()}`;
    
    try {
      const response = await fetch(`/api/currency/convert?amount=${Math.abs(amount)}&currency=IDR`);
      if (response.ok) {
        const data = await response.json();
        const phpAmount = `₱${data.display.php.split('₱')[1]}`;
        return `${idrAmount} (${phpAmount})`;
      }
    } catch (error) {
      console.error('Error converting currency:', error);
    }
    
    return idrAmount;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading wallet...</p>
        </div>
      </div>
    );
  }

  if (!wallet) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Failed to load wallet data</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Wallet Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">My Wallet</h1>
            <p className="text-blue-100">Manage your account balance</p>
          </div>
          <div className="text-right">
            {currencyDisplay ? (
              <p className="text-3xl font-bold">{currencyDisplay.dual}</p>
            ) : (
              <p className="text-3xl font-bold">₱ {(wallet.balance * 0.0035).toFixed(2)}</p>
            )}
            <p className="text-blue-100 text-sm">Available Balance</p>
            {currencyDisplay && (
              <p className="text-blue-100 text-xs">
                Rate: 1 IDR = {currencyDisplay.rate.toFixed(6)} PHP
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Wallet Info */}
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <FaArrowUp className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Credits</h3>
            <p className="text-sm text-gray-600">Added by admin</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <FaArrowDown className="w-6 h-6 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Debits</h3>
            <p className="text-sm text-gray-600">Used for purchases</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <FaDollarSign className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Refunds</h3>
            <p className="text-sm text-gray-600">Returned funds</p>
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Transaction History</h2>
        </div>
        <div className="p-6">
          {wallet.transactions.length === 0 ? (
            <div className="text-center py-8">
              <FaWallet className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No wallet transactions yet</p>
              <p className="text-sm text-gray-500 mt-2">
                Wallet transactions will appear here when you make purchases or receive credits
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {wallet.transactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      {getTransactionIcon(transaction.type)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {transaction.description || `${transaction.type} Transaction`}
                      </p>
                      {transaction.reference && (
                        <p className="text-xs text-gray-500">
                          Ref: {transaction.reference}
                        </p>
                      )}
                      <p className="text-xs text-gray-400">
                        {new Date(transaction.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`${getTransactionColor(transaction.type)}`}>
                      <TransactionAmount amount={transaction.amount} type={transaction.type} />
                    </div>
                    <p className="text-xs text-gray-500 capitalize">
                      {transaction.type.toLowerCase()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <FaWallet className="h-5 w-5 text-blue-400" />
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">About Your Wallet</h3>
            <div className="mt-2 text-sm text-blue-700">
              <ul className="list-disc list-inside space-y-1">
                <li>Credits are added by administrators</li>
                <li>Debits occur when you make purchases</li>
                <li>Refunds are processed for failed transactions</li>
                <li>Contact support if you have any questions about your balance</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
