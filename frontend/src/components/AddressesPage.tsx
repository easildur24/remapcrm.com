import React, { useState, useEffect } from 'react';
import { 
  PlusIcon, 
  MagnifyingGlassIcon, 
  MapPinIcon, 
  FunnelIcon,
  ListBulletIcon,
  MapIcon,
  HomeIcon,
  BuildingOfficeIcon,
  CurrencyDollarIcon,
  QuestionMarkCircleIcon
} from '@heroicons/react/24/outline';
import { Wrapper } from '@googlemaps/react-wrapper';
import { useAuth } from '../contexts/AuthContext';
import MapView from './MapView';
import AddAddressModal from './AddAddressModal';
import AddressDetailsModal from './AddressDetailsModal';
import { Address } from '../types';
import { getAddressTypeColor } from '../utils/addressUtils';

const GOOGLE_MAPS_API_KEY = 'AIzaSyC6X_URJpLZ6r-20jjj-7_MDaBrg5Q7S00';

// Extended Address interface for standalone addresses
interface StandaloneAddress extends Omit<Address, 'contactId'> {
  contactId?: string; // Optional for standalone addresses
  contactName?: string; // Display name if associated with contact
}

const AddressesPage: React.FC = () => {
  const [addresses, setAddresses] = useState<StandaloneAddress[]>([]);
  const [filteredAddresses, setFilteredAddresses] = useState<StandaloneAddress[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isFiltersModalOpen, setIsFiltersModalOpen] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<StandaloneAddress | null>(null);
  const [hasActiveFilters, setHasActiveFilters] = useState(false);
  const { token } = useAuth();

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

  useEffect(() => {
    const fetchAddresses = async () => {
      if (!token) return;
      
      setLoading(true);
      try {
        const response = await fetch('/api/addresses/all', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (response.ok) {
          const data = await response.json();
          setAddresses(data);
          setFilteredAddresses(data);
        } else {
          console.error('Failed to fetch addresses');
          setAddresses([]);
          setFilteredAddresses([]);
        }
      } catch (error) {
        console.error('Error fetching addresses:', error);
        setAddresses([]);
        setFilteredAddresses([]);
      }
      setLoading(false);
    };

    fetchAddresses();
  }, [token]);

  const refreshAddresses = async (showLoading = false) => {
    if (!token) return;
    
    if (showLoading) {
      setLoading(true);
    }
    try {
      const response = await fetch('/api/addresses/all', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setAddresses(data);
        setFilteredAddresses(data);
      } else {
        console.error('Failed to fetch addresses');
        setAddresses([]);
        setFilteredAddresses([]);
      }
    } catch (error) {
      console.error('Error fetching addresses:', error);
      setAddresses([]);
      setFilteredAddresses([]);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  const handleFiltersApplied = (filtered: StandaloneAddress[]) => {
    setFilteredAddresses(filtered);
    setHasActiveFilters(true);
  };

  const handleFiltersCleared = () => {
    setFilteredAddresses(addresses);
    setHasActiveFilters(false);
  };

  const handleAddressUpdated = () => {
    refreshAddresses(false); // Refresh without loading spinner
  };

  const handleAddressDeleted = () => {
    refreshAddresses(false); // Refresh without loading spinner
    setIsDetailsModalOpen(false);
    setSelectedAddress(null);
  };

  const handleEditAddress = (address: StandaloneAddress) => {
    // Handle edit address if needed
    console.log('Edit address:', address);
  };

  const handleViewDetails = (address: StandaloneAddress) => {
    setSelectedAddress(address);
    setIsDetailsModalOpen(true);
  };

  // Apply search to filtered addresses
  const searchFilteredAddresses = filteredAddresses.filter(address =>
    searchTerm === '' || 
    address.street?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    address.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    address.state?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (address.zipCode || (address as any).zip_code || '').includes(searchTerm) ||
    (getTagsArray(address.tags).some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))) ||
    (address.contactName && address.contactName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getAddressTypeIcon = (type: string) => {
    switch (type) {
      case 'home': return HomeIcon;
      case 'work': return BuildingOfficeIcon;
      case 'investment': return CurrencyDollarIcon;
      default: return QuestionMarkCircleIcon;
    }
  };

  const getAddressTypeColor = (type: string) => {
    switch (type) {
      case 'home': return 'bg-green-100 text-green-800';
      case 'work': return 'bg-blue-100 text-blue-800';
      case 'investment': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Wrapper apiKey={GOOGLE_MAPS_API_KEY} libraries={['places', 'geometry']}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Addresses</h1>
          <p className="text-gray-600 mt-2">
            Manage properties and locations in your market
            {hasActiveFilters && (
              <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                Filtered
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* View Toggle */}
          <div className="flex border border-gray-300 rounded-md overflow-hidden">
            <button
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center px-3 py-2 text-sm font-medium transition-colors ${
                viewMode === 'list'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <ListBulletIcon className="w-4 h-4 mr-2" />
              List
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center px-3 py-2 text-sm font-medium transition-colors border-l border-gray-300 ${
                viewMode === 'map'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <MapIcon className="w-4 h-4 mr-2" />
              Map
            </button>
          </div>
          
          <button 
            onClick={() => setIsFiltersModalOpen(true)}
            className={`inline-flex items-center px-3 py-2 border text-sm font-medium rounded-md transition-colors ${
              hasActiveFilters 
                ? 'border-blue-600 text-blue-600 bg-blue-50 hover:bg-blue-100'
                : 'border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <FunnelIcon className="w-4 h-4 mr-2" />
            Filters
          </button>
          
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
          >
            <PlusIcon className="w-4 h-4 mr-2" />
            Add Address
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search addresses, cities, or associated contacts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Content Area */}
      {viewMode === 'list' ? (
        /* List View */
        searchFilteredAddresses.length === 0 ? (
          <div className="text-center py-12">
            <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <MapPinIcon className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No addresses yet</h3>
            <p className="text-gray-600 mb-6">
              Start tracking properties and locations in your market
            </p>
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            >
              <PlusIcon className="w-5 h-5 mr-2" />
              Add Your First Address
            </button>
          </div>
        ) : (
          <div className="bg-white shadow-md rounded-lg overflow-hidden">
            <div className="divide-y divide-gray-200">
              {searchFilteredAddresses.map((address) => {
                const TypeIcon = getAddressTypeIcon(address.type);
                return (
                  <div key={address.id} className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0">
                            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-blue-100">
                              <TypeIcon className="w-6 h-6 text-blue-600" />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2 mb-1">
                              <h3 className="text-lg font-medium text-gray-900">
                                {address.street}
                                {address.street2 && `, ${address.street2}`}
                              </h3>
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getAddressTypeColor(address.type)}`}>
                                {address.type.charAt(0).toUpperCase() + address.type.slice(1)}
                              </span>
                            </div>
                            
                            <div className="text-sm text-gray-600 mb-2">
                              {address.city}, {address.state} {address.zipCode}
                              {address.country !== 'US' && `, ${address.country}`}
                            </div>

                            {/* Associated Contact */}
                            {address.contactName ? (
                              <div className="text-sm text-blue-600">
                                Associated with: {address.contactName}
                              </div>
                            ) : (
                              <div className="text-sm text-gray-500">
                                No associated contact
                              </div>
                            )}

                            {/* Geocoding Status */}
                            {address.latitude && address.longitude ? (
                              <div className="text-xs text-green-600 mt-1">
                                ✓ Geocoded ({address.latitude.toFixed(4)}, {address.longitude.toFixed(4)})
                              </div>
                            ) : (
                              <div className="text-xs text-amber-600 mt-1">
                                ⚠ Not geocoded
                              </div>
                            )}

                            {/* Tags */}
                            {(() => {
                              const tagsArray = getTagsArray(address.tags);
                              return tagsArray.length > 0 && (
                                <div className="mt-2">
                                  <p className="text-xs text-gray-500 mb-1">Tags:</p>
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
                      <div className="flex-shrink-0">
                        <button 
                          onClick={() => handleViewDetails(address)}
                          className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : (
        /* Map View */
        <div className="bg-white rounded-lg shadow-md overflow-hidden" style={{ height: '600px' }}>
          <MapView 
            addresses={searchFilteredAddresses}
            onAddressSelect={handleViewDetails}
            className="w-full h-full"
          />
        </div>
      )}

      {/* Add Address Modal */}
      <AddAddressModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddressAdded={() => refreshAddresses(false)}
      />

      {/* Address Details Modal */}
      <AddressDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedAddress(null);
        }}
        address={selectedAddress}
        onAddressUpdated={handleAddressUpdated}
        onAddressDeleted={handleAddressDeleted}
        onEditAddress={handleEditAddress}
      />

      {/* TODO: Add Address Filters Modal */}
      </div>
    </Wrapper>
  );
};

export default AddressesPage;
