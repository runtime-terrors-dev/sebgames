'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
  FaUsers, 
  FaGamepad, 
  FaDollarSign, 
  FaChartLine, 
  FaCog,
  FaSearch,
  FaWallet,
  FaShoppingCart,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaPlus,
  FaEdit,
  FaTrash,
  FaEye,
  FaShieldAlt,
  FaServer,
  FaDatabase,
  FaGlobe,
  FaExclamationTriangle,
  FaCheck,
  FaSpinner
} from 'react-icons/fa';

interface DualCurrencyDisplayProps {
  amount: number;
  showIdr?: boolean;
}

function DualCurrencyDisplay({ amount, showIdr = true }: DualCurrencyDisplayProps) {
  const [convertedAmount, setConvertedAmount] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConversion = async () => {
      try {
        const response = await fetch(`/api/currency/convert?amount=${amount}&currency=IDR`);
        if (response.ok) {
          const data = await response.json();
          if (showIdr) {
            setConvertedAmount(`${data.display.idr} (${data.display.php})`);
          } else {
            setConvertedAmount(data.display.php);
          }
        }
      } catch (error) {
        console.error('Error converting currency:', error);
        const phpAmount = (amount * 0.0035).toFixed(2);
        if (showIdr) {
          setConvertedAmount(`Rp ${amount.toLocaleString()} (₱ ${phpAmount})`);
        } else {
          setConvertedAmount(`₱ ${phpAmount}`);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchConversion();
  }, [amount, showIdr]);

  if (loading) {
    return <FaSpinner className="animate-spin inline w-4 h-4 mr-1" />;
  }

  return <span>{convertedAmount}</span>;
}

interface DashboardStats {
  totalUsers: number;
  totalGames: number;
  totalTransactions: number;
  totalRevenue: number;
  recentTransactions: any[];
  recentUsers: any[];
}

interface TokoVoucherConfig {
  id: string;
  memberCode: string;
  secretKey?: string; // Optional since it's not returned by API
  webhookUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface TokoVoucherProduct {
  id: number;
  code: string;
  category_name: string;
  operator_produk: string;
  jenis_name: string;
  nama_produk: string;
  deskripsi: string;
  price: number;
  status: number;
}

interface TokoVoucherBalance {
  status: number;
  rc: number;
  message: string;
  data: {
    saldo: number;
    nama: string;
    member_code: string;
  };
  ts: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalGames: 0,
    totalTransactions: 0,
    totalRevenue: 0,
    recentTransactions: [],
    recentUsers: []
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [tokoVoucherConfig, setTokoVoucherConfig] = useState<TokoVoucherConfig | null>(null);
  const [tokoVoucherBalance, setTokoVoucherBalance] = useState<TokoVoucherBalance | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [lastBalanceUpdate, setLastBalanceUpdate] = useState<Date | null>(null);
  const [tokoVoucherProducts, setTokoVoucherProducts] = useState<TokoVoucherProduct[]>([]);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [configForm, setConfigForm] = useState({
    memberCode: '',
    secretKey: '',
    webhookUrl: ''
  });
  const [systemHealth, setSystemHealth] = useState({
    database: 'healthy',
    api: 'healthy',
    webhook: 'healthy'
  });
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    
    if (!token) {
      router.push('/adminisamazing');
      return;
    }

    // Determine active tab based on pathname
    const currentPath = pathname.split('/').pop() || 'overview';
    setActiveTab(currentPath);

    fetchDashboardData();
    fetchTokoVoucherConfig();
    fetchTokoVoucherBalance();
    checkSystemHealth();
  }, [router, pathname]);

  // Populate config form when config is loaded
  useEffect(() => {
    if (tokoVoucherConfig) {
      setConfigForm({
        memberCode: tokoVoucherConfig.memberCode || '',
        secretKey: '••••••••••••••••', // Masked placeholder for existing key
        webhookUrl: tokoVoucherConfig.webhookUrl || ''
      });
    }
  }, [tokoVoucherConfig]);

  // Auto-refresh balance when config is available
  useEffect(() => {
    if (tokoVoucherConfig && tokoVoucherConfig.memberCode) {
      fetchTokoVoucherBalance();
    }
  }, [tokoVoucherConfig]);

  // Auto-refresh balance every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (tokoVoucherConfig && tokoVoucherConfig.memberCode) {
        fetchTokoVoucherBalance();
      }
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [tokoVoucherConfig]);

  // Add a small indicator for auto-refresh
  const [autoRefreshActive, setAutoRefreshActive] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      
      const response = await fetch('/api/admin/dashboard', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data);
      } else {
        router.push('/adminisamazing');
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTokoVoucherConfig = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/tokovoucher/config', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const config = await response.json();
        setTokoVoucherConfig(config);
      }
    } catch (error) {
      console.error('Error fetching TokoVoucher config:', error);
    }
  };

  const fetchTokoVoucherBalance = async () => {
    try {
      setBalanceLoading(true);
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/tokovoucher/balance', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const balance = await response.json();
        setTokoVoucherBalance(balance);
        setLastBalanceUpdate(new Date());
      }
    } catch (error) {
      console.error('Error fetching TokoVoucher balance:', error);
    } finally {
      setBalanceLoading(false);
    }
  };

  const fetchTokoVoucherProducts = async (query = '', type = 'search') => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/tokovoucher/products?q=${query}&type=${type}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        if (result.data) {
          setTokoVoucherProducts(result.data);
        }
      }
    } catch (error) {
      console.error('Error fetching TokoVoucher products:', error);
    }
  };

  const saveTokoVoucherConfig = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      
      // Prepare config data - only include secretKey if it's been changed
      const configData: { memberCode: string; webhookUrl: string; secretKey?: string } = {
        memberCode: configForm.memberCode,
        webhookUrl: configForm.webhookUrl
      };
      
      // Only include secretKey if it's not the masked placeholder
      if (configForm.secretKey && configForm.secretKey !== '••••••••••••••••') {
        configData.secretKey = configForm.secretKey;
      }
      
      const response = await fetch('/api/admin/tokovoucher/config', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(configData)
      });

      if (response.ok) {
        const config = await response.json();
        setTokoVoucherConfig(config);
        setShowConfigModal(false);
        setConfigForm({ memberCode: '', secretKey: '', webhookUrl: '' });
      }
    } catch (error) {
      console.error('Error saving TokoVoucher config:', error);
    }
  };

  const checkSystemHealth = async () => {
    // Simulate system health checks
    setSystemHealth({
      database: 'healthy',
      api: tokoVoucherConfig ? 'healthy' : 'warning',
      webhook: 'healthy'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin h-12 w-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Dashboard Overview</h1>
        <p className="text-gray-600">Welcome back! Here's what's happening with your system.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalUsers}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <FaUsers className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Total Games</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalGames}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <FaGamepad className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900">
                <DualCurrencyDisplay amount={stats.totalRevenue} showIdr={true} />
              </p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <FaDollarSign className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Transactions</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalTransactions}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <FaChartLine className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* TokoVoucher Status */}
        <div className="lg:col-span-2 bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">TokoVoucher API Status</h2>
            <button
              onClick={() => setShowConfigModal(true)}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 flex items-center space-x-2"
            >
              <FaCog />
              <span>Configure</span>
            </button>
          </div>

          {tokoVoucherConfig ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div>
                  <p className="text-gray-600 text-sm">Member Code</p>
                  <p className="text-gray-900 font-medium">{tokoVoucherConfig.memberCode}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-green-600 text-sm">Active</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div>
                  <p className="text-gray-600 text-sm">Webhook URL</p>
                  <p className="text-gray-900 font-medium">{tokoVoucherConfig.webhookUrl || 'Not configured'}</p>
                </div>
                <button
                  onClick={fetchTokoVoucherBalance}
                  disabled={balanceLoading}
                  className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 flex items-center space-x-1 disabled:opacity-50"
                >
                  {balanceLoading ? <FaSpinner className="animate-spin" /> : <FaWallet />}
                  <span>{balanceLoading ? 'Loading...' : 'Refresh Balance'}</span>
                </button>
              </div>

              {tokoVoucherBalance ? (
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-gray-600 text-sm mb-2">Current Balance</p>
                  <p className="text-2xl font-bold text-green-600">
                    <DualCurrencyDisplay amount={tokoVoucherBalance.data?.saldo || 0} showIdr={true} />
                  </p>
                  <p className="text-gray-600 text-sm">Account: {tokoVoucherBalance.data?.nama || 'N/A'}</p>
                  <div className="flex items-center justify-between mt-2">
                    <p className="text-gray-500 text-xs">
                      Last updated: {lastBalanceUpdate ? lastBalanceUpdate.toLocaleTimeString() : 'Never'}
                    </p>
                    {autoRefreshActive && (
                      <div className="flex items-center space-x-1">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        <span className="text-green-600 text-xs">Auto-refresh</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : balanceLoading ? (
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-2">
                    <FaSpinner className="animate-spin text-blue-600" />
                    <span className="text-gray-600">Loading balance...</span>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-gray-600 text-sm mb-2">Current Balance</p>
                  <p className="text-2xl font-bold text-gray-400">Not loaded</p>
                  <p className="text-gray-500 text-xs mt-2">Click "Refresh Balance" to load</p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <FaCog className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">No TokoVoucher configuration found</p>
              <button
                onClick={() => setShowConfigModal(true)}
                className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
              >
                Configure API
              </button>
            </div>
          )}
        </div>

        {/* System Health */}
        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-6">System Health</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <FaDatabase className="w-5 h-5 text-blue-600" />
                <span className="text-gray-900">Database</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${
                  systemHealth.database === 'healthy' ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
                <span className={`text-sm ${
                  systemHealth.database === 'healthy' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {systemHealth.database === 'healthy' ? 'Healthy' : 'Error'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <FaGlobe className="w-5 h-5 text-green-600" />
                <span className="text-gray-900">API</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${
                  systemHealth.api === 'healthy' ? 'bg-green-500' : 'bg-yellow-500'
                }`}></div>
                <span className={`text-sm ${
                  systemHealth.api === 'healthy' ? 'text-green-600' : 'text-yellow-600'
                }`}>
                  {systemHealth.api === 'healthy' ? 'Healthy' : 'Warning'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <FaServer className="w-5 h-5 text-purple-600" />
                <span className="text-gray-900">Webhook</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${
                  systemHealth.webhook === 'healthy' ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
                <span className={`text-sm ${
                  systemHealth.webhook === 'healthy' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {systemHealth.webhook === 'healthy' ? 'Healthy' : 'Error'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Recent Transactions</h2>
          <div className="space-y-4">
            {stats.recentTransactions.length > 0 ? (
              stats.recentTransactions.slice(0, 5).map((transaction, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div>
                    <p className="text-gray-900 font-medium">
                      <DualCurrencyDisplay amount={transaction.amount} showIdr={false} />
                    </p>
                    <p className="text-gray-600 text-sm">{transaction.status}</p>
                  </div>
                  <span className="text-gray-500 text-xs">
                    {new Date(transaction.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-4">No recent transactions</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Recent Users</h2>
          <div className="space-y-4">
            {stats.recentUsers.length > 0 ? (
              stats.recentUsers.slice(0, 5).map((user, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div>
                    <p className="text-gray-900 font-medium">{user.name || user.email}</p>
                    <p className="text-gray-600 text-sm">{user.email}</p>
                  </div>
                  <span className="text-gray-500 text-xs">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-4">No recent users</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button className="p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200">
            <FaPlus className="w-6 h-6 text-gray-600 mx-auto mb-2" />
            <p className="text-gray-900 font-medium">Add User</p>
          </button>
          <button className="p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200">
            <FaGamepad className="w-6 h-6 text-gray-600 mx-auto mb-2" />
            <p className="text-gray-900 font-medium">Add Game</p>
          </button>
          <button className="p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200">
            <FaSearch className="w-6 h-6 text-gray-600 mx-auto mb-2" />
            <p className="text-gray-900 font-medium">Search Products</p>
          </button>
          <button className="p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200">
            <FaCog className="w-6 h-6 text-gray-600 mx-auto mb-2" />
            <p className="text-gray-900 font-medium">Settings</p>
          </button>
        </div>
      </div>

      {/* Configuration Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Configure TokoVoucher API</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Member Code
                </label>
                <input
                  type="text"
                  value={configForm.memberCode}
                  onChange={(e) => setConfigForm({ ...configForm, memberCode: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Enter your member code"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Secret Key
                </label>
                <input
                  type="password"
                  value={configForm.secretKey}
                  onChange={(e) => setConfigForm({ ...configForm, secretKey: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder={configForm.secretKey === '••••••••••••••••' ? 'Secret key is configured (enter new key to change)' : 'Enter your secret key'}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Webhook URL (Optional)
                </label>
                <input
                  type="url"
                  value={configForm.webhookUrl}
                  onChange={(e) => setConfigForm({ ...configForm, webhookUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="https://yourdomain.com/api/webhook/tokovoucher"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowConfigModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={saveTokoVoucherConfig}
                className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
              >
                Save Configuration
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}