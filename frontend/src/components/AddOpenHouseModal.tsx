import React, { useState, useEffect } from 'react';
import { XMarkIcon, MapPinIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { Address, OpenHouseFormData } from '../types';
import { getAddressTypeColor } from '../utils/addressUtils';

interface AddOpenHouseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenHouseAdded: () => void;
  preSelectedAddressId?: string; // Optional pre-selected address
}

const AddOpenHouseModal: React.FC<AddOpenHouseModalProps> = ({ isOpen, onClose, onOpenHouseAdded, preSelectedAddressId }) => {
  const { token } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [addresses, setAddresses] = useState<Address[]>([]);
  
  const [formData, setFormData] = useState<OpenHouseFormData>({
    addressId: preSelectedAddressId || '',
    startTime: '',
    endTime: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Fetch addresses when modal opens
  useEffect(() => {
    if (isOpen && token) {
      fetchAddresses();
    }
  }, [isOpen, token]);

  // Update form data when preSelectedAddressId changes
  useEffect(() => {
    if (preSelectedAddressId) {
      setFormData(prev => ({ ...prev, addressId: preSelectedAddressId }));
    }
  }, [preSelectedAddressId]);

  const fetchAddresses = async () => {
    try {
      const response = await fetch('/api/addresses/all', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setAddresses(data);
      }
    } catch (error) {
      console.error('Error fetching addresses:', error);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.addressId) {
      newErrors.addressId = 'Please select an address';
    }
    if (!formData.startTime) {
      newErrors.startTime = 'Start time is required';
    }
    if (!formData.endTime) {
      newErrors.endTime = 'End time is required';
    }
    if (formData.startTime && formData.endTime) {
      const start = new Date(formData.startTime);
      const end = new Date(formData.endTime);
      if (start >= end) {
        newErrors.endTime = 'End time must be after start time';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof OpenHouseFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Convert datetime-local format to ISO string for backend
      const requestData = {
        addressId: formData.addressId,
        startTime: new Date(formData.startTime).toISOString(),
        endTime: new Date(formData.endTime).toISOString()
      };

      console.log('Sending open house data:', requestData);

      const response = await fetch('/api/open-houses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(requestData),
      });

      if (response.ok) {
        onOpenHouseAdded();
        onClose();
        // Reset form
        setFormData({
          addressId: '',
          startTime: '',
          endTime: ''
        });
      } else {
        const errorData = await response.json();
        console.error('Backend error response:', errorData);
        setError(errorData.error || 'Failed to create open house');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getSelectedAddress = () => {
    return addresses.find(addr => addr.id === formData.addressId);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-bold text-gray-900">Add Open House</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Address Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Address *
            </label>
            <select
              value={formData.addressId}
              onChange={(e) => handleInputChange('addressId', e.target.value)}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.addressId ? 'border-red-500' : 'border-gray-300'
              }`}
            >
              <option value="">Choose an address...</option>
              {addresses.map(address => (
                <option key={address.id} value={address.id}>
                  {address.street}{address.street2 ? `, ${address.street2}` : ''} - {address.city}, {address.state}
                </option>
              ))}
            </select>
            {errors.addressId && (
              <p className="text-red-500 text-sm mt-1">{errors.addressId}</p>
            )}
          </div>

          {/* Selected Address Preview */}
          {formData.addressId && getSelectedAddress() && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-blue-900 mb-2">Selected Address</h4>
              <div className="flex items-center space-x-2">
                <MapPinIcon className="w-4 h-4 text-blue-600" />
                <div className="text-sm text-blue-800">
                  <div className="font-medium">
                    {getSelectedAddress()!.street}
                    {getSelectedAddress()!.street2 && `, ${getSelectedAddress()!.street2}`}
                  </div>
                  <div>
                    {getSelectedAddress()!.city}, {getSelectedAddress()!.state} {getSelectedAddress()!.zipCode}
                  </div>
                </div>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getAddressTypeColor(getSelectedAddress()!.type)}`}>
                  {getSelectedAddress()!.type}
                </span>
              </div>
            </div>
          )}

          {/* Date and Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date & Time *
              </label>
              <input
                type="datetime-local"
                value={formData.startTime}
                onChange={(e) => handleInputChange('startTime', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.startTime ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.startTime && (
                <p className="text-red-500 text-sm mt-1">{errors.startTime}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Date & Time *
              </label>
              <input
                type="datetime-local"
                value={formData.endTime}
                onChange={(e) => handleInputChange('endTime', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.endTime ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.endTime && (
                <p className="text-red-500 text-sm mt-1">{errors.endTime}</p>
              )}
            </div>
          </div>

          {error && (
            <div className="text-red-600 text-sm bg-red-50 p-3 rounded-md">
              {error}
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end space-x-4 pt-6 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? 'Adding...' : 'Add Open House'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddOpenHouseModal;
