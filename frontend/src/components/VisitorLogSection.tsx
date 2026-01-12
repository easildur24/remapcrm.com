import React, { useState, useEffect } from 'react';
import { PlusIcon, UserIcon, TrashIcon, LockClosedIcon, ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { OpenHouseVisitor, Contact } from '../types';

interface VisitorLogSectionProps {
  openHouseId: string;
  onAddContact: (visitorData: Partial<OpenHouseVisitor>) => void;
  onContactCreated?: (contactId: string, visitorId: string) => void;
  onViewContact?: (contact: Contact) => void;
}

const VisitorLogSection: React.FC<VisitorLogSectionProps> = ({ 
  openHouseId, 
  onAddContact,
  onContactCreated,
  onViewContact
}) => {
  const { token } = useAuth();
  const [visitors, setVisitors] = useState<OpenHouseVisitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [newVisitor, setNewVisitor] = useState({
    name: '',
    phone: '',
    email: '',
    notes: ''
  });

  // Fetch visitors for this open house
  useEffect(() => {
    fetchVisitors();
  }, [openHouseId, token]);

  const fetchVisitors = async () => {
    if (!token) return;
    
    try {
      const response = await fetch(`/api/open-houses/${openHouseId}/visitors`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setVisitors(data);
      }
    } catch (error) {
      console.error('Error fetching visitors:', error);
    } finally {
      setLoading(false);
    }
  };

  const addVisitor = async () => {
    if (!token || !newVisitor.name.trim()) return;
    
    try {
      const response = await fetch(`/api/open-houses/${openHouseId}/visitors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(newVisitor),
      });
      
      if (response.ok) {
        const createdVisitor = await response.json();
        setVisitors(prev => [createdVisitor, ...prev]);
        setNewVisitor({ name: '', phone: '', email: '', notes: '' });
      }
    } catch (error) {
      console.error('Error adding visitor:', error);
    }
  };

  const deleteVisitor = async (visitorId: string) => {
    if (!token) return;
    
    try {
      const response = await fetch(`/api/open-houses/${openHouseId}/visitors/${visitorId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        setVisitors(prev => prev.filter(v => v.id !== visitorId));
      }
    } catch (error) {
      console.error('Error deleting visitor:', error);
    }
  };

  const updateVisitor = async (visitorId: string, updatedData: Partial<OpenHouseVisitor>) => {
    if (!token) return;
    
    try {
      const response = await fetch(`/api/open-houses/${openHouseId}/visitors/${visitorId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updatedData),
      });
      
      if (response.ok) {
        const updated = await response.json();
        setVisitors(prev => prev.map(v => v.id === visitorId ? updated : v));
      }
    } catch (error) {
      console.error('Error updating visitor:', error);
    }
  };

  const linkVisitorToContact = async (visitorId: string, contactId: string) => {
    if (!token) return;
    
    try {
      const response = await fetch(`/api/open-houses/${openHouseId}/visitors/${visitorId}/link-contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ contactId }),
      });
      
      if (response.ok) {
        const updated = await response.json();
        setVisitors(prev => prev.map(v => v.id === visitorId ? updated : v));
      }
    } catch (error) {
      console.error('Error linking visitor to contact:', error);
    }
  };

  const fetchContactDetails = async (contactId: string) => {
    if (!token) return null;
    
    try {
      const response = await fetch(`/api/contacts/${contactId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error('Error fetching contact details:', error);
    }
    return null;
  };

  const [showAddForm, setShowAddForm] = useState(false);

  return (
    <div className="space-y-3">
      {/* Compact Header with Add Button */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-700">
          Visitors ({visitors.length})
        </h4>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          <PlusIcon className="w-3 h-3 mr-1" />
          Add Visitor
        </button>
      </div>

      {/* Collapsible Add Form */}
      {showAddForm && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={newVisitor.name}
              onChange={(e) => setNewVisitor(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Name *"
              className="px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <input
              type="tel"
              value={newVisitor.phone}
              onChange={(e) => setNewVisitor(prev => ({ ...prev, phone: e.target.value }))}
              placeholder="Phone"
              className="px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <input
            type="email"
            value={newVisitor.email}
            onChange={(e) => setNewVisitor(prev => ({ ...prev, email: e.target.value }))}
            placeholder="Email"
            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <textarea
            value={newVisitor.notes}
            onChange={(e) => setNewVisitor(prev => ({ ...prev, notes: e.target.value }))}
            placeholder="Notes..."
            rows={2}
            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <div className="flex justify-end space-x-2">
            <button
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1 text-xs text-gray-600 hover:text-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                addVisitor();
                setShowAddForm(false);
              }}
              disabled={!newVisitor.name.trim()}
              className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Add
            </button>
          </div>
        </div>
      )}

      {/* Compact Visitor List */}
      {loading ? (
        <div className="text-center py-2 text-gray-500 text-sm">Loading...</div>
      ) : visitors.length > 0 ? (
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {visitors.map((visitor) => (
            <CompactVisitorCard
              key={visitor.id}
              visitor={visitor}
              onUpdate={(updatedData) => updateVisitor(visitor.id, updatedData)}
              onDelete={() => deleteVisitor(visitor.id)}
              onAddContact={() => onAddContact(visitor)}
              onViewContact={onViewContact}
              onFetchContact={fetchContactDetails}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-4 text-gray-500 text-sm">
          <UserIcon className="mx-auto h-6 w-6 text-gray-400 mb-1" />
          <p>No visitors yet</p>
        </div>
      )}
    </div>
  );
};

// Compact Visitor Card Component
interface CompactVisitorCardProps {
  visitor: OpenHouseVisitor;
  onUpdate: (data: Partial<OpenHouseVisitor>) => void;
  onDelete: () => void;
  onAddContact: () => void;
  onViewContact?: (contact: Contact) => void;
  onFetchContact?: (contactId: string) => Promise<Contact | null>;
}

const CompactVisitorCard: React.FC<CompactVisitorCardProps> = ({ 
  visitor, 
  onUpdate, 
  onDelete, 
  onAddContact,
  onViewContact,
  onFetchContact
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: visitor.name,
    phone: visitor.phone,
    email: visitor.email,
    notes: visitor.notes
  });

  const isLinkedToContact = !!visitor.contactId;

  const handleViewContact = async () => {
    if (visitor.contactId && onFetchContact && onViewContact) {
      const contact = await onFetchContact(visitor.contactId);
      if (contact) {
        onViewContact(contact);
      }
    }
  };

  const saveChanges = () => {
    onUpdate(editData);
    setIsEditing(false);
  };

  const cancelEdit = () => {
    setEditData({
      name: visitor.name,
      phone: visitor.phone,
      email: visitor.email,
      notes: visitor.notes
    });
    setIsEditing(false);
  };

  return (
    <div className="bg-white border border-gray-200 rounded p-3">
      {/* Compact Header - Always Visible */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 flex-1 min-w-0">
          <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
            <UserIcon className="w-3 h-3 text-blue-600" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2">
              <span className="font-medium text-sm text-gray-900 truncate">{visitor.name}</span>
              {isLinkedToContact && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800 flex-shrink-0">
                  Contact
                </span>
              )}
            </div>
            <div className="text-xs text-gray-500 truncate">
              {visitor.phone || visitor.email || 'No contact info'}
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-1 flex-shrink-0">
          {visitor.contactId ? (
            <button
              onClick={handleViewContact}
              className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            >
              View
            </button>
          ) : (
            <button
              onClick={onAddContact}
              className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
            >
              Add Contact
            </button>
          )}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
          >
            {isExpanded ? (
              <ChevronUpIcon className="w-4 h-4" />
            ) : (
              <ChevronDownIcon className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Details */}
      {isExpanded && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          {isEditing ? (
            // Edit Mode
            <div className="space-y-2">
              {isLinkedToContact && (
                <div className="text-xs text-amber-600 bg-amber-50 p-2 rounded">
                  <LockClosedIcon className="w-3 h-3 inline mr-1" />
                  Contact info managed by linked contact. Only notes editable.
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={editData.name}
                  onChange={(e) => setEditData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Name"
                  disabled={isLinkedToContact}
                  className={`px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                    isLinkedToContact ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''
                  }`}
                />
                <input
                  type="tel"
                  value={editData.phone}
                  onChange={(e) => setEditData(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="Phone"
                  disabled={isLinkedToContact}
                  className={`px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                    isLinkedToContact ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''
                  }`}
                />
              </div>
              <input
                type="email"
                value={editData.email}
                onChange={(e) => setEditData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="Email"
                disabled={isLinkedToContact}
                className={`w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                  isLinkedToContact ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''
                }`}
              />
              <textarea
                value={editData.notes}
                onChange={(e) => setEditData(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Notes"
                rows={2}
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <div className="flex justify-end space-x-2">
                <button
                  onClick={cancelEdit}
                  className="px-2 py-1 text-xs text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={saveChanges}
                  className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            // View Mode
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Phone:</span>
                  <div className="text-gray-900">{visitor.phone || 'Not provided'}</div>
                </div>
                <div>
                  <span className="text-gray-500">Email:</span>
                  <div className="text-gray-900">{visitor.email || 'Not provided'}</div>
                </div>
              </div>
              {visitor.notes && (
                <div>
                  <span className="text-gray-500 text-sm">Notes:</span>
                  <div className="text-sm text-gray-700 bg-gray-50 rounded p-2 mt-1">
                    {visitor.notes}
                  </div>
                </div>
              )}
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-2 py-1 text-xs text-blue-600 hover:text-blue-700 transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={onDelete}
                  className="px-2 py-1 text-xs text-red-600 hover:text-red-700 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default VisitorLogSection;
