import React, { useState, useEffect } from 'react';
import { useOrg } from '../context/OrgContext';
import { Shield, ArrowLeft, Plus, Save, X, ExternalLink, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

interface AuthProvider {
  id: string;
  type: string;
  name: string;
  issuer_url: string;
  client_id: string;
  client_secret_enc: string; // Will show as ********
  is_active: boolean;
}

const SettingsAuth: React.FC = () => {
  const { orgId } = useOrg();
  const navigate = useNavigate();
  const [providers, setProviders] = useState<AuthProvider[]>([]);
  const [isAdding, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: 'Okta SSO',
    issuer_url: '',
    client_id: '',
    client_secret: '',
  });

  useEffect(() => {
    if (!orgId) return;
    fetchProviders();
  }, [orgId]);

  const fetchProviders = async () => {
    try {
      const data = await api.get('/settings/auth-providers', { 'X-Org-ID': orgId! });
      setProviders(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;

    try {
      await api.post('/settings/auth-providers', {
        ...formData,
        type: 'okta'
      }, { 'X-Org-ID': orgId });
      
      setFormData({ name: 'Okta SSO', issuer_url: '', client_id: '', client_secret: '' });
      setIsRegistering(false);
      fetchProviders();
    } catch (err) {
      alert('Failed to save configuration');
    }
  };

  if (!orgId) return <div className="p-8 text-center">Please select an organization.</div>;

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
            <Shield className="text-blue-600" />
            Authentication
          </h1>
          <p className="text-gray-600 mt-1">Configure single sign-on and identity providers.</p>
        </div>
        {!isAdding && (
          <button 
            onClick={() => setIsRegistering(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 flex items-center gap-2"
          >
            <Plus size={18} />
            Add Provider
          </button>
        )}
      </div>

      {isAdding && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-8 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
            <h2 className="font-bold text-gray-900">Add Okta Configuration</h2>
            <button onClick={() => setIsRegistering(false)} className="text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSave} className="p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Display Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Issuer URL (Okta Domain)</label>
                <input
                  type="url"
                  placeholder="https://dev-12345.okta.com"
                  value={formData.issuer_url}
                  onChange={e => setFormData({ ...formData, issuer_url: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Client ID</label>
                <input
                  type="text"
                  value={formData.client_id}
                  onChange={e => setFormData({ ...formData, client_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Client Secret</label>
                <div className="relative">
                  <input
                    type="password"
                    value={formData.client_secret}
                    onChange={e => setFormData({ ...formData, client_secret: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 pr-10"
                    required
                  />
                  <Lock size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
                <p className="text-[10px] text-gray-500 mt-1">This will be encrypted before storage.</p>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
              <h4 className="text-sm font-bold text-blue-800 mb-1">Redirect URI</h4>
              <p className="text-xs text-blue-700 mb-2">Configure this URL in your Okta Application settings:</p>
              <div className="bg-white px-3 py-2 rounded border border-blue-200 font-mono text-[10px] flex justify-between items-center">
                <span>{window.location.origin}/login/callback</span>
                <ExternalLink size={12} className="text-blue-400" />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setIsRegistering(false)}
                className="px-6 py-2 rounded-lg font-medium text-gray-700 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-blue-600 text-white px-8 py-2 rounded-lg font-medium hover:bg-blue-700 shadow-sm flex items-center gap-2"
              >
                <Save size={18} />
                Save Provider
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <div className="text-center p-8 text-gray-500">Loading configurations...</div>
        ) : providers.length === 0 ? (
          <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 p-12 text-center">
            <Shield size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No Auth Providers</h3>
            <p className="text-gray-500 mt-1 max-w-xs mx-auto">Connect your organization to Okta or another identity provider to enable SSO.</p>
          </div>
        ) : (
          providers.map(p => (
            <div key={p.id} className="bg-white rounded-xl border border-gray-200 p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center font-bold">
                  {p.type.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{p.name}</h3>
                  <div className="flex gap-4 text-xs text-gray-500 mt-1 font-mono">
                    <span>ID: {p.client_id}</span>
                    <span>URL: {p.issuer_url}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                  {p.is_active ? 'Active' : 'Inactive'}
                </span>
                {/* Future: Edit/Delete buttons */}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default SettingsAuth;
