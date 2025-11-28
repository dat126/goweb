import React from 'react';
import { ApiRequest, HttpMethod } from '../types';
import { METHOD_COLORS } from '../constants';
import { Plus, Search, Folder, MoreVertical } from 'lucide-react';

interface SidebarProps {
  requests: ApiRequest[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
}

const MethodBadge: React.FC<{ method: HttpMethod }> = ({ method }) => (
  <span className={`text-[10px] font-bold w-12 ${METHOD_COLORS[method] || 'text-gray-400'}`}>
    {method}
  </span>
);

export const Sidebar: React.FC<SidebarProps> = ({ requests, selectedId, onSelect, onAdd }) => {
  return (
    <div className="w-64 h-full bg-gray-900 border-r border-gray-800 flex flex-col">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h1 className="font-bold text-lg tracking-tight text-white flex items-center gap-2">
          <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center text-xs">GO</div>
          GoMeter
        </h1>
        <button onClick={onAdd} className="p-1 hover:bg-gray-800 rounded text-gray-400 hover:text-white transition-colors">
          <Plus size={18} />
        </button>
      </div>
      
      <div className="p-3">
        <div className="relative">
          <Search className="absolute left-2 top-2.5 text-gray-500" size={14} />
          <input 
            type="text" 
            placeholder="搜索请求..." 
            className="w-full bg-gray-800 text-sm text-gray-300 pl-8 pr-3 py-2 rounded border border-gray-700 focus:outline-none focus:border-blue-500 placeholder-gray-600"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-3 pb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2 mt-2">
          <Folder size={12} />
          <span>默认集合</span>
        </div>
        <ul>
          {requests.map(req => (
            <li key={req.id}>
              <button
                onClick={() => onSelect(req.id)}
                className={`w-full text-left px-3 py-2.5 flex items-center gap-2 text-sm hover:bg-gray-800 transition-colors ${selectedId === req.id ? 'bg-gray-800 border-l-2 border-blue-500' : 'border-l-2 border-transparent'}`}
              >
                <MethodBadge method={req.method} />
                <span className="truncate text-gray-300 flex-1">{req.name}</span>
                <MoreVertical size={14} className="text-gray-600 opacity-0 group-hover:opacity-100" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="p-3 border-t border-gray-800 text-xs text-gray-500 text-center">
        Go Backend Disconnected
      </div>
    </div>
  );
};