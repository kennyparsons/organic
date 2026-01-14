import React, { useState, useEffect } from 'react';
import { useOrg } from '../context/OrgContext';
import { Plus, X } from 'lucide-react';
import { api } from '../lib/api';

interface Person {
  id: string;
  name: string;
  title: string;
}

interface PersonSelectorProps {
  label: string;
  value: string[]; // Array of selected Person IDs
  onChange: (selectedIds: string[]) => void;
  excludeIds?: string[]; // IDs to hide from the list (e.g., self)
}

const PersonSelector: React.FC<PersonSelectorProps> = ({ label, value, onChange, excludeIds = [] }) => {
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
    if (id && !value.includes(id)) {
      onChange([...value, id]);
    }
    e.target.value = ''; // Reset select
  };

  const handleRemove = (idToRemove: string) => {
    onChange(value.filter(id => id !== idToRemove));
  };

  const availablePeople = people.filter(p => !excludeIds.includes(p.id) && !value.includes(p.id));
  const selectedPeople = people.filter(p => value.includes(p.id));

  if (loading) return <div className="text-sm text-gray-500">Loading people...</div>;

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
      
      <div className="space-y-2 mb-3">
        {selectedPeople.map(person => (
          <div key={person.id} className="flex items-center justify-between p-2 bg-blue-50 border border-blue-100 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 bg-blue-200 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">
                {person.name.charAt(0)}
              </div>
              <span className="text-sm font-medium text-blue-900">{person.name}</span>
              <span className="text-xs text-blue-600">({person.title})</span>
            </div>
            <button
              type="button"
              onClick={() => handleRemove(person.id)}
              className="text-blue-400 hover:text-blue-600 p-1"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>

      <div className="relative">
        <select
          onChange={handleAdd}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none appearance-none bg-white"
          defaultValue=""
        >
          <option value="" disabled>Select a person to add...</option>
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

export default PersonSelector;
