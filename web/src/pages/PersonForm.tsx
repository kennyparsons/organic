import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useOrg } from '../context/OrgContext';
import { User, ArrowLeft, Save, X, Briefcase, MapPin, Linkedin, Mail, Phone, FileText, GitBranch, Share2 } from 'lucide-react';
import PersonSelector from '../components/PersonSelector';
import OtherRelationshipSelector, { type OtherRelationshipItem } from '../components/OtherRelationshipSelector';
import { api } from '../lib/api';

interface PersonFormData {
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
  managerIds: string[];
  directReportIds: string[];
  otherRelationships: OtherRelationshipItem[];
}

const initialData: PersonFormData = {
  name: '',
  title: '',
  department: '',
  email: '',
  phone: '',
  location: '',
  linkedin_url: '',
  bio: '',
  effective_role: '',
  status: 'active',
  managerIds: [],
  directReportIds: [],
  otherRelationships: []
};

const PersonForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { orgId } = useOrg();
  const [formData, setFormData] = useState<PersonFormData>(initialData);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(!!id);

  const isEditMode = !!id;

  useEffect(() => {
    if (isEditMode && orgId) {
      api.get(`/people/${id}`, { 'X-Org-ID': orgId })
        .then(data => {
          // Parse relationships
          const managers = (data.reportsTo || [])
            .filter((r: any) => r.type === 'manager')
            .map((r: any) => r.other_person.id);
            
          const reports = (data.directReports || [])
            .filter((r: any) => r.type === 'manager')
            .map((r: any) => r.other_person.id);

          const others = (data.reportsTo || [])
            .filter((r: any) => r.type !== 'manager')
            .map((r: any) => ({ id: r.other_person.id, type: r.type }));

          const othersDirect = (data.directReports || [])
            .filter((r: any) => r.type !== 'manager')
            .map((r: any) => ({ id: r.other_person.id, type: r.type }));

          setFormData({
            name: data.name || '',
            title: data.title || '',
            department: data.department || '',
            email: data.email || '',
            phone: data.phone || '',
            location: data.location || '',
            linkedin_url: data.linkedin_url || '',
            bio: data.bio || '',
            effective_role: data.effective_role || '',
            status: data.status || 'active',
            managerIds: managers,
            directReportIds: reports,
            otherRelationships: [...others, ...othersDirect]
          });
          setInitialLoading(false);
        })
        .catch(err => {
          console.error(err);
          navigate('/people');
        });
    }
  }, [id, isEditMode, orgId, navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;

    setLoading(true);
    try {
      const endpoint = isEditMode 
        ? `/people/${id}`
        : '/people';
      
      const payload = {
        ...formData,
        managers: formData.managerIds,
        directReports: formData.directReportIds,
        otherRelationships: formData.otherRelationships
      };

      if (isEditMode) {
        await api.put(endpoint, payload, { 'X-Org-ID': orgId });
      } else {
        await api.post(endpoint, payload, { 'X-Org-ID': orgId });
      }
      
      navigate('/people');
    } catch (error) {
      console.error(error);
      alert('Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return <div className="p-8 text-center text-gray-500">Loading profile...</div>;
  }

  return (
    <div className="space-y-6">
      <button 
        onClick={() => navigate('/people')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft size={20} />
        Back to People
      </button>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden max-w-4xl mx-auto">
        <div className="px-8 py-6 border-b border-gray-200 bg-gray-50/50">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <User size={24} className="text-blue-600" />
            {isEditMode ? 'Edit Profile' : 'Add Person'}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          {/* Core Identity */}
          <section className="space-y-6">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b border-gray-100 pb-2">
              Identity
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                <input
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                >
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
          </section>

          {/* Role & Dept */}
          <section className="space-y-6">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b border-gray-100 pb-2 flex items-center gap-2">
              <Briefcase size={16} /> Role & Department
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Job Title</label>
                <input
                  name="title"
                  type="text"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. Senior Product Designer"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                <input
                  name="department"
                  type="text"
                  value={formData.department}
                  onChange={handleChange}
                  placeholder="e.g. Product Design"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Effective Role / Level</label>
                <input
                  name="effective_role"
                  type="text"
                  value={formData.effective_role}
                  onChange={handleChange}
                  placeholder="e.g. IC4, Director"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
               <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                  <MapPin size={14} /> Location
                </label>
                <input
                  name="location"
                  type="text"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="e.g. New York, Remote"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          </section>

          {/* Reporting Lines */}
          <section className="space-y-6">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b border-gray-100 pb-2 flex items-center gap-2">
              <GitBranch size={16} /> Reporting Lines
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <PersonSelector
                  label="Reports To (Managers)"
                  value={formData.managerIds}
                  onChange={(ids) => setFormData(prev => ({ ...prev, managerIds: ids }))}
                  excludeIds={id ? [id] : []}
                />
                <p className="text-xs text-gray-500 mt-2">
                  Who manages this person? (Solid line in chart)
                </p>
              </div>
              
              <div>
                <PersonSelector
                  label="Direct Reports (Team Members)"
                  value={formData.directReportIds}
                  onChange={(ids) => setFormData(prev => ({ ...prev, directReportIds: ids }))}
                  excludeIds={id ? [id, ...formData.managerIds] : []}
                />
                <p className="text-xs text-gray-500 mt-2">
                  Who reports to this person?
                </p>
              </div>
            </div>
          </section>

          {/* Other Relationships */}
          <section className="space-y-6">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b border-gray-100 pb-2 flex items-center gap-2">
              <Share2 size={16} /> Other Relationships
            </h3>
            <div>
              <OtherRelationshipSelector
                label="Secondary Connections (Dotted Line)"
                value={formData.otherRelationships}
                onChange={(items) => setFormData(prev => ({ ...prev, otherRelationships: items }))}
                excludeIds={id ? [id, ...formData.managerIds, ...formData.directReportIds] : []}
              />
              <p className="text-xs text-gray-500 mt-2">
                Project leads, mentors, peers, etc.
              </p>
            </div>
          </section>

          {/* Contact */}
          <section className="space-y-6">
             <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b border-gray-100 pb-2 flex items-center gap-2">
              Contact Info
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                   <Mail size={14} /> Email Address
                </label>
                <input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                  <Phone size={14} /> Phone Number
                </label>
                <input
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                  <Linkedin size={14} /> LinkedIn URL
                </label>
                <input
                  name="linkedin_url"
                  type="url"
                  value={formData.linkedin_url}
                  onChange={handleChange}
                  placeholder="https://linkedin.com/in/..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          </section>

          {/* Bio */}
          <section className="space-y-6">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b border-gray-100 pb-2 flex items-center gap-2">
              <FileText size={16} /> Bio
            </h3>
            <div>
              <textarea
                name="bio"
                rows={4}
                value={formData.bio}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Short biography..."
              />
            </div>
          </section>

          <div className="pt-6 border-t border-gray-100 flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate('/people')}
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
              {loading ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PersonForm;