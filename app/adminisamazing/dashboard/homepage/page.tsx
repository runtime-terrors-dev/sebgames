'use client';

import { useState, useEffect } from 'react';
import { 
  FaPlus, 
  FaTrash, 
  FaEdit, 
  FaSave, 
  FaTimes, 
  FaGripVertical,
  FaGamepad,
  FaEye,
  FaEyeSlash
} from 'react-icons/fa';

interface GameOperator {
  id: string;
  customName?: string;
  originalName: string;
  imageUrl?: string;
  logoUrl?: string;
  isActive: boolean;
}

interface HomepageSection {
  id: string;
  name: string;
  title: string;
  description?: string;
  order: number;
  isActive: boolean;
  items: HomepageSectionItem[];
}

interface HomepageSectionItem {
  id: string;
  order: number;
  isActive: boolean;
  operator: GameOperator;
}

export default function HomepageContentManagement() {
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [operators, setOperators] = useState<GameOperator[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddSection, setShowAddSection] = useState(false);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [newSection, setNewSection] = useState({
    name: '',
    title: '',
    description: ''
  });
  const [showAddOperator, setShowAddOperator] = useState<string | null>(null);

  const fetchSections = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/homepage/sections', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSections(data);
      }
    } catch (error) {
      console.error('Error fetching sections:', error);
    }
  };

  const fetchOperators = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/game-operators', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setOperators(data);
      }
    } catch (error) {
      console.error('Error fetching operators:', error);
    }
  };

  const createSection = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/homepage/sections', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newSection)
      });

      if (response.ok) {
        setNewSection({ name: '', title: '', description: '' });
        setShowAddSection(false);
        await fetchSections();
      } else {
        alert('Failed to create section');
      }
    } catch (error) {
      console.error('Error creating section:', error);
      alert('Error creating section');
    }
  };

  const addOperatorToSection = async (sectionId: string, operatorId: string) => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/homepage/sections/${sectionId}/items`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ operatorId })
      });

      if (response.ok) {
        await fetchSections();
        setShowAddOperator(null);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to add operator');
      }
    } catch (error) {
      console.error('Error adding operator:', error);
      alert('Error adding operator');
    }
  };

  const removeOperatorFromSection = async (sectionId: string, operatorId: string) => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/homepage/sections/${sectionId}/items`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ operatorId })
      });

      if (response.ok) {
        await fetchSections();
      } else {
        alert('Failed to remove operator');
      }
    } catch (error) {
      console.error('Error removing operator:', error);
      alert('Error removing operator');
    }
  };

  const getAvailableOperators = (sectionId: string) => {
    const section = sections.find(s => s.id === sectionId);
    const usedOperatorIds = section?.items.map(item => item.operator.id) || [];
    return operators.filter(op => !usedOperatorIds.includes(op.id) && op.isActive);
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchSections(), fetchOperators()]);
      setLoading(false);
    };
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading homepage content...</p>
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
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Homepage Content Management</h1>
            <p className="text-gray-600">Organize game operators into homepage sections</p>
          </div>
          <button
            onClick={() => setShowAddSection(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2"
          >
            <FaPlus />
            <span>Add Section</span>
          </button>
        </div>
      </div>

      {/* Add Section Modal */}
      {showAddSection && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Add New Section</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Section Name (ID)
                </label>
                <input
                  type="text"
                  value={newSection.name}
                  onChange={(e) => setNewSection({ ...newSection, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., hot-picks"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Display Title
                </label>
                <input
                  type="text"
                  value={newSection.title}
                  onChange={(e) => setNewSection({ ...newSection, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Hot Picks"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  value={newSection.description}
                  onChange={(e) => setNewSection({ ...newSection, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  placeholder="Section description..."
                />
              </div>
            </div>
            <div className="flex justify-end space-x-2 mt-6">
              <button
                onClick={() => setShowAddSection(false)}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={createSection}
                disabled={!newSection.name || !newSection.title}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
              >
                Create Section
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sections */}
      <div className="space-y-4">
        {sections.map((section) => (
          <div key={section.id} className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{section.title}</h3>
                <p className="text-sm text-gray-600">{section.name}</p>
                {section.description && (
                  <p className="text-sm text-gray-500 mt-1">{section.description}</p>
                )}
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowAddOperator(section.id)}
                  className="bg-green-600 text-white px-3 py-1 rounded-md hover:bg-green-700 flex items-center space-x-1 text-sm"
                >
                  <FaPlus className="w-3 h-3" />
                  <span>Add Operator</span>
                </button>
              </div>
            </div>

            {/* Section Items */}
            <div className="space-y-2">
              {section.items.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FaGamepad className="w-8 h-8 mx-auto mb-2" />
                  <p>No operators in this section</p>
                </div>
              ) : (
                section.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <FaGripVertical className="w-4 h-4 text-gray-400" />
                      <img
                        src={item.operator.imageUrl || item.operator.logoUrl || '/placeholder-game.png'}
                        alt={item.operator.customName || item.operator.originalName}
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                      <div>
                        <p className="font-medium text-gray-900">
                          {item.operator.customName || item.operator.originalName}
                        </p>
                        <p className="text-sm text-gray-500">Order: {item.order}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeOperatorFromSection(section.id, item.operator.id)}
                      className="text-red-600 hover:text-red-800 p-1"
                    >
                      <FaTrash className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Add Operator Modal for this section */}
            {showAddOperator === section.id && (
              <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Add Operator to {section.title}</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {getAvailableOperators(section.id).map((operator) => (
                    <div
                      key={operator.id}
                      className="flex items-center space-x-3 p-2 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                      onClick={() => addOperatorToSection(section.id, operator.id)}
                    >
                      <img
                        src={operator.imageUrl || operator.logoUrl || '/placeholder-game.png'}
                        alt={operator.customName || operator.originalName}
                        className="w-8 h-8 rounded object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {operator.customName || operator.originalName}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                {getAvailableOperators(section.id).length === 0 && (
                  <p className="text-sm text-gray-500 text-center py-4">
                    All available operators are already in this section
                  </p>
                )}
                <div className="flex justify-end mt-3">
                  <button
                    onClick={() => setShowAddOperator(null)}
                    className="px-3 py-1 text-sm text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {sections.length === 0 && (
        <div className="text-center py-12">
          <FaGamepad className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No sections created yet</h3>
          <p className="text-gray-600 mb-4">Create your first homepage section to get started</p>
          <button
            onClick={() => setShowAddSection(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Create Section
          </button>
        </div>
      )}
    </div>
  );
}
