import React, { useState, useEffect } from 'react';
import { 
  PlusIcon, 
  MagnifyingGlassIcon, 
  MapPinIcon, 
  FunnelIcon,
  ArrowsUpDownIcon,
  ListBulletIcon,
  MapIcon
} from '@heroicons/react/24/outline';
import { Wrapper } from '@googlemaps/react-wrapper';
import { useAuth } from '../contexts/AuthContext';
import AddContactModal from './AddContactModal';
import ContactDetailsModal from './ContactDetailsModal';
import EditContactModal from './EditContactModal';
import ImportExportModal from './ImportExportModal';
import AdvancedFilters from './AdvancedFilters';
import MapView from './MapView';
import { Contact } from '../types';

const GOOGLE_MAPS_API_KEY = 'AIzaSyC6X_URJpLZ6r-20jjj-7_MDaBrg5Q7S00';

const ContactsPage: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isImportExportModalOpen, setIsImportExportModalOpen] = useState(false);
  const [isFiltersModalOpen, setIsFiltersModalOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [hasActiveFilters, setHasActiveFilters] = useState(false);
  const { token } = useAuth();

  useEffect(() => {
    const fetchContacts = async () => {
      if (!token) return;
      
      setLoading(true);
      try {
        const response = await fetch('/api/contacts', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (response.ok) {
          const data = await response.json();
          setContacts(data);
          setFilteredContacts(data);
        } else {
          console.error('Failed to fetch contacts');
          setContacts([]);
          setFilteredContacts([]);
        }
      } catch (error) {
        console.error('Error fetching contacts:', error);
        setContacts([]);
        setFilteredContacts([]);
      }
      setLoading(false);
    };

    fetchContacts();
  }, [token]);

  const refreshContacts = async () => {
    if (!token) return;
    
    setLoading(true);
    try {
      const response = await fetch('/api/contacts', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setContacts(data);
        setFilteredContacts(data);
      } else {
        console.error('Failed to fetch contacts');
        setContacts([]);
        setFilteredContacts([]);
      }
    } catch (error) {
      console.error('Error fetching contacts:', error);
      setContacts([]);
      setFilteredContacts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (contact: Contact) => {
    setSelectedContact(contact);
    setIsDetailsModalOpen(true);
  };

  const handleEditContact = async (contact: Contact) => {
    try {
      // Fetch the latest contact data to ensure we have up-to-date information
      const response = await fetch(`/api/contacts/${contact.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const freshContact = await response.json();
        setSelectedContact(freshContact);
      } else {
        // Fallback to the contact from the list if fetch fails
        setSelectedContact(contact);
      }
    } catch (error) {
      // Fallback to the contact from the list if fetch fails
      setSelectedContact(contact);
    }
    
    setIsDetailsModalOpen(false);
    setIsEditModalOpen(true);
  };

  const handleContactDeleted = () => {
    refreshContacts();
    setIsDetailsModalOpen(false);
    setSelectedContact(null);
  };

  const handleContactUpdated = async () => {
    await refreshContacts();
    // The contacts will be updated after refreshContacts completes
    // The selectedContact will be updated when the user opens the modal again
  };

  const handleFiltersApplied = (filtered: Contact[]) => {
    setFilteredContacts(filtered);
    setHasActiveFilters(true);
  };

  const handleFiltersCleared = () => {
    setFilteredContacts(contacts);
    setHasActiveFilters(false);
  };

  // Apply search to filtered contacts
  const searchFilteredContacts = filteredContacts.filter(contact =>
    searchTerm === '' || 
    `${contact.firstName} ${contact.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.phone.includes(searchTerm)
  );

  if (loading) {
    return (
      <Wrapper apiKey={GOOGLE_MAPS_API_KEY} libraries={['places', 'geometry']}>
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
      </Wrapper>
    );
  }

  return (
    <Wrapper apiKey={GOOGLE_MAPS_API_KEY} libraries={['places', 'geometry']}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Contacts</h1>
          <p className="text-gray-600 mt-2">
            Manage your real estate contacts and their properties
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
            onClick={() => setIsImportExportModalOpen(true)}
            className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <ArrowsUpDownIcon className="w-4 h-4 mr-2" />
            Import/Export
          </button>
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
          >
            <PlusIcon className="w-4 h-4 mr-2" />
            Add Contact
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
            placeholder="Search contacts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
          />
        </div>
      </div>

      {/* Content Area */}
      {viewMode === 'list' ? (
        /* List View */
        searchFilteredContacts.length === 0 ? (
          <div className="text-center py-12">
            <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <PlusIcon className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No contacts yet</h3>
            <p className="text-gray-600 mb-6">
              Get started by adding your first real estate contact
            </p>
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            >
              <PlusIcon className="w-5 h-5 mr-2" />
              Add Your First Contact
            </button>
          </div>
        ) : (
          <div className="bg-white shadow-md rounded-lg overflow-hidden">
            <div className="divide-y divide-gray-200">
              {searchFilteredContacts.map((contact) => (
                <div key={contact.id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600 font-semibold text-lg">
                              {contact.firstName[0]}{contact.lastName[0]}
                            </span>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-medium text-gray-900">
                            {contact.firstName} {contact.lastName}
                          </h3>
                          <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
                            <span>{contact.email}</span>
                            <span>{contact.phone}</span>
                          </div>
                          
                          {/* First Address */}
                          {contact.addresses && contact.addresses.length > 0 && (
                            <div className="flex items-start space-x-2 text-sm text-gray-600">
                              <MapPinIcon className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                              <div>
                                <span>
                                  {contact.addresses[0].street}
                                  {contact.addresses[0].street2 && `, ${contact.addresses[0].street2}`}
                                  , {contact.addresses[0].city}, {contact.addresses[0].state} {contact.addresses[0].zipCode}
                                </span>
                                {contact.addresses[0].tags && contact.addresses[0].tags.length > 0 && (
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {contact.addresses[0].tags.map((tag, tagIndex) => (
                                      <span key={tagIndex} className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full">
                                        {tag}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                          
                          {/* Address Count */}
                          <div className="mt-2 flex items-center space-x-4">
                            <span className="text-sm text-gray-500">
                              {contact.addresses.length} address{contact.addresses.length !== 1 ? 'es' : ''} total
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <button 
                        onClick={() => handleViewDetails(contact)}
                        className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      ) : (
        /* Map View */
        <div className="bg-white rounded-lg shadow-md overflow-hidden" style={{ height: '600px' }}>
          <MapView 
            contacts={searchFilteredContacts}
            onContactSelect={handleViewDetails}
            className="w-full h-full"
          />
        </div>
      )}
      
      {/* Add Contact Modal */}
      <AddContactModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onContactAdded={refreshContacts}
      />

      {/* Contact Details Modal */}
      <ContactDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedContact(null);
        }}
        contact={selectedContact}
        onContactUpdated={handleContactUpdated}
        onContactDeleted={handleContactDeleted}
        onEditContact={handleEditContact}
      />

      {/* Edit Contact Modal */}
      <EditContactModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedContact(null);
        }}
        contact={selectedContact}
        onContactUpdated={() => {
          handleContactUpdated();
          setIsEditModalOpen(false);
        }}
      />

      {/* Import/Export Modal */}
      <ImportExportModal
        isOpen={isImportExportModalOpen}
        onClose={() => setIsImportExportModalOpen(false)}
        contacts={contacts}
        onContactsImported={refreshContacts}
      />

      {/* Advanced Filters Modal */}
      <AdvancedFilters
        isOpen={isFiltersModalOpen}
        onClose={() => setIsFiltersModalOpen(false)}
        contacts={contacts}
        onFiltersApplied={handleFiltersApplied}
        onFiltersCleared={handleFiltersCleared}
      />
      </div>
    </Wrapper>
  );
};

export default ContactsPage;
