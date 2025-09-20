'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCustomerAuth } from '@/components/CustomerAuthContext';
import { FaEye, FaEyeSlash, FaSpinner, FaGamepad, FaCoins, FaShoppingCart, FaUsers, FaRocket, FaStar } from 'react-icons/fa';

export const dynamic = 'force-dynamic';

function LoginForm() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  
  // Use context only on client side
  const customerAuth = typeof window !== 'undefined' ? useCustomerAuth() : null;
  const refreshCustomer = customerAuth?.refreshCustomer;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/customer/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        // Refresh customer context to update authentication state
        refreshCustomer();
        router.push('/iamareseller/dashboard');
      } else {
        setError(data.error || 'Login failed');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Column - Gradient with Content */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-800 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/90 via-purple-600/90 to-indigo-800/90"></div>
        
        {/* Floating Elements */}
        <div className="absolute top-20 left-10 text-white/30">
          <FaGamepad className="h-16 w-16" />
        </div>
        <div className="absolute top-40 right-20 text-white/20">
          <FaCoins className="h-12 w-12" />
        </div>
        <div className="absolute bottom-40 left-16 text-white/25">
          <FaShoppingCart className="h-14 w-14" />
        </div>
        <div className="absolute bottom-20 right-16 text-white/30">
          <FaStar className="h-10 w-10" />
        </div>
        <div className="absolute top-1/3 right-10 text-white/20">
          <FaUsers className="h-12 w-12" />
        </div>
        <div className="absolute top-60 left-1/3 text-white/15">
          <FaRocket className="h-18 w-18" />
        </div>
        
        {/* Main Content */}
        <div className="relative z-10 flex flex-col justify-center items-start p-12 text-white max-w-lg">
          <div className="mb-8">
            <div className="h-16 w-16 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center mb-6">
              <span className="text-white font-bold text-2xl">R</span>
            </div>
            <h1 className="text-5xl font-bold mb-6 leading-tight">
              Welcome to
              <span className="block bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
                GameHub
              </span>
            </h1>
            <p className="text-xl text-white/90 mb-8 leading-relaxed">
              Your gateway to premium gaming experiences and digital entertainment.
            </p>
          </div>
          
          {/* Feature Points */}
          <div className="space-y-4 mb-8">
            <div className="flex items-center space-x-3">
              <div className="h-2 w-2 bg-yellow-300 rounded-full"></div>
              <span className="text-white/90">Instant Game Top-ups</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="h-2 w-2 bg-yellow-300 rounded-full"></div>
              <span className="text-white/90">Secure Transactions</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="h-2 w-2 bg-yellow-300 rounded-full"></div>
              <span className="text-white/90">24/7 Customer Support</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="h-2 w-2 bg-yellow-300 rounded-full"></div>
              <span className="text-white/90">Best Prices Guaranteed</span>
            </div>
          </div>
          
          {/* Stats */}
          <div className="grid grid-cols-2 gap-6 text-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <div className="text-2xl font-bold text-yellow-300">10K+</div>
              <div className="text-sm text-white/80">Happy Customers</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <div className="text-2xl font-bold text-yellow-300">50+</div>
              <div className="text-sm text-white/80">Game Partners</div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Right Column - Login Form */}
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-md w-full space-y-8">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center">
            <div className="mx-auto h-12 w-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center mb-4">
              <span className="text-white font-bold text-xl">R</span>
            </div>
          </div>
          
          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-gray-900">
              Sign in to your account
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Or{' '}
              <Link
                href="/iamareseller/register"
                className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
              >
                create a new account
              </Link>
            </p>
          </div>
          
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="appearance-none relative block w-full px-4 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors sm:text-sm"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    className="appearance-none relative block w-full px-4 py-3 pr-12 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors sm:text-sm"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-4 flex items-center hover:text-gray-600 transition-colors"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <FaEyeSlash className="h-5 w-5 text-gray-400" />
                    ) : (
                      <FaEye className="h-5 w-5 text-gray-400" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 p-4">
                <div className="text-sm text-red-700">{error}</div>
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02]"
              >
                {loading ? (
                  <FaSpinner className="animate-spin h-5 w-5" />
                ) : (
                  'Sign in'
                )}
              </button>
            </div>

            <div className="text-center">
              <Link
                href="/"
                className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                ← Back to homepage
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function CustomerLogin() {
  return <LoginForm />;
}
