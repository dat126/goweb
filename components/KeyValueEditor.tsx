import React from 'react';
import { KeyValue } from '../types';
import { Trash2, CheckCircle, Circle } from 'lucide-react';

interface KeyValueEditorProps {
  items: KeyValue[];
  onChange: (items: KeyValue[]) => void;
}

export const KeyValueEditor: React.FC<KeyValueEditorProps> = ({ items, onChange }) => {
  const updateItem = (index: number, field: keyof KeyValue, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    onChange(newItems);
  };

  const deleteItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    onChange(newItems);
  };

  const addItem = () => {
    onChange([...items, { id: Math.random().toString(36), key: '', value: '', enabled: true }]);
  };

  return (
    <div className="w-full">
      <div className="flex text-xs font-semibold text-gray-500 mb-2 px-2">
        <div className="w-8"></div>
        <div className="flex-1">Key</div>
        <div className="flex-1">Value</div>
        <div className="w-8"></div>
      </div>
      {items.map((item, index) => (
        <div key={item.id} className="flex gap-2 mb-2 group">
          <button 
            onClick={() => updateItem(index, 'enabled', !item.enabled)}
            className="w-8 flex items-center justify-center text-gray-500 hover:text-gray-300"
          >
            {item.enabled ? <CheckCircle size={14} className="text-blue-500" /> : <Circle size={14} />}
          </button>
          <input
            type="text"
            value={item.key}
            onChange={(e) => updateItem(index, 'key', e.target.value)}
            placeholder="Key"
            className="flex-1 bg-gray-900 border border-gray-700 rounded px-2 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            value={item.value}
            onChange={(e) => updateItem(index, 'value', e.target.value)}
            placeholder="Value"
            className="flex-1 bg-gray-900 border border-gray-700 rounded px-2 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
          />
          <button 
            onClick={() => deleteItem(index)}
            className="w-8 flex items-center justify-center text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}
      <button 
        onClick={addItem}
        className="mt-2 text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1"
      >
        + 添加参数
      </button>
    </div>
  );
};