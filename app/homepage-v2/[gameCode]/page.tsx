'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';
import Footer from '@/components/Footer';
import StickyUserInfo from '@/components/StickyUserInfo';
import { MobileMenuProvider } from '@/components/MobileMenuContext';
import { CustomerAuthProvider, useCustomerAuth } from '@/components/CustomerAuthContext';
import { FaSpinner, FaCheck, FaTimes, FaDollarSign, FaInfoCircle, FaArrowLeft } from 'react-icons/fa';

interface GameWithSkus {
  code: string;
  name: string;
  category: string;
  status: string;
  imageUrl?: string;
  secondaryForm?: Array<{ value: string; name: string }>;
  skus: Array<{
    sku: string;
    skuName: string;
    status: string;
    price: number;
  }>;
}

function GameTopUpContent() {
  const params = useParams();
  const gameCode = params.gameCode as string;
  const { customer, refreshCustomer } = useCustomerAuth();

  const [game, setGame] = useState<GameWithSkus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Purchase form state
  const [userId, setUserId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [selectedSku, setSelectedSku] = useState<GameWithSkus['skus'][0] | null>(null);
  const [userIdValid, setUserIdValid] = useState<boolean | null>(null);
  const [userIdMessage, setUserIdMessage] = useState('');
  const [processing, setProcessing] = useState(false);
  const [orderResult, setOrderResult] = useState<{
    success: boolean;
    message?: string;
    error?: string;
    refId?: string;
    newWalletBalance?: number;
  } | null>(null);

  useEffect(() => {
    const loadGame = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/games/${gameCode}`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Failed to load game information.');
        }

        setGame(data.game);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to load game information.'
        );
      } finally {
        setLoading(false);
      }
    };

    if (gameCode) {
      loadGame();
    }
  }, [gameCode]);

  // Auto-validate user ID when typed
  useEffect(() => {
    if (userId.trim().length > 0) {
      const timeoutId = setTimeout(() => {
        validateUserId(userId.trim());
      }, 500);
      return () => clearTimeout(timeoutId);
    } else {
      setUserIdValid(null);
      setUserIdMessage('');
    }
  }, [userId]);

  const validateUserId = async (inputUserId: string) => {
    if (!inputUserId.trim()) {
      setUserIdValid(null);
      setUserIdMessage('');
      return;
    }

    // Basic validation - you can enhance this with actual API call if TapTopUp provides user validation
    // For now, just check if it matches the format: numbers or numbers with parentheses
    const userIdPattern = /^\d+(\s*\([^)]+\))?$/;
    if (userIdPattern.test(inputUserId)) {
      setUserIdValid(true);
      setUserIdMessage('User ID format looks valid');
    } else {
      setUserIdValid(false);
      setUserIdMessage('Please enter a valid User ID (e.g., 12345678 or 12345678(1234))');
    }
  };

  const handlePurchase = async () => {
    if (!selectedSku || !userId.trim()) {
      return;
    }

    setProcessing(true);
    setOrderResult(null);

    try {
      const endpoint = customer ? '/api/customer/transactions/create' : '/api/taptopup/order';
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sku: Number(selectedSku.sku),
          userId: userId.trim(),
          secondaryForm: zoneId.trim() || '',
          price: selectedSku.price,
          amount: customer ? selectedSku.price : undefined,
        }),
      });

      const data = await response.json();

      // Check both HTTP status and TapTopUp success flag
      if (response.ok && data.success) {
        if (customer) {
          setOrderResult({
            success: true,
            message: 'Transaction created successfully!',
            refId: data.refId,
            newWalletBalance: data.newWalletBalance,
          });
          // Refresh customer data to update wallet balance
          refreshCustomer();
          // Reset form after success
          setTimeout(() => {
            setUserId('');
            setZoneId('');
            setSelectedSku(null);
            setOrderResult(null);
          }, 5000);
        } else {
          setOrderResult({
            success: true,
            message: 'Order created successfully!',
            refId: data.merchantTxnId,
          });
        }
      } else {
        // Handle both HTTP errors and TapTopUp business logic errors (like "Not enough balance")
        setOrderResult({
          success: false,
          error: data.message || data.error || 'Failed to create transaction',
        });
      }
    } catch (err) {
      setOrderResult({
        success: false,
        error: err instanceof Error ? err.message : 'Network error occurred',
      });
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <FaSpinner className="mx-auto h-12 w-12 animate-spin text-blue-600" />
          <p className="mt-4 text-gray-600">Loading game information...</p>
        </div>
      </div>
    );
  }

  if (error || !game) {
    return (
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col items-center justify-center px-4 py-10">
        <div className="text-center">
          <FaTimes className="mx-auto h-12 w-12 text-red-600" />
          <h1 className="mt-4 text-2xl font-bold text-gray-900">Game Not Found</h1>
          <p className="mt-2 text-gray-600">{error || 'The game you are looking for does not exist.'}</p>
          <Link
            href="/homepage-v2"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 text-white hover:bg-blue-700"
          >
            <FaArrowLeft /> Back to Homepage
          </Link>
        </div>
      </div>
    );
  }

  const activeSkus = game.skus.filter((sku) => sku.status.toLowerCase() === 'on');
  const bestSellers = activeSkus
    .sort((a, b) => b.price - a.price)
    .slice(0, 3);

  return (
    <div className="w-full px-3 sm:px-4 py-6 md:py-8">
      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto mb-6">
        <Link
          href="/homepage-v2"
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
        >
          <FaArrowLeft className="h-4 w-4" />
          Back to Homepage
        </Link>
      </div>

      <div className="max-w-7xl mx-auto">
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Left Section - Game Information */}
          <div className="space-y-6">
            {/* Game Title & Info */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-start gap-6">
                {game.imageUrl && (
                  <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg">
                    <Image
                      src={game.imageUrl}
                      alt={game.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="flex-1">
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{game.name}</h1>
                  <p className="mt-2 text-sm text-gray-600">
                    Official Distributor · {game.category}
                  </p>
                  <span
                    className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                      game.status === 'On'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {game.status === 'On' ? 'Available' : 'Unavailable'}
                  </span>
                </div>
              </div>

              <div className="mt-6 rounded-lg bg-blue-50 p-4 border border-blue-100">
                <p className="text-sm text-gray-700">
                  The fastest & easiest way to buy game credits. Complete your payment and
                  the item will be instantly delivered to your account.
                </p>
              </div>

              <div className="mt-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Payment Methods</h3>
                <p className="text-sm text-gray-600">
                  Pay conveniently with Wallet Balance
                  {customer && (
                    <span className="ml-2 rounded bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                      {customer.wallet?.balance ? `₱ ${customer.wallet.balance.toLocaleString()}` : '₱ 0.00'}
                    </span>
                  )}
                </p>
                {!customer && (
                  <p className="mt-2 text-xs text-gray-500">
                    <Link href="/iamareseller/login" className="text-blue-600 hover:underline font-medium">
                      Sign in
                    </Link>{' '}
                    to use wallet balance or{' '}
                    <Link href="/iamareseller/register" className="text-blue-600 hover:underline font-medium">
                      create an account
                    </Link>
                  </p>
                )}
              </div>

              <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <div className="flex items-start">
                  <FaInfoCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600" />
                  <div className="ml-3">
                    <p className="text-xs font-semibold text-gray-900">How to find your User ID</p>
                    <p className="mt-1 text-xs text-gray-600">
                      Click on your avatar in the top left corner of the main game screen.
                      Then go to the &quot;Basic Info&quot; tab. Your user ID is shown below
                      your nickname. Please input the complete user ID here, e.g. 12345678(1234).
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Benefits Section */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-gray-900">Why choose us?</h2>
              <ul className="mt-4 space-y-3 text-sm text-gray-600">
                <li className="flex items-start">
                  <FaCheck className="mt-0.5 mr-2 h-4 w-4 flex-shrink-0 text-green-600" />
                  <span>Easy and fast - Complete purchase in seconds</span>
                </li>
                <li className="flex items-start">
                  <FaCheck className="mt-0.5 mr-2 h-4 w-4 flex-shrink-0 text-green-600" />
                  <span>Instant delivery - Items delivered straight to your in-game account</span>
                </li>
                <li className="flex items-start">
                  <FaCheck className="mt-0.5 mr-2 h-4 w-4 flex-shrink-0 text-green-600" />
                  <span>Secure payments - Safe and convenient wallet system</span>
                </li>
                <li className="flex items-start">
                  <FaCheck className="mt-0.5 mr-2 h-4 w-4 flex-shrink-0 text-green-600" />
                  <span>24/7 Support - Always ready to help</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Section - Purchase Form */}
          <div className="space-y-6">
            {/* Step 1: Enter User ID */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-gray-900">1. Enter User ID</h2>
              <div className="space-y-4">
                <div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={userId}
                      onChange={(e) => setUserId(e.target.value)}
                      placeholder="e.g., 12345678(1234)"
                      className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-base focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      disabled={processing}
                    />
                    {userIdValid === true && (
                      <div className="flex items-center text-green-600">
                        <FaCheck className="h-5 w-5" />
                      </div>
                    )}
                    {userIdValid === false && (
                      <div className="flex items-center text-red-600">
                        <FaTimes className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  {userIdMessage && (
                    <p
                      className={`mt-2 text-xs ${
                        userIdValid ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {userIdMessage}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Server {game.secondaryForm && game.secondaryForm.length > 0 ? '' : '(Optional)'}
                  </label>
                  {game.secondaryForm && game.secondaryForm.length > 0 ? (
                    <select
                      value={zoneId}
                      onChange={(e) => setZoneId(e.target.value)}
                      className="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      disabled={processing}
                    >
                      <option value="">Select Server (Optional)</option>
                      {game.secondaryForm.map((form) => (
                        <option key={form.value} value={form.value}>
                          {form.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={zoneId}
                      onChange={(e) => setZoneId(e.target.value)}
                      placeholder="Enter Server ID (if required)"
                      className="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      disabled={processing}
                    />
                  )}
                  <p className="mt-1 text-xs text-gray-500">
                    {game.secondaryForm && game.secondaryForm.length > 0
                      ? 'Select your game server from the list above, or leave empty if not required'
                      : 'Enter your game server ID manually, or leave empty if not required'}
                  </p>
                </div>
              </div>
            </div>

            {/* Step 2: Select Recharge */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-gray-900">2. Select Recharge</h2>

              {bestSellers.length > 0 && (
                <div className="mb-6">
                  <p className="mb-3 text-sm font-semibold text-gray-700">Our best sellers for you</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {bestSellers.map((sku) => (
                      <button
                        key={sku.sku}
                        onClick={() => setSelectedSku(sku)}
                        className={`rounded-lg border-2 p-4 text-left transition-all ${
                          selectedSku?.sku === sku.sku
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                        disabled={processing}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-gray-900 text-sm">{sku.skuName}</p>
                            <p className="mt-1 text-base font-bold text-blue-600">
                              ₱ {sku.price.toLocaleString()}
                            </p>
                          </div>
                          {selectedSku?.sku === sku.sku && (
                            <FaCheck className="h-5 w-5 text-blue-600" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="max-h-96 space-y-2 overflow-y-auto">
                {activeSkus.map((sku) => (
                  <button
                    key={sku.sku}
                    onClick={() => setSelectedSku(sku)}
                    className={`w-full rounded-lg border-2 p-4 text-left transition-all ${
                      selectedSku?.sku === sku.sku
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                    disabled={processing}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">{sku.skuName}</p>
                        <p className="mt-1 text-xs text-gray-600">Code: {sku.sku}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-bold text-blue-600">
                          ₱ {sku.price.toLocaleString()}
                        </p>
                        {selectedSku?.sku === sku.sku && (
                          <FaCheck className="mt-1 ml-auto h-4 w-4 text-blue-600" />
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Order Result */}
            {orderResult && (
              <div
                className={`rounded-xl border-2 p-6 ${
                  orderResult.success
                    ? 'border-green-200 bg-green-50'
                    : 'border-red-200 bg-red-50'
                }`}
              >
                <div className="flex items-start">
                  {orderResult.success ? (
                    <FaCheck className="mt-0.5 h-6 w-6 flex-shrink-0 text-green-600" />
                  ) : (
                    <FaTimes className="mt-0.5 h-6 w-6 flex-shrink-0 text-red-600" />
                  )}
                  <div className="ml-3">
                    <h3 className="font-bold text-gray-900">
                      {orderResult.success ? 'Success!' : 'Error'}
                    </h3>
                    <p className="mt-1 text-sm text-gray-700">
                      {orderResult.message || orderResult.error}
                    </p>
                    {orderResult.refId && (
                      <p className="mt-2 text-xs text-gray-600">
                        Ref ID: <span className="font-mono">{orderResult.refId}</span>
                      </p>
                    )}
                    {orderResult.newWalletBalance !== undefined && (
                      <p className="mt-1 text-xs text-gray-600">
                        New Wallet Balance: ₱ {orderResult.newWalletBalance.toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Buy Now Button */}
            <button
              onClick={handlePurchase}
              disabled={
                !!(
                  processing ||
                  !selectedSku ||
                  !userId.trim() ||
                  userIdValid === false ||
                  (customer && (!customer.wallet?.balance || (customer.wallet.balance ?? 0) < (selectedSku?.price ?? 0)))
                )
              }
              className="w-full rounded-lg bg-blue-600 px-6 py-3 text-base font-bold text-white shadow-sm transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-blue-600"
            >
              {processing ? (
                <span className="flex items-center justify-center">
                  <FaSpinner className="mr-2 h-5 w-5 animate-spin" />
                  Processing...
                </span>
              ) : (
                <span className="flex items-center justify-center">
                  <FaDollarSign className="mr-2 h-5 w-5" />
                  Buy Now
                </span>
              )}
            </button>

            {customer && selectedSku && customer.wallet?.balance !== undefined && (
              <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-4">
                <p className="text-sm text-yellow-800">
                  {customer.wallet.balance < selectedSku.price ? (
                    <>
                      <strong>Insufficient balance.</strong> Your balance: ₱{' '}
                      {customer.wallet.balance.toLocaleString()}. Required: ₱{' '}
                      {selectedSku.price.toLocaleString()}.
                    </>
                  ) : (
                    <>
                      Balance after purchase: ₱{' '}
                      {(customer.wallet.balance - selectedSku.price).toLocaleString()}
                    </>
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GameTopUpPage() {
  return (
    <CustomerAuthProvider>
      <MobileMenuProvider>
        <div className="min-h-screen bg-white">
          <Header />
          <div className="flex">
            {/* Desktop Sidebar */}
            <div className="hidden lg:block w-20 bg-white border-r border-gray-200 sticky top-0 h-screen">
              <Sidebar />
            </div>
            
            {/* Main Content */}
            <div className="flex-1 w-full pb-20 lg:pb-0">
              <main>
                <GameTopUpContent />
              </main>
              <Footer />
            </div>
          </div>
          
          {/* Sticky User Info for Mobile */}
          <StickyUserInfo />
        </div>
      </MobileMenuProvider>
    </CustomerAuthProvider>
  );
}

