'use client';

import { useState, useEffect } from 'react';
import { 
  FaGamepad, 
  FaPlus, 
  FaEdit, 
  FaTrash, 
  FaSearch, 
  FaFilter,
  FaEye,
  FaImage,
  FaSpinner,
  FaDownload,
  FaUpload,
  FaTags,
  FaDollarSign,
  FaTimes,
  FaCheck,
  FaExternalLinkAlt
} from 'react-icons/fa';

interface GameOperator {
  id: string;
  tokoVoucherId: string;
  originalName: string;
  customName?: string;
  description?: string;
  instructions?: string;
  imageUrl?: string;
  logoUrl?: string;
  minCharacters?: number;
  maxCharacters?: number;
  categoryId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  products: GameProduct[];
}

interface GameProduct {
  id: string;
  operatorId: string;
  tokoVoucherId: string;
  code: string;
  originalName: string;
  categoryName?: string;
  jenisName?: string;
  price: number;
  description?: string;
  status: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Game {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  image?: string;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export default function GameManagement() {
  const [operators, setOperators] = useState<GameOperator[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [availableOperators, setAvailableOperators] = useState<any[]>([]);
  const [selectedOperator, setSelectedOperator] = useState<any>(null);
  const [showOperatorModal, setShowOperatorModal] = useState(false);
  const [loadingOperators, setLoadingOperators] = useState(false);
  const [operatorForm, setOperatorForm] = useState({
    customName: '',
    description: '',
    instructions: '',
    imageUrl: ''
  });
  const [selectedOperatorId, setSelectedOperatorId] = useState<string | null>(null);
  const [showProductsModal, setShowProductsModal] = useState(false);
  const [operatorProducts, setOperatorProducts] = useState<GameProduct[]>([]);
  const [editingOperator, setEditingOperator] = useState<GameOperator | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [operatorToDelete, setOperatorToDelete] = useState<GameOperator | null>(null);
  const [loadingProducts, setLoadingProducts] = useState<string | null>(null);
  
  // Transaction states
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<GameProduct | null>(null);
  const [transactionForm, setTransactionForm] = useState({
    playerId: '',
    serverId: ''
  });
  const [processingTransaction, setProcessingTransaction] = useState(false);

  const categories = [
    'Action',
    'Adventure',
    'RPG',
    'Strategy',
    'Simulation',
    'Sports',
    'Racing',
    'Puzzle',
    'Fighting',
    'Shooter'
  ];

  useEffect(() => {
    fetchOperators();
    fetchAvailableOperators();
  }, []);

  const fetchOperators = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/game-operators', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      setOperators(data || []);
    } catch (error) {
      console.error('Error fetching operators:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableOperators = async () => {
    try {
      setLoadingOperators(true);
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/tokovoucher/operators', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setAvailableOperators(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching available operators:', error);
    } finally {
      setLoadingOperators(false);
    }
  };

  const selectOperator = (operator: any) => {
    setSelectedOperator(operator);
    setOperatorForm({
      customName: operator.name,
      description: '',
      instructions: '',
      imageUrl: ''
    });
    setShowAddModal(false);
    setShowOperatorModal(true);
  };

  const saveOperator = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/game-operators', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          tokoVoucherId: selectedOperator.id.toString(),
          originalName: selectedOperator.name,
          customName: operatorForm.customName,
          description: operatorForm.description,
          instructions: operatorForm.instructions,
          imageUrl: operatorForm.imageUrl,
          logoUrl: selectedOperator.logo,
          minCharacters: selectedOperator.minCharacters,
          maxCharacters: selectedOperator.maxCharacters,
          categoryId: selectedOperator.category
        })
      });

      if (response.ok) {
        const newOperator = await response.json();
        console.log('Operator saved successfully:', newOperator);
        setOperators([newOperator, ...operators]);
        setShowOperatorModal(false);
        setOperatorForm({ customName: '', description: '', instructions: '', imageUrl: '' });
        setSelectedOperator(null);
        alert('Game operator saved successfully!');
      } else {
        const errorData = await response.json();
        console.error('Save failed:', errorData);
        alert('Failed to save operator. Please try again.');
      }
    } catch (error) {
      console.error('Error saving operator:', error);
      alert('Error saving operator. Please try again.');
    }
  };

  const loadOperatorProducts = async (operatorId: string) => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/game-operators/${operatorId}/products`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      setOperatorProducts(data);
      setSelectedOperatorId(operatorId);
      setShowProductsModal(true);
    } catch (error) {
      console.error('Error loading operator products:', error);
    }
  };

  const uploadImage = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Image uploaded successfully:', data.imageUrl);
        setOperatorForm(prev => ({ ...prev, imageUrl: data.imageUrl }));
      } else {
        const errorData = await response.json();
        console.error('Upload failed:', errorData);
        alert('Failed to upload image. Please try again.');
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Error uploading image. Please try again.');
    }
  };

  const editOperator = (operator: GameOperator) => {
    setEditingOperator(operator);
    setOperatorForm({
      customName: operator.customName || operator.originalName,
      description: operator.description || '',
      instructions: operator.instructions || '',
      imageUrl: operator.imageUrl || ''
    });
    setShowEditModal(true);
  };

  const updateOperator = async () => {
    if (!editingOperator) return;

    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/game-operators/${editingOperator.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          customName: operatorForm.customName,
          description: operatorForm.description,
          instructions: operatorForm.instructions,
          imageUrl: operatorForm.imageUrl
        })
      });

      if (response.ok) {
        const updatedOperator = await response.json();
        setOperators(operators.map(op => op.id === editingOperator.id ? updatedOperator : op));
        setShowEditModal(false);
        setEditingOperator(null);
        setOperatorForm({ customName: '', description: '', instructions: '', imageUrl: '' });
        alert('Operator updated successfully!');
      } else {
        const errorData = await response.json();
        console.error('Update failed:', errorData);
        alert('Failed to update operator. Please try again.');
      }
    } catch (error) {
      console.error('Error updating operator:', error);
      alert('Error updating operator. Please try again.');
    }
  };

  const deleteOperator = (operator: GameOperator) => {
    setOperatorToDelete(operator);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!operatorToDelete) return;

    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/game-operators/${operatorToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setOperators(operators.filter(op => op.id !== operatorToDelete.id));
        setShowDeleteConfirm(false);
        setOperatorToDelete(null);
        alert('Operator deleted successfully!');
      } else {
        const errorData = await response.json();
        console.error('Delete failed:', errorData);
        alert('Failed to delete operator. Please try again.');
      }
    } catch (error) {
      console.error('Error deleting operator:', error);
      alert('Error deleting operator. Please try again.');
    }
  };

  const loadProductsFromTokoVoucher = async (operator: GameOperator) => {
    try {
      setLoadingProducts(operator.id);
      const token = localStorage.getItem('adminToken');
      
      // First, fetch products from TokoVoucher and store them
      const response = await fetch(`/api/admin/game-operators/${operator.id}/load-products`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          tokoVoucherId: operator.tokoVoucherId
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log(`Loaded ${data.length} products for operator ${operator.id}`);
        
        // Update the operator in the state
        setOperators(operators.map(op => 
          op.id === operator.id 
            ? { ...op, products: data }
            : op
        ));
        
        alert(`Successfully loaded ${data.length} products!`);
      } else {
        const errorData = await response.json();
        console.error('Load products failed:', errorData);
        alert('Failed to load products. Please try again.');
      }
    } catch (error) {
      console.error('Error loading products:', error);
      alert('Error loading products. Please try again.');
    } finally {
      setLoadingProducts(null);
    }
  };

  // Transaction functions
  const openTransactionModal = (product: GameProduct) => {
    setSelectedProduct(product);
    setTransactionForm({ playerId: '', serverId: '' });
    setShowTransactionModal(true);
  };

  const processTransaction = async () => {
    if (!selectedProduct || !transactionForm.playerId.trim()) {
      alert('Please enter a Player ID');
      return;
    }

    try {
      setProcessingTransaction(true);
      const token = localStorage.getItem('adminToken');
      
      const response = await fetch('/api/admin/transactions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          productId: selectedProduct.id,
          productCode: selectedProduct.code,
          playerId: transactionForm.playerId.trim(),
          serverId: transactionForm.serverId.trim() || '',
          amount: selectedProduct.price
        })
      });

      if (response.ok) {
        const result = await response.json();
        alert(`Transaction submitted successfully! Transaction ID: ${result.refId}`);
        setShowTransactionModal(false);
        setSelectedProduct(null);
        setTransactionForm({ playerId: '', serverId: '' });
      } else {
        const errorData = await response.json();
        alert(`Transaction failed: ${errorData.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error processing transaction:', error);
      alert('Error processing transaction. Please try again.');
    } finally {
      setProcessingTransaction(false);
    }
  };

  const filteredOperators = operators.filter(operator => {
    const displayName = operator.customName || operator.originalName;
    const matchesSearch = displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (operator.description && operator.description.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesSearch;
  });

  const handleExport = () => {
    const csvContent = [
      ['Name', 'Original Name', 'Description', 'Products Count', 'Status', 'Created At'],
      ...filteredOperators.map(operator => [
        operator.customName || operator.originalName,
        operator.originalName,
        operator.description || '',
        operator.products.length.toString(),
        operator.isActive ? 'Active' : 'Inactive',
        new Date(operator.createdAt).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'game-operators.csv';
    a.click();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin h-12 w-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading games...</p>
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
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Game Management</h1>
            <p className="text-gray-600">Manage game catalog and inventory</p>
          </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleExport}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center space-x-2"
          >
            <FaDownload />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 flex items-center space-x-2"
          >
            <FaPlus />
            <span>Add Operator</span>
          </button>
        </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Total Operators</p>
              <p className="text-2xl font-bold text-gray-900">{operators.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <FaGamepad className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Active Operators</p>
              <p className="text-2xl font-bold text-gray-900">
                {operators.filter(o => o.isActive).length}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <FaGamepad className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

                <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm font-medium">Total Products</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {operators.reduce((sum, operator) => sum + (operator.products?.length || 0), 0)}
                      </p>
                    </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <FaTags className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Avg Products</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {operators.length > 0 ? (operators.reduce((sum, operator) => sum + (operator.products?.length || 0), 0) / operators.length).toFixed(1) : '0.0'}
                      </p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <FaDollarSign className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <div className="flex items-center space-x-4">
          <div className="flex-1">
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search operators..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>
          <button className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200 flex items-center space-x-2">
            <FaFilter />
            <span>More Filters</span>
          </button>
        </div>
      </div>

      {/* Operators Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredOperators.map((operator) => (
          <div key={operator.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="aspect-w-16 aspect-h-9 bg-gray-200">
              {operator.imageUrl ? (
                <img src={operator.imageUrl} alt={operator.customName || operator.originalName} className="w-full h-48 object-cover" />
              ) : operator.logoUrl && operator.logoUrl !== '-' ? (
                <img src={operator.logoUrl} alt={operator.customName || operator.originalName} className="w-full h-48 object-cover" />
              ) : (
                <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
                  <FaGamepad className="w-12 h-12 text-gray-400" />
                </div>
              )}
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-semibold text-gray-900">{operator.customName || operator.originalName}</h3>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                  operator.isActive
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {operator.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                {operator.description || operator.originalName}
              </p>
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                  {operator.products?.length || 0} products
                </span>
                <span className="text-sm text-gray-500">ID: {operator.tokoVoucherId}</span>
              </div>
              <div className="flex items-center space-x-2">
                <button 
                  onClick={() => loadOperatorProducts(operator.id)}
                  className="flex-1 bg-purple-600 text-white px-3 py-2 rounded-md hover:bg-purple-700 flex items-center justify-center space-x-1"
                >
                  <FaEye />
                  <span>Products</span>
                </button>
                <button 
                  onClick={() => loadProductsFromTokoVoucher(operator)}
                  disabled={loadingProducts === operator.id}
                  className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-md hover:bg-blue-700 flex items-center justify-center space-x-1 disabled:opacity-50"
                >
                  {loadingProducts === operator.id ? (
                    <FaSpinner className="w-4 h-4 animate-spin" />
                  ) : (
                    <FaTags />
                  )}
                  <span>{loadingProducts === operator.id ? 'Loading...' : 'Load Products'}</span>
                </button>
                <button 
                  onClick={() => editOperator(operator)}
                  className="flex-1 bg-green-600 text-white px-3 py-2 rounded-md hover:bg-green-700 flex items-center justify-center space-x-1"
                >
                  <FaEdit />
                  <span>Edit</span>
                </button>
                <button 
                  onClick={() => deleteOperator(operator)}
                  className="bg-red-600 text-white px-3 py-2 rounded-md hover:bg-red-700"
                >
                  <FaTrash />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Operator Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Select Game Operator</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes className="w-6 h-6" />
              </button>
            </div>
            
            {loadingOperators ? (
              <div className="text-center py-8">
                <FaSpinner className="w-8 h-8 text-gray-400 mx-auto mb-4 animate-spin" />
                <p className="text-gray-600">Loading available operators...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableOperators.map((operator) => (
                  <div key={operator.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold text-gray-900">{operator.name}</h4>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        operator.status === 1 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {operator.status === 1 ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 mb-3">
                      <div className="flex justify-between">
                        <span>Category:</span>
                        <span>{operator.category}</span>
                      </div>
                      {operator.minCharacters && operator.maxCharacters && (
                        <div className="flex justify-between">
                          <span>Characters:</span>
                          <span>{operator.minCharacters}-{operator.maxCharacters}</span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => selectOperator(operator)}
                      className="w-full bg-purple-600 text-white py-2 rounded-md hover:bg-purple-700 flex items-center justify-center space-x-2"
                    >
                      <FaCheck />
                      <span>Select Operator</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {availableOperators.length === 0 && !loadingOperators && (
              <div className="text-center py-8">
                <FaGamepad className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No operators available</p>
                <p className="text-sm text-gray-500 mt-2">Make sure TokoVoucher is configured correctly</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Operator Configuration Modal */}
      {showOperatorModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Configure Game Operator</h3>
              <button
                onClick={() => setShowOperatorModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Custom Name</label>
                <input
                  type="text"
                  value={operatorForm.customName}
                  onChange={(e) => setOperatorForm({ ...operatorForm, customName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Enter custom name for this operator"
                />
                <p className="text-xs text-gray-500 mt-1">Original: {selectedOperator?.name}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={operatorForm.description}
                  onChange={(e) => setOperatorForm({ ...operatorForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Enter description for this operator"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Instructions</label>
                <textarea
                  rows={3}
                  value={operatorForm.instructions}
                  onChange={(e) => setOperatorForm({ ...operatorForm, instructions: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Enter instructions for users"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Operator Image</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  {operatorForm.imageUrl ? (
                    <div className="space-y-2">
                      <img src={operatorForm.imageUrl} alt="Preview" className="w-32 h-32 object-cover mx-auto rounded" />
                      <button
                        onClick={() => setOperatorForm({ ...operatorForm, imageUrl: '' })}
                        className="text-red-600 hover:text-red-700 text-sm"
                      >
                        Remove Image
                      </button>
                    </div>
                  ) : (
                    <div>
                      <FaUpload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-500 mb-2">Click to upload or drag and drop</p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) uploadImage(file);
                        }}
                        className="hidden"
                        id="image-upload"
                      />
                      <label
                        htmlFor="image-upload"
                        className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 cursor-pointer"
                      >
                        Choose Image
                      </label>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowOperatorModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={saveOperator}
                className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
              >
                Save Operator
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Products Modal */}
      {showProductsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-6xl shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Operator Products</h3>
              <button
                onClick={() => setShowProductsModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {operatorProducts.map((product) => (
                <div key={product.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-gray-900">{product.originalName}</h4>
                    <span className="text-sm text-gray-500">{product.code}</span>
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    <div>Category: {product.categoryName}</div>
                    <div>Type: {product.jenisName}</div>
                    <div>Price: Rp {product.price.toLocaleString()}</div>
                  </div>
                  {product.description && (
                    <p className="text-xs text-gray-500 mb-3">{product.description}</p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      product.status === 1 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {product.status === 1 ? 'Active' : 'Inactive'}
                    </span>
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => openTransactionModal(product)}
                        disabled={product.status !== 1}
                        className={`px-3 py-1 text-xs rounded-md flex items-center space-x-1 ${
                          product.status === 1 
                            ? 'bg-blue-600 text-white hover:bg-blue-700' 
                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                      >
                        <FaDollarSign className="w-3 h-3" />
                        <span>Buy</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {operatorProducts.length === 0 && (
              <div className="text-center py-8">
                <FaGamepad className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No products found for this operator</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Operator Modal */}
      {showEditModal && editingOperator && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Edit Game Operator</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Custom Name</label>
                <input
                  type="text"
                  value={operatorForm.customName}
                  onChange={(e) => setOperatorForm({ ...operatorForm, customName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Enter custom name for this operator"
                />
                <p className="text-xs text-gray-500 mt-1">Original: {editingOperator.originalName}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={operatorForm.description}
                  onChange={(e) => setOperatorForm({ ...operatorForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Enter description for this operator"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Instructions</label>
                <textarea
                  rows={3}
                  value={operatorForm.instructions}
                  onChange={(e) => setOperatorForm({ ...operatorForm, instructions: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Enter instructions for users"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Operator Image</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  {operatorForm.imageUrl ? (
                    <div className="space-y-2">
                      <img src={operatorForm.imageUrl} alt="Preview" className="w-32 h-32 object-cover mx-auto rounded" />
                      <button
                        onClick={() => setOperatorForm({ ...operatorForm, imageUrl: '' })}
                        className="text-red-600 hover:text-red-700 text-sm"
                      >
                        Remove Image
                      </button>
                    </div>
                  ) : (
                    <div>
                      <FaUpload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-500 mb-2">Click to upload or drag and drop</p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) uploadImage(file);
                        }}
                        className="hidden"
                        id="edit-image-upload"
                      />
                      <label
                        htmlFor="edit-image-upload"
                        className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 cursor-pointer"
                      >
                        Choose Image
                      </label>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={updateOperator}
                className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
              >
                Update Operator
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && operatorToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Delete Operator</h3>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-6">
              <p className="text-gray-600 mb-4">
                Are you sure you want to delete the operator <strong>"{operatorToDelete.customName || operatorToDelete.originalName}"</strong>?
              </p>
              <p className="text-sm text-red-600">
                This action cannot be undone and will permanently remove the operator and all its associated data.
              </p>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Delete Operator
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Modal */}
      {showTransactionModal && selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Purchase Product</h3>
              <button
                onClick={() => setShowTransactionModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-2">{selectedProduct.originalName}</h4>
                <div className="text-sm text-gray-600 space-y-1">
                  <div>Code: {selectedProduct.code}</div>
                  <div>Price: Rp {selectedProduct.price.toLocaleString()}</div>
                  {selectedProduct.description && (
                    <div>Description: {selectedProduct.description}</div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Player ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={transactionForm.playerId}
                  onChange={(e) => setTransactionForm({ ...transactionForm, playerId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter Player ID"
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

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <p className="text-sm text-yellow-800">
                  <strong>Note:</strong> Please ensure the Player ID is correct. Transactions cannot be reversed once processed.
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowTransactionModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
                disabled={processingTransaction}
              >
                Cancel
              </button>
              <button
                onClick={processTransaction}
                disabled={processingTransaction || !transactionForm.playerId.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {processingTransaction ? (
                  <>
                    <FaSpinner className="w-4 h-4 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <FaDollarSign className="w-4 h-4" />
                    <span>Purchase (Rp {selectedProduct.price.toLocaleString()})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}