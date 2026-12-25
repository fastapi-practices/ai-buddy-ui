import type { AIMcpParams, AIMcpResult, AIMcpType } from '../../api';

export const MCP_STREAMABLE_HTTP_TYPE: AIMcpType = 2;

export interface AIMcpFormValues {
  category?: null | string;
  icon?: null | string;
  sort?: number;
  name: string;
  type: AIMcpType;
  enabled?: boolean;
  description?: null | string;
  url?: null | string;
  headersText?: null | string;
  timeout?: number;
  read_timeout?: number;
  tool_prefix?: null | string;
  include_instructions?: boolean;
}

function parseJsonObject(
  value: null | string | undefined,
  field: string,
): null | Record<string, unknown> {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }

  const parsed = JSON.parse(trimmed) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${field} 必须是 JSON 对象`);
  }
  return parsed as Record<string, unknown>;
}

export function toAIMcpFormValues(row?: AIMcpResult): AIMcpFormValues {
  const type = row?.type ?? MCP_STREAMABLE_HTTP_TYPE;
  return {
    name: row?.name ?? '',
    category: row?.category ?? '',
    icon: row?.icon ?? '',
    sort: row?.sort ?? 0,
    type,
    enabled: row?.enabled ?? true,
    description: row?.description ?? '',
    url: row?.url ?? '',
    headersText: row?.headers ? JSON.stringify(row.headers, null, 2) : '',
    timeout: row?.timeout ?? 5,
    read_timeout: row?.read_timeout ?? 300,
    tool_prefix: row?.tool_prefix ?? '',
    include_instructions: row?.include_instructions ?? false,
  };
}

export function createAIMcpPayload(values: AIMcpFormValues): AIMcpParams {
  const type = Number(values.type) as AIMcpType;
  if (type !== 1 && type !== 2) throw new Error('STDIO 服务请在桌面客户端配置');

  return {
    name: values.name.trim(),
    category: values.category?.trim() || null,
    icon: values.icon?.trim() || null,
    sort: values.sort ?? 0,
    type,
    enabled: values.enabled ?? true,
    description: values.description?.trim() || null,
    url: values.url?.trim() || null,
    headers: parseJsonObject(values.headersText, '请求头'),
    timeout: values.timeout ?? 5,
    read_timeout: values.read_timeout ?? 300,
    tool_prefix: values.tool_prefix?.trim() || null,
    include_instructions: values.include_instructions === true,
  };
}
