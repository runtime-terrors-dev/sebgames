'use client';

import { useState, useEffect } from 'react';
import { FaGamepad, FaSpinner, FaTimes, FaDollarSign, FaCheck, FaClock, FaExclamationTriangle, FaSignInAlt } from 'react-icons/fa';
import { useCustomerAuth } from './CustomerAuthContext';

interface GameOperator {
  id: string;
  customName?: string;
  originalName: string;
  imageUrl?: string;
  logoUrl?: string;
  description?: string;
  instructions?: string;
}

interface GameProduct {
  id: string;
  code: string;
  originalName: string;
  price: number;
  status: number;
  description?: string;
}

interface TransactionForm {
  playerId: string;
  serverId: string;
}

interface HomepageSection {
  id: string;
  name: string;
  title: string;
  description?: string;
  order: number;
  items: {
    id: string;
    order: number;
    operator: GameOperator;
  }[];
}

export default function ManagedHomepageSections() {
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOperator, setSelectedOperator] = useState<GameOperator | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [products, setProducts] = useState<GameProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<GameProduct | null>(null);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [transactionForm, setTransactionForm] = useState<TransactionForm>({
    playerId: '',
    serverId: ''
  });
  const [processingTransaction, setProcessingTransaction] = useState(false);
  const { customer } = useCustomerAuth();

  useEffect(() => {
    const fetchSections = async () => {
      try {
        const response = await fetch('/api/homepage/sections');
        
        if (response.ok) {
          const data = await response.json();
          setSections(data);
        } else {
          console.error('Failed to fetch sections:', response.status, response.statusText);
        }
      } catch (error) {
        console.error('Error fetching homepage sections:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSections();
  }, []);

  const handleOperatorClick = async (operator: GameOperator) => {
    setSelectedOperator(operator);
    setShowModal(true);
    setLoadingProducts(true);
    
    try {
      const response = await fetch(`/api/admin/game-operators/${operator.id}/products`);
      if (response.ok) {
        const data = await response.json();
        setProducts(data);
      } else {
        console.error('Failed to fetch products');
        setProducts([]);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleProductClick = (product: GameProduct) => {
    // Allow purchases even without login for testing TapTopUp API
    setSelectedProduct(product);
    setShowTransactionModal(true);
  };

  const processTransaction = async () => {
    if (!selectedProduct || !transactionForm.playerId.trim()) {
      alert('Please enter a Player ID');
      return;
    }

    try {
      setProcessingTransaction(true);
      
      // Use test endpoint if not logged in (to test TapTopUp API without wallet deduction)
      const endpoint = customer ? '/api/customer/transactions/create' : '/api/test/taptopup/order';
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sku: Number(selectedProduct.code), // Use product code as SKU
          userId: transactionForm.playerId.trim(),
          secondaryForm: transactionForm.serverId.trim() || '',
          price: selectedProduct.price,
          amount: customer ? selectedProduct.price : undefined // Only send amount if logged in
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        if (customer) {
          // Logged in - show full transaction details
          alert(`Transaction created successfully!\nRef ID: ${data.refId}\nStatus: ${data.status}\nNew Wallet Balance: ₱ ${data.newWalletBalance?.toLocaleString() || 'N/A'}`);
        } else {
          // Not logged in - show TapTopUp API response
          const responseDetails = data.tapTopUpResponse ? 
            `\n\nTapTopUp API Response:\n${JSON.stringify(data.tapTopUpResponse, null, 2)}` : '';
          alert(`TapTopUp API Test Successful!\nMerchant Txn ID: ${data.merchantTxnId}\nOrder UUID: ${data.order?.uuid || 'N/A'}\nStatus: ${data.order?.status || 'N/A'}${responseDetails}`);
        }
        setShowTransactionModal(false);
        setTransactionForm({ playerId: '', serverId: '' });
        setSelectedProduct(null);
      } else {
        // Handle errors
        if (data.error === 'Insufficient wallet balance') {
          alert(`Insufficient wallet balance!\nCurrent Balance: ₱ ${data.currentBalance?.toLocaleString() || '0'}\nRequired: ₱ ${data.requiredAmount?.toLocaleString() || '0'}\nShortfall: ₱ ${data.shortfall?.toLocaleString() || '0'}`);
        } else if (data.field) {
          // TapTopUp validation error
          const fieldName = data.field === 'userId' ? 'User ID' : 
                           data.field === 'secondaryForm' ? 'Server/Zone ID' : 
                           data.field === 'sku' ? 'Product SKU' : 'Field';
          alert(`❌ ${fieldName} Error\n\n${data.error}\n\nMerchant Txn ID: ${data.merchantTxnId || 'N/A'}`);
        } else {
          const errorDetails = data.tapTopUpResponse ? 
            `\n\nTapTopUp Response:\n${JSON.stringify(data.tapTopUpResponse, null, 2)}` : '';
          alert(`Transaction failed: ${data.error || 'Unknown error'}${errorDetails}`);
        }
      }
    } catch (error) {
      console.error('Error processing transaction:', error);
      alert('Error processing transaction. Please try again.');
    } finally {
      setProcessingTransaction(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedOperator(null);
    setProducts([]);
    setSelectedProduct(null);
    setShowTransactionModal(false);
    setTransactionForm({ playerId: '', serverId: '' });
  };

  if (loading) {
    return (
      <div className="py-12 text-center">
        <FaSpinner className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-4" />
        <p className="text-gray-600">Loading games...</p>
      </div>
    );
  }

  if (sections.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-gray-500">No homepage sections configured yet.</p>
        <p className="text-sm text-gray-400 mt-2">Configure sections in the admin dashboard.</p>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {sections.map((section) => (
        <section key={section.id} className="py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                {section.title}
              </h2>
              {section.description && (
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  {section.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {section.items.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleOperatorClick(item.operator)}
                  className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden group cursor-pointer"
                >
                  <div className="aspect-w-16 aspect-h-9 bg-gray-200">
                    {item.operator.imageUrl || item.operator.logoUrl ? (
                      <img
                        src={item.operator.imageUrl || item.operator.logoUrl}
                        alt={item.operator.customName || item.operator.originalName}
                        className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          e.currentTarget.src = '/placeholder-game.png';
                        }}
                      />
                    ) : (
                      <div className="w-full h-48 flex items-center justify-center bg-gray-200">
                        <span className="text-gray-500 text-lg font-medium">
                          {item.operator.customName || item.operator.originalName}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  <div className="p-6">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                      {item.operator.customName || item.operator.originalName}
                    </h3>
                    
                    {item.operator.description && (
                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                        {item.operator.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-blue-600">
                        <FaGamepad className="w-4 h-4 mr-2" />
                        <span className="text-sm font-medium">Play Now</span>
                      </div>
                      
                      <div className="text-sm text-gray-500">
                        {item.operator.instructions && (
                          <span className="block text-xs">
                            {item.operator.instructions.length > 50 
                              ? `${item.operator.instructions.substring(0, 50)}...`
                              : item.operator.instructions
                            }
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* Operator Products Modal */}
      {showModal && selectedOperator && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center space-x-4">
                {selectedOperator.imageUrl || selectedOperator.logoUrl ? (
                  <img
                    src={selectedOperator.imageUrl || selectedOperator.logoUrl}
                    alt={selectedOperator.customName || selectedOperator.originalName}
                    className="w-16 h-16 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                    <FaGamepad className="w-8 h-8 text-gray-400" />
                  </div>
                )}
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {selectedOperator.customName || selectedOperator.originalName}
                  </h2>
                  {selectedOperator.description && (
                    <p className="text-gray-600">{selectedOperator.description}</p>
                  )}
                </div>
              </div>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 max-h-[60vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Available Products</h3>
                {!customer && (
                  <div className="flex items-center space-x-2 bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-sm">
                    <FaSignInAlt className="w-4 h-4" />
                    <span>Login required to purchase</span>
                  </div>
                )}
              </div>
              
              {loadingProducts ? (
                <div className="text-center py-8">
                  <FaSpinner className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-4" />
                  <p className="text-gray-600">Loading products...</p>
                </div>
              ) : products.length === 0 ? (
                <div className="text-center py-8">
                  <FaExclamationTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No products available for this operator</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      onClick={() => handleProductClick(product)}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        product.status === 1
                          ? 'border-gray-200 hover:border-blue-500 hover:bg-blue-50'
                          : 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900 line-clamp-2">
                          {product.originalName}
                        </h4>
                        <div className="flex items-center space-x-1">
                          {product.status === 1 ? (
                            <FaCheck className="w-4 h-4 text-green-500" />
                          ) : (
                            <FaClock className="w-4 h-4 text-gray-400" />
                          )}
                        </div>
                      </div>
                      
                      <div className="text-sm text-gray-600 mb-3">
                        <p>Code: {product.code}</p>
                        {product.description && (
                          <p className="mt-1 line-clamp-2">{product.description}</p>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-blue-600">
                          ₱ {product.price.toLocaleString()}
                        </span>
                        <button
                          disabled={product.status !== 1}
                          onClick={() => handleProductClick(product)}
                          className={`px-3 py-1 text-xs rounded-md flex items-center space-x-1 ${
                            product.status === 1
                              ? customer
                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                : 'bg-orange-600 text-white hover:bg-orange-700'
                              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          }`}
                        >
                          {customer ? (
                            <>
                              <FaDollarSign className="w-3 h-3" />
                              <span>Buy</span>
                            </>
                          ) : (
                            <>
                              <FaSignInAlt className="w-3 h-3" />
                              <span>Login to Buy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Transaction Modal */}
      {showTransactionModal && selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Complete Purchase</h3>
              <button
                onClick={() => setShowTransactionModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes className="w-5 h-5" />
              </button>
            </div>

            {!customer ? (
              <div className="p-6">
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 mb-4">
                  <p className="text-yellow-800 text-sm">
                    <strong>Test Mode:</strong> You're not logged in. This will test the TapTopUp API without wallet deduction.
                  </p>
                </div>
                <div className="mb-6">
                  <h4 className="font-medium text-gray-900 mb-2">{selectedProduct.originalName}</h4>
                  <p className="text-sm text-gray-600 mb-2">Code: {selectedProduct.code}</p>
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-lg font-bold text-blue-600">₱ {selectedProduct.price.toLocaleString()}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Player ID *
                    </label>
                    <input
                      type="text"
                      value={transactionForm.playerId}
                      onChange={(e) => setTransactionForm({ ...transactionForm, playerId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter your Player ID"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Server ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={transactionForm.serverId}
                      onChange={(e) => setTransactionForm({ ...transactionForm, serverId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter Server ID (if required)"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => setShowTransactionModal(false)}
                    className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={processTransaction}
                    disabled={processingTransaction || !transactionForm.playerId.trim()}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 flex items-center space-x-2"
                  >
                    {processingTransaction ? (
                      <>
                        <FaSpinner className="animate-spin w-4 h-4" />
                        <span>Testing...</span>
                      </>
                    ) : (
                      <>
                        <FaDollarSign className="w-4 h-4" />
                        <span>Test TapTopUp API</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (

            <div className="p-6">
              <div className="mb-6">
                <h4 className="font-medium text-gray-900 mb-2">{selectedProduct.originalName}</h4>
                <p className="text-sm text-gray-600 mb-2">Code: {selectedProduct.code}</p>
                <div className="flex items-center justify-between mb-4">
                  <p className="text-lg font-bold text-blue-600">₱ {selectedProduct.price.toLocaleString()}</p>
                  {customer && (
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Your Balance:</p>
                      <p className="text-lg font-bold text-green-600">₱ {customer.wallet?.balance?.toLocaleString() || '0'}</p>
                    </div>
                  )}
                </div>
                {customer && customer.wallet && customer.wallet.balance < selectedProduct.price && (
                  <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-4">
                    <p className="text-red-800 text-sm">
                      <strong>Insufficient Balance!</strong> You need ₱ {(selectedProduct.price - customer.wallet.balance).toLocaleString()} more.
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Player ID *
                  </label>
                  <input
                    type="text"
                    value={transactionForm.playerId}
                    onChange={(e) => setTransactionForm({ ...transactionForm, playerId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter your Player ID"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Server ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={transactionForm.serverId}
                    onChange={(e) => setTransactionForm({ ...transactionForm, serverId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter Server ID (if required)"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowTransactionModal(false)}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={processTransaction}
                  disabled={processingTransaction || !transactionForm.playerId.trim() || (customer && customer.wallet && customer.wallet.balance < selectedProduct.price)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 flex items-center space-x-2"
                >
                  {processingTransaction ? (
                    <>
                      <FaSpinner className="animate-spin w-4 h-4" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <FaDollarSign className="w-4 h-4" />
                      <span>Complete Purchase</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
