import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  UserGroupIcon, 
  HomeIcon, 
  ChartBarIcon, 
  ShoppingCartIcon,
  CurrencyDollarIcon,
  MapPinIcon 
} from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';

const HomePage: React.FC = () => {
  const { token } = useAuth();
  const [stats, setStats] = useState({
    totalContacts: 0,
    buyerContacts: 0,
    sellerContacts: 0,
    propertiesTracked: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      if (!token) return;
      
      try {
        const response = await fetch('/api/dashboard/stats', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        
        if (response.ok) {
          const data = await response.json();
          setStats(data);
        }
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [token]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Hero Section */}
      <div className="text-center mb-16">
        <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl md:text-6xl">
          Welcome to <span className="text-blue-600">RemapCRM</span>
        </h1>
        <p className="mt-6 max-w-2xl mx-auto text-xl text-gray-600">
          The modern CRM platform designed specifically for real estate professionals. 
          Manage your contacts, track properties, and grow your business efficiently.
        </p>
        <div className="mt-8">
          <Link
            to="/contacts"
            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
          >
            Get Started
            <UserGroupIcon className="ml-2 w-5 h-5" />
          </Link>
        </div>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
        <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mb-4">
            <UserGroupIcon className="w-6 h-6 text-blue-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Contact Management</h3>
          <p className="text-gray-600">
            Organize and manage all your real estate contacts in one place. Track leads, clients, and referral partners.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg mb-4">
            <MapPinIcon className="w-6 h-6 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Property Tracking</h3>
          <p className="text-gray-600">
            Keep track of multiple addresses and properties for each contact. Never lose important location data.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-lg mb-4">
            <ChartBarIcon className="w-6 h-6 text-purple-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Analytics & Reports</h3>
          <p className="text-gray-600">
            Get insights into your business performance with detailed analytics and customizable reports.
          </p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="bg-white rounded-lg shadow-md p-8 border border-gray-200">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
          Your CRM Dashboard
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mx-auto mb-3">
              <UserGroupIcon className="w-8 h-8 text-blue-600" />
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {loading ? '...' : stats.totalContacts}
            </div>
            <div className="text-sm text-gray-600">Total Contacts</div>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mx-auto mb-3">
              <HomeIcon className="w-8 h-8 text-green-600" />
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {loading ? '...' : stats.propertiesTracked}
            </div>
            <div className="text-sm text-gray-600">Properties Tracked</div>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center w-16 h-16 bg-orange-100 rounded-full mx-auto mb-3">
              <ShoppingCartIcon className="w-8 h-8 text-orange-600" />
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {loading ? '...' : stats.buyerContacts}
            </div>
            <div className="text-sm text-gray-600">Buyer Contacts</div>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mx-auto mb-3">
              <CurrencyDollarIcon className="w-8 h-8 text-purple-600" />
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {loading ? '...' : stats.sellerContacts}
            </div>
            <div className="text-sm text-gray-600">Seller Contacts</div>
          </div>
        </div>
      </div>

      {/* Call to Action */}
      <div className="text-center mt-16">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">
          Ready to streamline your real estate business?
        </h2>
        <p className="text-lg text-gray-600 mb-8">
          Start managing your contacts and properties more effectively today.
        </p>
        <Link
          to="/contacts"
          className="inline-flex items-center px-8 py-4 border border-transparent text-lg font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
        >
          Start Managing Contacts
          <UserGroupIcon className="ml-3 w-6 h-6" />
        </Link>
      </div>
    </div>
  );
};

export default HomePage;
