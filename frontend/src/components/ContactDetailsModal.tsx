import React, { useState } from 'react';
import { 
  XMarkIcon, 
  PencilIcon,
  TrashIcon,
  MapPinIcon, 
  EnvelopeIcon, 
  PhoneIcon,
  CalendarIcon,
  StarIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { useAuth } from '../contexts/AuthContext';
import { Contact } from '../types';
import { getAddressTypeColor } from '../utils/addressUtils';

interface ContactDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  contact: Contact | null;
  onContactUpdated: () => void;
  onContactDeleted: () => void;
  onEditContact: (contact: Contact) => void;
}

const ContactDetailsModal: React.FC<ContactDetailsModalProps> = ({ 
  isOpen, 
  onClose, 
  contact, 
  onContactUpdated,
  onContactDeleted,
  onEditContact
}) => {
  const { token } = useAuth();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [settingPrimary, setSettingPrimary] = useState<string | null>(null);

  if (!isOpen || !contact) return null;

  // Helper function to safely get tags array
  const getTagsArray = (tags: any): string[] => {
    if (!tags) return [];
    if (Array.isArray(tags)) return tags;
    if (typeof tags === 'string') {
      try {
        // Handle PostgreSQL array string format like "{tag1,tag2}"
        if (tags.startsWith('{') && tags.endsWith('}')) {
          return tags.slice(1, -1).split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
        }
        return [tags];
      } catch (e) {
        console.warn('Failed to parse tags string:', tags, e);
        return [];
      }
    }
    return [];
  };

  const formatDate = (dateString: any) => {
    if (!dateString || dateString === 'undefined' || dateString === 'null') {
      return 'Not available';
    }
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Not available';
      }
      
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      console.warn('Failed to format date:', dateString, error);
      return 'Not available';
    }
  };


  const handleSetPrimaryAddress = async (addressId: string) => {
    if (!token) return;
    
    setSettingPrimary(addressId);
    try {
      const response = await fetch(`/api/contact-addresses/${contact.id}/primary/${addressId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        onContactUpdated();
      } else {
        console.error('Failed to set primary address');
      }
    } catch (error) {
      console.error('Error setting primary address:', error);
    } finally {
      setSettingPrimary(null);
    }
  };

  const handleDeleteContact = async () => {
    if (!token) return;
    
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/contacts/${contact.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        onContactDeleted();
        onClose();
      } else {
        console.error('Failed to delete contact');
      }
    } catch (error) {
      console.error('Error deleting contact:', error);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };


  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-bold text-2xl">
                {contact.firstName[0]}{contact.lastName[0]}
              </span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {contact.firstName} {contact.lastName}
              </h2>
              <p className="text-gray-600">Contact Details</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => onEditContact(contact)}
              className="flex items-center px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              <PencilIcon className="w-4 h-4 mr-1" />
              Edit
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center px-3 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
            >
              <TrashIcon className="w-4 h-4 mr-1" />
              Delete
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-8">
          {/* Contact Information */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center space-x-3">
                <EnvelopeIcon className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-medium text-gray-900">{contact.email}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <PhoneIcon className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Phone</p>
                  <p className="font-medium text-gray-900">{contact.phone}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <CalendarIcon className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Created</p>
                  <p className="font-medium text-gray-900">{formatDate(contact.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <CalendarIcon className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Last Updated</p>
                  <p className="font-medium text-gray-900">{formatDate(contact.updatedAt)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Tags */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Tags</h3>
            {contact.tags && contact.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {contact.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-sm text-gray-500 italic">
                No tags added yet. Use "Edit" to add tags like "Buyer", "Seller", or "Investor".
              </div>
            )}
          </div>

          {/* Addresses */}
          <div>
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Addresses ({contact.addresses.length})
              </h3>
            </div>

            <div className="space-y-4">
              {contact.addresses.map((address) => (
                <div 
                  key={address.id} 
                  className="border border-gray-200 bg-white rounded-lg p-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <MapPinIcon className="w-5 h-5 text-gray-400" />
                        <div>
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getAddressTypeColor(address.type)}`}>
                            {address.type.charAt(0).toUpperCase() + address.type.slice(1)}
                          </span>
                        </div>
                      </div>
                      
                      <div className="ml-8">
                        <p className="font-medium text-gray-900">
                          {address.street}
                          {address.street2 && `, ${address.street2}`}
                        </p>
                        <p className="text-gray-600">
                          {address.city}, {address.state} {address.zipCode}
                        </p>
                        <p className="text-gray-500 text-sm">{address.country}</p>
                        <p className="text-gray-400 text-xs mt-1">
                          Added {formatDate(address.createdAt)}
                        </p>
                        
                        {/* Tags */}
                        {(() => {
                          const tagsArray = getTagsArray(address.tags);
                          return tagsArray.length > 0 && (
                            <div className="mt-2">
                              <div className="flex flex-wrap gap-1">
                                {tagsArray.map((tag, tagIndex) => (
                                  <span key={tagIndex} className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Activity Section - Placeholder for future */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
            <div className="bg-gray-50 rounded-lg p-6 text-center">
              <p className="text-gray-500">Activity tracking coming soon...</p>
              <p className="text-sm text-gray-400 mt-1">
                Track interactions, notes, and property viewings
              </p>
            </div>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                  <TrashIcon className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Delete Contact</h3>
                  <p className="text-gray-600">This action cannot be undone.</p>
                </div>
              </div>
              
              <p className="text-gray-700 mb-6">
                Are you sure you want to delete <strong>{contact.firstName} {contact.lastName}</strong>? 
                This will permanently remove the contact and all associated addresses.
              </p>
              
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteContact}
                  disabled={isDeleting}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isDeleting ? 'Deleting...' : 'Delete Contact'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContactDetailsModal;
