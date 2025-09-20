'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCustomerAuth } from '@/components/CustomerAuthContext';
import { FaEye, FaEyeSlash, FaSpinner, FaGamepad, FaCoins, FaShoppingCart, FaUsers, FaRocket, FaStar, FaUserPlus, FaGift } from 'react-icons/fa';

export const dynamic = 'force-dynamic';

function RegisterForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/customer/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password
        })
      });

      const data = await response.json();

      if (response.ok) {
        // Refresh customer context to update authentication state
        refreshCustomer();
        router.push('/iamareseller/dashboard');
      } else {
        setError(data.error || 'Registration failed');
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
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-emerald-600 via-blue-600 to-purple-700 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/90 via-blue-600/90 to-purple-700/90"></div>
        
        {/* Floating Elements */}
        <div className="absolute top-20 left-10 text-white/30">
          <FaUserPlus className="h-16 w-16" />
        </div>
        <div className="absolute top-40 right-20 text-white/20">
          <FaGift className="h-12 w-12" />
        </div>
        <div className="absolute bottom-40 left-16 text-white/25">
          <FaGamepad className="h-14 w-14" />
        </div>
        <div className="absolute bottom-20 right-16 text-white/30">
          <FaStar className="h-10 w-10" />
        </div>
        <div className="absolute top-1/3 right-10 text-white/20">
          <FaCoins className="h-12 w-12" />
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
              Join Our
              <span className="block bg-gradient-to-r from-green-300 to-emerald-300 bg-clip-text text-transparent">
                Gaming Community
              </span>
            </h1>
            <p className="text-xl text-white/90 mb-8 leading-relaxed">
              Start your journey with exclusive benefits and unlimited gaming possibilities.
            </p>
          </div>
          
          {/* Welcome Benefits */}
          <div className="space-y-4 mb-8">
            <div className="flex items-center space-x-3">
              <div className="h-2 w-2 bg-green-300 rounded-full"></div>
              <span className="text-white/90">Welcome Bonus Credits</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="h-2 w-2 bg-green-300 rounded-full"></div>
              <span className="text-white/90">Exclusive Member Discounts</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="h-2 w-2 bg-green-300 rounded-full"></div>
              <span className="text-white/90">Priority Customer Support</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="h-2 w-2 bg-green-300 rounded-full"></div>
              <span className="text-white/90">Early Access to New Games</span>
            </div>
          </div>
          
          {/* Testimonial */}
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 mb-6">
            <div className="flex items-center mb-3">
              {[...Array(5)].map((_, i) => (
                <FaStar key={i} className="h-4 w-4 text-yellow-300" />
              ))}
            </div>
            <p className="text-white/90 text-sm italic mb-3">
              "Best gaming platform I've used! Fast, reliable, and amazing customer service."
            </p>
            <p className="text-white/70 text-xs">- Alex, Verified Customer</p>
          </div>
          
          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
              <div className="text-xl font-bold text-green-300">Free</div>
              <div className="text-xs text-white/80">Registration</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
              <div className="text-xl font-bold text-green-300">2min</div>
              <div className="text-xs text-white/80">Setup Time</div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Right Column - Register Form */}
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-md w-full space-y-8">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center">
            <div className="mx-auto h-12 w-12 bg-gradient-to-r from-emerald-600 to-blue-600 rounded-lg flex items-center justify-center mb-4">
              <span className="text-white font-bold text-xl">R</span>
            </div>
          </div>
          
          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-gray-900">
              Create your account
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Or{' '}
              <Link
                href="/iamareseller/login"
                className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
              >
                sign in to existing account
              </Link>
            </p>
          </div>
          
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name (Optional)
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  className="appearance-none relative block w-full px-4 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors sm:text-sm"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address *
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
                  Password *
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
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
              
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm Password *
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    className="appearance-none relative block w-full px-4 py-3 pr-12 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors sm:text-sm"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-4 flex items-center hover:text-gray-600 transition-colors"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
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
                className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02]"
              >
                {loading ? (
                  <FaSpinner className="animate-spin h-5 w-5" />
                ) : (
                  <>
                    <FaUserPlus className="h-4 w-4 mr-2" />
                    Create Account
                  </>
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

export default function CustomerRegister() {
  return <RegisterForm />;
}
