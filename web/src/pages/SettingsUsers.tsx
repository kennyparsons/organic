import React, { useState, useEffect } from 'react';
import { useOrg } from '../context/OrgContext';
import { Users, ArrowLeft, Trash2, Mail, Clock, Plus, Pencil } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import ConfirmationModal from '../components/ConfirmationModal';

interface OrgUser {
  id: string;
  email: string;
  name: string;
  role: string;
  last_login_at: string | null;
}

const SettingsUsers: React.FC = () => {
  const { orgId } = useOrg();
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<OrgUser[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State
  const [userToDelete, setUserToDelete] = useState<OrgUser | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  useEffect(() => {
    // If not global admin and no org, return. 
    // But if we are Global Admin, we load users regardless of orgId.
    // We check permissions on backend.
    fetchUsers();
  }, [orgId]);

  const fetchUsers = async () => {
    try {
      const headers: Record<string, string> = {};
      if (orgId) headers['X-Org-ID'] = orgId;
      
      const data = await api.get('/settings/users', headers);
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = (user: OrgUser) => {
    setUserToDelete(user);
    setIsDeleteModalOpen(true);
  };

  const handleRemove = async () => {
    if (!userToDelete) return;
    
    try {
      // ALWAYS Global User Delete
      await api.delete(`/settings/users/${userToDelete.id}`);
      
      setUsers(users.filter(u => u.id !== userToDelete.id));
      setIsDeleteModalOpen(false);
      setUserToDelete(null);
    } catch (err) {
      alert('Failed to remove user');
    }
  };

  // Determine if I am a Global Admin based on the fresh list data
  const me = users.find(u => u.id === currentUser?.id);
  const amIGlobalAdmin = (me as any)?.is_global_admin;

  if (!orgId && !amIGlobalAdmin && !loading) return <div className="p-8 text-center">Please select an organization.</div>;

  return (
    <div className="space-y-6">
      <button 
        onClick={() => navigate('/settings')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft size={20} />
        Back to Settings
      </button>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Users className="text-blue-600" />
            User Management
            {!orgId && <span className="text-sm font-normal text-gray-500 ml-2">(Global View)</span>}
          </h1>
          <p className="text-gray-600 mt-1">Manage users and permissions.</p>
        </div>
        <button 
          onClick={() => navigate('/settings/users/new')}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus size={18} />
          Add User
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Activity</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500 text-sm">Loading users...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500 text-sm">No users found.</td></tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-xs">
                        {u.name?.charAt(0) || u.email.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">{u.name || 'Unnamed User'}</div>
                        <div className="text-xs text-gray-500 flex items-center gap-1">
                          <Mail size={10} /> {u.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {/* If we are in Org Context, show Org Role. If Global, show Global Role? */
                     (u as any).is_global_admin ? (
                       <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider">
                         Global Admin
                       </span>
                     ) : u.role ? (
                       <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider">
                         {u.role}
                       </span>
                     ) : (
                        <span className="text-gray-400 text-xs italic">User</span>
                     )
                    }
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500">
                    {u.last_login_at ? (
                      <div className="flex items-center gap-1">
                        <Clock size={12} />
                        {new Date(u.last_login_at).toLocaleDateString()}
                      </div>
                    ) : 'Never'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => navigate(`/settings/users/${u.id}`)}
                        className="text-gray-400 hover:text-blue-600 p-1"
                        title="Edit user"
                      >
                        <Pencil size={18} />
                      </button>
                      {u.id !== currentUser?.id && (
                        <button 
                          onClick={() => confirmDelete(u)}
                          className="text-gray-400 hover:text-red-600 p-1"
                          title="Delete User Permanently"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        title="Delete User Permanently"
        message={`Are you sure you want to PERMANENTLY delete "${userToDelete?.name || userToDelete?.email}" from the application? This will remove their access to ALL organizations and delete their account data.`}
        confirmText="Delete Account"
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleRemove}
        isDangerous={true}
      />
    </div>
  );
};

export default SettingsUsers;