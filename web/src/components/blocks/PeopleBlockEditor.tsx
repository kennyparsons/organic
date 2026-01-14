import React from 'react';
import { X } from 'lucide-react';

interface PeopleBlockEditorProps {
  personIds: string[];
  isEditing: boolean;
  people?: any[];
  onUpdate: (ids: string[]) => void;
}

const PeopleBlockEditor: React.FC<PeopleBlockEditorProps> = ({ personIds, isEditing, people = [], onUpdate }) => {
  if (!isEditing) {
    const selected = people.filter(p => personIds.includes(p.id));
    return (
      <div className="flex flex-wrap gap-4">
        {selected.map(p => (
          <div key={p.id} className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-full px-3 py-1">
            <div className="h-6 w-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-[10px] font-bold">
              {p.name.charAt(0)}
            </div>
            <span className="text-sm font-medium text-gray-700">{p.name}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2 mb-2">
        {personIds.map(id => {
          const p = people.find(x => x.id === id);
          return (
            <div key={id} className="flex items-center gap-1 bg-blue-50 border border-blue-100 rounded px-2 py-1">
              <span className="text-xs font-medium text-blue-700">{p?.name || 'Loading...'}</span>
              <button onClick={() => onUpdate(personIds.filter(x => x !== id))} className="text-blue-400 hover:text-blue-600">
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
      <select 
        onChange={(e) => {
          if (e.target.value) {
            onUpdate([...personIds, e.target.value]);
            e.target.value = '';
          }
        }}
        className="w-full text-xs border border-gray-200 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-blue-500"
      >
        <option value="">Add Person...</option>
        {people.filter(p => !personIds.includes(p.id)).map(p => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>
    </div>
  );
};

export default PeopleBlockEditor;
