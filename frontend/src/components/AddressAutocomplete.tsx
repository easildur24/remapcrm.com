import React, { useRef, useEffect, useState } from 'react';
import { MapPinIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

interface AddressComponents {
  street: string;
  street2: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  formattedAddress: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

interface AddressAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onAddressSelect: (address: AddressComponents) => void;
  placeholder?: string;
  className?: string;
  error?: string;
  label?: string;
  required?: boolean;
}

const AddressAutocomplete: React.FC<AddressAutocompleteProps> = ({
  value,
  onChange,
  onAddressSelect,
  placeholder = "Start typing an address...",
  className = "",
  error,
  label,
  required = false
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const isInitializedRef = useRef(false);
  const hasEverSelectedRef = useRef(false); // Persistent flag that survives reinitializations
  const onChangeRef = useRef(onChange);
  const onAddressSelectRef = useRef(onAddressSelect);
  const [isValidAddress, setIsValidAddress] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [inputValue, setInputValue] = useState(value || '');
  const [hasSelectedFromDropdown, setHasSelectedFromDropdown] = useState(false);

  // Update refs when props change
  onChangeRef.current = onChange;
  onAddressSelectRef.current = onAddressSelect;

  // Update input value when prop changes
  useEffect(() => {
    setInputValue(value || '');
    // If there's an existing value, consider it valid (for editing existing addresses)
    setIsValidAddress(!!value);
    setHasSelectedFromDropdown(!!value);
    
    // Reset the "ever selected" flag only if value becomes empty (new field)
    if (!value) {
      hasEverSelectedRef.current = false;
    }
  }, [value]);

  useEffect(() => {
    const initializeAutocomplete = () => {
      if (!inputRef.current || !window.google || !window.google.maps || !window.google.maps.places) {
        console.log('Google Maps API not ready yet, retrying in 50ms');
        setTimeout(initializeAutocomplete, 50);
        return;
      }

      // Prevent reinitializing if already initialized and working
      if (isInitializedRef.current && autocompleteRef.current) {
        console.log('Autocomplete already initialized, skipping');
        return;
      }

    console.log('Initializing autocomplete for input:', inputRef.current);
    isInitializedRef.current = true;

    // Clean up existing autocomplete
    if (autocompleteRef.current) {
      google.maps.event.clearInstanceListeners(autocompleteRef.current);
    }

    // Initialize autocomplete
    autocompleteRef.current = new google.maps.places.Autocomplete(inputRef.current, {
      types: ['address'],
      componentRestrictions: { country: ['us', 'ca'] }, // Restrict to US and Canada
      fields: [
        'address_components',
        'formatted_address',
        'geometry.location',
        'place_id'
      ]
    });

    console.log('Autocomplete initialized:', autocompleteRef.current);

    // Handle place selection
    const handlePlaceSelect = () => {
      console.log('handlePlaceSelect called, current state:', {
        hasSelectedFromDropdown,
        isValidAddress,
        inputValue
      });
      
      const place = autocompleteRef.current?.getPlace();
      console.log('Place selected:', place);
      
      if (!place || !place.address_components || !place.formatted_address) {
        console.warn('Invalid place selected:', place);
        setIsValidAddress(false);
        return;
      }

      // Prevent multiple processing of the same selection
      if (hasSelectedFromDropdown && isValidAddress) {
        console.log('Already processed this selection, skipping');
        return;
      }

      setIsLoading(true);
      setHasSelectedFromDropdown(true);
      hasEverSelectedRef.current = true; // Mark that we've successfully selected an address
      
      try {
        // Parse address components
        const components: { [key: string]: string } = {};
        
        place.address_components.forEach((component) => {
          const types = component.types;
          
          if (types.includes('street_number')) {
            components.street_number = component.long_name;
          }
          if (types.includes('route')) {
            components.route = component.long_name;
          }
          if (types.includes('subpremise')) {
            components.subpremise = component.long_name;
          }
          if (types.includes('locality')) {
            components.city = component.long_name;
          }
          if (types.includes('administrative_area_level_1')) {
            components.state = component.short_name;
          }
          if (types.includes('postal_code')) {
            components.zipCode = component.long_name;
          }
          if (types.includes('country')) {
            components.country = component.short_name;
          }
        });

        // Build street address
        let street = '';
        if (components.street_number && components.route) {
          street = `${components.street_number} ${components.route}`;
        } else if (components.route) {
          street = components.route;
        }

        const addressData: AddressComponents = {
          street: street,
          street2: components.subpremise || '',
          city: components.city || '',
          state: components.state || '',
          zipCode: components.zipCode || '',
          country: components.country || 'US',
          formattedAddress: place.formatted_address || '',
          coordinates: place.geometry?.location ? {
            lat: place.geometry.location.lat(),
            lng: place.geometry.location.lng()
          } : undefined
        };

        // Update input value with formatted address
        setInputValue(place.formatted_address || '');
        onChangeRef.current(place.formatted_address || '');
        
        // Call the callback with parsed address
        onAddressSelectRef.current(addressData);
        
        setIsValidAddress(true);
        console.log('Address selected and processed:', addressData);
        
      } catch (error) {
        console.error('Error parsing address:', error);
        setIsValidAddress(false);
      } finally {
        setIsLoading(false);
      }
    };

    // Add multiple event listeners for better reliability
    const placeChangedListener = autocompleteRef.current.addListener('place_changed', handlePlaceSelect);
    console.log('Added place_changed listener:', placeChangedListener);

    // Also listen for input events to detect when user selects from dropdown
    const inputElement = inputRef.current;
    
    const handleInputKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        // Small delay to let Google process the selection
        setTimeout(() => {
          console.log('Enter key pressed, checking for place selection');
          handlePlaceSelect();
        }, 100);
      }
    };

    const handleInputBlurEvent = () => {
      // Small delay to let Google process the selection
      setTimeout(() => {
        console.log('Input blur event, checking for place selection');
        const place = autocompleteRef.current?.getPlace();
        if (place && place.place_id && !hasSelectedFromDropdown) {
          console.log('Place found on blur, triggering selection');
          handlePlaceSelect();
        } else {
          console.log('No place found on blur or already selected');
        }
      }, 100);
    };

    inputElement.addEventListener('keydown', handleInputKeyDown);
    inputElement.addEventListener('blur', handleInputBlurEvent);

    // Add a MutationObserver to detect when Google dropdown appears
    const observer = new MutationObserver(() => {
      const pacContainer = document.querySelector('.pac-container');
      if (pacContainer) {
        console.log('Google dropdown detected, adding click listeners');
        const suggestions = pacContainer.querySelectorAll('.pac-item');
        suggestions.forEach((suggestion) => {
          suggestion.addEventListener('click', () => {
            console.log('Dropdown suggestion clicked');
            setTimeout(() => {
              console.log('Processing clicked suggestion');
              handlePlaceSelect();
            }, 50);
          });
        });
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    // Cleanup
    return () => {
      console.log('Cleaning up autocomplete');
      if (autocompleteRef.current) {
        google.maps.event.clearInstanceListeners(autocompleteRef.current);
      }
      if (inputElement) {
        inputElement.removeEventListener('keydown', handleInputKeyDown);
        inputElement.removeEventListener('blur', handleInputBlurEvent);
      }
      observer.disconnect();
      isInitializedRef.current = false;
    };
    };

    initializeAutocomplete();
  }, []); // Empty dependency array - initialize only once

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    
    // Reset validation state when user types
    setIsValidAddress(false);
    setHasSelectedFromDropdown(false);
    
    // Only allow changes if user is typing for autocomplete
    // Don't call onChange until they select from dropdown
  };

  const handleInputBlur = () => {
    // Don't clear immediately - let the other blur handler check for place selection first
    setTimeout(() => {
      console.log('handleInputBlur check:', { 
        hasSelectedFromDropdown, 
        hasEverSelected: hasEverSelectedRef.current,
        inputValue, 
        value, 
        isValidAddress 
      });
      
      // NEVER clear if we've ever successfully selected an address
      if (hasEverSelectedRef.current) {
        console.log('Has ever selected an address, never clearing');
        return;
      }
      
      // Only clear if:
      // 1. Never selected from dropdown AND
      // 2. There's input value AND
      // 3. No original value (new field) AND
      // 4. Not a valid address AND
      // 5. Input value is very short (likely incomplete typing)
      const shouldClear = !hasSelectedFromDropdown && 
                         inputValue && 
                         !value && 
                         !isValidAddress && 
                         inputValue.length < 10 && // Very conservative - only clear very short inputs
                         !inputValue.includes(',') &&
                         !inputValue.includes(' '); // Don't clear if it has spaces (likely partial address)
      
      console.log('Should clear input?', shouldClear);
      
      if (shouldClear) {
        console.log('Clearing input value');
        setInputValue('');
        onChangeRef.current('');
      }
    }, 300); // Increased delay to let selection processing complete
  };

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <MapPinIcon className="h-5 w-5 text-gray-400" />
        </div>
        
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          placeholder={placeholder}
          className={`
            block w-full pl-10 pr-10 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
            ${error ? 'border-red-500' : 'border-gray-300'}
            ${isValidAddress ? 'border-green-500 bg-green-50' : ''}
            ${className}
          `}
        />
        
        {isLoading && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
          </div>
        )}
        
        {isValidAddress && !isLoading && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            <CheckCircleIcon className="h-5 w-5 text-green-500" />
          </div>
        )}
      </div>
      
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
      
      {isValidAddress && !error && (
        <p className="mt-1 text-sm text-green-600 flex items-center">
          <CheckCircleIcon className="h-4 w-4 mr-1" />
          Address verified and geocoded
        </p>
      )}
      
      <p className="mt-1 text-xs text-gray-500">
        Start typing to see address suggestions. You must select an address from the dropdown.
      </p>
    </div>
  );
};

export default AddressAutocomplete;
