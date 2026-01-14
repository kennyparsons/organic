import React, { useState, useEffect } from 'react';
import { useOrg } from '../context/OrgContext';
import { Building2, Plus, ChevronRight, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

interface Organization {
  id: string;
  name: string;
  domain_allowlist: string[];
}

const SettingsOrganizations: React.FC = () => {
  const { orgId } = useOrg();
  const navigate = useNavigate();
  const [orgs, setOrgs] = useState<Organization[]>([]);

  useEffect(() => {
    fetchOrgs();
  }, []);

  const fetchOrgs = () => {
    api.get('/organizations')
      .then(data => setOrgs(data))
      .catch(console.error);
  };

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
          <h1 className="text-3xl font-bold text-gray-900">Organizations</h1>
          <p className="text-gray-600 mt-1">Manage your organizations and workspaces.</p>
        </div>
        <button 
          onClick={() => navigate('/settings/organizations/new')}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-sm"
        >
          <Plus size={20} />
          Create Organization
        </button>
      </div>

      <div className="max-w-3xl">
        {/* Organization Switcher */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Building2 size={20} className="text-blue-600" />
              Your Organizations
            </h2>
          </div>
          <div className="divide-y divide-gray-100">
            {orgs.map(org => (
              <div
                key={org.id}
                className="w-full px-6 py-4 hover:bg-gray-50 flex items-center justify-between group transition-colors cursor-pointer"
                onClick={() => navigate(`/settings/organizations/${org.id}`)}
              >
                <div className="flex-1 flex items-center gap-3">
                   <div className={`h-2 w-2 rounded-full ${org.id === orgId ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                   <span className={`font-medium ${org.id === orgId ? 'text-gray-900' : 'text-gray-600'}`}>
                    {org.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {org.id === orgId && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                      Active
                    </span>
                  )}
                  <ChevronRight size={16} className="text-gray-400 group-hover:text-blue-600" />
                </div>
              </div>
            ))}
            {orgs.length === 0 && (
              <div className="p-12 text-center">
                <p className="text-gray-500 mb-4">No organizations found.</p>
                <button 
                  onClick={() => navigate('/settings/organizations/new')}
                  className="text-blue-600 font-medium hover:underline"
                >
                  Create your first organization
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default SettingsOrganizations;