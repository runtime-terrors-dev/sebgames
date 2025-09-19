'use client';

import { useState, useEffect, useRef } from 'react';
import { 
  FaDollarSign, 
  FaSpinner, 
  FaSearch, 
  FaFilter,
  FaEye,
  FaCheck,
  FaTimes,
  FaClock,
  FaDownload,
  FaRedo,
  FaSync,
  FaPlay,
  FaPause
} from 'react-icons/fa';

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
          setConvertedAmount(data.display.dual); // This now returns PHP-only format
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
    return (
      <div className="text-sm text-gray-900">
        <FaSpinner className="animate-spin inline w-3 h-3 mr-1" />
        Loading...
      </div>
    );
  }

  return (
    <div className="text-sm text-gray-900">
      {convertedAmount}
    </div>
  );
}

interface Transaction {
  id: string;
  refId: string;
  trxId?: string;
  productCode: string;
  target: string;
  serverId?: string;
  amount: number;
  status: 'PENDING' | 'SUKSES' | 'GAGAL';
  sn?: string;
  message?: string;
  createdAt: string;
  updatedAt: string;
  gameProduct?: {
    id: string;
    originalName: string;
    code: string;
    operator?: {
      customName?: string;
      originalName: string;
    };
  };
}

export default function TransactionManagement() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [autoUpdate, setAutoUpdate] = useState(false);
  const [autoUpdateInterval, setAutoUpdateInterval] = useState(30); // seconds
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'SUKSES', label: 'Success' },
    { value: 'GAGAL', label: 'Failed' }
  ];

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '20',
        ...(statusFilter !== 'all' && { status: statusFilter })
      });

      const response = await fetch(`/api/admin/transactions?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setTransactions(data.transactions);
        setTotalPages(data.pagination.pages);
      } else {
        console.error('Failed to fetch transactions');
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshTransactions = async () => {
    setRefreshing(true);
    await fetchTransactions();
    setRefreshing(false);
  };

  const autoUpdateTransactions = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/transactions/auto-update', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Auto-update result:', data);
        setLastUpdate(new Date());
        // Refresh the transaction list after auto-update
        await fetchTransactions();
      }
    } catch (error) {
      console.error('Error in auto-update:', error);
    }
  };

  const toggleAutoUpdate = () => {
    if (autoUpdate) {
      // Stop auto-update
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setAutoUpdate(false);
    } else {
      // Start auto-update
      setAutoUpdate(true);
      // Run immediately
      autoUpdateTransactions();
      // Then set interval
      intervalRef.current = setInterval(autoUpdateTransactions, autoUpdateInterval * 1000);
    }
  };

  const updateInterval = (newInterval: number) => {
    setAutoUpdateInterval(newInterval);
    if (autoUpdate && intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = setInterval(autoUpdateTransactions, newInterval * 1000);
    }
  };

  const checkTransactionStatus = async (refId: string) => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/transactions/status', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refId })
      });

      if (response.ok) {
        const data = await response.json();
        alert(`Status: ${data.status}\nMessage: ${data.message}`);
        await fetchTransactions(); // Refresh the list
      } else {
        alert('Failed to check status');
      }
    } catch (error) {
      console.error('Error checking status:', error);
      alert('Error checking status');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'SUKSES':
        return <FaCheck className="w-4 h-4 text-green-600" />;
      case 'GAGAL':
        return <FaTimes className="w-4 h-4 text-red-600" />;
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const exportTransactions = () => {
    const csvContent = [
      ['Ref ID', 'Transaction ID', 'Product', 'Player ID', 'Server ID', 'Amount', 'Status', 'SN', 'Message', 'Created At'],
      ...transactions.map(tx => [
        tx.refId,
        tx.trxId || '',
        tx.gameProduct?.originalName || tx.productCode,
        tx.target,
        tx.serverId || '',
        tx.amount.toString(),
        tx.status,
        tx.sn || '',
        tx.message || '',
        formatDate(tx.createdAt)
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  useEffect(() => {
    fetchTransactions();
  }, [currentPage, statusFilter]);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = 
      transaction.refId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.target.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (transaction.gameProduct?.originalName && transaction.gameProduct.originalName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      transaction.productCode.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin h-12 w-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading transactions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Transaction Management</h1>
            <p className="text-gray-600">View and manage all transactions</p>
            {lastUpdate && (
              <p className="text-sm text-gray-500 mt-1">
                Last auto-update: {lastUpdate.toLocaleTimeString()}
              </p>
            )}
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={exportTransactions}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center space-x-2"
            >
              <FaDownload />
              <span>Export CSV</span>
            </button>
            <button
              onClick={refreshTransactions}
              disabled={refreshing}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2 disabled:bg-gray-400"
            >
              <FaRedo className={refreshing ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
        
        {/* Auto-Update Controls */}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <button
                  onClick={toggleAutoUpdate}
                  className={`px-4 py-2 rounded-lg flex items-center space-x-2 ${
                    autoUpdate 
                      ? 'bg-red-600 text-white hover:bg-red-700' 
                      : 'bg-green-600 text-white hover:bg-green-700'
                  }`}
                >
                  {autoUpdate ? <FaPause /> : <FaPlay />}
                  <span>{autoUpdate ? 'Stop Auto-Update' : 'Start Auto-Update'}</span>
                </button>
                {autoUpdate && (
                  <div className="flex items-center space-x-2">
                    <FaSync className="w-4 h-4 text-green-600 animate-spin" />
                    <span className="text-sm text-green-600 font-medium">Auto-updating every {autoUpdateInterval}s</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-600">Update interval:</label>
              <select
                value={autoUpdateInterval}
                onChange={(e) => updateInterval(Number(e.target.value))}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={autoUpdate}
              >
                <option value={10}>10 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={60}>1 minute</option>
                <option value={300}>5 minutes</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by Ref ID, Player ID, or Product..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div className="md:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {statusOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Transaction
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Player
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredTransactions.map((transaction) => (
                <tr key={transaction.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {transaction.refId}
                      </div>
                      {transaction.trxId && (
                        <div className="text-sm text-gray-500">
                          ID: {transaction.trxId}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {transaction.gameProduct?.originalName || transaction.productCode}
                      </div>
                      <div className="text-sm text-gray-500">
                        {transaction.gameProduct?.operator?.customName || transaction.gameProduct?.operator?.originalName || 'Unknown Operator'}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm text-gray-900">{transaction.target}</div>
                      {transaction.serverId && (
                        <div className="text-sm text-gray-500">Server: {transaction.serverId}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <TransactionAmount amount={transaction.amount} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(transaction.status)}
                      <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(transaction.status)}`}>
                        {transaction.status}
                      </span>
                      {autoUpdate && transaction.status === 'PENDING' && (
                        <FaSync className="w-3 h-3 text-blue-500 animate-spin" title="Auto-updating..." />
                      )}
                    </div>
                    {transaction.sn && (
                      <div className="text-xs text-gray-500 mt-1">
                        SN: {transaction.sn}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(transaction.createdAt)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => checkTransactionStatus(transaction.refId)}
                      className="text-blue-600 hover:text-blue-900 flex items-center space-x-1"
                    >
                      <FaEye className="w-4 h-4" />
                      <span>Check Status</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredTransactions.length === 0 && (
          <div className="text-center py-8">
            <FaDollarSign className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No transactions found</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Page {currentPage} of {totalPages}
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}