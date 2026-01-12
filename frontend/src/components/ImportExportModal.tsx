import React, { useState } from 'react';
import { 
  XMarkIcon, 
  ArrowUpTrayIcon, 
  ArrowDownTrayIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { Contact } from '../types';

interface ImportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  contacts: Contact[];
  onContactsImported: () => void;
}

interface ImportResult {
  success: number;
  errors: string[];
  total: number;
}

const ImportExportModal: React.FC<ImportExportModalProps> = ({ 
  isOpen, 
  onClose, 
  contacts, 
  onContactsImported 
}) => {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState<'import' | 'export'>('export');
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  if (!isOpen) return null;

  const exportToCSV = () => {
    if (contacts.length === 0) return;

    const headers = [
      'First Name',
      'Last Name', 
      'Email',
      'Phone',
      'First Street',
      'First Street 2',
      'First City',
      'First State',
      'First ZIP',
      'First Country',
      'First Type',
      'First Tags',
      'All Addresses Count',
      'Created Date'
    ];

    const csvData = contacts.map(contact => {
      const firstAddr = contact.addresses && contact.addresses.length > 0 ? contact.addresses[0] : null;
      return [
        contact.firstName,
        contact.lastName,
        contact.email,
        contact.phone,
        firstAddr?.street || '',
        firstAddr?.street2 || '',
        firstAddr?.city || '',
        firstAddr?.state || '',
        firstAddr?.zipCode || '',
        firstAddr?.country || '',
        firstAddr?.type || '',
        firstAddr?.tags?.join(', ') || '',
        contact.addresses.length.toString(),
        new Date(contact.createdAt).toLocaleDateString()
      ];
    });

    const csvContent = [headers, ...csvData]
      .map(row => row.map(field => `"${field.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `remapcrm-contacts-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToJSON = () => {
    if (contacts.length === 0) return;

    const exportData = {
      exportDate: new Date().toISOString(),
      version: '1.0',
      contactCount: contacts.length,
      contacts: contacts.map(contact => ({
        firstName: contact.firstName,
        lastName: contact.lastName,
        email: contact.email,
        phone: contact.phone,
        addresses: contact.addresses.map(addr => ({
          street: addr.street,
          street2: addr.street2,
          city: addr.city,
          state: addr.state,
          zipCode: addr.zipCode,
          country: addr.country,
          type: addr.type,
          tags: addr.tags
        }))
      }))
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
      type: 'application/json;charset=utf-8;' 
    });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `remapcrm-contacts-${new Date().toISOString().split('T')[0]}.json`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setImportResult(null);
    }
  };

  const parseCSV = (csvText: string): any[] => {
    const lines = csvText.split('\n').filter(line => line.trim());
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
    const data = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.replace(/"/g, '').trim());
      const row: any = {};
      
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      
      data.push(row);
    }

    return data;
  };

  const importContacts = async () => {
    if (!selectedFile || !token) return;

    setIsProcessing(true);
    const result: ImportResult = { success: 0, errors: [], total: 0 };

    try {
      const text = await selectedFile.text();
      let contactsData: any[] = [];

      if (selectedFile.name.endsWith('.json')) {
        const jsonData = JSON.parse(text);
        contactsData = jsonData.contacts || [];
      } else if (selectedFile.name.endsWith('.csv')) {
        const csvData = parseCSV(text);
        contactsData = csvData.map(row => ({
          firstName: row['First Name'] || '',
          lastName: row['Last Name'] || '',
          email: row['Email'] || '',
          phone: row['Phone'] || '',
          addresses: [{
            street: row['Primary Street'] || '',
            street2: row['Primary Street 2'] || '',
            city: row['Primary City'] || '',
            state: row['Primary State'] || '',
            zipCode: row['Primary ZIP'] || '',
            country: row['Primary Country'] || 'US',
            type: row['Primary Type'] || 'home',
            label: row['Primary Label'] || '',
            isPrimary: true
          }].filter(addr => addr.street && addr.city && addr.state && addr.zipCode)
        }));
      }

      result.total = contactsData.length;

      for (const contactData of contactsData) {
        try {
          // Validate required fields
          if (!contactData.firstName || !contactData.lastName || !contactData.email || !contactData.phone) {
            result.errors.push(`Skipped contact: Missing required fields (${contactData.firstName} ${contactData.lastName})`);
            continue;
          }

          if (!contactData.addresses || contactData.addresses.length === 0) {
            result.errors.push(`Skipped contact: No valid addresses (${contactData.firstName} ${contactData.lastName})`);
            continue;
          }

          const response = await fetch('/api/contacts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(contactData),
          });

          if (response.ok) {
            result.success++;
          } else {
            const errorData = await response.json();
            result.errors.push(`Failed to import ${contactData.firstName} ${contactData.lastName}: ${errorData.error}`);
          }
        } catch (error) {
          result.errors.push(`Error importing ${contactData.firstName} ${contactData.lastName}: ${error}`);
        }
      }

      setImportResult(result);
      if (result.success > 0) {
        onContactsImported();
      }
    } catch (error) {
      result.errors.push(`File parsing error: ${error}`);
      setImportResult(result);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-900">Import / Export Contacts</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab('export')}
            className={`flex-1 py-3 px-4 text-sm font-medium ${
              activeTab === 'export'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <ArrowDownTrayIcon className="w-4 h-4 inline mr-2" />
            Export Contacts
          </button>
          <button
            onClick={() => setActiveTab('import')}
            className={`flex-1 py-3 px-4 text-sm font-medium ${
              activeTab === 'import'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <ArrowUpTrayIcon className="w-4 h-4 inline mr-2" />
            Import Contacts
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'export' ? (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Export Your Contacts</h3>
                <p className="text-gray-600 mb-4">
                  Download your contacts in CSV or JSON format. You currently have <strong>{contacts.length}</strong> contacts.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center mb-3">
                    <DocumentTextIcon className="w-8 h-8 text-green-600 mr-3" />
                    <div>
                      <h4 className="font-medium text-gray-900">CSV Format</h4>
                      <p className="text-sm text-gray-500">Excel compatible</p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Export as CSV for use in Excel, Google Sheets, or other spreadsheet applications.
                  </p>
                  <button
                    onClick={exportToCSV}
                    disabled={contacts.length === 0}
                    className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Download CSV
                  </button>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center mb-3">
                    <DocumentTextIcon className="w-8 h-8 text-blue-600 mr-3" />
                    <div>
                      <h4 className="font-medium text-gray-900">JSON Format</h4>
                      <p className="text-sm text-gray-500">Complete data backup</p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Export as JSON with all contact details and addresses preserved.
                  </p>
                  <button
                    onClick={exportToJSON}
                    disabled={contacts.length === 0}
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Download JSON
                  </button>
                </div>
              </div>

              {contacts.length === 0 && (
                <div className="text-center py-8">
                  <ExclamationTriangleIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No contacts to export. Add some contacts first!</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Import Contacts</h3>
                <p className="text-gray-600 mb-4">
                  Upload a CSV or JSON file to import contacts. Make sure your file includes the required fields.
                </p>
              </div>

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                <div className="text-center">
                  <ArrowUpTrayIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <div className="mb-4">
                    <label className="cursor-pointer">
                      <span className="text-blue-600 hover:text-blue-700 font-medium">
                        Choose a file
                      </span>
                      <input
                        type="file"
                        accept=".csv,.json"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                    </label>
                    <span className="text-gray-500"> or drag and drop</span>
                  </div>
                  <p className="text-sm text-gray-500">CSV or JSON files only</p>
                </div>
              </div>

              {selectedFile && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-blue-900">Selected File:</p>
                      <p className="text-blue-700">{selectedFile.name}</p>
                      <p className="text-sm text-blue-600">
                        {(selectedFile.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <button
                      onClick={importContacts}
                      disabled={isProcessing}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {isProcessing ? 'Importing...' : 'Import Contacts'}
                    </button>
                  </div>
                </div>
              )}

              {importResult && (
                <div className={`border rounded-lg p-4 ${
                  importResult.success > 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                }`}>
                  <div className="flex items-center mb-3">
                    {importResult.success > 0 ? (
                      <CheckCircleIcon className="w-6 h-6 text-green-600 mr-2" />
                    ) : (
                      <ExclamationTriangleIcon className="w-6 h-6 text-red-600 mr-2" />
                    )}
                    <h4 className="font-medium">Import Results</h4>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <p>
                      <strong>Total processed:</strong> {importResult.total}
                    </p>
                    <p className="text-green-700">
                      <strong>Successfully imported:</strong> {importResult.success}
                    </p>
                    {importResult.errors.length > 0 && (
                      <div>
                        <p className="text-red-700 font-medium">
                          Errors ({importResult.errors.length}):
                        </p>
                        <ul className="list-disc list-inside text-red-600 max-h-32 overflow-y-auto">
                          {importResult.errors.map((error, index) => (
                            <li key={index}>{error}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">Required CSV Columns:</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• First Name, Last Name, Email, Phone (required)</li>
                  <li>• Primary Street, Primary City, Primary State, Primary ZIP (required for address)</li>
                  <li>• Primary Street 2, Primary Country, Primary Type, Primary Label (optional)</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImportExportModal;
