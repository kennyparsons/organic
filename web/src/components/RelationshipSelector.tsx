import React, { useState, useEffect } from 'react';
import { useOrg } from '../context/OrgContext';
import { Plus, X } from 'lucide-react';
import { api } from '../lib/api';

interface Person {
  id: string;
  name: string;
  title: string;
}

export interface RelationshipItem {
  id: string;
  type: string;
}

interface RelationshipSelectorProps {
  label: string;
  value: RelationshipItem[]; // Array of selected relationships
  onChange: (items: RelationshipItem[]) => void;
  excludeIds?: string[]; // IDs to hide from the list (e.g., self)
}

const RELATIONSHIP_TYPES = [
  { value: 'manager', label: 'Manager' },
  { value: 'project', label: 'Project Lead' },
  { value: 'mentor', label: 'Mentor' },
  { value: 'peer', label: 'Peer' },
];

const RelationshipSelector: React.FC<RelationshipSelectorProps> = ({ label, value, onChange, excludeIds = [] }) => {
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
      onChange([...value, { id, type: 'manager' }]); // Default to manager
    }
    e.target.value = '';
  };

  const handleRemove = (idToRemove: string) => {
    onChange(value.filter(item => item.id !== idToRemove));
  };

  const handleTypeChange = (id: string, newType: string) => {
    onChange(value.map(item => item.id === id ? { ...item, type: newType } : item));
  };

  // Filter out people who are already selected OR are in the exclude list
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

          return (
            <div key={item.id} className="flex items-center justify-between p-2 bg-blue-50 border border-blue-100 rounded-lg gap-4">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className="h-8 w-8 bg-blue-200 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold shrink-0">
                  {person.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-blue-900 truncate">{person.name}</div>
                  <div className="text-xs text-blue-600 truncate">{person.title}</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={item.type}
                  onChange={(e) => handleTypeChange(item.id, e.target.value)}
                  className="text-xs border border-blue-200 rounded px-2 py-1 bg-white text-gray-700 focus:ring-1 focus:ring-blue-500 outline-none"
                >
                  {RELATIONSHIP_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  className="text-blue-400 hover:text-blue-600 p-1"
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
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none appearance-none bg-white"
          defaultValue=""
        >
          <option value="" disabled>Add a person...</option>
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

export default RelationshipSelector;
