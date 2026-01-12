import React, { useState, useEffect } from 'react';
import { XMarkIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { Contact, Address, ContactFormData } from '../types';
import AddressAutocomplete from './AddressAutocomplete';
import TagInput from './TagInput';

interface EditContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  contact: Contact | null;
  onContactUpdated: () => void;
}

const EditContactModal: React.FC<EditContactModalProps> = ({ 
  isOpen, 
  onClose, 
  contact, 
  onContactUpdated 
}) => {
  const { token } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState<ContactFormData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    tags: [],
    addresses: []
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Initialize form data when contact changes
  useEffect(() => {
    if (contact) {
      setFormData({
        firstName: contact.firstName,
        lastName: contact.lastName,
        email: contact.email,
        phone: contact.phone,
        tags: contact.tags || [],
        addresses: contact.addresses.map(addr => ({
          id: addr.id,
          contactId: addr.contactId,
          street: addr.street,
          street2: addr.street2 || '',
          city: addr.city,
          state: addr.state,
          zipCode: addr.zipCode,
          country: addr.country,
          type: addr.type,
          tags: addr.tags || [],
          formattedAddress: addr.formattedAddress || `${addr.street}${addr.street2 ? `, ${addr.street2}` : ''}, ${addr.city}, ${addr.state} ${addr.zipCode}`,
          latitude: addr.latitude,
          longitude: addr.longitude,
          createdAt: addr.createdAt,
          updatedAt: addr.updatedAt
        }))
      });
    }
  }, [contact]);

  if (!isOpen || !contact) return null;

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Validate contact info
    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
    
    // Require at least email OR phone
    const hasEmail = formData.email.trim();
    const hasPhone = formData.phone.trim();
    
    if (!hasEmail && !hasPhone) {
      newErrors.email = 'Either email or phone number is required';
      newErrors.phone = 'Either email or phone number is required';
    } else {
      // If email is provided, validate it
      if (hasEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address';
      }
    }

    // Validate addresses
    formData.addresses.forEach((address, index) => {
      if (!address.street.trim()) {
        newErrors[`address_${index}_street`] = 'Street address is required';
      }
      if (!address.city.trim()) {
        newErrors[`address_${index}_city`] = 'City is required';
      }
      if (!address.state.trim()) {
        newErrors[`address_${index}_state`] = 'State is required';
      }
      if (!address.zipCode.trim()) {
        newErrors[`address_${index}_zipCode`] = 'ZIP code is required';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof ContactFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleAddressChange = (index: number, field: keyof Address, value: string | boolean | string[]) => {
    setFormData(prev => ({
      ...prev,
      addresses: prev.addresses.map((addr, i) => 
        i === index ? { ...addr, [field]: value } : addr
      )
    }));
    // Clear error when user starts typing
    const errorKey = `address_${index}_${field}`;
    if (errors[errorKey]) {
      setErrors(prev => ({ ...prev, [errorKey]: '' }));
    }
  };


  const handleAddressAutocomplete = (index: number, addressData: any) => {
    console.log('EditContactModal - handleAddressAutocomplete called:', { index, addressData });
    
    setFormData(prev => {
      const updatedFormData = {
        ...prev,
        addresses: prev.addresses.map((addr, i) => 
          i === index ? {
            ...addr,
            street: addressData.street,
            street2: addressData.street2,
            city: addressData.city,
            state: addressData.state,
            zipCode: addressData.zipCode,
            country: addressData.country,
            formattedAddress: addressData.formattedAddress,
            latitude: addressData.coordinates?.lat,
            longitude: addressData.coordinates?.lng
          } : addr
        )
      };
      
      console.log('EditContactModal - Updated form data:', updatedFormData);
      return updatedFormData;
    });
    
    // Clear any address-related errors for this index
    const errorKeys = [`address_${index}_street`, `address_${index}_city`, `address_${index}_state`, `address_${index}_zipCode`];
    setErrors(prev => {
      const newErrors = { ...prev };
      errorKeys.forEach(key => delete newErrors[key]);
      return newErrors;
    });
  };

  const addAddress = () => {
    setFormData(prev => {
      const tempId = `temp-${Date.now()}-${Math.random()}`;
      const newAddress: Partial<Address> = {
        id: tempId,
        street: '',
        street2: '',
        city: '',
        state: '',
        zipCode: '',
        country: 'US',
        type: 'House',
        tags: [],
        formattedAddress: ''
      };
      
      return {
        ...prev,
        addresses: [...prev.addresses, newAddress as Address]
      };
    });
  };

  const removeAddress = (index: number) => {
    setFormData(prev => ({
      ...prev,
      addresses: prev.addresses.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Update contact basic info
      const contactResponse = await fetch(`/api/contacts/${contact.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          tags: formData.tags,
        }),
      });

      if (!contactResponse.ok) {
        const errorData = await contactResponse.json();
        throw new Error(errorData.error || 'Failed to update contact');
      }

      // Handle address updates
      const existingAddresses = contact.addresses;
      const newAddresses = formData.addresses;

      // Delete removed addresses
      for (const existingAddr of existingAddresses) {
        const stillExists = newAddresses.find(addr => addr.id === existingAddr.id);
        if (!stillExists) {
          await fetch(`/api/addresses/${existingAddr.id}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });
        }
      }

      // Update or create addresses
      for (const address of newAddresses) {
        if (address.id) {
          // Update existing address
          await fetch(`/api/addresses/${address.id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              street: address.street,
              street2: address.street2,
              city: address.city,
              state: address.state,
              zipCode: address.zipCode,
              country: address.country,
              type: address.type,
              tags: address.tags,
            }),
          });
        } else {
          // Create new address
          await fetch('/api/addresses', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              contactId: contact.id,
              street: address.street,
              street2: address.street2,
              city: address.city,
              state: address.state,
              zipCode: address.zipCode,
              country: address.country,
              type: address.type,
              tags: address.tags,
            }),
          });
        }

      }

      onContactUpdated();
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to update contact');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-900">
            Edit Contact: {contact.firstName} {contact.lastName}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Contact Information */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  First Name *
                </label>
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange('firstName', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.firstName ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter first name"
                />
                {errors.firstName && <p className="text-red-500 text-sm mt-1">{errors.firstName}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Last Name *
                </label>
                <input
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => handleInputChange('lastName', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.lastName ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter last name"
                />
                {errors.lastName && <p className="text-red-500 text-sm mt-1">{errors.lastName}</p>}
              </div>

              <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email <span className="text-xs text-gray-500">(Email or phone required)</span>
              </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.email ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter email address"
                />
                {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
              </div>

              <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone
              </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.phone ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter phone number"
                />
                {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
              </div>
            </div>
            
            {/* Contact Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tags
              </label>
              <TagInput
                tags={formData.tags}
                onChange={(tags) => setFormData(prev => ({ ...prev, tags }))}
                placeholder="Add contact tags like 'Buyer', 'Seller', 'Investor'..."
                className="w-full"
                apiEndpoint="/api/contacts/frequent-tags"
              />
            </div>
          </div>

          {/* Addresses */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Addresses</h3>
              <button
                type="button"
                onClick={addAddress}
                className="flex items-center px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                <PlusIcon className="w-4 h-4 mr-1" />
                Add Address
              </button>
            </div>

            {errors.primaryAddress && (
              <p className="text-red-500 text-sm mb-4">{errors.primaryAddress}</p>
            )}

            <div className="space-y-6">
              {formData.addresses.map((address, index) => (
                <div key={address.id || `new-address-${index}`} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-4">
                      <h4 className="font-medium text-gray-900">
                        Address {index + 1}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAddress(index)}
                      className="text-red-600 hover:text-red-800 transition-colors"
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <AddressAutocomplete
                        key={`${address.id || `new-address-${index}`}-autocomplete`}
                        value={address.formattedAddress || ''}
                        onChange={(value) => handleAddressChange(index, 'formattedAddress', value)}
                        onAddressSelect={(addressData) => handleAddressAutocomplete(index, addressData)}
                        label="Street Address"
                        placeholder="Start typing an address..."
                        required
                        error={errors[`address_${index}_street`]}
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Apartment, Suite, etc.
                      </label>
                      <input
                        type="text"
                        value={address.street2}
                        onChange={(e) => handleAddressChange(index, 'street2', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Apartment, suite, unit, building, floor, etc."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        value={address.city}
                        onChange={(e) => handleAddressChange(index, 'city', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          errors[`address_${index}_city`] ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="Enter city"
                      />
                      {errors[`address_${index}_city`] && (
                        <p className="text-red-500 text-sm mt-1">{errors[`address_${index}_city`]}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        State *
                      </label>
                      <input
                        type="text"
                        value={address.state}
                        onChange={(e) => handleAddressChange(index, 'state', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          errors[`address_${index}_state`] ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="Enter state"
                      />
                      {errors[`address_${index}_state`] && (
                        <p className="text-red-500 text-sm mt-1">{errors[`address_${index}_state`]}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        ZIP Code *
                      </label>
                      <input
                        type="text"
                        value={address.zipCode}
                        onChange={(e) => handleAddressChange(index, 'zipCode', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          errors[`address_${index}_zipCode`] ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="Enter ZIP code"
                      />
                      {errors[`address_${index}_zipCode`] && (
                        <p className="text-red-500 text-sm mt-1">{errors[`address_${index}_zipCode`]}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Country
                      </label>
                      <select
                        value={address.country}
                        onChange={(e) => handleAddressChange(index, 'country', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="US">United States</option>
                        <option value="CA">Canada</option>
                        <option value="MX">Mexico</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Address Type
                      </label>
                      <select
                        value={address.type}
                        onChange={(e) => handleAddressChange(index, 'type', e.target.value as Address['type'])}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="House">House</option>
                        <option value="Condo">Condo</option>
                        <option value="Land">Land</option>
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Tags (Optional)
                      </label>
                      <TagInput
                        tags={address.tags}
                        onChange={(tags) => handleAddressChange(index, 'tags', tags)}
                        placeholder="Add tags like 'luxury', 'waterfront', 'investment'..."
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>
              ))}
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
              {isLoading ? 'Updating...' : 'Update Contact'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditContactModal;
