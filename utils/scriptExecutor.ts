import CryptoJS from 'crypto-js';

// Environment variables store
interface Environment {
  [key: string]: string;
}

// Postman-like API simulation
class PostmanAPI {
  private environment: Environment = {};

  // Create environment object with methods
  readonly environment = {
    get: (key: string): string => this.get(key),
    set: (key: string, value: string): void => this.set(key, value),
    unset: (key: string): void => this.unset(key),
    clear: (): void => this.clear(),
    // For compatibility with direct access
    __env__: {} as Environment
  };

  constructor(environment: Environment = {}) {
    this.environment.__env__ = { ...environment };
  }

  // Environment methods
  get(key: string): string {
    return this.environment.__env__[key] || '';
  }

  set(key: string, value: string): void {
    this.environment.__env__[key] = value;
  }

  unset(key: string): void {
    delete this.environment.__env__[key];
  }

  clear(): void {
    this.environment.__env__ = {};
  }

  // Get all environment variables
  getEnvironment(): Environment {
    return { ...this.environment.__env__ };
  }

  // Update environment from external source
  updateEnvironment(env: Environment): void {
    this.environment.__env__ = { ...this.environment.__env__, ...env };
  }
}

// Create a safe execution context for scripts
function createScriptContext(pm: PostmanAPI, request: any) {
  // Expose request on pm so scripts can access pm.request.* like Postman
  (pm as any).request = request;

  return {
    pm,
    CryptoJS,
    request,
    console: {
      log: (...args: any[]) => console.log('[Pre-script]', ...args),
      error: (...args: any[]) => console.error('[Pre-script]', ...args)
    }
  };
}

// Execute pre-script with sandboxed environment
export async function executePreScript(
  script: string,
  request: any,
  environment: Environment = {}
): Promise<{ environment: Environment; error?: string }> {
  const pm = new PostmanAPI(environment);

  try {
    // Prepare request context so scripts can read/update body
    const requestContext = {
      body: {
        raw: request.body,
        update: (newBody: string) => {
          request.body = newBody;
          requestContext.body.raw = newBody;
        }
      }
    };

    // Create execution context
    const context = createScriptContext(pm, requestContext);

    // Create function from script and execute with context
    const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
    const scriptFunction = new AsyncFunction('pm', 'CryptoJS', 'request', 'console', script);

    // Execute the script
    await scriptFunction.call(context, pm, CryptoJS, context.request, context.console);

    return {
      environment: pm.getEnvironment()
    };
  } catch (error) {
    console.error('Pre-script execution error:', error);
    return {
      environment: pm.getEnvironment(),
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Replace template variables in text
export function replaceTemplateVariables(
  text: string,
  environment: Environment
): string {
  if (!text) return text;

  // Replace {{variable}} patterns
  return text.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
    const value = environment[key.trim()];
    return value !== undefined ? value : match;
  });
}

// Replace template variables in request object
export function replaceRequestVariables(
  request: any,
  environment: Environment
): any {
  const replaced = { ...request };

  // Replace URL
  if (replaced.url) {
    replaced.url = replaceTemplateVariables(replaced.url, environment);
  }

  // Replace headers
  if (replaced.headers) {
    replaced.headers = replaced.headers.map((header: any) => ({
      ...header,
      value: replaceTemplateVariables(header.value, environment)
    }));
  }

  // Replace params
  if (replaced.params) {
    replaced.params = replaced.params.map((param: any) => ({
      ...param,
      value: replaceTemplateVariables(param.value, environment)
    }));
  }

  // Replace body
  if (replaced.body) {
    replaced.body = replaceTemplateVariables(replaced.body, environment);
  }

  return replaced;
}
