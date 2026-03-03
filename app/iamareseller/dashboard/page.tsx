'use client';

import { useState, useEffect } from 'react';
import { 
  FaWallet, 
  FaHistory, 
  FaCheckCircle, 
  FaTimesCircle, 
  FaClock,
  FaDollarSign,
  FaGamepad,
  FaSpinner
} from 'react-icons/fa';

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
          setConvertedAmount(data.display.dual);
        }
      } catch (error) {
        console.error('Error converting currency:', error);
        const phpAmount = (balance * 0.0035).toFixed(2);
        setConvertedAmount(`₱ ${phpAmount}`);
      } finally {
        setLoading(false);
      }
    };

    fetchConversion();
  }, [balance]);

  if (loading) {
    return <FaSpinner className="animate-spin inline w-3 h-3 mr-1" />;
  }

  return <span>{convertedAmount}</span>;
}

interface TransactionAmountProps {
  amount: number;
}

function TransactionAmount({ amount }: TransactionAmountProps) {
  const [convertedAmount, setConvertedAmount] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConversion = async () => {
      try {
        const response = await fetch(`/api/currency/convert?amount=${amount}&currency=IDR`);
        if (response.ok) {
          const data = await response.json();
          setConvertedAmount(data.display.dual);
        }
      } catch (error) {
        console.error('Error converting currency:', error);
        const phpAmount = (amount * 0.0035).toFixed(2);
        setConvertedAmount(`₱ ${phpAmount}`);
      } finally {
        setLoading(false);
      }
    };

    fetchConversion();
  }, [amount]);

  if (loading) {
    return <FaSpinner className="animate-spin inline w-3 h-3 mr-1" />;
  }

  return <span>{convertedAmount}</span>;
}

interface DashboardData {
  user: {
    id: string;
    email: string;
    name: string;
    wallet: {
      id: string;
      balance: number;
    } | null;
  };
  recentTransactions: any[];
  statistics: {
    totalTransactions: number;
    successfulTransactions: number;
    totalSpent: number;
  };
}

export default function CustomerDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await fetch('/api/customer/dashboard');
        if (response.ok) {
          const dashboardData = await response.json();
          setData(dashboardData);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'SUKSES':
        return <FaCheckCircle className="w-4 h-4 text-green-600" />;
      case 'GAGAL':
        return <FaTimesCircle className="w-4 h-4 text-red-600" />;
      case 'PENDING':
        return <FaClock className="w-4 h-4 text-yellow-600" />;
      default:
        return <FaClock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SUKSES':
        return 'bg-green-100 text-green-800';
      case 'GAGAL':
        return 'bg-red-100 text-red-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Failed to load dashboard data</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Welcome back, {data.user.name || data.user.email}!
        </h1>
        <p className="text-gray-600">
          Manage your reseller account and track your transactions
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <FaWallet className="h-8 w-8 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Wallet Balance</p>
              <p className="text-2xl font-semibold text-gray-900">
                <WalletBalance balance={data.user.wallet?.balance || 0} />
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <FaHistory className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Transactions</p>
              <p className="text-2xl font-semibold text-gray-900">
                {data.statistics.totalTransactions}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <FaCheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Successful</p>
              <p className="text-2xl font-semibold text-gray-900">
                {data.statistics.successfulTransactions}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <FaDollarSign className="h-8 w-8 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Spent</p>
              <p className="text-2xl font-semibold text-gray-900">
                <TransactionAmount amount={data.statistics.totalSpent} />
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recent Transactions</h2>
        </div>
        <div className="p-6">
          {data.recentTransactions.length === 0 ? (
            <div className="text-center py-8">
              <FaGamepad className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No transactions yet</p>
              <p className="text-sm text-gray-500 mt-2">
                Start by making your first purchase
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.recentTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      {getStatusIcon(transaction.status)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {transaction.gameProduct?.originalName || transaction.productCode}
                      </p>
                      <p className="text-sm text-gray-500">
                        Player: {transaction.target}
                        {transaction.serverId && ` | Server: ${transaction.serverId}`}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(transaction.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className="text-sm font-medium text-gray-900">
                      <TransactionAmount amount={transaction.amount} />
                    </span>
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(transaction.status)}`}>
                      {transaction.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
