import { describe, expect, it } from 'vitest';

import { parseStandardMcpJson } from './mcp-import';

describe('parseStandardMcpJson', () => {
  it('keeps local commands out of remote imports', () => {
    expect(() =>
      parseStandardMcpJson('{"mcpServers":{"local":{"command":"uvx"}}}'),
    ).toThrow('请在桌面客户端导入');
  });

  it('parses sse and streamable http servers', () => {
    expect(
      parseStandardMcpJson(`{
        "mcpServers": {
          "sse-server": {
            "type": "sse",
            "url": "https://example.com/events",
            "headers": { "Authorization": "Bearer x" }
          },
          "http-server": {
            "type": "streamableHttp",
            "url": "https://example.com/mcp"
          }
        }
      }`),
    ).toEqual([
      {
        name: 'sse-server',
        type: 1,
        description: null,
        url: 'https://example.com/events',
        headers: { Authorization: 'Bearer x' },
        timeout: 5,
        read_timeout: 300,
        tool_prefix: null,
        include_instructions: false,
      },
      {
        name: 'http-server',
        type: 2,
        description: null,
        url: 'https://example.com/mcp',
        headers: null,
        timeout: 5,
        read_timeout: 300,
        tool_prefix: null,
        include_instructions: false,
      },
    ]);
  });

  it('parses vscode servers wrapper and infers type from url', () => {
    expect(
      parseStandardMcpJson(`{
        "servers": {
          "remote": {
            "url": "https://example.com/mcp"
          },
          "legacy": {
            "baseUrl": "https://example.com/sse"
          }
        }
      }`),
    ).toMatchObject([
      { name: 'remote', type: 2, url: 'https://example.com/mcp' },
      { name: 'legacy', type: 1, url: 'https://example.com/sse' },
    ]);
  });

  it('parses a single remote server', () => {
    expect(
      parseStandardMcpJson('{"name":"docs","url":"https://example.com/mcp"}'),
    ).toMatchObject([{ name: 'docs', type: 2 }]);
  });

  it('skips inMemory servers and maps extra fields', () => {
    expect(
      parseStandardMcpJson(`{
        "mcpServers": {
          "memory": { "type": "inMemory" },
          "docs": {
            "url": "https://example.com/mcp",
            "description": "  demo  ",
            "timeout": 8,
            "readTimeout": 120,
            "toolPrefix": " docs ",
            "includeInstructions": true
          }
        }
      }`),
    ).toEqual([
      {
        name: 'docs',
        type: 2,
        description: 'demo',
        url: 'https://example.com/mcp',
        headers: null,
        timeout: 8,
        read_timeout: 120,
        tool_prefix: 'docs',
        include_instructions: true,
      },
    ]);
  });

  it('rejects invalid json and missing transport fields', () => {
    expect(() => parseStandardMcpJson('')).toThrow('请粘贴 MCP JSON 配置');
    expect(() => parseStandardMcpJson('{')).toThrow('MCP JSON 格式无效');
    expect(() => parseStandardMcpJson('{"foo":1}')).toThrow(
      '未识别到标准 MCP 配置，请使用 mcpServers 格式',
    );
    expect(() =>
      parseStandardMcpJson('{"mcpServers":{"bad":{"type":"stdio"}}}'),
    ).toThrow('bad 为 STDIO 服务，请在桌面客户端导入');
  });
});
