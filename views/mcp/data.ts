import type { AIMcpResult, AIMcpType } from '../../api';

import type { VbenFormSchema } from '#/adapter/form';
import type { OnActionClickFn, VxeGridProps } from '#/adapter/vxe-table';

import { $t } from '@vben/locales';

import { ownerColumn } from '../owner';
import { canConfigureMcpOAuth } from './mcp-oauth-params';
import { MCP_STREAMABLE_HTTP_TYPE } from './mcp-params';

export const MCP_TYPE_OPTIONS = [
  { label: 'SSE', value: 1 },
  { label: 'Streamable HTTP', value: 2 },
];

export function getMcpTypeLabel(type: AIMcpType | number) {
  return (
    MCP_TYPE_OPTIONS.find((item) => item.value === type)?.label ??
    `Type ${type}`
  );
}

export const queryMcpSchema: VbenFormSchema[] = [
  {
    component: 'Input',
    fieldName: 'name',
    label: 'MCP 名称',
  },
  {
    component: 'Select',
    componentProps: {
      allowClear: true,
      options: MCP_TYPE_OPTIONS,
    },
    fieldName: 'type',
    label: 'MCP 类型',
  },
];

export function useMcpColumns(
  onActionClick?: OnActionClickFn<AIMcpResult>,
  isSuperuser: () => boolean = () => false,
): VxeGridProps['columns'] {
  return [
    {
      field: 'seq',
      title: $t('common.table.id'),
      type: 'seq',
      width: 60,
    },
    { field: 'name', title: '名称', width: 180, align: 'left' },
    { field: 'category', title: $t('ai-buddy.mcpManage.category'), width: 110 },
    { field: 'sort', title: $t('ai-buddy.mcpManage.sort'), width: 76 },
    ownerColumn(),
    {
      field: 'type',
      title: '类型',
      width: 140,
      formatter: ({ cellValue }) => getMcpTypeLabel(cellValue),
    },
    { field: 'description', title: '描述', align: 'left' },
    {
      field: 'enabled',
      title: $t('ai-buddy.mcpManage.status'),
      width: 88,
      formatter: ({ cellValue }) =>
        $t(
          cellValue
            ? 'ai-buddy.mcpManage.enabled'
            : 'ai-buddy.mcpManage.disabled',
        ),
    },
    {
      field: 'created_time',
      title: $t('common.table.created_time'),
      width: 168,
    },
    {
      field: 'updated_time',
      title: $t('common.table.updated_time'),
      width: 168,
    },
    {
      field: 'operation',
      title: $t('common.table.operation'),
      align: 'center',
      fixed: 'right',
      width: 320,
      cellRender: {
        attrs: {
          onClick: onActionClick,
        },
        name: 'CellOperation',
        options: [
          {
            code: 'inspect',
            show: (row: AIMcpResult) => row.user_id === 0,
            text: $t('ai-buddy.mcpManage.inspect'),
          },
          {
            code: 'edit',
            show: (row: AIMcpResult) => isSuperuser() || row.user_id !== 0,
          },
          {
            code: 'oauth',
            show: (row: AIMcpResult) =>
              canConfigureMcpOAuth(row, isSuperuser()),
            text: $t('ai-buddy.mcpManage.oauth.action'),
          },
          {
            code: 'delete',
            show: (row: AIMcpResult) => isSuperuser() || row.user_id !== 0,
          },
        ],
      },
    },
  ];
}

export function createMcpSchema(system = true): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'name',
      label: '名称',
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        options: MCP_TYPE_OPTIONS,
      },
      defaultValue: MCP_STREAMABLE_HTTP_TYPE,
      fieldName: 'type',
      label: '类型',
      rules: 'required',
    },
    {
      component: 'Textarea',
      fieldName: 'description',
      label: '描述',
    },
    {
      component: 'Input',
      componentProps: { maxlength: 32 },
      fieldName: 'category',
      label: $t('ai-buddy.mcpManage.category'),
    },
    {
      component: 'Input',
      componentProps: { maxlength: 16 },
      fieldName: 'icon',
      label: $t('ai-buddy.mcpManage.icon'),
    },
    {
      component: 'InputNumber',
      componentProps: {
        min: 0,
        max: 2147483647,
        precision: 0,
        class: 'w-full',
      },
      fieldName: 'sort',
      label: $t('ai-buddy.mcpManage.sort'),
    },
    {
      component: 'RadioGroup',
      componentProps: {
        buttonStyle: 'solid',
        optionType: 'button',
        options: [
          { label: $t('ai-buddy.mcpManage.enabled'), value: true },
          { label: $t('ai-buddy.mcpManage.disabled'), value: false },
        ],
      },
      dependencies: {
        show: () => system,
        triggerFields: ['type'],
      },
      fieldName: 'enabled',
      help: $t('ai-buddy.mcpManage.enabledHelp'),
      label: $t('ai-buddy.mcpManage.status'),
    },
    {
      component: 'Input',
      fieldName: 'url',
      rules: 'required',
      label: '端点链接',
    },
    {
      component: 'Textarea',
      componentProps: {
        placeholder: '{"Authorization":"Bearer xxx"}',
      },
      fieldName: 'headersText',
      label: '请求头',
    },
    {
      component: 'InputNumber',
      componentProps: {
        class: 'w-full',
        min: 0,
        step: 1,
      },
      defaultValue: 5,
      fieldName: 'timeout',
      label: '初始化超时（秒）',
    },
    {
      component: 'InputNumber',
      componentProps: {
        class: 'w-full',
        min: 0,
        step: 1,
      },
      defaultValue: 300,
      fieldName: 'read_timeout',
      label: '读取超时（秒）',
    },
    {
      component: 'Input',
      componentProps: {
        maxlength: 64,
      },
      fieldName: 'tool_prefix',
      help: $t('ai-buddy.mcpManage.prefixHelp'),
      label: '工具前缀',
    },
    {
      component: 'RadioGroup',
      componentProps: {
        buttonStyle: 'solid',
        optionType: 'button',
        options: [
          { label: '是', value: true },
          { label: '否', value: false },
        ],
      },
      defaultValue: false,
      fieldName: 'include_instructions',
      label: '注入服务说明',
    },
  ];
}

export const mcpSchema = createMcpSchema(true);

export const importMcpSchema: VbenFormSchema[] = [
  {
    component: 'Textarea',
    componentProps: {
      autoSize: { minRows: 12, maxRows: 20 },
      class: 'font-mono',
      placeholder: `{
  "mcpServers": {
    "github": {
      "url": "https://api.githubcopilot.com/mcp/"
    }
  }
}`,
    },
    fieldName: 'jsonText',
    help: $t('ai-buddy.mcpManage.importHelp'),
    label: 'MCP JSON',
    rules: 'required',
  },
];
