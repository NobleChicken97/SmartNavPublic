import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

interface DashboardStats {
  totalLocations: number;
  totalEvents: number;
  totalUsers: number;
  upcomingEvents: number;
}

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalLocations: 0,
    totalEvents: 0,
    totalUsers: 0,
    upcomingEvents: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      // Simulate API calls - replace with actual API endpoints
      const mockStats = {
        totalLocations: 25,
        totalEvents: 12,
        totalUsers: 156,
        upcomingEvents: 8
      };
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      setStats(mockStats);
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      toast.error('Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Locations',
      value: stats.totalLocations,
      icon: '📍',
      color: 'bg-blue-500',
      change: '+5 this month'
    },
    {
      title: 'Total Events',
      value: stats.totalEvents,
      icon: '📅',
      color: 'bg-green-500',
      change: '+3 this week'
    },
    {
      title: 'Registered Users',
      value: stats.totalUsers,
      icon: '👥',
      color: 'bg-purple-500',
      change: '+12 this week'
    },
    {
      title: 'Upcoming Events',
      value: stats.upcomingEvents,
      icon: '🎯',
      color: 'bg-orange-500',
      change: 'Next 7 days'
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
        <p className="text-gray-600">Welcome to the Smart Navigator admin panel</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => (
          <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{card.title}</p>
                <p className="text-3xl font-bold text-gray-900">{card.value}</p>
                <p className="text-sm text-gray-500 mt-1">{card.change}</p>
              </div>
              <div className={`${card.color} p-3 rounded-full`}>
                <span className="text-white text-xl">{card.icon}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="flex items-center justify-center p-4 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100 transition-colors">
            <span className="mr-2 text-xl">📍</span>
            <span className="font-medium text-blue-700">Add New Location</span>
          </button>
          <button className="flex items-center justify-center p-4 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition-colors">
            <span className="mr-2 text-xl">📅</span>
            <span className="font-medium text-green-700">Create Event</span>
          </button>
          <button className="flex items-center justify-center p-4 bg-purple-50 rounded-lg border border-purple-200 hover:bg-purple-100 transition-colors">
            <span className="mr-2 text-xl">📊</span>
            <span className="font-medium text-purple-700">View Reports</span>
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
        <div className="space-y-3">
          <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
            <span className="text-lg">📍</span>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">New location added</p>
              <p className="text-xs text-gray-500">Computer Lab 3 - Academic Block B</p>
            </div>
            <span className="text-xs text-gray-400">2 hours ago</span>
          </div>
          <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
            <span className="text-lg">📅</span>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">Event created</p>
              <p className="text-xs text-gray-500">AI Workshop - 50 participants registered</p>
            </div>
            <span className="text-xs text-gray-400">5 hours ago</span>
          </div>
          <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
            <span className="text-lg">👥</span>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">New user registrations</p>
              <p className="text-xs text-gray-500">12 new students joined today</p>
            </div>
            <span className="text-xs text-gray-400">1 day ago</span>
          </div>
        </div>
      </div>

      {/* System Status */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">System Status</h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Database</span>
            <span className="flex items-center text-sm text-green-600">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
              Online
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">API Server</span>
            <span className="flex items-center text-sm text-green-600">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
              Healthy
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Authentication</span>
            <span className="flex items-center text-sm text-green-600">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
              Active
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;