import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useOrg } from '../context/OrgContext';
import { Building2, Trash2, ArrowLeft, Pencil } from 'lucide-react';
import ConfirmationModal from '../components/ConfirmationModal';
import { api } from '../lib/api';

interface Organization {
  id: string;
  name: string;
  domain_allowlist: string[];
}

const OrgDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { orgId, setOrgId } = useOrg();
  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  useEffect(() => {
    // In a real app, we'd have a specific GET /organizations/:id endpoint
    // For now, we'll fetch all and find the one we need since our API is simple
    api.get('/organizations')
      .then((data: Organization[]) => {
        const found = data.find(o => o.id === id);
        if (found) {
          setOrg(found);
        } else {
          setError('Organization not found');
        }
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  const handleDelete = async () => {
    if (!org) return;
    
    try {
      await api.delete(`/organizations/${org.id}`);

      if (orgId === org.id) {
        setOrgId(''); // Clear selection if active org is deleted
      }
      navigate('/settings/organizations');
    } catch (error) {
      console.error(error);
      alert('Failed to delete organization');
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;
  if (error || !org) return <div className="p-8 text-center text-red-500">{error || 'Not Found'}</div>;

  return (
    <div className="space-y-6">
      <button 
        onClick={() => navigate('/settings/organizations')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft size={20} />
        Back to Organizations
      </button>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-200 flex justify-between items-start">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="h-12 w-12 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                <Building2 size={24} />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">{org.name}</h1>
            </div>
            <p className="text-gray-500 text-sm">ID: {org.id}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/settings/organizations/${org.id}/edit`)}
              className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              <Pencil size={16} />
              Edit Details
            </button>
            <button 
               onClick={() => setOrgId(org.id)}
               disabled={orgId === org.id}
               className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                 orgId === org.id 
                   ? 'bg-emerald-100 text-emerald-700 cursor-default' 
                   : 'bg-blue-600 text-white hover:bg-blue-700'
               }`}
            >
              {orgId === org.id ? 'Active Context' : 'Switch to this Org'}
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-8 space-y-8">
          <section>
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">General Information</h3>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-6">
              <div>
                <dt className="text-sm font-medium text-gray-500">Organization Name</dt>
                <dd className="mt-1 text-sm text-gray-900">{org.name}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Allowed Domains</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {org.domain_allowlist && org.domain_allowlist.length > 0 
                    ? org.domain_allowlist.join(', ') 
                    : <span className="text-gray-400 italic">No restrictions</span>}
                </dd>
              </div>
            </dl>
          </section>

          <section className="pt-8 border-t border-gray-100">
            <h3 className="text-sm font-bold text-red-600 uppercase tracking-wider mb-4">Danger Zone</h3>
            <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-100">
              <div>
                <h4 className="text-sm font-medium text-red-900">Delete Organization</h4>
                <p className="text-sm text-red-600 mt-1">
                  Once deleted, all resources and data will be permanently removed.
                </p>
              </div>
              <button
                onClick={() => setIsDeleteModalOpen(true)}
                className="bg-white border border-red-200 text-red-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-50 hover:border-red-300 transition-colors flex items-center gap-2"
              >
                <Trash2 size={16} />
                Delete Organization
              </button>
            </div>
          </section>
        </div>
      </div>

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title="Delete Organization?"
        message={
          <span>
            Are you sure you want to delete <strong>{org.name}</strong>? This action cannot be undone and will permanently delete ALL people and data associated with this organization.
          </span>
        }
        confirmText="Yes, Delete Organization"
        isDangerous={true}
      />
    </div>
  );
};

export default OrgDetail;
