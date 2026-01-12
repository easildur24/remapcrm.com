import React, { useState, useEffect } from 'react';
import { 
  PlusIcon, 
  MagnifyingGlassIcon, 
  MapPinIcon, 
  ListBulletIcon,
  MapIcon,
  HomeIcon,
  ClockIcon,
  CalendarIcon,
  UserIcon,
  ChevronDownIcon,
  ChevronUpIcon
} from '@heroicons/react/24/outline';
import { Wrapper } from '@googlemaps/react-wrapper';
import { useAuth } from '../contexts/AuthContext';
import MapView from './MapView';
import AddOpenHouseModal from './AddOpenHouseModal';
import AddContactModal from './AddContactModal';
import VisitorLogModal from './VisitorLogModal';
import VisitorLogSection from './VisitorLogSection';
import ContactDetailsModal from './ContactDetailsModal';
import VisitorLogDropdown from './VisitorLogDropdown';
import { OpenHouse, Address, OpenHouseVisitor, Contact } from '../types';
import { getAddressTypeColor } from '../utils/addressUtils';

const GOOGLE_MAPS_API_KEY = 'AIzaSyC6X_URJpLZ6r-20jjj-7_MDaBrg5Q7S00';

const OpenHousesPage: React.FC = () => {
  const [openHouses, setOpenHouses] = useState<OpenHouse[]>([]);
  const [filteredOpenHouses, setFilteredOpenHouses] = useState<OpenHouse[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isVisitorLogModalOpen, setIsVisitorLogModalOpen] = useState(false);
  const [selectedOpenHouse, setSelectedOpenHouse] = useState<OpenHouse | null>(null);
  const [isAddContactModalOpen, setIsAddContactModalOpen] = useState(false);
  const [visitorToConvert, setVisitorToConvert] = useState<any>(null);
  const [expandedOpenHouses, setExpandedOpenHouses] = useState<Set<string>>(new Set());
  const [selectedContact, setSelectedContact] = useState<any>(null);
  const [isContactDetailsOpen, setIsContactDetailsOpen] = useState(false);
  const { token } = useAuth();

  useEffect(() => {
    const fetchOpenHouses = async () => {
      if (!token) return;
      
      setLoading(true);
      try {
        const response = await fetch('/api/open-houses', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (response.ok) {
          const data = await response.json();
          setOpenHouses(data);
          setFilteredOpenHouses(data);
        } else {
          console.error('Failed to fetch open houses');
          setOpenHouses([]);
          setFilteredOpenHouses([]);
        }
      } catch (error) {
        console.error('Error fetching open houses:', error);
        setOpenHouses([]);
        setFilteredOpenHouses([]);
      } finally {
        setLoading(false);
      }
    };

    fetchOpenHouses();
  }, [token]);

  const handleAddContactFromVisitor = (visitorData: Partial<OpenHouseVisitor>) => {
    setVisitorToConvert(visitorData);
    setIsVisitorLogModalOpen(false);
    setIsAddContactModalOpen(true);
  };

  const handleContactAdded = async (contact: any) => {
    setIsAddContactModalOpen(false);
    
    // Link the visitor to the newly created contact
    if (visitorToConvert && contact) {
      try {
        await fetch(`/api/open-houses/${selectedOpenHouse?.id}/visitors/${visitorToConvert.id}/link-contact`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ contactId: contact.id }),
        });
      } catch (error) {
        console.error('Error linking visitor to contact:', error);
      }
    }
    
    setVisitorToConvert(null);
    // Optionally refresh data or show success message
  };

  const toggleOpenHouseExpansion = (openHouseId: string) => {
    setExpandedOpenHouses(prev => {
      const newSet = new Set(prev);
      if (newSet.has(openHouseId)) {
        newSet.delete(openHouseId);
      } else {
        newSet.add(openHouseId);
      }
      return newSet;
    });
  };

  const handleViewContact = (contact: Contact) => {
    setSelectedContact(contact);
    setIsContactDetailsOpen(true);
  };

  const handleCloseContactDetails = () => {
    setIsContactDetailsOpen(false);
    setSelectedContact(null);
  };


  // Filter open houses based on search term
  const searchFilteredOpenHouses = filteredOpenHouses.filter(openHouse =>
    searchTerm === '' || 
    (openHouse.address?.street.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (openHouse.address?.city.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (openHouse.address?.state.toLowerCase().includes(searchTerm.toLowerCase()))
  );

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

  const formatTime = (dateTimeString: string) => {
    return new Date(dateTimeString).toLocaleTimeString('en-US', {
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

  const refreshOpenHouses = async () => {
    if (!token) return;
    
    try {
      const response = await fetch('/api/open-houses', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setOpenHouses(data);
        setFilteredOpenHouses(data);
      }
    } catch (error) {
      console.error('Error refreshing open houses:', error);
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
          <h1 className="text-3xl font-bold text-gray-900">Open Houses</h1>
          <p className="text-gray-600 mt-2">
            Manage scheduled property showings and events
          </p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          <PlusIcon className="w-5 h-5 mr-2" />
          Add Open House
        </button>
      </div>

      {/* Search and View Toggle */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0">
        <div className="relative flex-1 max-w-md">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search open houses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        
        <div className="flex items-center space-x-2 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'list' 
                ? 'bg-white text-blue-600 shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <ListBulletIcon className="w-4 h-4 mr-2" />
            List
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'map' 
                ? 'bg-white text-blue-600 shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <MapIcon className="w-4 h-4 mr-2" />
            Map
          </button>
        </div>
      </div>

      {/* Content */}
      {viewMode === 'list' ? (
        /* List View */
        <div className="bg-white shadow-md rounded-lg overflow-hidden">
          {searchFilteredOpenHouses.length === 0 ? (
            <div className="text-center py-12">
              <HomeIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No open houses</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm ? 'No open houses match your search.' : 'Get started by scheduling your first open house.'}
              </p>
              {!searchTerm && (
                <div className="mt-6">
                  <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                  >
                    <PlusIcon className="w-5 h-5 mr-2" />
                    Add Open House
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {searchFilteredOpenHouses.map((openHouse) => {
                const status = getOpenHouseStatus(openHouse.startTime, openHouse.endTime);
                return (
                  <div key={openHouse.id} className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0">
                            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-blue-100">
                              <HomeIcon className="w-6 h-6 text-blue-600" />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2 mb-1">
                              <h3 className="text-lg font-medium text-gray-900">
                                {openHouse.address?.street}
                                {openHouse.address?.street2 && `, ${openHouse.address.street2}`}
                              </h3>
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${status.color}`}>
                                {status.text}
                              </span>
                              {openHouse.address && (
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getAddressTypeColor(openHouse.address.type)}`}>
                                  {openHouse.address.type}
                                </span>
                              )}
                            </div>
                            
                            <div className="text-sm text-gray-600 mb-2">
                              {openHouse.address?.city}, {openHouse.address?.state} {openHouse.address?.zipCode}
                            </div>

                            <div className="flex items-center space-x-4 text-sm text-gray-600">
                              <div className="flex items-center space-x-1">
                                <CalendarIcon className="w-4 h-4" />
                                <span>{formatDateTime(openHouse.startTime)}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <ClockIcon className="w-4 h-4" />
                                <span>{formatTime(openHouse.startTime)} - {formatTime(openHouse.endTime)}</span>
                              </div>
                            </div>
                          </div>
                          
                          {/* Visitor Log Dropdown */}
                          <div className="mt-3 pt-3 border-t border-gray-200 relative">
                            <VisitorLogDropdown
                              openHouseId={openHouse.id}
                              onAddContact={handleAddContactFromVisitor}
                              onViewContact={handleViewContact}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Map View */
        <div className="bg-white rounded-lg shadow-md overflow-hidden" style={{ height: '600px' }}>
          <MapView 
            addresses={searchFilteredOpenHouses.map(oh => oh.address).filter(Boolean) as Address[]}
            onAddressSelect={(address) => {
              // Handle address selection for open houses if needed
              console.log('Selected address from open house:', address);
            }}
            className="w-full h-full"
          />
        </div>
      )}

      {/* Add Open House Modal */}
      <AddOpenHouseModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onOpenHouseAdded={refreshOpenHouses}
      />

      {/* Visitor Log Modal */}
      <VisitorLogModal
        isOpen={isVisitorLogModalOpen}
        onClose={() => setIsVisitorLogModalOpen(false)}
        openHouse={selectedOpenHouse}
        onAddContact={handleAddContactFromVisitor}
      />

      {/* Add Contact Modal (for visitor conversion) */}
      <AddContactModal
        isOpen={isAddContactModalOpen}
        onClose={() => setIsAddContactModalOpen(false)}
        onContactAdded={handleContactAdded}
        prePopulateData={visitorToConvert ? {
          firstName: visitorToConvert.name?.split(' ')[0] || '',
          lastName: visitorToConvert.name?.split(' ').slice(1).join(' ') || '',
          email: visitorToConvert.email || '',
          phone: visitorToConvert.phone || ''
        } : undefined}
      />

      {/* Contact Details Modal */}
      <ContactDetailsModal
        isOpen={isContactDetailsOpen}
        onClose={handleCloseContactDetails}
        contact={selectedContact}
        onContactUpdated={() => {
          // Optionally refresh data if contact is updated
        }}
        onContactDeleted={() => {
          handleCloseContactDetails();
          // Optionally refresh data if contact is deleted
        }}
        onEditContact={() => {
          // For now, just close the modal - editing should be done from contacts page
          handleCloseContactDetails();
        }}
      />
      </div>
    </Wrapper>
  );
};

export default OpenHousesPage;
