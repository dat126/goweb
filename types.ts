export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

export interface KeyValue {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export interface ApiRequest {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  expectedResponseFormat: 'json' | 'text';
  // Optional response validation: when enabled, actual response must match expectedResponseSample
  validateResponse: boolean;
  expectedResponseSample: string;
  headers: KeyValue[];
  params: KeyValue[];
  bodyType: 'none' | 'json' | 'form-data' | 'x-www-form-urlencoded';
  body: string;
  preScript: string;
  postScript: string;
  perfConfig: PerfConfig;
}

export interface PerfConfig {
  concurrency: number; // Virtual Users (Threads)
  duration: number;    // Seconds
  rampUp: number;      // Seconds
  timeout: number;     // Milliseconds
}

export interface ApiResponse {
  status: number;
  statusText: string;
  time: number; // ms
  size: number; // bytes
  headers: Record<string, string>;
  data: any;
  timestamp: number;
  // Inspection fields
  requestUrl?: string;
  requestMethod?: string;
  requestHeaders?: Record<string, string>;
  requestBody?: string;
  // Environment variables from pre-script execution
  environment?: Record<string, string>;
}

export interface PerfResultPoint {
  timestamp: string; // HH:mm:ss
  rps: number;
  avgLatency: number;
  errorRate: number;
  activeUsers: number;
}

export interface PerfStats {
  totalRequests: number;
  successCount: number;
  errorCount: number;
  totalTime: number; // Cumulative time of all requests
  minLatency: number;
  maxLatency: number;
  isRunning: boolean;
  progress: number; // 0-100
}
