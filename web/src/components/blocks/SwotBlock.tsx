import React from 'react';
import RichTextEditor from '../editor/RichTextEditor';

interface SwotData {
  strengths: string;
  weaknesses: string;
  opportunities: string;
  threats: string;
}

interface SwotBlockProps {
  data: SwotData;
  isEditing: boolean;
  people?: any[];
  onUpdate: (data: SwotData) => void;
}

const SwotBlock: React.FC<SwotBlockProps> = ({ data, isEditing, people, onUpdate }) => {
  const handleChange = (key: keyof SwotData, value: string) => {
    onUpdate({ ...data, [key]: value });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Strengths */}
      <div className="bg-green-50 border border-green-100 rounded-xl p-4">
        <h3 className="text-sm font-bold text-green-800 uppercase tracking-wider mb-2">Strengths</h3>
        <RichTextEditor 
          content={data.strengths || ''} 
          isEditing={isEditing} 
          people={people}
          onUpdate={(val) => handleChange('strengths', val)} 
        />
      </div>

      {/* Weaknesses */}
      <div className="bg-red-50 border border-red-100 rounded-xl p-4">
        <h3 className="text-sm font-bold text-red-800 uppercase tracking-wider mb-2">Weaknesses</h3>
        <RichTextEditor 
          content={data.weaknesses || ''} 
          isEditing={isEditing} 
          people={people}
          onUpdate={(val) => handleChange('weaknesses', val)} 
        />
      </div>

      {/* Opportunities */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
        <h3 className="text-sm font-bold text-blue-800 uppercase tracking-wider mb-2">Opportunities</h3>
        <RichTextEditor 
          content={data.opportunities || ''} 
          isEditing={isEditing} 
          people={people}
          onUpdate={(val) => handleChange('opportunities', val)} 
        />
      </div>

      {/* Threats */}
      <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
        <h3 className="text-sm font-bold text-amber-800 uppercase tracking-wider mb-2">Threats</h3>
        <RichTextEditor 
          content={data.threats || ''} 
          isEditing={isEditing} 
          people={people}
          onUpdate={(val) => handleChange('threats', val)} 
        />
      </div>
    </div>
  );
};

export default SwotBlock;
