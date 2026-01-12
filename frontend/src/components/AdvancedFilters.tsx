import React, { useState } from 'react';
import { 
  FunnelIcon, 
  XMarkIcon,
  MapPinIcon,
  CalendarIcon,
  TagIcon
} from '@heroicons/react/24/outline';
import { Contact } from '../types';

interface FilterCriteria {
  addressType: string;
  state: string;
  city: string;
  zipCode: string;
  dateRange: 'all' | 'last7days' | 'last30days' | 'last90days' | 'custom';
  customStartDate: string;
  customEndDate: string;
  hasMultipleAddresses: 'all' | 'yes' | 'no';
}

interface AdvancedFiltersProps {
  isOpen: boolean;
  onClose: () => void;
  contacts: Contact[];
  onFiltersApplied: (filteredContacts: Contact[]) => void;
  onFiltersCleared: () => void;
}

const AdvancedFilters: React.FC<AdvancedFiltersProps> = ({ 
  isOpen, 
  onClose, 
  contacts, 
  onFiltersApplied,
  onFiltersCleared
}) => {
  const [filters, setFilters] = useState<FilterCriteria>({
    addressType: 'all',
    state: '',
    city: '',
    zipCode: '',
    dateRange: 'all',
    customStartDate: '',
    customEndDate: '',
    hasMultipleAddresses: 'all'
  });

  const [activeFiltersCount, setActiveFiltersCount] = useState(0);

  if (!isOpen) return null;

  // Get unique values for dropdowns
  const uniqueStates = Array.from(new Set(
    contacts.flatMap(c => c.addresses.map(a => a.state)).filter(Boolean)
  )).sort();

  const uniqueCities = Array.from(new Set(
    contacts.flatMap(c => c.addresses.map(a => a.city)).filter(Boolean)
  )).sort();

  const addressTypes = [
    { value: 'all', label: 'All Types' },
    { value: 'House', label: 'House' },
    { value: 'Condo', label: 'Condo' },
    { value: 'Land', label: 'Land' },
    // Legacy types for backward compatibility
    { value: 'home', label: 'Home (Legacy)' },
    { value: 'work', label: 'Work (Legacy)' },
    { value: 'investment', label: 'Investment (Legacy)' },
    { value: 'other', label: 'Other (Legacy)' }
  ];

  const updateFilter = (key: keyof FilterCriteria, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const getDateRange = (range: string, customStart?: string, customEnd?: string) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    switch (range) {
      case 'last7days':
        return {
          start: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000),
          end: now
        };
      case 'last30days':
        return {
          start: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000),
          end: now
        };
      case 'last90days':
        return {
          start: new Date(today.getTime() - 90 * 24 * 60 * 60 * 1000),
          end: now
        };
      case 'custom':
        return {
          start: customStart ? new Date(customStart) : null,
          end: customEnd ? new Date(customEnd) : null
        };
      default:
        return { start: null, end: null };
    }
  };

  const applyFilters = () => {
    let filtered = [...contacts];
    let filtersApplied = 0;

    // Address type filter
    if (filters.addressType !== 'all') {
      filtered = filtered.filter(contact => 
        contact.addresses.some(addr => addr.type === filters.addressType)
      );
      filtersApplied++;
    }

    // State filter
    if (filters.state) {
      filtered = filtered.filter(contact => 
        contact.addresses.some(addr => 
          addr.state.toLowerCase().includes(filters.state.toLowerCase())
        )
      );
      filtersApplied++;
    }

    // City filter
    if (filters.city) {
      filtered = filtered.filter(contact => 
        contact.addresses.some(addr => 
          addr.city.toLowerCase().includes(filters.city.toLowerCase())
        )
      );
      filtersApplied++;
    }

    // ZIP code filter
    if (filters.zipCode) {
      filtered = filtered.filter(contact => 
        contact.addresses.some(addr => 
          addr.zipCode.includes(filters.zipCode)
        )
      );
      filtersApplied++;
    }

    // Date range filter
    if (filters.dateRange !== 'all') {
      const { start, end } = getDateRange(
        filters.dateRange, 
        filters.customStartDate, 
        filters.customEndDate
      );
      
      if (start || end) {
        filtered = filtered.filter(contact => {
          const contactDate = new Date(contact.createdAt);
          if (start && contactDate < start) return false;
          if (end && contactDate > end) return false;
          return true;
        });
        filtersApplied++;
      }
    }

    // Multiple addresses filter
    if (filters.hasMultipleAddresses !== 'all') {
      const hasMultiple = filters.hasMultipleAddresses === 'yes';
      filtered = filtered.filter(contact => 
        hasMultiple ? contact.addresses.length > 1 : contact.addresses.length === 1
      );
      filtersApplied++;
    }


    setActiveFiltersCount(filtersApplied);
    onFiltersApplied(filtered);
  };

  const clearFilters = () => {
    setFilters({
      addressType: 'all',
      state: '',
      city: '',
      zipCode: '',
      dateRange: 'all',
      customStartDate: '',
      customEndDate: '',
      hasMultipleAddresses: 'all'
    });
    setActiveFiltersCount(0);
    onFiltersCleared();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center space-x-3">
            <FunnelIcon className="w-6 h-6 text-blue-600" />
            <h2 className="text-2xl font-bold text-gray-900">Advanced Filters</h2>
            {activeFiltersCount > 0 && (
              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                {activeFiltersCount} active
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Location Filters */}
          <div>
            <div className="flex items-center mb-4">
              <MapPinIcon className="w-5 h-5 text-gray-400 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Location</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Address Type
                </label>
                <select
                  value={filters.addressType}
                  onChange={(e) => updateFilter('addressType', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {addressTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  State
                </label>
                <select
                  value={filters.state}
                  onChange={(e) => updateFilter('state', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All States</option>
                  {uniqueStates.map(state => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  City
                </label>
                <select
                  value={filters.city}
                  onChange={(e) => updateFilter('city', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Cities</option>
                  {uniqueCities.map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ZIP Code
                </label>
                <input
                  type="text"
                  value={filters.zipCode}
                  onChange={(e) => updateFilter('zipCode', e.target.value)}
                  placeholder="Enter ZIP code"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Date Filters */}
          <div>
            <div className="flex items-center mb-4">
              <CalendarIcon className="w-5 h-5 text-gray-400 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Date Added</h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date Range
                </label>
                <select
                  value={filters.dateRange}
                  onChange={(e) => updateFilter('dateRange', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Time</option>
                  <option value="last7days">Last 7 Days</option>
                  <option value="last30days">Last 30 Days</option>
                  <option value="last90days">Last 90 Days</option>
                  <option value="custom">Custom Range</option>
                </select>
              </div>

              {filters.dateRange === 'custom' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={filters.customStartDate}
                      onChange={(e) => updateFilter('customStartDate', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={filters.customEndDate}
                      onChange={(e) => updateFilter('customEndDate', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Address Properties */}
          <div>
            <div className="flex items-center mb-4">
              <TagIcon className="w-5 h-5 text-gray-400 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Address Properties</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Multiple Addresses
                </label>
                <select
                  value={filters.hasMultipleAddresses}
                  onChange={(e) => updateFilter('hasMultipleAddresses', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Contacts</option>
                  <option value="yes">Has Multiple Addresses</option>
                  <option value="no">Single Address Only</option>
                </select>
              </div>

            </div>
          </div>

          {/* Filter Summary */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-2">Filter Summary</h4>
            <p className="text-sm text-gray-600">
              {activeFiltersCount === 0 
                ? 'No filters applied. Showing all contacts.'
                : `${activeFiltersCount} filter${activeFiltersCount > 1 ? 's' : ''} applied.`
              }
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-between items-center p-6 border-t bg-gray-50">
          <button
            onClick={clearFilters}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            Clear All Filters
          </button>
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                applyFilters();
                onClose();
              }}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedFilters;
