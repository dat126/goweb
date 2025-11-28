import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { RequestPanel } from './components/RequestPanel';
import { PerformancePanel } from './components/PerformancePanel';
import { ApiRequest, ApiResponse, PerfConfig, PerfResultPoint, PerfStats } from './types';
import { INITIAL_REQUESTS, generateId } from './constants';
import { executePreScript, replaceRequestVariables } from './utils/scriptExecutor';
import { Clock, CheckCircle2, AlertCircle, BarChart2, FileText, Terminal, Play, ArrowUpRight, ArrowDownLeft, Layers } from 'lucide-react';

export default function App() {
    const [requests, setRequests] = useState<ApiRequest[]>(INITIAL_REQUESTS);
    const [selectedId, setSelectedId] = useState<string>(INITIAL_REQUESTS[0].id);
    const [activeView, setActiveView] = useState<'response' | 'performance'>('response');
    const [response, setResponse] = useState<ApiResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [responseTab, setResponseTab] = useState<'body' | 'headers' | 'request' | 'environment'>('body');

    // Performance State
    const [perfStats, setPerfStats] = useState<PerfStats>({
        totalRequests: 0,
        successCount: 0,
        errorCount: 0,
        totalTime: 0,
        minLatency: 0,
        maxLatency: 0,
        isRunning: false,
        progress: 0
    });
    const [perfDataPoints, setPerfDataPoints] = useState<PerfResultPoint[]>([]);

    // Refs for performance testing loop
    const perfIntervalRef = useRef<number | null>(null);
    const perfStartTimeRef = useRef<number>(0);
    const isPerfRunningRef = useRef(false);
    const activeWorkersRef = useRef(0);

    // Stats buffer for the current tick
    const statsBuffer = useRef({
        requests: 0,
        errors: 0,
        latencySum: 0,
        minLat: 999999,
        maxLat: 0
    });

    const selectedRequest = requests.find(r => r.id === selectedId) || requests[0];

    const handleUpdate = (updatedReq: ApiRequest) => {
        setRequests(reqs => reqs.map(r => r.id === updatedReq.id ? updatedReq : r));
    };

    const handleAddRequest = () => {
        const newReq: ApiRequest = {
            ...INITIAL_REQUESTS[0],
            id: generateId(),
            name: 'New Request',
            url: '',
            method: 'GET'
        };
        setRequests([...requests, newReq]);
        setSelectedId(newReq.id);
    };

    // Shallow match actual response against expected sample (subset match)
    const matchesExpected = (actual: any, expected: any): boolean => {
        if (expected === null || expected === undefined) return true;
        if (typeof expected !== 'object' || expected === null) {
            return actual === expected;
        }
        if (Array.isArray(expected)) {
            if (!Array.isArray(actual)) return false;
            return expected.every((item, idx) => matchesExpected(actual[idx], item));
        }
        // object subset match
        if (typeof actual !== 'object' || actual === null) return false;
        return Object.keys(expected).every(key => matchesExpected(actual[key], expected[key]));
    };

    // Helper to build request object with pre-script execution and variable replacement
    const buildRequestDetails = async (req: ApiRequest) => {
        let processedRequest = { ...req };
        let environment: { [key: string]: string } = {};

        // Execute pre-script if exists
        if (req.preScript && req.preScript.trim()) {
            console.log('Executing pre-script...');
            const result = await executePreScript(req.preScript, processedRequest, environment);
            if (result.error) {
                console.error('Pre-script error:', result.error);
            } else {
                environment = result.environment;
                console.log('Environment variables after pre-script:', environment);
            }
        }

        // Replace template variables in request
        processedRequest = replaceRequestVariables(processedRequest, environment);

        // Build URL
        const urlObj = new URL(processedRequest.url || 'https://jsonplaceholder.typicode.com/posts/1');
        processedRequest.params.forEach(p => {
            if(p.enabled) urlObj.searchParams.append(p.key, p.value);
        });

        // Build headers
        const headers: Record<string, string> = {};
        processedRequest.headers.forEach(h => {
            if(h.enabled) headers[h.key] = h.value;
        });

        const fetchOptions: RequestInit = {
            method: processedRequest.method,
            headers: headers,
        };

        if (processedRequest.method !== 'GET' && processedRequest.bodyType !== 'none') {
            fetchOptions.body = processedRequest.body;
        }

        return {
            url: urlObj.toString(),
            options: fetchOptions,
            headers,
            environment // Return environment for debugging
        };
    };

    // Single Request Runner
    const runRequest = async () => {
        setLoading(true);
        setResponse(null);
        setActiveView('response');

        const startTime = performance.now();
        const { url, options, headers, environment } = await buildRequestDetails(selectedRequest);
        const expectedFormat = selectedRequest.expectedResponseFormat || 'json';
        let expectedSample: any = null;
        if (selectedRequest.validateResponse) {
            try {
                expectedSample = JSON.parse(selectedRequest.expectedResponseSample || '{}');
            } catch {
                expectedSample = null;
            }
        }

        try {
            const res = await fetch(url, options);
            let data;
            let formatValid = true;
            let contentValid = true;
            let size = 0;

            const text = await res.text();
            size = text.length;
            if (expectedFormat === 'json') {
                try {
                    data = JSON.parse(text);
                } catch {
                    data = { error: '响应格式不匹配，期望 JSON', raw: text };
                    formatValid = false;
                }
            } else {
                data = text;
            }

            if (selectedRequest.validateResponse) {
                if (!expectedSample) {
                    contentValid = false;
                    data = { error: '预期响应样例不是合法 JSON', raw: data };
                } else if (!matchesExpected(data, expectedSample)) {
                    contentValid = false;
                    data = { error: '响应未匹配预期样例', expected: expectedSample, actual: data };
                }
            }

            const endTime = performance.now();

            // Headers extraction
            const resHeaders: Record<string, string> = {};
            res.headers.forEach((v, k) => resHeaders[k] = v);

            setResponse({
                status: formatValid && contentValid ? res.status : 0,
                statusText: formatValid && contentValid ? res.statusText : 'Invalid Response Content',
                time: Math.round(endTime - startTime),
                size: size,
                headers: resHeaders,
                data,
                timestamp: Date.now(),
                // Actual request info for inspection
                requestUrl: url,
                requestMethod: options.method,
                requestHeaders: headers,
                requestBody: options.body as string,
                // Include environment variables for debugging
                environment
            });
        } catch (error: any) {
            setResponse({
                status: 0,
                statusText: 'Network Error',
                time: 0,
                size: 0,
                headers: {},
                data: { error: error.message },
                timestamp: Date.now(),
                requestUrl: url,
                requestMethod: options.method,
                requestHeaders: headers,
                requestBody: options.body as string,
                environment
            });
        } finally {
            setLoading(false);
        }
    };

    // --- Real Performance Runner ---

    // Single worker function that loops until stopped
    const runWorker = async (reqConfig: ApiRequest) => {
        // Parse expected sample once per worker
        let expectedSample: any = null;
        if (reqConfig.validateResponse) {
            try {
                expectedSample = JSON.parse(reqConfig.expectedResponseSample || '{}');
            } catch {
                expectedSample = null;
            }
        }

        while (isPerfRunningRef.current) {
            const start = performance.now();
            try {
                // Rebuild request each iteration to refresh pre-script outputs (e.g., agentOrderCode)
                const { url, options } = await buildRequestDetails(reqConfig);

                const res = await fetch(url, { ...options, cache: 'no-store' }); // Ensure no caching
                let valid = true;

                if (reqConfig.validateResponse) {
                    const text = await res.text();
                    if (!expectedSample) {
                        valid = false;
                    } else {
                        try {
                            const actual = JSON.parse(text);
                            valid = matchesExpected(actual, expectedSample);
                        } catch {
                            valid = false;
                        }
                    }
                } else {
                    // Drain response with minimal overhead to reduce per-request cost
                    if (res.body && (res.body as any).cancel) {
                        await (res.body as any).cancel();
                    } else {
                        await res.arrayBuffer();
                    }
                }

                const lat = performance.now() - start;

                // Update atomic stats buffer
                statsBuffer.current.requests++;
                statsBuffer.current.latencySum += lat;
                statsBuffer.current.minLat = Math.min(statsBuffer.current.minLat, lat);
                statsBuffer.current.maxLat = Math.max(statsBuffer.current.maxLat, lat);

                if (!res.ok || !valid) statsBuffer.current.errors++;
            } catch (e) {
                statsBuffer.current.errors++;
            }
        }
    };

    const startPerformanceTest = () => {
        if (perfStats.isRunning) return;

        // Reset Stats
        setPerfStats({
            totalRequests: 0,
            successCount: 0,
            errorCount: 0,
            totalTime: 0,
            minLatency: 0,
            maxLatency: 0,
            isRunning: true,
            progress: 0
        });
        setPerfDataPoints([]);

        // Initialize Refs
        perfStartTimeRef.current = Date.now();
        isPerfRunningRef.current = true;
        activeWorkersRef.current = 0;
        statsBuffer.current = { requests: 0, errors: 0, latencySum: 0, minLat: 999999, maxLat: 0 };

        setActiveView('performance');

        const config = selectedRequest.perfConfig;
        const totalDurationMs = config.duration * 1000;

        // Start Monitor Interval (Updates UI)
        perfIntervalRef.current = window.setInterval(() => {
            const now = Date.now();
            const elapsed = now - perfStartTimeRef.current;
            const progress = Math.min((elapsed / totalDurationMs) * 100, 100);

            if (elapsed >= totalDurationMs) {
                stopPerformanceTest();
                return;
            }

            // Manage Concurrency (Ramp Up)
            const targetConcurrency = Math.min(
                config.concurrency,
                Math.ceil(config.concurrency * (elapsed / ((config.rampUp || 1) * 1000)))
            );
            const effectiveConcurrency = Math.max(1, targetConcurrency);

            // Spawn workers if needed
            if (activeWorkersRef.current < effectiveConcurrency) {
                const needed = effectiveConcurrency - activeWorkersRef.current;
                for(let i=0; i<needed; i++) {
                    activeWorkersRef.current++;
                    runWorker(selectedRequest).catch(() => { activeWorkersRef.current--; });
                }
            }

            // Harvest stats from buffer
            const tickReqs = statsBuffer.current.requests;
            const tickErrs = statsBuffer.current.errors;
            const tickLatSum = statsBuffer.current.latencySum;
            const tickMin = statsBuffer.current.minLat === 999999 ? 0 : statsBuffer.current.minLat;
            const tickMax = statsBuffer.current.maxLat;

            // Reset buffer for next tick
            statsBuffer.current = { requests: 0, errors: 0, latencySum: 0, minLat: 999999, maxLat: 0 };

            if (tickReqs > 0) {
                setPerfStats(prev => ({
                    ...prev,
                    totalRequests: prev.totalRequests + tickReqs,
                    successCount: prev.successCount + (tickReqs - tickErrs),
                    errorCount: prev.errorCount + tickErrs,
                    totalTime: prev.totalTime + tickLatSum,
                    minLatency: prev.minLatency === 0 ? tickMin : Math.min(prev.minLatency, tickMin),
                    maxLatency: Math.max(prev.maxLatency, tickMax),
                    progress,
                    isRunning: true
                }));

                setPerfDataPoints(prev => {
                    const newPoint: PerfResultPoint = {
                        timestamp: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
                        rps: tickReqs, // This is roughly reqs per interval (1s)
                        avgLatency: Math.round(tickLatSum / tickReqs),
                        errorRate: tickErrs / tickReqs,
                        activeUsers: activeWorkersRef.current
                    };
                    const newData = [...prev, newPoint];
                    if (newData.length > 30) newData.shift();
                    return newData;
                });
            } else {
                setPerfStats(prev => ({ ...prev, progress }));
            }

        }, 1000);
    };

    const stopPerformanceTest = () => {
        isPerfRunningRef.current = false;
        if (perfIntervalRef.current) {
            clearInterval(perfIntervalRef.current);
            perfIntervalRef.current = null;
        }
        setPerfStats(prev => ({ ...prev, isRunning: false, progress: 100 }));
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            isPerfRunningRef.current = false;
            if (perfIntervalRef.current) clearInterval(perfIntervalRef.current);
        };
    }, []);

    return (
        <div className="flex h-screen bg-gray-950 text-gray-100 font-sans">
            <Sidebar
                requests={requests}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onAdd={handleAddRequest}
            />

            <div className="flex-1 flex flex-col min-w-0">
                <div className="flex-1 flex min-h-0">
                    {/* Left: Request Editor */}
                    <div className="flex-1 border-r border-gray-800 min-w-0">
                        <RequestPanel
                            request={selectedRequest}
                            onUpdate={handleUpdate}
                            onRun={runRequest}
                            isPerforming={perfStats.isRunning}
                        />
                    </div>

                    {/* Right: Results / Performance */}
                    <div className="flex-1 flex flex-col min-w-0 bg-gray-900">
                        <div className="flex border-b border-gray-800 bg-gray-900">
                            <button
                                onClick={() => setActiveView('response')}
                                className={`px-4 py-3 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors ${activeView === 'response' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
                            >
                                <Terminal size={14} /> 响应控制台 (Response)
                            </button>
                            <button
                                onClick={() => setActiveView('performance')}
                                className={`px-4 py-3 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors ${activeView === 'performance' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
                            >
                                <BarChart2 size={14} /> 性能监控 (Performance)
                            </button>
                        </div>

                        <div className="flex-1 p-4 overflow-y-auto min-h-0">
                            {activeView === 'response' ? (
                                <div className="h-full flex flex-col">
                                    {!response && !loading && (
                                        <div className="h-full flex flex-col items-center justify-center text-gray-600 space-y-2">
                                            <div className="w-16 h-16 rounded-full bg-gray-800 flex items-center justify-center">
                                                <Play size={32} className="ml-1 opacity-50" />
                                            </div>
                                            <p>发送请求以查看响应</p>
                                        </div>
                                    )}

                                    {loading && (
                                        <div className="h-full flex items-center justify-center text-blue-400 gap-2">
                                            <div className="animate-spin h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                                            处理中...
                                        </div>
                                    )}

                                    {response && !loading && (
                                        <div className="h-full flex flex-col space-y-4">
                                            {/* Status Bar */}
                                            <div className="flex items-center gap-4 text-xs font-mono border-b border-gray-800 pb-2">
                                        <span className={`font-bold px-2 py-0.5 rounded ${response.status >= 200 && response.status < 300 ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
                                            {response.status} {response.statusText}
                                        </span>
                                                <span className="flex items-center gap-1 text-gray-400">
                                            <Clock size={12} /> {response.time}ms
                                        </span>
                                                <span className="flex items-center gap-1 text-gray-400">
                                            <FileText size={12} /> {response.size} B
                                        </span>
                                            </div>

                                            {/* Inner Tabs for Response/Request View */}
                                            <div className="flex gap-2 text-xs mb-2">
                                                <button
                                                    onClick={() => setResponseTab('body')}
                                                    className={`px-3 py-1 rounded-full border ${responseTab === 'body' ? 'bg-gray-800 border-gray-600 text-white' : 'border-transparent text-gray-500 hover:bg-gray-800'}`}
                                                >
                                                    Response Body
                                                </button>
                                                <button
                                                    onClick={() => setResponseTab('headers')}
                                                    className={`px-3 py-1 rounded-full border ${responseTab === 'headers' ? 'bg-gray-800 border-gray-600 text-white' : 'border-transparent text-gray-500 hover:bg-gray-800'}`}
                                                >
                                                    Response Headers
                                                </button>
                                                <button
                                                    onClick={() => setResponseTab('request')}
                                                    className={`px-3 py-1 rounded-full border ${responseTab === 'request' ? 'bg-gray-800 border-gray-600 text-blue-300' : 'border-transparent text-gray-500 hover:bg-gray-800'}`}
                                                >
                                                    Actual Request
                                                </button>
                                                {response.environment && Object.keys(response.environment).length > 0 && (
                                                    <button
                                                        onClick={() => setResponseTab('environment')}
                                                        className={`px-3 py-1 rounded-full border ${responseTab === 'environment' ? 'bg-gray-800 border-gray-600 text-green-300' : 'border-transparent text-gray-500 hover:bg-gray-800'}`}
                                                    >
                                                        Environment ({Object.keys(response.environment).length})
                                                    </button>
                                                )}
                                            </div>

                                            {/* Content Area */}
                                            <div className="flex-1 bg-gray-950 rounded p-4 border border-gray-800 overflow-auto shadow-inner relative">
                                                {responseTab === 'body' && (
                                                    <pre className="text-sm font-mono text-gray-300 whitespace-pre-wrap">
                                                {typeof response.data === 'object' ? JSON.stringify(response.data, null, 2) : response.data}
                                            </pre>
                                                )}

                                                {responseTab === 'headers' && (
                                                    <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs font-mono">
                                                        {Object.entries(response.headers).map(([k, v]) => (
                                                            <React.Fragment key={k}>
                                                                <span className="text-blue-400 text-right select-none">{k}:</span>
                                                                <span className="text-gray-300 break-all">{v}</span>
                                                            </React.Fragment>
                                                        ))}
                                                    </div>
                                                )}

                                                {responseTab === 'request' && (
                                                    <div className="space-y-4">
                                                        <div>
                                                            <div className="text-xs font-bold text-gray-500 mb-1 flex items-center gap-2"><ArrowUpRight size={12}/> REQUEST URL</div>
                                                            <div className="font-mono text-sm break-all text-blue-300 bg-gray-900/50 p-2 rounded">
                                                                <span className="font-bold text-yellow-500 mr-2">{response.requestMethod}</span>
                                                                {response.requestUrl}
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <div className="text-xs font-bold text-gray-500 mb-1 flex items-center gap-2"><Layers size={12}/> REQUEST HEADERS</div>
                                                            <div className="font-mono text-xs bg-gray-900/50 p-2 rounded">
                                                                {response.requestHeaders && Object.keys(response.requestHeaders).length > 0 ? (
                                                                    Object.entries(response.requestHeaders).map(([k, v]) => (
                                                                        <div key={k} className="flex gap-2">
                                                                            <span className="text-blue-400">{k}:</span>
                                                                            <span className="text-gray-400">{v}</span>
                                                                        </div>
                                                                    ))
                                                                ) : <span className="text-gray-600 italic">No headers</span>}
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <div className="text-xs font-bold text-gray-500 mb-1 flex items-center gap-2"><FileText size={12}/> REQUEST BODY</div>
                                                            <div className="font-mono text-xs bg-gray-900/50 p-2 rounded text-gray-300 whitespace-pre-wrap">
                                                                {response.requestBody || <span className="text-gray-600 italic">No body</span>}
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}

                                                {responseTab === 'environment' && response.environment && (
                                                    <div className="space-y-2">
                                                        <div className="text-xs font-bold text-gray-500 mb-3 flex items-center gap-2">
                                                            <FileText size={12}/> ENVIRONMENT VARIABLES
                                                        </div>
                                                        <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs font-mono">
                                                            {Object.entries(response.environment).map(([k, v]) => (
                                                                <React.Fragment key={k}>
                                                                    <span className="text-green-400 text-right select-none">{k}:</span>
                                                                    <span className="text-gray-300 break-all font-mono bg-gray-900/50 px-2 py-0.5 rounded">
                                                                        {String(v).length > 100 ? `${String(v).substring(0, 100)}...` : String(v)}
                                                                    </span>
                                                                </React.Fragment>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <PerformancePanel
                                    config={selectedRequest.perfConfig}
                                    stats={perfStats}
                                    dataPoints={perfDataPoints}
                                    onConfigChange={(cfg) => handleUpdate({ ...selectedRequest, perfConfig: cfg })}
                                    onStart={startPerformanceTest}
                                    onStop={stopPerformanceTest}
                                />
                            )}
                        </div>
                    </div>
                </div>

                {/* Status Bar */}
                <div className="h-8 bg-blue-900/20 border-t border-gray-800 flex items-center px-4 text-xs text-blue-300 justify-between">
                    <div className="flex gap-4">
                        <span>GoMeter Web Client</span>
                        <span>{perfStats.isRunning ? `Running Load Test: ${activeWorkersRef.current} Active Threads` : 'Ready'}</span>
                    </div>
                    <div className="text-gray-500">
                        {selectedRequest.id}
                    </div>
                </div>
            </div>
        </div>
    );
}
