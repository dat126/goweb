import React from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PerfConfig, PerfResultPoint, PerfStats } from '../types';
import { Play, Square, Gauge, Activity } from 'lucide-react';

interface PerformancePanelProps {
  config: PerfConfig;
  stats: PerfStats;
  dataPoints: PerfResultPoint[];
  onConfigChange: (config: PerfConfig) => void;
  onStart: () => void;
  onStop: () => void;
}

export const PerformancePanel: React.FC<PerformancePanelProps> = ({ 
  config, 
  stats, 
  dataPoints, 
  onConfigChange, 
  onStart, 
  onStop 
}) => {
  
  const handleChange = (key: keyof PerfConfig, value: number) => {
    onConfigChange({ ...config, [key]: value });
  };

  return (
    <div className="h-full flex flex-col space-y-4">
      {/* Config Section */}
      <div className="bg-gray-900 p-4 rounded-lg border border-gray-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
            <Gauge size={16} className="text-blue-400" />
            压测配置 (Performance Config)
          </h3>
          <div className="flex gap-2">
            {!stats.isRunning ? (
              <button 
                onClick={onStart}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded text-sm font-medium transition-colors"
              >
                <Play size={14} fill="currentColor" /> 开始压测
              </button>
            ) : (
              <button 
                onClick={onStop}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-4 py-1.5 rounded text-sm font-medium transition-colors"
              >
                <Square size={14} fill="currentColor" /> 停止
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">并发数 (Threads)</label>
            <input 
              type="number" 
              value={config.concurrency}
              onChange={(e) => handleChange('concurrency', parseInt(e.target.value) || 0)}
              className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-sm text-white"
              disabled={stats.isRunning}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">持续时间 (Duration, sec)</label>
            <input 
              type="number" 
              value={config.duration}
              onChange={(e) => handleChange('duration', parseInt(e.target.value) || 0)}
              className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-sm text-white"
              disabled={stats.isRunning}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">爬坡时间 (Ramp-up, sec)</label>
            <input 
              type="number" 
              value={config.rampUp}
              onChange={(e) => handleChange('rampUp', parseInt(e.target.value) || 0)}
              className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-sm text-white"
              disabled={stats.isRunning}
            />
          </div>
           <div>
            <label className="block text-xs text-gray-500 mb-1">超时时间 (Timeout, ms)</label>
            <input 
              type="number" 
              value={config.timeout}
              onChange={(e) => handleChange('timeout', parseInt(e.target.value) || 0)}
              className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-sm text-white"
              disabled={stats.isRunning}
            />
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
         <div className="bg-gray-900 p-3 rounded border border-gray-800">
            <div className="text-xs text-gray-500">总请求 (Total Requests)</div>
            <div className="text-2xl font-mono text-white">{stats.totalRequests}</div>
         </div>
         <div className="bg-gray-900 p-3 rounded border border-gray-800">
            <div className="text-xs text-gray-500">平均响应 (Avg Latency)</div>
            <div className="text-2xl font-mono text-yellow-400">
                {stats.totalRequests > 0 ? (stats.totalTime / stats.totalRequests).toFixed(1) : 0} <span className="text-xs text-gray-500">ms</span>
            </div>
         </div>
         <div className="bg-gray-900 p-3 rounded border border-gray-800">
            <div className="text-xs text-gray-500">错误率 (Error Rate)</div>
            <div className="text-2xl font-mono text-red-400">
                {stats.totalRequests > 0 ? ((stats.errorCount / stats.totalRequests) * 100).toFixed(2) : 0}%
            </div>
         </div>
         <div className="bg-gray-900 p-3 rounded border border-gray-800 relative overflow-hidden">
            <div className="text-xs text-gray-500">进度 (Progress)</div>
            <div className="text-2xl font-mono text-blue-400">{stats.progress.toFixed(0)}%</div>
            <div className="absolute bottom-0 left-0 h-1 bg-blue-600 transition-all duration-300" style={{ width: `${stats.progress}%`}}></div>
         </div>
      </div>

      {/* Charts */}
      <div className="flex-1 min-h-0 grid grid-rows-2 gap-4">
         <div className="bg-gray-900 p-4 rounded border border-gray-800 flex flex-col min-h-0">
            <h4 className="text-xs font-semibold text-gray-400 mb-2 flex items-center gap-2">
                <Activity size={14} /> RPS (Requests per Second)
            </h4>
            <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dataPoints}>
                        <defs>
                            <linearGradient id="colorRps" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                        <XAxis dataKey="timestamp" tick={{fontSize: 10, fill: '#9ca3af'}} interval="preserveStartEnd" minTickGap={30} />
                        <YAxis tick={{fontSize: 10, fill: '#9ca3af'}} />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', fontSize: '12px' }} 
                            itemStyle={{ color: '#e5e7eb' }}
                        />
                        <Area type="monotone" dataKey="rps" stroke="#3b82f6" fillOpacity={1} fill="url(#colorRps)" isAnimationActive={false} />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
         </div>

         <div className="bg-gray-900 p-4 rounded border border-gray-800 flex flex-col min-h-0">
            <h4 className="text-xs font-semibold text-gray-400 mb-2 flex items-center gap-2">
                <Activity size={14} /> Latency (ms)
            </h4>
             <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dataPoints}>
                        <defs>
                            <linearGradient id="colorLat" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#facc15" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#facc15" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                        <XAxis dataKey="timestamp" tick={{fontSize: 10, fill: '#9ca3af'}} interval="preserveStartEnd" minTickGap={30} />
                        <YAxis tick={{fontSize: 10, fill: '#9ca3af'}} />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', fontSize: '12px' }} 
                            itemStyle={{ color: '#e5e7eb' }}
                        />
                        <Area type="monotone" dataKey="avgLatency" stroke="#facc15" fillOpacity={1} fill="url(#colorLat)" isAnimationActive={false} />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
         </div>
      </div>
    </div>
  );
};