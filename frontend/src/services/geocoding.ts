import { Loader } from '@googlemaps/js-api-loader';

const GOOGLE_MAPS_API_KEY = 'AIzaSyC6X_URJpLZ6r-20jjj-7_MDaBrg5Q7S00';

let googleMapsLoader: Loader | null = null;
let geocoder: google.maps.Geocoder | null = null;

export const initializeGoogleMaps = async (): Promise<void> => {
  if (!googleMapsLoader) {
    googleMapsLoader = new Loader({
      apiKey: GOOGLE_MAPS_API_KEY,
      libraries: ['places', 'geometry']
    });
  }

  try {
    await googleMapsLoader.load();
    if (!geocoder) {
      geocoder = new google.maps.Geocoder();
    }
  } catch (error) {
    console.error('Error loading Google Maps:', error);
    throw error;
  }
};

export interface GeocodeResult {
  lat: number;
  lng: number;
  formattedAddress: string;
}

export const geocodeAddress = async (address: string): Promise<GeocodeResult | null> => {
  if (!geocoder) {
    await initializeGoogleMaps();
  }

  return new Promise((resolve) => {
    if (!geocoder) {
      console.error('Geocoder not initialized');
      resolve(null);
      return;
    }

    console.log(`Attempting to geocode: ${address}`);
    geocoder.geocode({ address }, (results, status) => {
      console.log(`Geocoding result for "${address}": ${status}`, results);
      if (status === 'OK' && results && results[0]) {
        const location = results[0].geometry.location;
        const result = {
          lat: location.lat(),
          lng: location.lng(),
          formattedAddress: results[0].formatted_address
        };
        console.log('Geocoding successful:', result);
        resolve(result);
      } else {
        console.warn(`Geocoding failed for address "${address}": ${status}`);
        resolve(null);
      }
    });
  });
};

export const geocodeMultipleAddresses = async (
  addresses: string[]
): Promise<(GeocodeResult | null)[]> => {
  const results: (GeocodeResult | null)[] = [];
  
  // Process addresses in batches to avoid rate limiting
  const batchSize = 10;
  for (let i = 0; i < addresses.length; i += batchSize) {
    const batch = addresses.slice(i, i + batchSize);
    const batchPromises = batch.map(address => geocodeAddress(address));
    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);
    
    // Add delay between batches to respect rate limits
    if (i + batchSize < addresses.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  
  return results;
};

export const getGoogleMapsLoader = (): Loader | null => {
  return googleMapsLoader;
};
