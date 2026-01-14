import { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { User } from 'lucide-react';

interface PersonNodeProps {
  data: {
    name: string;
    title: string;
    role: string;
    photoUrl?: string;
  };
}

const PersonNode = ({ data }: PersonNodeProps) => {
  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-3 min-w-[200px] hover:shadow-lg transition-shadow">
      <Handle type="target" position={Position.Top} className="!bg-gray-400" />
      
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden border border-gray-100">
          {data.photoUrl ? (
            <img src={data.photoUrl} alt={data.name} className="w-full h-full object-cover" />
          ) : (
            <User className="text-gray-400" size={20} />
          )}
        </div>
        <div>
          <h3 className="text-sm font-semibold text-gray-900">{data.name}</h3>
          <p className="text-xs text-gray-500">{data.title}</p>
          {data.role && (
            <span className="inline-block px-1.5 py-0.5 bg-blue-50 text-blue-700 text-[10px] rounded mt-1 font-medium">
              {data.role}
            </span>
          )}
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} className="!bg-gray-400" />
    </div>
  );
};

export default memo(PersonNode);
