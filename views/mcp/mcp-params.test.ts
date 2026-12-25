import { describe, expect, it } from 'vitest';

import { createAIMcpPayload, toAIMcpFormValues } from './mcp-params';

describe('remote MCP', () => {
  it('defaults to Streamable HTTP and preserves request headers', () => {
    const payload = createAIMcpPayload({
      ...toAIMcpFormValues(),
      name: 'Docs',
      url: 'https://example.com/mcp',
      headersText: '{"Authorization":"Bearer x"}',
    });
    expect(payload).toMatchObject({
      type: 2,
      enabled: true,
      url: 'https://example.com/mcp',
      headers: { Authorization: 'Bearer x' },
    });
    expect(payload).not.toHaveProperty('command');
  });
});
