'use client';

import { useState, useEffect } from 'react';
import { 
  FaCog, 
  FaSave, 
  FaKey, 
  FaShieldAlt, 
  FaBell, 
  FaGlobe, 
  FaDatabase,
  FaSpinner,
  FaCheckCircle,
  FaExclamationTriangle,
  FaEye,
  FaEyeSlash,
  FaUpload,
  FaDownload,
  FaExchangeAlt,
  FaCalculator
} from 'react-icons/fa';

interface Settings {
  general: {
    siteName: string;
    siteDescription: string;
    adminEmail: string;
    timezone: string;
    language: string;
  };
  security: {
    sessionTimeout: number;
    maxLoginAttempts: number;
    requireTwoFactor: boolean;
    ipWhitelist: string[];
  };
  notifications: {
    emailNotifications: boolean;
    smsNotifications: boolean;
    webhookUrl: string;
    alertThreshold: number;
  };
  api: {
    rateLimit: number;
    apiVersion: string;
    enableCors: boolean;
    allowedOrigins: string[];
  };
  currency: {
    idrToPhpRate: number;
    lastUpdated: string;
    autoUpdate: boolean;
  };
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>({
    general: {
      siteName: 'SEB GAMES',
      siteDescription: 'Gaming platform for all your needs',
      adminEmail: 'admin@sebgames.com',
      timezone: 'UTC',
      language: 'en'
    },
    security: {
      sessionTimeout: 30,
      maxLoginAttempts: 5,
      requireTwoFactor: false,
      ipWhitelist: ['188.166.243.56']
    },
    notifications: {
      emailNotifications: true,
      smsNotifications: false,
      webhookUrl: '',
      alertThreshold: 10
    },
    api: {
      rateLimit: 100,
      apiVersion: 'v1',
      enableCors: true,
      allowedOrigins: ['*']
    },
    currency: {
      idrToPhpRate: 0.0027, // Default rate: 1 IDR = 0.0027 PHP
      lastUpdated: new Date().toISOString(),
      autoUpdate: false
    }
  });
  
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [converterAmount, setConverterAmount] = useState<number>(0);
  const [converterResult, setConverterResult] = useState<number>(0);
  const [currencyLoading, setCurrencyLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCurrencySettings = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/currency', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        if (data.settings) {
          setSettings(prev => ({
            ...prev,
            currency: {
              idrToPhpRate: data.settings.idrToPhpRate,
              lastUpdated: data.settings.lastUpdated,
              autoUpdate: data.settings.autoUpdate
            }
          }));
        }
      }
    } catch (error) {
      console.error('Error loading currency settings:', error);
    }
  };

  const saveCurrencySettings = async () => {
    setCurrencyLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/currency', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          idrToPhpRate: settings.currency.idrToPhpRate,
          autoUpdate: settings.currency.autoUpdate
        })
      });

      if (response.ok) {
        const data = await response.json();
        setSettings(prev => ({
          ...prev,
          currency: {
            ...prev.currency,
            lastUpdated: data.settings.lastUpdated
          }
        }));
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else {
        const error = await response.json();
        console.error('Error saving currency settings:', error);
      }
    } catch (error) {
      console.error('Error saving currency settings:', error);
    } finally {
      setCurrencyLoading(false);
    }
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(settings, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'settings.json';
    link.click();
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const importedSettings = JSON.parse(e.target?.result as string);
          setSettings(importedSettings);
        } catch (error) {
          console.error('Error importing settings:', error);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleCurrencyConversion = (amount: number) => {
    const result = amount * settings.currency.idrToPhpRate;
    setConverterResult(result);
  };

  const updateCurrencyRate = (rate: number) => {
    setSettings({
      ...settings,
      currency: {
        ...settings.currency,
        idrToPhpRate: rate,
        lastUpdated: new Date().toISOString()
      }
    });
  };

  // Load currency settings on component mount
  useEffect(() => {
    loadCurrencySettings();
  }, []);

  // Auto-save currency settings when rate changes
  useEffect(() => {
    if (settings.currency.idrToPhpRate !== 0.0027) { // Don't save default value
      const timeoutId = setTimeout(() => {
        saveCurrencySettings();
      }, 2000); // Debounce for 2 seconds

      return () => clearTimeout(timeoutId);
    }
  }, [settings.currency.idrToPhpRate, settings.currency.autoUpdate]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Settings</h1>
            <p className="text-gray-600">Configure your application settings</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleExport}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center space-x-2"
            >
              <FaDownload />
              <span>Export</span>
            </button>
            <label className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2 cursor-pointer">
              <FaUpload />
              <span>Import</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </label>
            <button
              onClick={handleSave}
              disabled={loading}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 flex items-center space-x-2 disabled:opacity-50"
            >
              {loading ? <FaSpinner className="animate-spin" /> : <FaSave />}
              <span>{loading ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
        {saved && (
          <div className="mt-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded flex items-center space-x-2">
            <FaCheckCircle />
            <span>Settings saved successfully!</span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'general', name: 'General', icon: FaCog },
              { id: 'security', name: 'Security', icon: FaShieldAlt },
              { id: 'notifications', name: 'Notifications', icon: FaBell },
              { id: 'api', name: 'API', icon: FaGlobe },
              { id: 'currency', name: 'Currency', icon: FaExchangeAlt }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                  activeTab === tab.id
                    ? 'border-purple-500 text-purple-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.name}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* General Settings */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">General Settings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Site Name</label>
                  <input
                    type="text"
                    value={settings.general.siteName}
                    onChange={(e) => setSettings({
                      ...settings,
                      general: { ...settings.general, siteName: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Admin Email</label>
                  <input
                    type="email"
                    value={settings.general.adminEmail}
                    onChange={(e) => setSettings({
                      ...settings,
                      general: { ...settings.general, adminEmail: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Site Description</label>
                  <textarea
                    rows={3}
                    value={settings.general.siteDescription}
                    onChange={(e) => setSettings({
                      ...settings,
                      general: { ...settings.general, siteDescription: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Timezone</label>
                  <select
                    value={settings.general.timezone}
                    onChange={(e) => setSettings({
                      ...settings,
                      general: { ...settings.general, timezone: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">Eastern Time</option>
                    <option value="America/Chicago">Central Time</option>
                    <option value="America/Denver">Mountain Time</option>
                    <option value="America/Los_Angeles">Pacific Time</option>
                    <option value="Europe/London">London</option>
                    <option value="Asia/Tokyo">Tokyo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Language</label>
                  <select
                    value={settings.general.language}
                    onChange={(e) => setSettings({
                      ...settings,
                      general: { ...settings.general, language: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="ja">Japanese</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Security Settings */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Security Settings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Session Timeout (minutes)</label>
                  <input
                    type="number"
                    value={settings.security.sessionTimeout}
                    onChange={(e) => setSettings({
                      ...settings,
                      security: { ...settings.security, sessionTimeout: parseInt(e.target.value) }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Login Attempts</label>
                  <input
                    type="number"
                    value={settings.security.maxLoginAttempts}
                    onChange={(e) => setSettings({
                      ...settings,
                      security: { ...settings.security, maxLoginAttempts: parseInt(e.target.value) }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.security.requireTwoFactor}
                      onChange={(e) => setSettings({
                        ...settings,
                        security: { ...settings.security, requireTwoFactor: e.target.checked }
                      })}
                      className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Require Two-Factor Authentication
                    </label>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">IP Whitelist</label>
                  <div className="space-y-2">
                    {settings.security.ipWhitelist.map((ip, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={ip}
                          onChange={(e) => {
                            const newIps = [...settings.security.ipWhitelist];
                            newIps[index] = e.target.value;
                            setSettings({
                              ...settings,
                              security: { ...settings.security, ipWhitelist: newIps }
                            });
                          }}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <button
                          onClick={() => {
                            const newIps = settings.security.ipWhitelist.filter((_, i) => i !== index);
                            setSettings({
                              ...settings,
                              security: { ...settings.security, ipWhitelist: newIps }
                            });
                          }}
                          className="text-red-600 hover:text-red-800"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => setSettings({
                        ...settings,
                        security: { ...settings.security, ipWhitelist: [...settings.security.ipWhitelist, ''] }
                      })}
                      className="text-purple-600 hover:text-purple-800 text-sm"
                    >
                      + Add IP Address
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notifications Settings */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Notification Settings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.notifications.emailNotifications}
                      onChange={(e) => setSettings({
                        ...settings,
                        notifications: { ...settings.notifications, emailNotifications: e.target.checked }
                      })}
                      className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Enable Email Notifications
                    </label>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.notifications.smsNotifications}
                      onChange={(e) => setSettings({
                        ...settings,
                        notifications: { ...settings.notifications, smsNotifications: e.target.checked }
                      })}
                      className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Enable SMS Notifications
                    </label>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Webhook URL</label>
                  <input
                    type="url"
                    value={settings.notifications.webhookUrl}
                    onChange={(e) => setSettings({
                      ...settings,
                      notifications: { ...settings.notifications, webhookUrl: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="https://your-webhook-url.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Alert Threshold</label>
                  <input
                    type="number"
                    value={settings.notifications.alertThreshold}
                    onChange={(e) => setSettings({
                      ...settings,
                      notifications: { ...settings.notifications, alertThreshold: parseInt(e.target.value) }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* API Settings */}
          {activeTab === 'api' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">API Settings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rate Limit (requests per minute)</label>
                  <input
                    type="number"
                    value={settings.api.rateLimit}
                    onChange={(e) => setSettings({
                      ...settings,
                      api: { ...settings.api, rateLimit: parseInt(e.target.value) }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">API Version</label>
                  <select
                    value={settings.api.apiVersion}
                    onChange={(e) => setSettings({
                      ...settings,
                      api: { ...settings.api, apiVersion: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="v1">v1</option>
                    <option value="v2">v2</option>
                    <option value="v3">v3</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.api.enableCors}
                      onChange={(e) => setSettings({
                        ...settings,
                        api: { ...settings.api, enableCors: e.target.checked }
                      })}
                      className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Enable CORS
                    </label>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Allowed Origins</label>
                  <div className="space-y-2">
                    {settings.api.allowedOrigins.map((origin, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={origin}
                          onChange={(e) => {
                            const newOrigins = [...settings.api.allowedOrigins];
                            newOrigins[index] = e.target.value;
                            setSettings({
                              ...settings,
                              api: { ...settings.api, allowedOrigins: newOrigins }
                            });
                          }}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <button
                          onClick={() => {
                            const newOrigins = settings.api.allowedOrigins.filter((_, i) => i !== index);
                            setSettings({
                              ...settings,
                              api: { ...settings.api, allowedOrigins: newOrigins }
                            });
                          }}
                          className="text-red-600 hover:text-red-800"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => setSettings({
                        ...settings,
                        api: { ...settings.api, allowedOrigins: [...settings.api.allowedOrigins, ''] }
                      })}
                      className="text-purple-600 hover:text-purple-800 text-sm"
                    >
                      + Add Origin
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Currency Converter Settings */}
          {activeTab === 'currency' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Currency Converter Settings</h3>
              
              {/* Exchange Rate Configuration */}
              <div className="bg-gray-50 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-md font-semibold text-gray-800 flex items-center space-x-2">
                    <FaCalculator className="w-4 h-4" />
                    <span>IDR to PHP Exchange Rate</span>
                  </h4>
                  <button
                    onClick={saveCurrencySettings}
                    disabled={currencyLoading}
                    className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 flex items-center space-x-2 disabled:opacity-50"
                  >
                    {currencyLoading ? <FaSpinner className="animate-spin" /> : <FaSave />}
                    <span>{currencyLoading ? 'Saving...' : 'Save Rate'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Exchange Rate (1 IDR = ? PHP)
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      value={settings.currency.idrToPhpRate}
                      onChange={(e) => updateCurrencyRate(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="0.0027"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Current rate: 1 IDR = {settings.currency.idrToPhpRate.toFixed(6)} PHP
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Last Updated
                    </label>
                    <input
                      type="text"
                      value={new Date(settings.currency.lastUpdated).toLocaleString()}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600"
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.currency.autoUpdate}
                      onChange={(e) => setSettings({
                        ...settings,
                        currency: { ...settings.currency, autoUpdate: e.target.checked }
                      })}
                      className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Enable automatic rate updates (Future feature)
                    </label>
                  </div>
                </div>
              </div>

              {/* Currency Converter Tool */}
              <div className="bg-blue-50 rounded-lg p-6">
                <h4 className="text-md font-semibold text-gray-800 mb-4 flex items-center space-x-2">
                  <FaExchangeAlt className="w-4 h-4" />
                  <span>Currency Converter Tool</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Indonesian Rupiah (IDR)
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                        Rp
                      </span>
                      <input
                        type="number"
                        value={converterAmount}
                        onChange={(e) => {
                          const amount = parseFloat(e.target.value) || 0;
                          setConverterAmount(amount);
                          handleCurrencyConversion(amount);
                        }}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-r-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="100000"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Philippine Peso (PHP)
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                        ₱
                      </span>
                      <input
                        type="text"
                        value={converterResult.toFixed(2)}
                        disabled
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-r-md bg-gray-100 text-gray-600"
                      />
                    </div>
                  </div>
                </div>
                <div className="mt-4 p-3 bg-blue-100 rounded-md">
                  <p className="text-sm text-blue-800">
                    <strong>Conversion:</strong> {converterAmount.toLocaleString()} IDR = ₱{converterResult.toFixed(2)} PHP
                    <br />
                    <span className="text-xs">Rate: 1 IDR = {settings.currency.idrToPhpRate.toFixed(6)} PHP</span>
                  </p>
                </div>
              </div>

              {/* Quick Rate Examples */}
              <div className="bg-green-50 rounded-lg p-6">
                <h4 className="text-md font-semibold text-gray-800 mb-4">Common Conversions</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { idr: 10000, label: '10,000 IDR' },
                    { idr: 50000, label: '50,000 IDR' },
                    { idr: 100000, label: '100,000 IDR' },
                    { idr: 500000, label: '500,000 IDR' },
                    { idr: 1000000, label: '1,000,000 IDR' },
                    { idr: 5000000, label: '5,000,000 IDR' }
                  ].map((example, index) => (
                    <div key={index} className="bg-white p-3 rounded border">
                      <div className="text-sm font-medium text-gray-700">{example.label}</div>
                      <div className="text-lg font-semibold text-green-600">
                        ₱{(example.idr * settings.currency.idrToPhpRate).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}