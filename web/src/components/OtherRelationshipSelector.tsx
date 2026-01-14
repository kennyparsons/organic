import React, { useState, useEffect } from 'react';
import { useOrg } from '../context/OrgContext';
import { Plus, X } from 'lucide-react';
import { api } from '../lib/api';

interface Person {
  id: string;
  name: string;
  title: string;
}

export interface OtherRelationshipItem {
  id: string;
  type: string;
}

interface OtherRelationshipSelectorProps {
  label: string;
  value: OtherRelationshipItem[]; // Array of selected relationships
  onChange: (items: OtherRelationshipItem[]) => void;
  excludeIds?: string[]; // IDs to hide from the list (e.g., self)
}

const PRESET_ROLES = ['Peer', 'Mentor', 'Project Lead', 'Advisor', 'Stakeholder'];

const OtherRelationshipSelector: React.FC<OtherRelationshipSelectorProps> = ({ label, value, onChange, excludeIds = [] }) => {
  const { orgId } = useOrg();
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orgId) return;
    api.get('/people', { 'X-Org-ID': orgId })
      .then(data => {
        setPeople(data);
        setLoading(false);
      })
      .catch(console.error);
  }, [orgId]);

  const handleAdd = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    if (id && !value.find(item => item.id === id)) {
      onChange([...value, { id, type: 'Peer' }]); // Default to Peer
    }
    e.target.value = '';
  };

  const handleRemove = (idToRemove: string) => {
    onChange(value.filter(item => item.id !== idToRemove));
  };

  const handleTypeChange = (id: string, newType: string) => {
    onChange(value.map(item => item.id === id ? { ...item, type: newType } : item));
  };

  const handleSelectChange = (id: string, selection: string) => {
    if (selection === 'Custom') {
      // Clear type to allow typing, but keep it 'custom' logically
      handleTypeChange(id, ''); 
    } else {
      handleTypeChange(id, selection);
    }
  };

  const availablePeople = people.filter(p => 
    !excludeIds.includes(p.id) && 
    !value.find(item => item.id === p.id)
  );

  if (loading) return <div className="text-sm text-gray-500">Loading people...</div>;

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
      
      <div className="space-y-2 mb-3">
        {value.map(item => {
          const person = people.find(p => p.id === item.id);
          if (!person) return null;

          const isCustom = !PRESET_ROLES.includes(item.type);

          return (
            <div key={item.id} className="flex items-center justify-between p-2 bg-purple-50 border border-purple-100 rounded-lg gap-4">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className="h-8 w-8 bg-purple-200 text-purple-700 rounded-full flex items-center justify-center text-xs font-bold shrink-0">
                  {person.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-purple-900 truncate">{person.name}</div>
                  <div className="text-xs text-purple-600 truncate">{person.title}</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={isCustom ? 'Custom' : item.type}
                  onChange={(e) => handleSelectChange(item.id, e.target.value)}
                  className="text-xs border border-purple-200 rounded px-2 py-1 bg-white text-gray-700 focus:ring-1 focus:ring-purple-500 outline-none cursor-pointer"
                >
                  {PRESET_ROLES.map(role => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                  <option value="Custom">Custom...</option>
                </select>

                {isCustom && (
                  <input
                    type="text"
                    value={item.type}
                    onChange={(e) => handleTypeChange(item.id, e.target.value)}
                    placeholder="Enter role..."
                    className="text-xs border border-purple-200 rounded px-2 py-1 bg-white text-gray-700 focus:ring-1 focus:ring-purple-500 outline-none w-24 placeholder:text-purple-300"
                    autoFocus
                  />
                )}

                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  className="text-purple-400 hover:text-purple-600 p-1"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="relative">
        <select
          onChange={handleAdd}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none appearance-none bg-white"
          defaultValue=""
        >
          <option value="" disabled>Add a connection...</option>
          {availablePeople.map(person => (
            <option key={person.id} value={person.id}>
              {person.name} — {person.title}
            </option>
          ))}
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
          <Plus size={16} />
        </div>
      </div>
    </div>
  );
};

export default OtherRelationshipSelector;
