import { requestClient } from '#/api/request';

export interface SearchProvider {
  endpoint: string;
  engine:
    | 'baidu'
    | 'bocha'
    | 'doubao'
    | 'duckduckgo'
    | 'exa'
    | 'keenable'
    | 'tavily';
  limit: number;
  price_per_thousand: number;
  priority: null | number;
  region: 'cn' | 'global';
  timeout: number;
}

export interface SearchPolicy {
  allow_global: boolean;
  blocked_domains: string[];
  deep_budget: number;
  strategy: 'builtin' | 'deep' | 'smart';
  providers: SearchProvider[];
  trusted_domains: string[];
}

interface SearchUsage {
  calls: number;
  empty: number;
  estimated_cost: number;
  failures: number;
  latency_ms: number;
}

export interface SearchSettings {
  active: boolean;
  automatic: SearchProvider['engine'][];
  configured: string[];
  endpoints: Record<string, string>;
  policy: SearchPolicy;
  usage: null | Record<string, SearchUsage>;
}

const path = '/api/v1/web-search-options/settings';

export function getSearchSettings() {
  return requestClient.get<SearchSettings>(path);
}

export function saveSearchSettings(
  policy: SearchPolicy,
  credentials: Record<string, string>,
) {
  return requestClient.put(path, { policy, credentials });
}
