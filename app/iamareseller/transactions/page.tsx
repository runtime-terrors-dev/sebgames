'use client';

import { useState, useEffect } from 'react';
import { 
  FaHistory, 
  FaCheckCircle, 
  FaTimesCircle, 
  FaClock,
  FaSpinner,
  FaSearch,
  FaFilter,
  FaGamepad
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

export default function CustomerTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'SUKSES', label: 'Success' },
    { value: 'GAGAL', label: 'Failed' }
  ];

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '20',
        ...(statusFilter !== 'all' && { status: statusFilter })
      });

      const response = await fetch(`/api/customer/transactions?${params}`);
      if (response.ok) {
        const data = await response.json();
        setTransactions(data.transactions);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [currentPage, statusFilter]);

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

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
          <FaSpinner className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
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
            <h1 className="text-2xl font-bold text-gray-900 mb-2">My Transactions</h1>
            <p className="text-gray-600">View and track your purchase history</p>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredTransactions.length === 0 && (
          <div className="text-center py-8">
            <FaGamepad className="w-12 h-12 text-gray-400 mx-auto mb-4" />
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
