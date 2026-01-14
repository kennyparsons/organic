import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useOrg } from '../context/OrgContext';
import { Building2, ArrowLeft, Save, X, Globe } from 'lucide-react';
import { api } from '../lib/api';

const OrgForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>(); // If ID exists, we are in Edit mode
  const { setOrgId } = useOrg();
  const [name, setName] = useState('');
  const [domains, setDomains] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(!!id);

  const isEditMode = !!id;

  useEffect(() => {
    if (isEditMode) {
      // Fetch existing org data
      api.get('/organizations')
        .then((data: any[]) => {
          const found = data.find(o => o.id === id);
          if (found) {
            setName(found.name);
            setDomains((found.domain_allowlist || []).join(', '));
          } else {
            alert('Organization not found');
            navigate('/settings/organizations');
          }
          setInitialLoading(false);
        })
        .catch(err => {
          console.error(err);
          setInitialLoading(false);
        });
    }
  }, [id, isEditMode, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    try {
      const domainList = domains
        .split(',')
        .map(d => d.trim())
        .filter(d => d.length > 0);

      const endpoint = isEditMode 
        ? `/organizations/${id}`
        : '/organizations';
      
      const payload = { 
        name, 
        domain_allowlist: domainList 
      };

      const savedOrg = isEditMode
        ? await api.put(endpoint, payload)
        : await api.post(endpoint, payload);
      
      if (!isEditMode) {
        setOrgId(savedOrg.id); // Switch context only on create
      }
      
      navigate(`/settings/organizations/${savedOrg.id}`);
    } catch (error) {
      console.error(error);
      alert('Failed to save organization');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return <div className="p-8 text-center text-gray-500">Loading organization details...</div>;
  }

  return (
    <div className="space-y-6">
      <button 
        onClick={() => navigate(isEditMode ? `/settings/organizations/${id}` : '/settings/organizations')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft size={20} />
        Back to {isEditMode ? 'Detail' : 'Organizations'}
      </button>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden max-w-2xl">
        <div className="px-8 py-6 border-b border-gray-200 bg-gray-50/50">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Building2 size={24} className="text-blue-600" />
            {isEditMode ? 'Edit Organization' : 'Create New Organization'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {isEditMode ? 'Update your workspace details.' : 'Set up a new workspace for your team.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {/* Name Input */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wider">
              Organization Name
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Acme Corp"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-lg"
              required
            />
          </div>

          {/* Domains Input */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wider flex items-center gap-2">
              <Globe size={16} className="text-gray-400" />
              Allowed Domains
            </label>
            <input
              type="text"
              value={domains}
              onChange={(e) => setDomains(e.target.value)}
              placeholder="e.g. acme.com, organic.io"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-base"
            />
            <p className="mt-2 text-sm text-gray-500">
              Optional. Separate multiple domains with commas.
            </p>
          </div>

          <div className="pt-6 border-t border-gray-100 flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate(isEditMode ? `/settings/organizations/${id}` : '/settings/organizations')}
              className="px-6 py-2 rounded-lg font-medium text-gray-700 hover:bg-gray-100 transition-colors flex items-center gap-2"
            >
              <X size={18} />
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white px-8 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
            >
              <Save size={18} />
              {loading ? 'Saving...' : (isEditMode ? 'Update Organization' : 'Create Organization')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrgForm;
