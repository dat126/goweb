import React, { useState } from 'react';
import { ApiRequest, HttpMethod } from '../types';
import { Play, Save, Code, Zap } from 'lucide-react';
import { KeyValueEditor } from './KeyValueEditor';

interface RequestPanelProps {
  request: ApiRequest;
  onUpdate: (req: ApiRequest) => void;
  onRun: () => void;
  isPerforming: boolean;
}

export const RequestPanel: React.FC<RequestPanelProps> = ({ request, onUpdate, onRun, isPerforming }) => {
  const [activeTab, setActiveTab] = useState<'params' | 'headers' | 'body' | 'pre' | 'post'>('params');

  const methods: HttpMethod[] = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];

  const handleChange = (field: keyof ApiRequest, value: any) => {
    onUpdate({ ...request, [field]: value });
  };

  return (
    <div className="flex flex-col h-full bg-gray-950">
      {/* Top Bar: URL and Method */}
      <div className="p-4 bg-gray-900 border-b border-gray-800 flex gap-2">
        <div className="flex-1 flex gap-2">
            <select 
                value={request.method}
                onChange={(e) => handleChange('method', e.target.value)}
                className="bg-gray-800 text-white text-sm font-semibold px-3 rounded border border-gray-700 focus:outline-none focus:border-blue-500"
            >
                {methods.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <input 
                type="text" 
                value={request.url}
                onChange={(e) => handleChange('url', e.target.value)}
                placeholder="Enter Request URL"
                className="flex-1 bg-gray-800 text-gray-200 text-sm px-4 py-2 rounded border border-gray-700 focus:outline-none focus:border-blue-500 font-mono"
            />
        </div>
        <select
            value={request.expectedResponseFormat}
            onChange={(e) => handleChange('expectedResponseFormat', e.target.value)}
            className="bg-gray-800 text-white text-xs font-semibold px-3 rounded border border-gray-700 focus:outline-none focus:border-blue-500"
            title="期望的响应格式，用于校验响应是否符合预期"
        >
            <option value="json">JSON</option>
            <option value="text">Plain Text</option>
        </select>
        <button 
            onClick={onRun}
            disabled={isPerforming}
            className={`px-6 py-2 rounded font-medium flex items-center gap-2 transition-colors ${isPerforming ? 'bg-gray-700 text-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white'}`}
        >
            <Play size={16} fill="currentColor" /> 发送
        </button>
        <button className="px-3 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded border border-gray-700 transition-colors">
            <Save size={18} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-800 bg-gray-900">
         {['params', 'headers', 'body', 'pre', 'post'].map(tab => (
             <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`px-4 py-3 text-sm font-medium transition-colors border-b-2 ${activeTab === tab ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
             >
                {tab === 'params' && 'Params'}
                {tab === 'headers' && 'Headers'}
                {tab === 'body' && 'Body'}
                {tab === 'pre' && '前置脚本 (Pre)'}
                {tab === 'post' && '后置脚本 (Post)'}
             </button>
         ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="mb-4 border border-gray-800 rounded-lg bg-gray-900 p-3">
            <div className="flex items-center gap-3 mb-2 text-sm text-gray-200">
                <label className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        checked={request.validateResponse}
                        onChange={(e) => handleChange('validateResponse', e.target.checked)}
                    />
                    开启响应校验
                </label>
                <span className="text-xs text-gray-500">匹配失败将视为接口异常</span>
            </div>
            <textarea
                value={request.expectedResponseSample}
                onChange={(e) => handleChange('expectedResponseSample', e.target.value)}
                placeholder='期望的响应样例，JSON 格式'
                className="w-full h-24 bg-gray-950 border border-gray-800 rounded p-3 font-mono text-xs text-gray-200 focus:outline-none focus:border-blue-500 resize-none"
                spellCheck={false}
            />
        </div>
        {activeTab === 'params' && (
            <KeyValueEditor items={request.params} onChange={(items) => handleChange('params', items)} />
        )}
        {activeTab === 'headers' && (
            <KeyValueEditor items={request.headers} onChange={(items) => handleChange('headers', items)} />
        )}
        {activeTab === 'body' && (
            <div className="h-full flex flex-col">
                <div className="flex gap-4 mb-3 text-xs text-gray-400">
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                            type="radio" 
                            name="bodyType" 
                            checked={request.bodyType === 'none'} 
                            onChange={() => handleChange('bodyType', 'none')}
                        />
                        none
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                            type="radio" 
                            name="bodyType" 
                            checked={request.bodyType === 'json'} 
                            onChange={() => handleChange('bodyType', 'json')}
                        />
                        JSON
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                            type="radio" 
                            name="bodyType" 
                            checked={request.bodyType === 'form-data'} 
                            onChange={() => handleChange('bodyType', 'form-data')}
                        />
                        form-data
                    </label>
                </div>
                {request.bodyType !== 'none' && (
                    <textarea 
                        value={request.body}
                        onChange={(e) => handleChange('body', e.target.value)}
                        className="flex-1 w-full bg-gray-900 border border-gray-800 rounded p-4 font-mono text-sm text-gray-300 focus:outline-none focus:border-blue-500 resize-none"
                        placeholder={request.bodyType === 'json' ? '{ "key": "value" }' : 'key=value'}
                    />
                )}
                {request.bodyType === 'none' && (
                    <div className="flex-1 flex items-center justify-center text-gray-600 text-sm">
                        此请求没有 Body
                    </div>
                )}
            </div>
        )}
        {(activeTab === 'pre' || activeTab === 'post') && (
            <div className="h-full flex flex-col">
                <div className="mb-2 text-xs text-gray-500 flex items-center gap-2">
                    <Code size={12} />
                    {activeTab === 'pre' ? '在请求发送前执行 (JavaScript)' : '在响应收到后执行 (JavaScript)'}
                </div>
                <textarea 
                    value={activeTab === 'pre' ? request.preScript : request.postScript}
                    onChange={(e) => handleChange(activeTab === 'pre' ? 'preScript' : 'postScript', e.target.value)}
                    className="flex-1 w-full bg-gray-900 border border-gray-800 rounded p-4 font-mono text-sm text-yellow-100/80 focus:outline-none focus:border-blue-500 resize-none"
                    placeholder="// Write your script here..."
                    spellCheck={false}
                />
            </div>
        )}
      </div>
    </div>
  );
};
