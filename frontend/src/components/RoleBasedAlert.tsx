import React from 'react';
import { useAuthStore } from '../stores/authStore';

const RoleBasedAlert: React.FC = () => {
  const { user } = useAuthStore();

  if (!user) return null;

  return (
    <div className={`p-3 rounded-lg mb-4 ${
      user.role === 'admin' 
        ? 'bg-green-50 border border-green-200' 
        : 'bg-blue-50 border border-blue-200'
    }`}>
      <div className="flex items-center">
        <span className="text-lg mr-2">
          {user.role === 'admin' ? '🔧' : '👁️'}
        </span>
        <div className="flex-1">
          <p className={`text-sm font-medium ${
            user.role === 'admin' ? 'text-green-800' : 'text-blue-800'
          }`}>
            {user.role === 'admin' 
              ? 'Admin Mode: You can edit, delete, and manage all content'
              : 'Student Mode: You have read-only access to view locations and events'
            }
          </p>
          <p className={`text-xs mt-1 ${
            user.role === 'admin' ? 'text-green-600' : 'text-blue-600'
          }`}>
            {user.role === 'admin' 
              ? 'Click on any location or event to see edit options'
              : 'Login as admin to access management features'
            }
          </p>
        </div>
      </div>
    </div>
  );
};

export default RoleBasedAlert;