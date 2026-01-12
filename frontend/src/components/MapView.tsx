import React, { useEffect, useRef, useState } from 'react';
import { MapPinIcon } from '@heroicons/react/24/outline';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
import { Contact } from '../types';

interface AddressMarker {
  id: string;
  contact: Contact;
  address: Contact['addresses'][0];
  position: google.maps.LatLng;
  marker?: google.maps.Marker;
}

interface MapViewProps {
  contacts?: Contact[];
  addresses?: any[]; // For standalone addresses
  onContactSelect?: (contact: Contact) => void;
  onAddressSelect?: (address: any) => void;
  className?: string;
}



// Custom house icons for different address types
const getHouseIcon = (type: string): string => {
  const baseColor = '#2563eb'; // Blue for all addresses
  const size = 28;
  
  let iconPath = '';
  switch (type) {
    // New address types
    case 'House':
      iconPath = 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z';
      break;
    case 'Condo':
      iconPath = 'M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z';
      break;
    case 'Land':
      iconPath = 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';
      break;
    // Legacy address types (for backward compatibility)
    case 'home':
      iconPath = 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z';
      break;
    case 'work':
      iconPath = 'M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z';
      break;
    case 'investment':
      iconPath = 'M12 2C13.1 2 14 2.9 14 4C14 5.1 13.1 6 12 6C10.9 6 10 5.1 10 4C10 2.9 10.9 2 12 2ZM21 9V7L15 1L9 7V9C9 10.1 9.9 11 11 11V15L15 17L19 15V11C20.1 11 21 10.1 21 9Z';
      break;
    case 'other':
      iconPath = 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';
      break;
    default:
      iconPath = 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';
  }

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
    <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${baseColor}" xmlns="http://www.w3.org/2000/svg">
      <path d="${iconPath}"/>
    </svg>
  `)}`;
};

const MapComponent: React.FC<{
  contacts?: Contact[];
  addresses?: any[];
  onContactSelect?: (contact: Contact) => void;
  onAddressSelect?: (address: any) => void;
}> = ({ contacts = [], addresses = [], onContactSelect, onAddressSelect }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [markers, setMarkers] = useState<AddressMarker[]>([]);
  const [infoWindow, setInfoWindow] = useState<google.maps.InfoWindow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [geocodingProgress, setGeocodingProgress] = useState({ current: 0, total: 0 });
  const [mapType, setMapType] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [markerClusterer, setMarkerClusterer] = useState<MarkerClusterer | null>(null);
  const hasInitializedBoundsRef = useRef(false);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current) return;

    const initMap = async () => {
      try {
        // Don't call initializeGoogleMaps here since Wrapper handles it
        const mapInstance = new google.maps.Map(mapRef.current!, {
          zoom: 4,
          center: { lat: 39.8283, lng: -98.5795 }, // Center of USA
          mapTypeId: mapType === 'hybrid' ? google.maps.MapTypeId.HYBRID : google.maps.MapTypeId.ROADMAP,
          tilt: 0, // Always keep map flat (no tilt)
          disableDefaultUI: true, // Disable ALL default controls
          // Only enable the controls we specifically want
          fullscreenControl: true, // Keep fullscreen control only
          gestureHandling: 'greedy', // Allow normal pan/zoom gestures
          styles: [
            {
              featureType: 'poi',
              elementType: 'labels',
              stylers: [{ visibility: 'off' }]
            }
          ]
        });

        const infoWindowInstance = new google.maps.InfoWindow();
        
        // Initialize MarkerClusterer with default clustering
        const clusterer = new MarkerClusterer({ 
          map: mapInstance,
          markers: [],
          onClusterClick: (event, cluster, map) => {
            // Calculate the center and target zoom for the cluster
            const bounds = new google.maps.LatLngBounds();
            cluster.markers.forEach(marker => {
              try {
                const position = (marker as any).getPosition ? (marker as any).getPosition() : (marker as any).position;
                if (position) bounds.extend(position);
              } catch (e) {
                console.warn('Could not get marker position for clustering:', e);
              }
            });
            
            const center = bounds.getCenter();
            const currentZoom = map.getZoom() || 4;
            
            // Calculate target zoom level based on cluster size
            let targetZoom = Math.min(currentZoom + 3, 16); // Zoom in by 3 levels, max 16
            
            // Use Google Maps' native smooth animation - no camera shake!
            map.panTo(center);
            
            // After a brief moment for pan to start, smoothly zoom in
            setTimeout(() => {
              map.setZoom(targetZoom);
            }, 300);
            
            // Final bounds adjustment after both animations complete
            setTimeout(() => {
              map.fitBounds(bounds, {
                top: 50, right: 50, bottom: 50, left: 50
              });
            }, 1000);
            
            return true; // Prevent default behavior
          },
          renderer: {
            render: ({ count, position }) => {
              // Custom cluster styling - blue for small, orange for medium, red for large
              const color = count < 10 ? '#3B82F6' : count < 50 ? '#F59E0B' : '#EF4444';
              const size = count < 10 ? 40 : count < 50 ? 50 : 60;
              
              return new google.maps.Marker({
                position,
                icon: {
                  url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="${size/2}" cy="${size/2}" r="${size/2 - 2}" fill="${color}" stroke="white" stroke-width="3"/>
                      <text x="${size/2}" y="${size/2}" text-anchor="middle" dy="0.3em" fill="white" font-size="${Math.floor(size/3)}" font-weight="bold">${count}</text>
                    </svg>
                  `)}`,
                  scaledSize: new google.maps.Size(size, size),
                  anchor: new google.maps.Point(size/2, size/2)
                }
              });
            }
          }
        });
        

        setMap(mapInstance);
        setInfoWindow(infoWindowInstance);
        setMarkerClusterer(clusterer);
      } catch (error) {
        console.error('Failed to initialize map:', error);
        setIsLoading(false);
      }
    };

    initMap();
  }, []);

  // Update map type when mapType state changes
  useEffect(() => {
    if (map) {
      map.setMapTypeId(mapType === 'hybrid' ? google.maps.MapTypeId.HYBRID : google.maps.MapTypeId.ROADMAP);
    }
  }, [map, mapType]);

  // Geocode addresses and create markers
  useEffect(() => {
    if (!map || !infoWindow || !markerClusterer) return;

    const createMarkers = async () => {
      // Only show loading on initial load, not on refreshes
      if (!hasInitializedBoundsRef.current) {
        setIsLoading(true);
      }
      const newMarkers: AddressMarker[] = [];
      
      // Collect all addresses from both contacts and standalone addresses
      const allAddresses: Array<{
        contact?: Contact;
        address: any;
        fullAddress: string;
        isStandalone: boolean;
      }> = [];

      // Add addresses from contacts
      contacts.forEach(contact => {
        contact.addresses.forEach(address => {
          const fullAddress = `${address.street}${address.street2 ? `, ${address.street2}` : ''}, ${address.city}, ${address.state} ${address.zipCode || ''}, ${address.country}`;
          allAddresses.push({ contact, address, fullAddress, isStandalone: false });
        });
      });

      // Add addresses (check if they're truly standalone or contact-associated)
      addresses.forEach(address => {
        const zipCode = address.zipCode || address.zip_code || '';
        const fullAddress = `${address.street}${address.street2 ? `, ${address.street2}` : ''}, ${address.city}, ${address.state}${zipCode ? ` ${zipCode}` : ''}, ${address.country}`;
        
        // Try to create a contact object if we have contact info
        let contact = undefined;
        let isStandalone = true;
        
        const contactId = address.contactId || (address as any).contact_id;
        const contactName = (address as any).contactName;
        
        console.log('MapView - Processing address:', {
          street: address.street,
          contactId,
          contactName,
          hasContactId: !!contactId,
          hasContactName: !!contactName
        });
        
        if (contactId && contactName) {
          const nameParts = contactName.split(' ');
          contact = {
            id: contactId,
            firstName: nameParts[0] || '',
            lastName: nameParts.slice(1).join(' ') || '',
            email: '', // Not available in this context
            phone: '', // Not available in this context
            tags: [], // Not available in this context
            addresses: [],
            createdAt: '',
            updatedAt: ''
          };
          isStandalone = false;
          console.log('MapView - Created contact object for:', contactName);
        } else {
          console.log('MapView - Marking as standalone:', {
            reason: !contactId ? 'No contactId' : 'No contactName'
          });
        }
        
        allAddresses.push({ contact, address, fullAddress, isStandalone });
      });

      // Only show geocoding progress on initial load
      if (!hasInitializedBoundsRef.current) {
        setGeocodingProgress({ current: 0, total: allAddresses.length });
      }

      // Geocode addresses in batches
      const batchSize = 5;
      for (let i = 0; i < allAddresses.length; i += batchSize) {
        const batch = allAddresses.slice(i, i + batchSize);
        
        const batchPromises = batch.map(async ({ contact, address, fullAddress, isStandalone }) => {
          try {
            let position: google.maps.LatLng;
            
            // Use stored coordinates if available, otherwise geocode
            if (address.latitude && address.longitude) {
              const displayName = isStandalone ? `Address: ${address.street}` : `${contact!.firstName} ${contact!.lastName}`;
              console.log(`Using stored coordinates for ${displayName}: ${address.latitude}, ${address.longitude}`);
              position = new google.maps.LatLng(address.latitude, address.longitude);
            } else {
              const displayName = isStandalone ? `Address: ${address.street}` : `${contact!.firstName} ${contact!.lastName}`;
              console.log(`Geocoding address for ${displayName}: ${fullAddress}`);
              
              // Use geocoder directly since Google Maps is already loaded by Wrapper
              const geocoder = new google.maps.Geocoder();
              const result = await new Promise<google.maps.GeocoderResult | null>((resolve) => {
                geocoder.geocode({ address: fullAddress }, (results, status) => {
                  console.log(`Geocoding result for "${fullAddress}": ${status}`, results);
                  if (status === 'OK' && results && results[0]) {
                    resolve(results[0]);
                  } else {
                    console.warn(`Geocoding failed for address "${fullAddress}": ${status}`);
                    resolve(null);
                  }
                });
              });
              
              if (result) {
                console.log(`Geocoding successful:`, result);
                const location = result.geometry.location;
                position = new google.maps.LatLng(location.lat(), location.lng());
              } else {
                return null;
              }
            }
              
              const markerTitle = isStandalone 
                ? `${address.street} (${address.type})`
                : `${contact!.firstName} ${contact!.lastName} - ${address.street}`;
                
              const marker = new google.maps.Marker({
                position,
                title: markerTitle,
                icon: {
                  url: getHouseIcon(address.type),
                  scaledSize: new google.maps.Size(28, 28),
                  anchor: new google.maps.Point(16, 16)
                }
              });

              // Add click listener
              marker.addListener('click', () => {
                let content = '';
                
                if (isStandalone) {
                  // Standalone address info window
                  content = `
                    <div style="padding: 12px; max-width: 300px;">
                      <div style="display: flex; align-items: center; margin-bottom: 8px;">
                        <div style="width: 40px; height: 40px; background: #6b7280; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; margin-right: 12px;">
                          🏠
                        </div>
                        <div>
                          <div style="font-weight: bold; font-size: 16px;">Standalone Address</div>
                          <div style="color: #6b7280; font-size: 14px;">No associated contact</div>
                        </div>
                      </div>
                      
                      <div style="margin-bottom: 8px;">
                        <div style="display: flex; align-items: center; margin-bottom: 4px;">
                          <span style="background: #f3f4f6; color: #374151; padding: 2px 8px; border-radius: 12px; font-size: 12px; margin-right: 8px;">
                            ${address.type.charAt(0).toUpperCase() + address.type.slice(1)}
                          </span>
                        </div>
                        <div style="font-size: 14px; color: #374151;">
                          ${address.street}${address.street2 ? `, ${address.street2}` : ''}<br>
                          ${address.city}, ${address.state} ${address.zipCode || address.zip_code || ''}
                        </div>
                      </div>
                      
                      <div style="margin-top: 12px;">
                        <button 
                          onclick="window.selectAddress('${address.id}')"
                          style="background: #6b7280; color: white; border: none; padding: 6px 12px; border-radius: 6px; font-size: 14px; cursor: pointer;"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  `;
                } else {
                  // Contact-associated address info window
                  content = `
                    <div style="padding: 12px; max-width: 300px;">
                      <div style="display: flex; align-items: center; margin-bottom: 8px;">
                        <div style="width: 40px; height: 40px; background: #3b82f6; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; margin-right: 12px;">
                          ${contact!.firstName[0]}${contact!.lastName[0]}
                        </div>
                        <div>
                          <div style="font-weight: bold; font-size: 16px;">${contact!.firstName} ${contact!.lastName}</div>
                          <div style="color: #6b7280; font-size: 14px;">${contact!.email}</div>
                        </div>
                      </div>
                      
                      <div style="margin-bottom: 8px;">
                        <div style="display: flex; align-items: center; margin-bottom: 4px;">
                          <span style="background: #dbeafe; color: #1e40af; padding: 2px 8px; border-radius: 12px; font-size: 12px; margin-right: 8px;">
                            ${address.type.charAt(0).toUpperCase() + address.type.slice(1)}
                          </span>
                        </div>
                        <div style="font-size: 14px; color: #374151;">
                          ${address.street}${address.street2 ? `, ${address.street2}` : ''}<br>
                          ${address.city}, ${address.state} ${address.zipCode || address.zip_code || ''}
                        </div>
                      </div>
                      
                      <div style="margin-top: 12px;">
                        <button 
                          onclick="window.selectContact('${contact!.id}')"
                          style="background: #3b82f6; color: white; border: none; padding: 6px 12px; border-radius: 6px; font-size: 14px; cursor: pointer;"
                        >
                          View Contact
                        </button>
                      </div>
                    </div>
                  `;
                }
                
                infoWindow.setContent(content);
                infoWindow.open(map, marker);
              });

              return {
                id: isStandalone ? `standalone-${address.id}` : `${contact!.id}-${address.id}`,
                contact: contact || null,
                address,
                position,
                marker
              };
          } catch (error) {
            const displayName = isStandalone ? `Address: ${address.street}` : `${contact!.firstName} ${contact!.lastName}`;
            console.warn(`Failed to geocode address for ${displayName}:`, error);
          }
          return null;
        });

        const batchResults = await Promise.all(batchPromises);
        const validMarkers = batchResults.filter(marker => marker !== null) as AddressMarker[];
        newMarkers.push(...validMarkers);
        
        setGeocodingProgress({ current: i + batch.length, total: allAddresses.length });
        
        // Small delay between batches to respect rate limits
        if (i + batchSize < allAddresses.length) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      setMarkers(newMarkers);
      
      // Add markers to clusterer (back to working version)
      if (markerClusterer && newMarkers.length > 0) {
        // Clear existing markers from clusterer
        markerClusterer.clearMarkers();
        
        // Add new markers to clusterer
        const googleMarkers = newMarkers.map(m => m.marker).filter(Boolean) as google.maps.Marker[];
        markerClusterer.addMarkers(googleMarkers);
        
        // Only fit bounds on initial load, not on updates
        if (!hasInitializedBoundsRef.current && newMarkers.length > 0) {
          const bounds = new google.maps.LatLngBounds();
          newMarkers.forEach(marker => bounds.extend(marker.position));
          map.fitBounds(bounds);
          
          // Ensure minimum zoom level
          const listener = google.maps.event.addListener(map, 'bounds_changed', () => {
            if (map.getZoom()! > 15) map.setZoom(15);
            google.maps.event.removeListener(listener);
          });
          
          hasInitializedBoundsRef.current = true;
        }
      }
      
      setIsLoading(false);
    };

    createMarkers();
  }, [map, infoWindow, markerClusterer, contacts, addresses]);

  // Set up global selection functions
  useEffect(() => {
    (window as any).selectContact = (contactId: string) => {
      const contact = contacts.find(c => c.id === contactId);
      if (contact && onContactSelect) {
        onContactSelect(contact);
        if (infoWindow) {
          infoWindow.close();
        }
      }
    };

    (window as any).selectAddress = (addressId: string) => {
      const address = addresses.find(a => a.id === addressId);
      if (address && onAddressSelect) {
        onAddressSelect(address);
        if (infoWindow) {
          infoWindow.close();
        }
      }
    };

    return () => {
      delete (window as any).selectContact;
      delete (window as any).selectAddress;
    };
  }, [contacts, addresses, onContactSelect, onAddressSelect, infoWindow]);

  // Clean up markers when component unmounts
  useEffect(() => {
    return () => {
      markers.forEach(markerData => {
        if (markerData.marker) {
          markerData.marker.setMap(null);
        }
      });
    };
  }, [markers]);

  return (
    <div className="relative w-full h-full">
      <div ref={mapRef} className="w-full h-full" />
      
      {isLoading && (
        <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <div className="text-gray-700 font-medium">Loading Map...</div>
            {geocodingProgress.total > 0 && (
              <div className="text-sm text-gray-500 mt-2">
                Geocoding addresses: {geocodingProgress.current} / {geocodingProgress.total}
              </div>
            )}
          </div>
        </div>
      )}
      
      {!isLoading && markers.length === 0 && contacts.length > 0 && (
        <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg p-3 max-w-xs">
          <div className="text-center">
            <MapPinIcon className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <div className="text-gray-700 font-medium text-sm">No addresses found</div>
            <div className="text-xs text-gray-500 mt-1">
              Addresses may need valid street, city, state, and ZIP
            </div>
          </div>
        </div>
      )}
      
      {!isLoading && markers.length > 0 && (
        <div className="absolute top-4 left-4 bg-white rounded-lg shadow-lg p-3">
          <div className="text-sm font-medium text-gray-700 mb-2">
            {markers.length} address{markers.length !== 1 ? 'es' : ''} shown
          </div>
          <div className="space-y-1 text-xs text-gray-600">
            <div className="flex items-center">
              <div className="w-4 h-4 mr-2" style={{ 
                backgroundImage: `url("${getHouseIcon('House')}")`,
                backgroundSize: 'contain',
                backgroundRepeat: 'no-repeat'
              }}></div>
              Property Locations
            </div>
          </div>
        </div>
      )}

      {/* Map Type Controls */}
      <div className="absolute top-2 right-16 bg-white rounded-lg shadow-lg p-2">
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setMapType('roadmap')}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
              mapType === 'roadmap' 
                ? 'bg-blue-600 text-white' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Map
          </button>
          <button
            onClick={() => setMapType('hybrid')}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
              mapType === 'hybrid' 
                ? 'bg-blue-600 text-white' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Satellite
          </button>
        </div>
      </div>

      {/* Zoom Controls */}
      <div className="absolute top-16 right-2 bg-white rounded-lg shadow-lg">
        <div className="flex flex-col">
          <button
            onClick={() => map && map.setZoom((map.getZoom() || 10) + 1)}
            className="px-3 py-2 text-lg font-bold text-gray-600 hover:text-blue-600 hover:bg-blue-50 transition-colors border-b border-gray-200 rounded-t-lg"
            title="Zoom in"
          >
            +
          </button>
          <button
            onClick={() => map && map.setZoom(Math.max((map.getZoom() || 10) - 1, 1))}
            className="px-3 py-2 text-lg font-bold text-gray-600 hover:text-blue-600 hover:bg-blue-50 transition-colors rounded-b-lg"
            title="Zoom out"
          >
            −
          </button>
        </div>
      </div>
    </div>
  );
};

const MapView: React.FC<MapViewProps> = ({ 
  contacts = [], 
  addresses = [], 
  onContactSelect, 
  onAddressSelect, 
  className = '' 
}) => {
  return (
    <div className={`w-full h-full ${className}`}>
      <MapComponent 
        contacts={contacts} 
        addresses={addresses}
        onContactSelect={onContactSelect} 
        onAddressSelect={onAddressSelect}
      />
    </div>
  );
};

export default MapView;
