import React, { useState, useEffect } from 'react';
import { 
  XMarkIcon, 
  PencilIcon, 
  TrashIcon, 
  MapPinIcon, 
  CalendarIcon,
  UserIcon,
  TagIcon,
  GlobeAltIcon,
  HomeIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { useAuth } from '../contexts/AuthContext';
import { getAddressTypeColor } from '../utils/addressUtils';
import EditAddressModal from './EditAddressModal';
import AddOpenHouseModal from './AddOpenHouseModal';
import { OpenHouse } from '../types';

interface AddressDetailsProps {
  id: string;
  contactId?: string;
  contact_id?: string; // Backend snake_case version
  street: string;
  street2?: string;
  city: string;
  state: string;
  zipCode: string;
  zip_code?: string; // Backend snake_case version
  country: string;
  type: 'House' | 'Condo' | 'Land';
  tags: string[];
  formattedAddress?: string;
  formatted_address?: string; // Backend snake_case version
  latitude?: number;
  longitude?: number;
  createdAt: string;
  created_at?: string; // Backend snake_case version
  updatedAt: string;
  updated_at?: string; // Backend snake_case version
  contactName?: string;
}

interface AddressDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  address: AddressDetailsProps | null;
  onAddressUpdated: () => void;
  onAddressDeleted: () => void;
  onEditAddress: (address: AddressDetailsProps) => void;
}

const AddressDetailsModal: React.FC<AddressDetailsModalProps> = ({ 
  isOpen, 
  onClose, 
  address, 
  onAddressUpdated,
  onAddressDeleted,
  onEditAddress
}) => {
  const { token } = useAuth();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddOpenHouseModalOpen, setIsAddOpenHouseModalOpen] = useState(false);
  const [openHouses, setOpenHouses] = useState<OpenHouse[]>([]);
  const [loadingOpenHouses, setLoadingOpenHouses] = useState(true);


  // Fetch open houses for this address
  useEffect(() => {
    if (isOpen && address && token) {
      fetchOpenHouses();
    }
  }, [isOpen, address?.id, token]);

  const fetchOpenHouses = async () => {
    if (!token || !address) return;
    
    setLoadingOpenHouses(true);
    try {
      const response = await fetch('/api/open-houses', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const allOpenHouses = await response.json();
        // Filter open houses for this specific address
        const addressOpenHouses = allOpenHouses.filter((oh: OpenHouse) => oh.addressId === address.id);
        setOpenHouses(addressOpenHouses);
      }
    } catch (error) {
      console.error('Error fetching open houses:', error);
    } finally {
      setLoadingOpenHouses(false);
    }
  };

  if (!isOpen || !address) return null;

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

  const getAddressTypeColor = (type: string) => {
    switch (type) {
      case 'home': return 'bg-green-100 text-green-800';
      case 'work': return 'bg-blue-100 text-blue-800';
      case 'investment': return 'bg-purple-100 text-purple-800';
      case 'other': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDateTime = (dateTimeString: string) => {
    return new Date(dateTimeString).toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getOpenHouseStatus = (startTime: string, endTime: string) => {
    const now = new Date();
    const start = new Date(startTime);
    const end = new Date(endTime);
    
    if (now < start) {
      return { status: 'upcoming', color: 'bg-blue-100 text-blue-800', text: 'Upcoming' };
    } else if (now >= start && now <= end) {
      return { status: 'active', color: 'bg-green-100 text-green-800', text: 'Active' };
    } else {
      return { status: 'completed', color: 'bg-gray-100 text-gray-800', text: 'Completed' };
    }
  };

  const handleDeleteAddress = async () => {
    if (!token) return;
    
    setIsDeleting(true);
    try {
      const endpoint = address.contactId 
        ? `/api/addresses/${address.id}`
        : `/api/addresses/standalone/${address.id}`;
        
      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        onAddressDeleted();
        onClose();
      } else {
        console.error('Failed to delete address');
      }
    } catch (error) {
      console.error('Error deleting address:', error);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const openInMaps = () => {
    const query = encodeURIComponent(`${address.street}${address.street2 ? `, ${address.street2}` : ''}, ${address.city}, ${address.state} ${address.zipCode}`);
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-full flex items-center justify-center bg-blue-100">
              <MapPinIcon className="w-8 h-8 text-blue-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {address.street}
                {address.street2 && `, ${address.street2}`}
              </h2>
              <p className="text-gray-600">{address.city}, {address.state} {address.zipCode}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="flex items-center px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              <PencilIcon className="w-4 h-4 mr-1" />
              Edit
            </button>
            {!address.contactId && ( // Only allow deletion of standalone addresses
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center px-3 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
              >
                <TrashIcon className="w-4 h-4 mr-1" />
                Delete
              </button>
            )}
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-8">
          {/* Address Information */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Address Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <MapPinIcon className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Full Address</p>
                    <p className="font-medium text-gray-900">
                      {address.formattedAddress || `${address.street}${address.street2 ? `, ${address.street2}` : ''}, ${address.city}, ${address.state} ${address.zipCode}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <TagIcon className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Address Type</p>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getAddressTypeColor(address.type)}`}>
                      {address.type.charAt(0).toUpperCase() + address.type.slice(1)}
                    </span>
                  </div>
                </div>

                {(() => {
                  const tagsArray = getTagsArray(address.tags);
                  return tagsArray.length > 0 && (
                    <div className="flex items-center space-x-3">
                      <div className="w-5 h-5 flex items-center justify-center">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Tags</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {tagsArray.map((tag, tagIndex) => (
                            <span key={tagIndex} className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="flex items-center space-x-3">
                  <GlobeAltIcon className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Country</p>
                    <p className="font-medium text-gray-900">{address.country}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {address.contactName && (
                  <div className="flex items-center space-x-3">
                    <UserIcon className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-sm text-gray-500">Associated Contact</p>
                      <p className="font-medium text-gray-900">{address.contactName}</p>
                    </div>
                  </div>
                )}

                {address.latitude && address.longitude && (
                  <div className="flex items-center space-x-3">
                    <MapPinIcon className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-sm text-gray-500">Coordinates</p>
                      <p className="font-medium text-gray-900">
                        {address.latitude.toFixed(6)}, {address.longitude.toFixed(6)}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center space-x-3">
                  <CalendarIcon className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Created</p>
                    <p className="font-medium text-gray-900">{formatDate(address.createdAt || (address as any).created_at)}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <CalendarIcon className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Last Updated</p>
                    <p className="font-medium text-gray-900">{formatDate(address.updatedAt || (address as any).updated_at)}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Open Houses Section */}
          <div className="border-t pt-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <HomeIcon className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-semibold text-gray-900">Open Houses</h3>
              </div>
              <button
                onClick={() => setIsAddOpenHouseModalOpen(true)}
                className="flex items-center px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Add Open House
              </button>
            </div>
            
            {loadingOpenHouses ? (
              <div className="text-center py-4">
                <div className="text-sm text-gray-500">Loading open houses...</div>
              </div>
            ) : openHouses.length > 0 ? (
              <div className="max-h-48 overflow-y-auto space-y-3">
                {openHouses.map((openHouse) => {
                  const status = getOpenHouseStatus(openHouse.startTime, openHouse.endTime);
                  return (
                    <div key={openHouse.id} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className={`px-3 py-1 text-xs font-medium rounded-full ${status.color}`}>
                          {status.text}
                        </span>
                        <span className="text-xs text-gray-500">
                          {formatDateTime(openHouse.startTime)}
                        </span>
                      </div>
                      <div className="text-sm text-gray-700">
                        <div className="font-medium">
                          {formatDateTime(openHouse.startTime)}
                        </div>
                        <div className="text-gray-600">
                          {new Date(openHouse.startTime).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true
                          })} - {new Date(openHouse.endTime).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                <HomeIcon className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                <p className="text-sm text-gray-500">No open houses scheduled</p>
                <p className="text-xs text-gray-400 mt-1">Click "Add Open House" to schedule a showing</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="border-t pt-6">
            <div className="flex justify-between items-center">
              <button
                onClick={openInMaps}
                className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors"
              >
                <GlobeAltIcon className="w-4 h-4 mr-2" />
                Open in Google Maps
              </button>
              
              <div className="text-sm text-gray-500">
                {(address.contactId || address.contact_id) ? 'Contact-associated address' : 'Standalone address'}
              </div>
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
                  <h3 className="text-lg font-semibold text-gray-900">Delete Address</h3>
                  <p className="text-gray-600">This action cannot be undone.</p>
                </div>
              </div>
              
              <p className="text-gray-700 mb-6">
                Are you sure you want to delete <strong>{address.street}</strong>? 
                {address.contactName && (
                  <span> This will remove the address from <strong>{address.contactName}</strong>'s profile.</span>
                )}
              </p>
              
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAddress}
                  disabled={isDeleting}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isDeleting ? 'Deleting...' : 'Delete Address'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Address Modal */}
        <EditAddressModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          address={address}
          onAddressUpdated={() => {
            setIsEditModalOpen(false);
            onAddressUpdated();
          }}
        />

        {/* Add Open House Modal */}
        <AddOpenHouseModal
          isOpen={isAddOpenHouseModalOpen}
          onClose={() => setIsAddOpenHouseModalOpen(false)}
          onOpenHouseAdded={() => {
            setIsAddOpenHouseModalOpen(false);
            fetchOpenHouses(); // Refresh open houses list
          }}
          preSelectedAddressId={address.id}
        />
      </div>
    </div>
  );
};

export default AddressDetailsModal;
