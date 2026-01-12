import React, { useState } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { OpenHouse, OpenHouseVisitor, Contact } from '../types';
import VisitorLogSection from './VisitorLogSection';
import ContactDetailsModal from './ContactDetailsModal';

interface VisitorLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  openHouse: OpenHouse | null;
  onAddContact: (visitorData: Partial<OpenHouseVisitor>) => void;
}

const VisitorLogModal: React.FC<VisitorLogModalProps> = ({ 
  isOpen, 
  onClose, 
  openHouse, 
  onAddContact 
}) => {
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [isContactDetailsOpen, setIsContactDetailsOpen] = useState(false);

  const handleViewContact = (contact: Contact) => {
    setSelectedContact(contact);
    setIsContactDetailsOpen(true);
  };

  const handleCloseContactDetails = () => {
    setIsContactDetailsOpen(false);
    setSelectedContact(null);
  };

  if (!isOpen || !openHouse) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Visitor Log</h2>
            <p className="text-sm text-gray-600 mt-1">
              {openHouse.address?.street}, {openHouse.address?.city}, {openHouse.address?.state}
            </p>
            <p className="text-xs text-gray-500">
              {new Date(openHouse.startTime).toLocaleDateString()} • {' '}
              {new Date(openHouse.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {' '}
              {new Date(openHouse.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          <VisitorLogSection
            openHouseId={openHouse.id}
            onAddContact={onAddContact}
            onViewContact={handleViewContact}
          />
        </div>
      </div>

      {/* Contact Details Modal */}
      <ContactDetailsModal
        isOpen={isContactDetailsOpen}
        onClose={handleCloseContactDetails}
        contact={selectedContact}
        onContactUpdated={() => {
          // Optionally refresh visitor data if contact is updated
        }}
        onContactDeleted={() => {
          handleCloseContactDetails();
          // Optionally refresh visitor data if contact is deleted
        }}
        onEditContact={() => {
          // For now, just close the modal - editing should be done from contacts page
          handleCloseContactDetails();
        }}
      />
    </div>
  );
};

export default VisitorLogModal;
