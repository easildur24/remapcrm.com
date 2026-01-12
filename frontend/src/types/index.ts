export interface Address {
  id: string;
  contactId: string;
  street: string;
  street2?: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  type: 'House' | 'Condo' | 'Land';
  tags: string[];
  formattedAddress?: string;
  latitude?: number;
  longitude?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  tags: string[];
  addresses: Address[];
  createdAt: string;
  updatedAt: string;
}

export interface ContactFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  tags: string[];
  addresses: Address[];
}

export interface OpenHouse {
  id: string;
  addressId: string;
  address?: Address;
  startTime: string;
  endTime: string;
  createdAt: string;
  updatedAt: string;
}

export interface OpenHouseVisitor {
  id: string;
  openHouseId: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
  contactId?: string; // ID of the contact if visitor was converted
  createdAt: string;
  updatedAt: string;
}

export interface OpenHouseFormData {
  addressId: string;
  startTime: string;
  endTime: string;
}
