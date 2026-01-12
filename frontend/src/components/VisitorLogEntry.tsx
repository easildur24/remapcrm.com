import React, { useState } from 'react';
import { TrashIcon, UserPlusIcon } from '@heroicons/react/24/outline';
import { OpenHouseVisitor } from '../types';
import { useAuth } from '../contexts/AuthContext';

interface VisitorLogEntryProps {
  visitor?: OpenHouseVisitor; // Undefined for new entries
  openHouseId: string;
  onVisitorSaved: (visitor: OpenHouseVisitor) => void;
  onVisitorDeleted: (visitorId: string) => void;
  onAddContact: (visitorData: { name: string; phone: string; email: string; notes: string }) => void;
}

const VisitorLogEntry: React.FC<VisitorLogEntryProps> = ({
  visitor,
  openHouseId,
  onVisitorSaved,
  onVisitorDeleted,
  onAddContact
}) => {
  const { token } = useAuth();
  const [formData, setFormData] = useState({
    name: visitor?.name || '',
    phone: visitor?.phone || '',
    email: visitor?.email || '',
    notes: visitor?.notes || ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(!visitor); // New entries start with changes

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) return; // Name is required
    
    setIsSaving(true);
    try {
      const url = visitor 
        ? `/api/open-houses/${openHouseId}/visitors/${visitor.id}`
        : `/api/open-houses/${openHouseId}/visitors`;
      
      const method = visitor ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const savedVisitor = await response.json();
        onVisitorSaved(savedVisitor);
        setHasChanges(false);
      } else {
        console.error('Failed to save visitor');
      }
    } catch (error) {
      console.error('Error saving visitor:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!visitor) return;
    
    try {
      const response = await fetch(`/api/open-houses/${openHouseId}/visitors/${visitor.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        onVisitorDeleted(visitor.id);
      } else {
        console.error('Failed to delete visitor');
      }
    } catch (error) {
      console.error('Error deleting visitor:', error);
    }
  };

  const handleAddContact = () => {
    onAddContact({
      name: formData.name,
      phone: formData.phone,
      email: formData.email,
      notes: formData.notes
    });
  };

  // Auto-save when user stops typing (debounced)
  React.useEffect(() => {
    if (!hasChanges || !formData.name.trim()) return;
    
    const timeoutId = setTimeout(() => {
      handleSave();
    }, 1000); // Auto-save after 1 second of no changes

    return () => clearTimeout(timeoutId);
  }, [formData, hasChanges]);

  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-white">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Name *
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => handleInputChange('name', e.target.value)}
            placeholder="Visitor's name"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Phone
          </label>
          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => handleInputChange('phone', e.target.value)}
            placeholder="Phone number"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            placeholder="Email address"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Notes
          </label>
          <textarea
            value={formData.notes}
            onChange={(e) => handleInputChange('notes', e.target.value)}
            placeholder="Notes about this visitor..."
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {isSaving && (
            <span className="text-xs text-gray-500">Saving...</span>
          )}
          {!hasChanges && visitor && (
            <span className="text-xs text-green-600">✓ Saved</span>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={handleAddContact}
            disabled={!formData.name.trim()}
            className="flex items-center px-3 py-1 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <UserPlusIcon className="w-4 h-4 mr-1" />
            Add Contact
          </button>
          
          {visitor && (
            <button
              onClick={handleDelete}
              className="flex items-center px-2 py-1 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
              title="Delete visitor entry"
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default VisitorLogEntry;
