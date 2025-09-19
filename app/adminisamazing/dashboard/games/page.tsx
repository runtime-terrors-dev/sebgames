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
  FaExternalLinkAlt,
  FaSave,
  FaUndo,
  FaEyeSlash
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

interface ProductOverride {
  id: string;
  productId: string;
  productCode: string;
  operatorId: string;
  customName?: string;
  customPrice?: number;
  isVisible: boolean;
  originalPrice: number;
  originalName: string;
  marginAmount?: number;
  marginPercentage?: number;
  createdAt: string;
  updatedAt: string;
}

interface ProductEditForm {
  customName: string;
  customPrice: string;
  isVisible: boolean;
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
  
  // Product override states
  const [productOverrides, setProductOverrides] = useState<ProductOverride[]>([]);
  const [showEditProductModal, setShowEditProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<GameProduct | null>(null);
  const [editingOverride, setEditingOverride] = useState<ProductOverride | null>(null);
  const [productEditForm, setProductEditForm] = useState<ProductEditForm>({
    customName: '',
    customPrice: '',
    isVisible: true
  });
  const [savingProductOverride, setSavingProductOverride] = useState(false);
  
  // Bulk action states
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [bulkActionLoading, setBulkActionLoading] = useState(false);
  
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

  // Product override functions
  const fetchProductOverrides = async (operatorId: string) => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/product-overrides?operatorId=${operatorId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const overrides = await response.json();
        setProductOverrides(overrides);
      }
    } catch (error) {
      console.error('Error fetching product overrides:', error);
    }
  };

  const openProductEditModal = (product: GameProduct, override: ProductOverride | null) => {
    setEditingProduct(product);
    setEditingOverride(override);
    
    // Pre-populate form with override data or defaults
    setProductEditForm({
      customName: override?.customName || product.originalName,
      customPrice: override?.customPrice?.toString() || product.price.toString(),
      isVisible: override?.isVisible ?? true
    });
    
    setShowEditProductModal(true);
  };

  const saveProductOverride = async () => {
    if (!editingProduct) return;
    
    setSavingProductOverride(true);
    try {
      const token = localStorage.getItem('adminToken');
      const customPrice = parseFloat(productEditForm.customPrice);
      
      const response = await fetch('/api/admin/product-overrides', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          productId: editingProduct.id,
          productCode: editingProduct.code,
          operatorId: editingProduct.operatorId,
          customName: productEditForm.customName !== editingProduct.originalName ? productEditForm.customName : null,
          customPrice: customPrice !== editingProduct.price ? customPrice : null,
          isVisible: productEditForm.isVisible,
          originalPrice: editingProduct.price,
          originalName: editingProduct.originalName
        })
      });

      if (response.ok) {
        alert('Product settings saved successfully!');
        setShowEditProductModal(false);
        // Refresh product overrides
        await fetchProductOverrides(editingProduct.operatorId);
      } else {
        alert('Failed to save product settings');
      }
    } catch (error) {
      console.error('Error saving product override:', error);
      alert('Error saving product settings');
    } finally {
      setSavingProductOverride(false);
    }
  };

  const resetProductOverride = async () => {
    if (!editingProduct) return;
    
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/product-overrides?productId=${editingProduct.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        alert('Product settings reset to original!');
        setShowEditProductModal(false);
        // Refresh product overrides
        await fetchProductOverrides(editingProduct.operatorId);
      } else {
        alert('Failed to reset product settings');
      }
    } catch (error) {
      console.error('Error resetting product override:', error);
      alert('Error resetting product settings');
    }
  };

  const getMarginInfo = (originalPrice: number, customPrice: number) => {
    const margin = customPrice - originalPrice;
    const marginPercentage = ((margin / originalPrice) * 100);
    return { margin, marginPercentage };
  };

  const loadOperatorProducts = async (operatorId: string) => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/game-operators/${operatorId}/products`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const products = await response.json();
        setOperatorProducts(products);
        setSelectedOperatorId(operatorId);
        setShowProductsModal(true);
        
        // Reset selection when loading new products
        setSelectedProducts(new Set());
        
        // Also fetch product overrides for this operator
        await fetchProductOverrides(operatorId);
      } else {
        alert('Failed to load products');
      }
    } catch (error) {
      console.error('Error loading operator products:', error);
      alert('Error loading products');
    }
  };

  // Bulk action functions
  const toggleProductSelection = (productId: string) => {
    const newSelected = new Set(selectedProducts);
    if (newSelected.has(productId)) {
      newSelected.delete(productId);
    } else {
      newSelected.add(productId);
    }
    setSelectedProducts(newSelected);
  };

  const selectAllProducts = () => {
    const allProductIds = new Set(operatorProducts.map(product => product.id));
    setSelectedProducts(allProductIds);
  };

  const deselectAllProducts = () => {
    setSelectedProducts(new Set());
  };

  const bulkUpdateVisibility = async (isVisible: boolean) => {
    if (selectedProducts.size === 0) {
      alert('Please select at least one product');
      return;
    }

    setBulkActionLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const promises = Array.from(selectedProducts).map(async (productId) => {
        const product = operatorProducts.find(p => p.id === productId);
        const override = productOverrides.find(o => o.productId === productId);
        
        if (!product) return;

        return fetch('/api/admin/product-overrides', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            productId: product.id,
            productCode: product.code,
            operatorId: product.operatorId,
            customName: override?.customName || null,
            customPrice: override?.customPrice || null,
            isVisible: isVisible,
            originalPrice: product.price,
            originalName: product.originalName
          })
        });
      });

      await Promise.all(promises);
      
      alert(`Successfully ${isVisible ? 'showed' : 'hid'} ${selectedProducts.size} products on homepage`);
      
      // Refresh product overrides and clear selection
      if (selectedOperatorId) {
        await fetchProductOverrides(selectedOperatorId);
      }
      setSelectedProducts(new Set());
      
    } catch (error) {
      console.error('Error updating product visibility:', error);
      alert('Error updating product visibility');
    } finally {
      setBulkActionLoading(false);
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

            {/* Bulk Actions Header */}
            <div className="bg-gray-50 rounded-lg p-4 mb-4 border border-gray-200">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={selectedProducts.size === operatorProducts.length && operatorProducts.length > 0}
                      onChange={(e) => {
                        if (e.target.checked) {
                          selectAllProducts();
                        } else {
                          deselectAllProducts();
                        }
                      }}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700">
                      Select All ({selectedProducts.size} of {operatorProducts.length} selected)
                    </span>
                  </div>
                  
                  {/* Visibility Summary */}
                  <div className="flex items-center space-x-3 text-xs">
                    <div className="flex items-center space-x-1">
                      <FaEye className="w-3 h-3 text-green-600" />
                      <span className="text-green-700 font-medium">
                        {productOverrides.filter(o => o.isVisible).length} Visible
                      </span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <FaEyeSlash className="w-3 h-3 text-red-600" />
                      <span className="text-red-700 font-medium">
                        {productOverrides.filter(o => !o.isVisible).length} Hidden
                      </span>
                    </div>
                    <span className="text-gray-500">
                      ({operatorProducts.length - productOverrides.length} Default)
                    </span>
                  </div>
                  
                  {selectedProducts.size > 0 && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={deselectAllProducts}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        Clear Selection
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  {selectedProducts.size > 0 && (
                    <>
                      <span className="text-sm text-gray-600 mr-2">Bulk Actions:</span>
                      <button
                        onClick={() => bulkUpdateVisibility(true)}
                        disabled={bulkActionLoading}
                        className="px-3 py-1 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 disabled:bg-gray-400 flex items-center space-x-1"
                      >
                        {bulkActionLoading ? (
                          <FaSpinner className="w-3 h-3 animate-spin" />
                        ) : (
                          <FaEye className="w-3 h-3" />
                        )}
                        <span>Show Selected</span>
                      </button>
                      <button
                        onClick={() => bulkUpdateVisibility(false)}
                        disabled={bulkActionLoading}
                        className="px-3 py-1 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 disabled:bg-gray-400 flex items-center space-x-1"
                      >
                        {bulkActionLoading ? (
                          <FaSpinner className="w-3 h-3 animate-spin" />
                        ) : (
                          <FaEyeSlash className="w-3 h-3" />
                        )}
                        <span>Hide Selected</span>
                      </button>
                    </>
                  )}
                  
                  {/* Quick Actions */}
                  <div className="border-l border-gray-300 pl-2 ml-2">
                    <span className="text-xs text-gray-500 mr-2">Quick:</span>
                    <button
                      onClick={() => {
                        selectAllProducts();
                        setTimeout(() => bulkUpdateVisibility(true), 100);
                      }}
                      disabled={bulkActionLoading}
                      className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded hover:bg-green-200 disabled:bg-gray-100 mr-1"
                    >
                      Show All
                    </button>
                    <button
                      onClick={() => {
                        selectAllProducts();
                        setTimeout(() => bulkUpdateVisibility(false), 100);
                      }}
                      disabled={bulkActionLoading}
                      className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded hover:bg-red-200 disabled:bg-gray-100"
                    >
                      Hide All
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {operatorProducts.map((product) => {
                const override = productOverrides.find(o => o.productId === product.id);
                const displayName = override?.customName || product.originalName;
                const displayPrice = override?.customPrice || product.price;
                const hasOverride = Boolean(override);
                
                return (
                  <div key={product.id} className={`border rounded-lg p-4 relative ${
                    hasOverride ? 'border-blue-300 bg-blue-50' : 'border-gray-200'
                  } ${selectedProducts.has(product.id) ? 'ring-2 ring-blue-500 ring-opacity-50' : ''}`}>
                    {/* Selection checkbox */}
                    <div className="absolute top-2 left-2">
                      <input
                        type="checkbox"
                        checked={selectedProducts.has(product.id)}
                        onChange={() => toggleProductSelection(product.id)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between mb-2 ml-6">
                      <h4 className="font-semibold text-gray-900">{displayName}</h4>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-500">{product.code}</span>
                        <button
                          onClick={() => openProductEditModal(product, override)}
                          className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-100 rounded"
                          title="Edit product settings"
                        >
                          <FaEdit className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    
                    {hasOverride && (
                      <div className="mb-2 p-2 bg-blue-100 rounded text-xs">
                        <div className="flex items-center space-x-1 text-blue-800">
                          <FaCheck className="w-3 h-3" />
                          <span className="font-medium">Custom Settings Applied</span>
                        </div>
                        {override?.customPrice && (
                          <div className="mt-1 text-blue-700">
                            Original: Rp {product.price.toLocaleString()} → Custom: Rp {override.customPrice.toLocaleString()}
                            {(() => {
                              const margin = getMarginInfo(product.price, override.customPrice);
                              return (
                                <span className={`ml-2 font-medium ${margin.marginPercentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                  ({margin.marginPercentage >= 0 ? '+' : ''}{margin.marginPercentage.toFixed(1)}%)
                                </span>
                              );
                            })()}
                          </div>
                        )}
                        {!override?.isVisible && (
                          <div className="flex items-center space-x-1 text-orange-600 mt-1">
                            <FaEyeSlash className="w-3 h-3" />
                            <span>Hidden from homepage</span>
                          </div>
                        )}
                      </div>
                    )}
                    
                    <div className="text-sm text-gray-600 mb-2 ml-6">
                      <div>Category: {product.categoryName}</div>
                      <div>Type: {product.jenisName}</div>
                      <div>Price: <span className="font-mono">{displayPrice.toLocaleString()}</span></div>
                    </div>
                    {product.description && (
                      <p className="text-xs text-gray-500 mb-3 ml-6">{product.description}</p>
                    )}
                    <div className="flex items-center justify-between ml-6">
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
                );
              })}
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
                  <div>Price: <span className="font-mono">{selectedProduct.price.toLocaleString()}</span></div>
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
                    <span>Purchase ({selectedProduct.price.toLocaleString()})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {showEditProductModal && editingProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Edit Product Settings</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  value={productEditForm.customName}
                  onChange={(e) => setProductEditForm({ ...productEditForm, customName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter custom name"
                />
                <p className="text-xs text-gray-500 mt-1">Original: {editingProduct.originalName}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price (IDR)
                </label>
                <input
                  type="number"
                  value={productEditForm.customPrice}
                  onChange={(e) => setProductEditForm({ ...productEditForm, customPrice: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter custom price"
                  min="0"
                  step="0.01"
                />
                <p className="text-xs text-gray-500 mt-1">Original: Rp {editingProduct.price.toLocaleString()}</p>
                
                {/* Margin calculation */}
                {productEditForm.customPrice && !isNaN(parseFloat(productEditForm.customPrice)) && (
                  <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                    {(() => {
                      const customPrice = parseFloat(productEditForm.customPrice);
                      const margin = getMarginInfo(editingProduct.price, customPrice);
                      return (
                        <div>
                          <div className="flex justify-between">
                            <span>Original Price:</span>
                            <span>Rp {editingProduct.price.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Custom Price:</span>
                            <span>Rp {customPrice.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between font-medium border-t pt-1 mt-1">
                            <span>Margin:</span>
                            <span className={margin.marginPercentage >= 0 ? 'text-green-600' : 'text-red-600'}>
                              {margin.marginPercentage >= 0 ? '+' : ''}{margin.marginPercentage.toFixed(1)}% 
                              (Rp {Math.abs(margin.margin).toLocaleString()})
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

              <div>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={productEditForm.isVisible}
                    onChange={(e) => setProductEditForm({ ...productEditForm, isVisible: e.target.checked })}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Visible on homepage</span>
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  {productEditForm.isVisible 
                    ? 'Customers can see and purchase this product' 
                    : 'Product will be hidden from customer view'
                  }
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowEditProductModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
                disabled={savingProductOverride}
              >
                Cancel
              </button>
              
              {editingOverride && (
                <button
                  onClick={resetProductOverride}
                  className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 flex items-center space-x-2"
                  disabled={savingProductOverride}
                >
                  <FaUndo className="w-4 h-4" />
                  <span>Reset to Original</span>
                </button>
              )}
              
              <button
                onClick={saveProductOverride}
                disabled={savingProductOverride}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center space-x-2 disabled:bg-gray-400"
              >
                {savingProductOverride ? (
                  <>
                    <FaSpinner className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <FaSave className="w-4 h-4" />
                    <span>Save Settings</span>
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