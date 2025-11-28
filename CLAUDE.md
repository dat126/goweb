# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

GoMeter Web is a React-based API testing and performance monitoring tool. It provides a Postman-like interface for making HTTP requests and includes load testing capabilities with real-time performance monitoring.

## Development Commands

### Setup
```bash
npm install
```

### Development
```bash
npm run dev
```
Starts the Vite development server on port 3000 with hot reload.

### Build
```bash
npm run build
```
Creates a production build using Vite.

### Preview
```bash
npm run preview
```
Preview the production build locally.

## Architecture

### Core Components Structure
- **App.tsx**: Main application component managing state and orchestration
- **components/**: React components for specific UI sections
  - **Sidebar.tsx**: Request collection and navigation
  - **RequestPanel.tsx**: Request builder with method, URL, headers, params, and body
  - **ResponsePanel.tsx**: Response viewer with tabs for body/headers/request inspection
  - **PerformancePanel.tsx**: Load testing configuration and real-time results

### Key Architectural Patterns

**State Management**: Centralized in App.tsx using React hooks
- `requests`: Array of API request configurations
- `selectedId`: Currently active request
- `response`: Single request response data
- `perfStats` & `perfDataPoints`: Performance testing state

**Performance Testing Implementation**:
- Uses Web Workers simulation via async loops with concurrency control
- Real-time stats aggregation with 1-second intervals
- Ramp-up support for gradual load increase
- Metrics collection: RPS, latency, error rate, active users

**Request Execution Flow**:
1. Build request details from form state (URL params, headers, body)
2. Execute via fetch API
3. Capture timing, response size, headers
4. Parse JSON when possible
5. Display formatted response with inspection capabilities

### Type System

**Core Types** (types.ts):
- `ApiRequest`: Complete request configuration with performance settings
- `ApiResponse`: Response data with inspection fields
- `PerfConfig`: Load test parameters (concurrency, duration, ramp-up)
- `PerfStats`: Aggregated performance metrics
- `PerfResultPoint`: Time-series data point for charts

### Environment Configuration

**API Key**: Set `GEMINI_API_KEY` in `.env.local` for Gemini AI integration
**Vite Config**: Exposes API key via `define` for browser access

### Path Aliases

`@/*` maps to the project root directory for clean imports.

## Key Features

### Request Management
- Multiple HTTP methods (GET, POST, PUT, DELETE, PATCH)
- Dynamic header and parameter management
- Multiple body types (JSON, form-data, x-www-form-urlencoded)
- Request scripting hooks (pre/post)

### Performance Testing
- Configurable virtual users (concurrency)
- Test duration and ramp-up settings
- Real-time performance monitoring with charts
- Automatic request throttling to prevent UI freeze

### Response Inspection
- Three-tab view: Response Body, Response Headers, Actual Request
- JSON syntax highlighting
- Status code color coding
- Timing and size metrics

## Technology Stack

- **React 19**: Latest React with concurrent features
- **TypeScript**: Full type safety
- **Vite**: Fast build tool and dev server
- **Lucide React**: Icon library
- **Recharts**: Performance monitoring charts
- **UUID**: Request ID generation

## Testing Notes

This is a client-side only application that runs entirely in the browser. When making requests to external APIs, be mindful of:
- CORS policies may block certain requests
- Performance tests run client-side and are limited by browser capabilities
- Load testing simulation uses async loops, not true Web Workers