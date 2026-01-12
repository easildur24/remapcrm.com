import React, { useState, useEffect } from 'react';
import { PlusIcon, UsersIcon } from '@heroicons/react/24/outline';
import { OpenHouseVisitor } from '../types';
import { useAuth } from '../contexts/AuthContext';
import VisitorLogEntry from './VisitorLogEntry';
import AddContactModal from './AddContactModal';

interface VisitorLogProps {
  openHouseId: string;
}

const VisitorLog: React.FC<VisitorLogProps> = ({ openHouseId }) => {
  const { token } = useAuth();
  const [visitors, setVisitors] = useState<OpenHouseVisitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewEntry, setShowNewEntry] = useState(false);
  const [isAddContactModalOpen, setIsAddContactModalOpen] = useState(false);
  const [prePopulateData, setPrePopulateData] = useState<{
    name: string;
    phone: string;
    email: string;
    notes: string;
  } | null>(null);

  // Fetch visitors for this open house
  useEffect(() => {
    const fetchVisitors = async () => {
      if (!token) return;
      
      try {
        const response = await fetch(`/api/open-houses/${openHouseId}/visitors`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        
        if (response.ok) {
          const data = await response.json();
          setVisitors(data);
        }
      } catch (error) {
        console.error('Error fetching visitors:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchVisitors();
  }, [openHouseId, token]);

  const handleVisitorSaved = (savedVisitor: OpenHouseVisitor) => {
    setVisitors(prev => {
      const existing = prev.find(v => v.id === savedVisitor.id);
      if (existing) {
        // Update existing
        return prev.map(v => v.id === savedVisitor.id ? savedVisitor : v);
      } else {
        // Add new
        return [...prev, savedVisitor];
      }
    });
    setShowNewEntry(false);
  };

  const handleVisitorDeleted = (visitorId: string) => {
    setVisitors(prev => prev.filter(v => v.id !== visitorId));
  };

  const handleAddContact = (visitorData: { name: string; phone: string; email: string; notes: string }) => {
    setPrePopulateData(visitorData);
    setIsAddContactModalOpen(true);
  };

  const handleContactAdded = () => {
    setIsAddContactModalOpen(false);
    setPrePopulateData(null);
    // Optionally refresh visitors or show success message
  };

  if (loading) {
    return (
      <div className="text-center py-4">
        <div className="text-sm text-gray-500">Loading visitor log...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <UsersIcon className="w-5 h-5 text-gray-400" />
          <h3 className="text-lg font-semibold text-gray-900">
            Visitor Log ({visitors.length})
          </h3>
        </div>
        <button
          onClick={() => setShowNewEntry(true)}
          className="flex items-center px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          <PlusIcon className="w-4 h-4 mr-1" />
          Add Visitor
        </button>
      </div>

      <div className="space-y-4">
        {/* Existing visitors */}
        {visitors.map((visitor) => (
          <VisitorLogEntry
            key={visitor.id}
            visitor={visitor}
            openHouseId={openHouseId}
            onVisitorSaved={handleVisitorSaved}
            onVisitorDeleted={handleVisitorDeleted}
            onAddContact={handleAddContact}
          />
        ))}

        {/* New visitor entry */}
        {showNewEntry && (
          <VisitorLogEntry
            openHouseId={openHouseId}
            onVisitorSaved={handleVisitorSaved}
            onVisitorDeleted={handleVisitorDeleted}
            onAddContact={handleAddContact}
          />
        )}

        {/* Empty state */}
        {visitors.length === 0 && !showNewEntry && (
          <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
            <UsersIcon className="mx-auto h-8 w-8 text-gray-400 mb-2" />
            <p className="text-sm text-gray-500">No visitors logged yet</p>
            <p className="text-xs text-gray-400 mt-1">Click "Add Visitor" to start tracking open house attendees</p>
          </div>
        )}
      </div>

      {/* Add Contact Modal with pre-populated data */}
      {prePopulateData && (
        <AddContactModal
          isOpen={isAddContactModalOpen}
          onClose={() => {
            setIsAddContactModalOpen(false);
            setPrePopulateData(null);
          }}
          onContactAdded={handleContactAdded}
          prePopulateData={{
            firstName: prePopulateData.name.split(' ')[0] || '',
            lastName: prePopulateData.name.split(' ').slice(1).join(' ') || '',
            email: prePopulateData.email,
            phone: prePopulateData.phone,
            // Add notes as a contact tag or in a notes field if we add one
          }}
        />
      )}
    </div>
  );
};

export default VisitorLog;
