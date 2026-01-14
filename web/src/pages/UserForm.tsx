import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { User, ArrowLeft, Save, Building2, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';

interface OrgAssignment {
  orgId: string;
  orgName: string;
  role: string;
}

interface OrgUser {
  id: string;
  email: string;
  name: string;
  is_global_admin: boolean;
  assignments: OrgAssignment[];
}

interface Organization {
  id: string;
  name: string;
}

const UserForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>(); // If ID, edit mode
  
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    password: '',
    is_global_admin: false,
  });
  
  const [assignments, setAssignments] = useState<OrgAssignment[]>([]);
  const [allOrgs, setAllOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(!!id);

  // New Assignment State
  const [newAssignmentOrg, setNewAssignmentOrg] = useState('');
  const [newAssignmentRole, setNewAssignmentRole] = useState('viewer');

  const isEditMode = !!id;

  useEffect(() => {
    // Fetch All Orgs for dropdown
    api.get('/organizations')
      .then(setAllOrgs)
      .catch(console.error);

    // Fetch User if Editing
    if (isEditMode) {
      api.get(`/settings/users/${id}`)
        .then((user: OrgUser) => {
          setFormData({
            email: user.email,
            name: user.name,
            password: '',
            is_global_admin: user.is_global_admin,
          });
          setAssignments(user.assignments || []);
          setInitialLoading(false);
        })
        .catch(console.error);
    }
  }, [id, isEditMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isEditMode) {
        await api.put(`/settings/users/${id}`, {
          name: formData.name,
          is_global_admin: formData.is_global_admin
        });
      } else {
        await api.post('/settings/users', formData);
      }
      navigate('/settings/users');
    } catch (err) {
      alert('Failed to save user');
    } finally {
      setLoading(false);
    }
  };

  const handleAddAssignment = async () => {
    if (!newAssignmentOrg) return;
    if (!isEditMode) {
      alert('Please save the user first before adding assignments.');
      return;
    }

    try {
      await api.post(`/settings/users/${id}/assignments`, {
        orgId: newAssignmentOrg,
        role: newAssignmentRole
      });
      
      const orgName = allOrgs.find(o => o.id === newAssignmentOrg)?.name || 'Unknown';
      setAssignments([...assignments, { orgId: newAssignmentOrg, orgName, role: newAssignmentRole }]);
      setNewAssignmentOrg('');
    } catch (err) {
      alert('Failed to add assignment');
    }
  };

  const handleRemoveAssignment = async (orgId: string) => {
    if (!confirm('Remove access to this organization?')) return;
    try {
      await api.delete(`/settings/users/${id}/assignments/${orgId}`);
      setAssignments(assignments.filter(a => a.orgId !== orgId));
    } catch (err) {
      alert('Failed to remove assignment');
    }
  };

  if (initialLoading) return <div className="p-8 text-center">Loading user...</div>;

  return (
    <div className="space-y-6">
      <button 
        onClick={() => navigate('/settings/users')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft size={20} />
        Back to Users
      </button>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden max-w-3xl mx-auto">
        <div className="px-8 py-6 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <User size={24} className="text-blue-600" />
            {isEditMode ? 'Edit User' : 'Create User'}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          {/* Identity Section */}
          <section className="space-y-6">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b border-gray-100 pb-2">
              Identity & Global Roles
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  disabled={isEditMode}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                  required
                />
              </div>
              {!isEditMode && (
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Leave empty for Okta-only users"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Only required for local break-glass accounts.</p>
                </div>
              )}
              
              <div className="md:col-span-2">
                <label className="flex items-center gap-3 p-4 border border-blue-100 bg-blue-50 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_global_admin}
                    onChange={e => setFormData({ ...formData, is_global_admin: e.target.checked })}
                    className="h-5 w-5 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <div>
                    <span className="block font-medium text-gray-900">Global Super Admin</span>
                    <span className="block text-xs text-gray-500">Grants full access to ALL organizations and platform settings.</span>
                  </div>
                </label>
              </div>
            </div>
          </section>

          {/* Org Assignments Section */}
          {isEditMode && (
            <section className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                  <Building2 size={16} /> Organization Access
                </h3>
              </div>

              <div className="bg-gray-50 rounded-lg border border-gray-200 p-4 space-y-4">
                {assignments.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">No specific organization assignments.</p>
                ) : (
                  <div className="space-y-2">
                    {assignments.map(assignment => (
                      <div key={assignment.orgId} className="flex items-center justify-between bg-white p-3 rounded border border-gray-200 shadow-sm">
                        <div>
                          <span className="font-medium text-gray-900">{assignment.orgName}</span>
                          <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded uppercase font-bold">
                            {assignment.role}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveAssignment(assignment.orgId)}
                          className="text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-4 border-t border-gray-200">
                  <label className="block text-xs font-medium text-gray-500 mb-2 uppercase">Grant Access</label>
                  <div className="flex gap-2">
                    <select
                      value={newAssignmentOrg}
                      onChange={e => setNewAssignmentOrg(e.target.value)}
                      className="flex-1 text-sm border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Organization...</option>
                      {allOrgs.filter(o => !assignments.find(a => a.orgId === o.id)).map(org => (
                        <option key={org.id} value={org.id}>{org.name}</option>
                      ))}
                    </select>
                    <select
                      value={newAssignmentRole}
                      onChange={e => setNewAssignmentRole(e.target.value)}
                      className="w-32 text-sm border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="viewer">Viewer</option>
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                      <option value="owner">Owner</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleAddAssignment}
                      disabled={!newAssignmentOrg}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          <div className="flex justify-end gap-3 pt-6 border-t border-gray-100">
            <button
              type="button"
              onClick={() => navigate('/settings/users')}
              className="px-6 py-2 rounded-lg font-medium text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !!newAssignmentOrg}
              title={newAssignmentOrg ? "Please add the pending assignment first" : ""}
              className="bg-blue-600 text-white px-8 py-2 rounded-lg font-medium hover:bg-blue-700 shadow-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save size={18} />
              {loading ? 'Saving...' : 'Save Identity'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserForm;
