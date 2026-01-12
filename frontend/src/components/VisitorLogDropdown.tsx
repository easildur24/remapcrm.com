import React, { useState, useEffect, useRef } from 'react';
import { UserIcon, PlusIcon, ChevronDownIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { OpenHouseVisitor, Contact } from '../types';

interface VisitorLogDropdownProps {
  openHouseId: string;
  onAddContact: (visitorData: Partial<OpenHouseVisitor>) => void;
  onViewContact?: (contact: Contact) => void;
}

const VisitorLogDropdown: React.FC<VisitorLogDropdownProps> = ({
  openHouseId,
  onAddContact,
  onViewContact
}) => {
  const { token } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [visitors, setVisitors] = useState<OpenHouseVisitor[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newVisitor, setNewVisitor] = useState({
    name: '',
    phone: '',
    email: '',
    notes: ''
  });
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowAddForm(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch visitors when dropdown opens
  useEffect(() => {
    if (isOpen && token) {
      fetchVisitors();
    }
  }, [isOpen, token, openHouseId]);

  const fetchVisitors = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/open-houses/${openHouseId}/visitors`, {
        headers: { 'Authorization': `Bearer ${token}` },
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
    if (!newVisitor.name.trim()) return;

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
        setNewVisitor({ name: '', phone: '', email: '', notes: '' });
        setShowAddForm(false);
        fetchVisitors();
      }
    } catch (error) {
      console.error('Error adding visitor:', error);
    }
  };

  const deleteVisitor = async (visitorId: string) => {
    if (!window.confirm('Remove this visitor?')) return;

    try {
      const response = await fetch(`/api/open-houses/${openHouseId}/visitors/${visitorId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        fetchVisitors();
      }
    } catch (error) {
      console.error('Error deleting visitor:', error);
    }
  };

  const fetchContactDetails = async (contactId: string) => {
    try {
      const response = await fetch(`/api/contacts/${contactId}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error('Error fetching contact details:', error);
    }
    return null;
  };

  const handleViewContact = async (visitor: OpenHouseVisitor) => {
    if (visitor.contactId && onViewContact) {
      const contact = await fetchContactDetails(visitor.contactId);
      if (contact) {
        onViewContact(contact);
      }
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Dropdown Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full px-3 py-2 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors"
      >
        <div className="flex items-center">
          <UserIcon className="w-4 h-4 mr-2" />
          <span>Visitor Log ({visitors.length})</span>
        </div>
        <ChevronDownIcon className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Content */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-80 overflow-hidden">
          {/* Header with Add Button */}
          <div className="flex items-center justify-between p-3 border-b border-gray-100 bg-gray-50">
            <span className="text-sm font-medium text-gray-700">Visitors</span>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            >
              <PlusIcon className="w-3 h-3 mr-1" />
              Add
            </button>
          </div>

          {/* Add Visitor Form */}
          {showAddForm && (
            <div className="p-3 border-b border-gray-100 bg-blue-50">
              <div className="space-y-2">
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
                    className="px-2 py-1 text-xs text-gray-600 hover:text-gray-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={addVisitor}
                    disabled={!newVisitor.name.trim()}
                    className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Visitor List */}
          <div className="max-h-60 overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center text-sm text-gray-500">Loading...</div>
            ) : visitors.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {visitors.map((visitor) => (
                  <div key={visitor.id} className="p-3 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className="font-medium text-sm text-gray-900">{visitor.name}</span>
                          {visitor.contactId && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                              Contact
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {visitor.phone && <span>{visitor.phone}</span>}
                          {visitor.phone && visitor.email && <span> • </span>}
                          {visitor.email && <span>{visitor.email}</span>}
                        </div>
                        {visitor.notes && (
                          <div className="text-xs text-gray-600 mt-1 bg-gray-100 rounded px-2 py-1">
                            {visitor.notes}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center space-x-1 ml-2">
                        {visitor.contactId ? (
                          <button
                            onClick={() => handleViewContact(visitor)}
                            className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                          >
                            View
                          </button>
                        ) : (
                          <button
                            onClick={() => onAddContact(visitor)}
                            className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                          >
                            Add Contact
                          </button>
                        )}
                        <button
                          onClick={() => deleteVisitor(visitor.id)}
                          className="p-1 text-red-600 hover:text-red-700 transition-colors"
                        >
                          <XMarkIcon className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-sm text-gray-500">
                <UserIcon className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                <p>No visitors yet</p>
                <p className="text-xs text-gray-400 mt-1">Click "Add" to log visitors</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default VisitorLogDropdown;
