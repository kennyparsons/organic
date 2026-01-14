import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrg } from '../context/OrgContext';
import { useTitle } from '../hooks/useTitle';
import { 
  ArrowLeft, 
  Edit2, 
  Save, 
  X, 
  Trash2, 
    GripVertical,
    Type,  AlignLeft,
  Minus,
  Link as LinkIcon,
  Users,
  Building2,
  Globe,
  Grid
} from 'lucide-react';
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import SwotBlock from '../components/blocks/SwotBlock';
import RichTextEditor from '../components/editor/RichTextEditor';
import ResourceLinksEditor from '../components/blocks/ResourceLinksEditor';
import PeopleBlockEditor from '../components/blocks/PeopleBlockEditor';

// --- Types ---

interface Block {
  id: string;
  type: 'header' | 'rich_text' | 'separator' | 'resource_links' | 'people' | 'swot';
  config: any;
}

interface Partner {
  id: string;
  name: string;
  domain: string;
  status: string;
  profileBlocks: Block[];
}

// --- Components ---

const SortableBlock = ({ block, isEditing, people, onUpdate, onDelete }: { 
  block: Block, 
  isEditing: boolean, 
  people?: any[],
  onUpdate: (config: any) => void,
  onDelete: () => void 
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: block.id, disabled: !isEditing });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 'auto',
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="group relative bg-white mb-4">
      {isEditing && (
        <div className="absolute -left-10 top-1/2 -translate-y-1/2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button {...attributes} {...listeners} className="p-1 text-gray-400 hover:text-blue-600 cursor-grab active:cursor-grabbing">
            <GripVertical size={20} />
          </button>
          <button onClick={onDelete} className="p-1 text-gray-400 hover:text-red-600">
            <Trash2 size={18} />
          </button>
        </div>
      )}
      
      <div className={`rounded-xl ${isEditing ? 'border border-dashed border-gray-200 p-4 hover:border-blue-300 transition-colors' : ''}`}>
        <BlockRenderer block={block} isEditing={isEditing} people={people} onUpdate={onUpdate} />
      </div>
    </div>
  );
};

const BlockRenderer = ({ block, isEditing, people, onUpdate }: { block: Block, isEditing: boolean, people?: any[], onUpdate: (config: any) => void }) => {
  switch (block.type) {
    case 'header':
      return isEditing ? (
        <input 
          type="text" 
          value={block.config.text || ''} 
          onChange={(e) => onUpdate({ ...block.config, text: e.target.value })}
          placeholder="Header text..."
          className="text-2xl font-bold w-full bg-transparent border-none focus:ring-0 p-0"
        />
      ) : (
        <h2 className="text-2xl font-bold text-gray-900">{block.config.text}</h2>
      );

    case 'rich_text':
      return <RichTextEditor content={block.config.content || ''} isEditing={isEditing} people={people} onUpdate={(content) => onUpdate({ ...block.config, content })} />;

    case 'swot':
      return <SwotBlock data={block.config} isEditing={isEditing} people={people} onUpdate={onUpdate} />;

    case 'separator':
      return <hr className="my-4 border-gray-200" />;

    case 'resource_links':
      return <ResourceLinksEditor links={block.config.links || []} isEditing={isEditing} onUpdate={(links) => onUpdate({ ...block.config, links })} />;

    case 'people':
      return <PeopleBlockEditor personIds={block.config.personIds || []} isEditing={isEditing} people={people} onUpdate={(personIds) => onUpdate({ ...block.config, personIds })} />;

    default:
      return null;
  }
};

// --- Main Page ---

export default function PartnerProfile() {
  const navigate = useNavigate();
  const { orgId } = useOrg();
  useTitle('Partner Profile');
  
  const [partner, setPartner] = useState<Partner | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [people, setPeople] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (!orgId) return;
    setLoading(true);
    
    // Using native fetch here to allow Promise.all easily or we could use api.get but wrapping it
    // Wait, I should use the new authenticated api client!
    // But api.get returns the data directly, not the response object.
    
    import('../lib/api').then(({ api }) => {
      Promise.all([
        api.get('/partner-profile', { 'X-Org-ID': orgId }),
        api.get('/people', { 'X-Org-ID': orgId })
      ])
      .then(([profileData, peopleData]) => {
        setPartner(profileData);
        setBlocks(profileData.profileBlocks || []);
        setPeople(peopleData);
        setLoading(false);
      })
      .catch(console.error);
    });
  }, [orgId]);

  const handleSave = async () => {
    if (!orgId || !partner) return;
    try {
      const { api } = await import('../lib/api');
      await api.put('/partner-profile', 
        { ...partner, profileBlocks: blocks },
        { 'X-Org-ID': orgId }
      );
      setIsEditing(false);
    } catch (err) {
      alert('Failed to save');
    }
  };

  const addBlock = (type: Block['type']) => {
    const newBlock: Block = {
      id: crypto.randomUUID(),
      type,
      config: type === 'resource_links' ? { links: [] } 
            : type === 'people' ? { personIds: [] } 
            : type === 'swot' ? { strengths: '', weaknesses: '', opportunities: '', threats: '' } 
            : {}
    };
    setBlocks([...blocks, newBlock]);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setBlocks((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  if (!orgId) return <div className="p-12 text-center text-gray-500 bg-white rounded-2xl border border-gray-200">Please select an organization from the sidebar to view its profile.</div>;
  if (loading) return <div className="p-8 text-center text-gray-500">Loading profile...</div>;
  if (!partner) return <div className="p-8 text-center text-red-500">Profile Not Found</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/settings')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors">
          <ArrowLeft size={20} /> Back to Dashboard
        </button>
        <div className="flex gap-3">
          {isEditing ? (
            <>
              <button onClick={() => setIsEditing(false)} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-2 font-medium">
                <X size={18} /> Cancel
              </button>
              <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 font-medium shadow-sm">
                <Save size={18} /> Save Changes
              </button>
            </>
          ) : (
            <button onClick={() => setIsEditing(true)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-2 font-medium shadow-sm">
              <Edit2 size={18} /> Edit Profile
            </button>
          )}
        </div>
      </div>

      {/* Profile Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-blue-50 to-indigo-50"></div>
        <div className="px-10 pb-10">
          <div className="flex justify-between items-end -mt-12 mb-6">
            <div className="h-24 w-24 bg-white rounded-2xl shadow-lg border border-gray-100 flex items-center justify-center p-4">
              <Building2 size={48} className="text-blue-600" />
            </div>
          </div>
          
          <div className="space-y-1">
            {isEditing ? (
              <input 
                type="text" 
                value={partner.name} 
                onChange={(e) => setPartner({ ...partner, name: e.target.value })}
                className="text-4xl font-extrabold text-gray-900 bg-transparent border-none focus:ring-0 p-0 w-full"
              />
            ) : (
              <h1 className="text-4xl font-extrabold text-gray-900">{partner.name}</h1>
            )}
            
            <div className="flex items-center gap-4 text-gray-500 font-medium pt-2">
              <div className="flex items-center gap-1.5">
                <Globe size={16} />
                {isEditing ? (
                  <input 
                    type="text" 
                    value={partner.domain || ''} 
                    onChange={(e) => setPartner({ ...partner, domain: e.target.value })}
                    className="bg-transparent border-b border-gray-200 focus:border-blue-500 outline-none"
                    placeholder="domain.com"
                  />
                ) : (
                  <span>{partner.domain || 'no domain'}</span>
                )}
              </div>
              <div className="h-1 w-1 bg-gray-300 rounded-full"></div>
              <span className="bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-blue-100">
                {partner.status}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-8">
        {/* Main Canvas */}
        <div className="flex-1 space-y-4">
          <DndContext 
            sensors={sensors} 
            collisionDetection={closestCenter} 
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
              {blocks.length === 0 && !isEditing && (
                <div className="p-12 text-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                  <p className="text-gray-400 font-medium">This profile is empty.</p>
                </div>
              )}
              {blocks.map((block) => (
                <SortableBlock 
                  key={block.id} 
                  block={block} 
                  isEditing={isEditing}
                  people={people} 
                  onUpdate={(config) => setBlocks(blocks.map(b => b.id === block.id ? { ...b, config } : b))}
                  onDelete={() => setBlocks(blocks.filter(b => b.id !== block.id))}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>

        {/* Builder Sidebar */}
        {isEditing && (
          <aside className="w-64 space-y-4 sticky top-6 self-start">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">Add Blocks</h3>
              <div className="space-y-2">
                <BuilderButton icon={<Type size={18} />} label="Header" onClick={() => addBlock('header')} />
                <BuilderButton icon={<AlignLeft size={18} />} label="Rich Text" onClick={() => addBlock('rich_text')} />
                <BuilderButton icon={<Grid size={18} />} label="SWOT Matrix" onClick={() => addBlock('swot')} />
                <BuilderButton icon={<LinkIcon size={18} />} label="Link List" onClick={() => addBlock('resource_links')} />
                <BuilderButton icon={<Users size={18} />} label="People" onClick={() => addBlock('people')} />
                <BuilderButton icon={<Minus size={18} />} label="Separator" onClick={() => addBlock('separator')} />
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

const BuilderButton = ({ icon, label, onClick }: { icon: React.ReactNode, label: string, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-blue-300 hover:bg-blue-50 transition-all text-gray-600 hover:text-blue-700 font-medium text-sm group"
  >
    <div className="text-gray-400 group-hover:text-blue-600 transition-colors">
      {icon}
    </div>
    {label}
  </button>
);