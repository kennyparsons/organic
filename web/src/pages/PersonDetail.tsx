import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useOrg } from '../context/OrgContext';
import { ArrowLeft, Pencil, Mail, Phone, MapPin, Linkedin, Briefcase, User, GitBranch, Share2 } from 'lucide-react';
import { api } from '../lib/api';

interface Relationship {
  id: string;
  from_person_id: string;
  to_person_id: string;
  type: string;
  other_person: {
    id: string;
    name: string;
    title: string;
    email: string;
  };
}

interface Person {
  id: string;
  name: string;
  title: string;
  department: string;
  email: string;
  phone: string;
  location: string;
  linkedin_url: string;
  bio: string;
  effective_role: string;
  status: string;
  reportsTo: Relationship[];
  directReports: Relationship[];
}

const PersonDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { orgId } = useOrg();
  const [person, setPerson] = useState<Person | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orgId || !id) return;

    api.get(`/people/${id}`, { 'X-Org-ID': orgId })
      .then(data => {
        setPerson(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [id, orgId]);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading profile...</div>;
  if (error || !person) return <div className="p-8 text-center text-red-500">{error || 'Not Found'}</div>;

  const managers = person.reportsTo?.filter(r => r.type === 'manager') || [];
  const directReports = person.directReports?.filter(r => r.type === 'manager') || [];
  const otherOutgoing = person.reportsTo?.filter(r => r.type !== 'manager') || [];
  const otherIncoming = person.directReports?.filter(r => r.type !== 'manager') || [];
  
  // Normalize other relationships for display
  const otherRelationships = [
    ...otherOutgoing.map(r => ({ ...r, type: r.type, direction: 'outgoing' })),
    ...otherIncoming.map(r => ({ ...r, type: r.type, direction: 'incoming' }))
  ];

  return (
    <div className="space-y-6">
      <button 
        onClick={() => navigate('/people')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft size={20} />
        Back to People
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Profile Card */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-8 py-8 border-b border-gray-200 flex justify-between items-start">
              <div className="flex gap-6">
                <div className="h-20 w-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-2xl font-bold border-4 border-white shadow-sm">
                  {person.name.charAt(0)}
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{person.name}</h1>
                  <p className="text-lg text-gray-600">{person.title}</p>
                  <div className="flex items-center gap-2 mt-2 text-sm text-gray-500">
                    <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-700 font-medium">
                      {person.department || 'No Dept'}
                    </span>
                    <span>•</span>
                    <span className="capitalize">{person.status}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => navigate(`/people/${person.id}/edit`)}
                className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
              >
                <Pencil size={16} />
                Edit
              </button>
            </div>

            <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                  <User size={16} /> Contact
                </h3>
                <div className="space-y-3">
                  {person.email && (
                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <Mail size={16} className="text-gray-400" />
                      <a href={`mailto:${person.email}`} className="hover:text-blue-600 hover:underline">
                        {person.email}
                      </a>
                    </div>
                  )}
                  {person.phone && (
                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <Phone size={16} className="text-gray-400" />
                      {person.phone}
                    </div>
                  )}
                  {person.location && (
                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <MapPin size={16} className="text-gray-400" />
                      {person.location}
                    </div>
                  )}
                  {person.linkedin_url && (
                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <Linkedin size={16} className="text-gray-400" />
                      <a href={person.linkedin_url} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 hover:underline text-ellipsis overflow-hidden">
                        LinkedIn Profile
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                  <Briefcase size={16} /> Details
                </h3>
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-gray-500">Effective Role</dt>
                    <dd className="font-medium text-gray-900">{person.effective_role || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Member Since</dt>
                    <dd className="font-medium text-gray-900">Today</dd>
                  </div>
                </dl>
              </div>
            </div>

            {person.bio && (
              <div className="px-8 pb-8 pt-0">
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-2">About</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{person.bio}</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar: Relationships */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden p-6">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <GitBranch size={16} /> Reporting Lines
            </h3>
            
            <div className="space-y-6">
              {/* Reports To */}
              <div>
                <p className="text-xs font-medium text-gray-500 mb-2">REPORTS TO</p>
                {managers.length > 0 ? (
                  <div className="space-y-2">
                    {managers.map(rel => (
                      <div 
                        key={rel.id} 
                        onClick={() => navigate(`/people/${rel.other_person.id}`)}
                        className="p-3 bg-gray-50 hover:bg-blue-50 border border-gray-100 hover:border-blue-200 rounded-lg flex items-center gap-3 transition-colors cursor-pointer group"
                      >
                        <div className="h-8 w-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold group-hover:bg-blue-600 group-hover:text-white transition-colors">
                          {rel.other_person.name.charAt(0)}
                        </div>
                        <div className="overflow-hidden">
                          <div className="text-sm font-medium text-gray-900 truncate">{rel.other_person.name}</div>
                          <div className="text-xs text-gray-500">{rel.other_person.title || 'Manager'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 italic">No manager assigned</p>
                )}
              </div>

              <div className="border-t border-gray-100"></div>

              {/* Direct Reports */}
              <div>
                <p className="text-xs font-medium text-gray-500 mb-2">DIRECT REPORTS</p>
                {directReports.length > 0 ? (
                  <div className="space-y-2">
                    {directReports.map(rel => (
                      <div 
                        key={rel.id} 
                        onClick={() => navigate(`/people/${rel.other_person.id}`)}
                        className="p-3 bg-white hover:bg-gray-50 border border-gray-200 hover:border-blue-300 rounded-lg flex items-center gap-3 transition-colors cursor-pointer group"
                      >
                        <div className="h-8 w-8 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-xs font-bold group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                          {rel.other_person.name.charAt(0)}
                        </div>
                        <div className="overflow-hidden">
                          <div className="text-sm font-medium text-gray-900 truncate">{rel.other_person.name}</div>
                          <div className="text-xs text-gray-500">{rel.other_person.title || 'Team Member'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 italic">No direct reports</p>
                )}
              </div>
            </div>
          </div>

          {/* Other Relationships Sidebar Card */}
          {otherRelationships.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden p-6">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Share2 size={16} /> Connections
              </h3>
              
              <div className="space-y-2">
                {otherRelationships.map(rel => (
                  <div 
                    key={rel.id} 
                    onClick={() => navigate(`/people/${rel.other_person.id}`)}
                    className="p-3 bg-purple-50 hover:bg-purple-100 border border-purple-100 hover:border-purple-200 rounded-lg flex items-center gap-3 transition-colors cursor-pointer group"
                  >
                    <div className="h-8 w-8 bg-purple-200 text-purple-700 rounded-full flex items-center justify-center text-xs font-bold group-hover:bg-purple-600 group-hover:text-white transition-colors">
                      {rel.other_person.name.charAt(0)}
                    </div>
                    <div className="overflow-hidden flex-1">
                      <div className="text-sm font-medium text-purple-900 truncate">{rel.other_person.name}</div>
                      <div className="text-xs text-purple-600">{rel.type}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PersonDetail;