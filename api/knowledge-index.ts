import { requestClient } from '#/api/request';

export type IndexAction =
  | 'cancel'
  | 'discard'
  | 'estimate'
  | 'pin'
  | 'prepare'
  | 'publish'
  | 'unpin';

export interface KnowledgeVersion {
  active: boolean;
  chunk_chars: number;
  chunks: number;
  computed: number;
  details: {
    cost: null | {
      amount: null | string;
      currency: string;
      pages: number;
      unit: string;
      units: number;
      unpriced: number;
    };
    deferred: boolean;
    error: null | string;
    job: 'estimate' | 'prepare' | 'repair' | null;
    ocr: null | string;
    pinned: boolean;
    retry_after: null | number;
    scenario: string;
  };
  id: number;
  model_id: string;
  overlap: number;
  processed: number;
  provider_id: null | number;
  revision: string;
  state: 'building' | 'estimated' | 'failed' | 'queued' | 'ready' | 'stale';
}

export interface KnowledgePlan {
  chunk_chars: number;
  documents: number;
  scenario: string;
  reparse: boolean;
  matching_version_id: null | number;
  temporary_storage: boolean;
  model_id: null | string;
  overlap: number;
  plan: null | string;
  versions: KnowledgeVersion[];
}

export function getKnowledgePlan(id: number, revision: string) {
  return requestClient.get<KnowledgePlan>(`/api/v1/knowledges/${id}/indexes`, {
    params: { revision },
  });
}

export function manageKnowledgeVersion(
  id: number,
  action: IndexAction,
  revision: string,
  plan: null | string,
  versionId?: number,
) {
  return requestClient.post(`/api/v1/knowledges/${id}/indexes`, {
    action,
    plan,
    revision,
    version_id: versionId,
  });
}

export interface DocumentPublication {
  status: 'draft' | 'published' | 'reference' | 'withdrawn';
  scope: null | string;
  effective_from: null | string;
  effective_until: null | string;
}

export function getDocumentPublication(id: number, doc: number) {
  return requestClient.get<DocumentPublication>(
    `/api/v1/knowledges/${id}/documents/${doc}/publication`,
  );
}

export function updateDocumentPublication(
  id: number,
  doc: number,
  body: DocumentPublication,
) {
  return requestClient.put(
    `/api/v1/knowledges/${id}/documents/${doc}/publication`,
    body,
  );
}

export interface KnowledgeStrategy {
  currency: string;
  keep_days: null | number;
  price_per_million: null | string;
  price_per_page: null | string;
  reparse: boolean;
  scenario: string;
  search: string;
  unit: string;
  wiki: boolean;
}

interface StrategyResponse {
  options: KnowledgeStrategy;
  reranker_available: boolean;
  can_reparse: boolean;
}

export interface KnowledgePage {
  knowledge_id: number;
  title: string;
  topic: string;
  headings: string[];
  summary: string;
  related: number[];
  status: string;
  scope: null | string;
}

export function getKnowledgeStrategy(id: number) {
  return requestClient.get<StrategyResponse>(
    `/api/v1/knowledges/${id}/strategy`,
  );
}

export function saveKnowledgeStrategy(id: number, options: KnowledgeStrategy) {
  return requestClient.put<StrategyResponse>(
    `/api/v1/knowledges/${id}/strategy`,
    options,
  );
}

export function getKnowledgeWiki(
  id: number,
  params: {
    before_id?: number;
    effective_on?: string;
    scope?: string;
    topic: string;
  },
) {
  return requestClient.get<KnowledgePage[]>(`/api/v1/knowledges/${id}/wiki`, {
    params,
  });
}
