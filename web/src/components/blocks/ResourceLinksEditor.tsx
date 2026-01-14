import React from 'react';
import { Link as LinkIcon, Plus, X } from 'lucide-react';

interface ResourceLinksEditorProps {
  links: any[];
  isEditing: boolean;
  onUpdate: (links: any[]) => void;
}

const ResourceLinksEditor: React.FC<ResourceLinksEditorProps> = ({ links, isEditing, onUpdate }) => {
  if (!isEditing) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {links.map((link, i) => (
          <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 border border-gray-100 rounded-lg hover:bg-blue-50 transition-colors group">
            <div className="h-8 w-8 bg-blue-50 text-blue-600 rounded flex items-center justify-center group-hover:bg-blue-100">
              <LinkIcon size={16} />
            </div>
            <span className="font-medium text-gray-700">{link.label}</span>
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {links.map((link, i) => (
        <div key={i} className="flex gap-2 items-center">
          <input 
            type="text" 
            placeholder="Label" 
            value={link.label} 
            onChange={(e) => onUpdate(links.map((l, j) => i === j ? { ...l, label: e.target.value } : l))}
            className="flex-1 text-sm border border-gray-200 rounded px-2 py-1"
          />
          <input 
            type="text" 
            placeholder="URL" 
            value={link.url} 
            onChange={(e) => onUpdate(links.map((l, j) => i === j ? { ...l, url: e.target.value } : l))}
            className="flex-[2] text-sm border border-gray-200 rounded px-2 py-1"
          />
          <button onClick={() => onUpdate(links.filter((_, j) => i !== j))} className="text-gray-400 hover:text-red-500">
            <X size={16} />
          </button>
        </div>
      ))}
      <button 
        onClick={() => onUpdate([...links, { label: '', url: '' }])}
        className="text-xs text-blue-600 flex items-center gap-1 hover:underline"
      >
        <Plus size={14} /> Add Link
      </button>
    </div>
  );
};

export default ResourceLinksEditor;
