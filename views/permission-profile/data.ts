import type { VbenFormSchema } from '#/adapter/form';
import type { VxeGridProps } from '#/adapter/vxe-table';

import { $t } from '@vben/locales';

import { ownerColumn } from '../owner';

export const statusOptions = [
  { label: $t('ai-buddy.permission.enabled'), value: 1 },
  { label: $t('ai-buddy.permission.disabled'), value: 0 },
];

export const actionOptions = [
  { label: $t('ai-buddy.permission.ask'), value: 'ask' },
  { label: $t('ai-buddy.permission.allow'), value: 'allow' },
  { label: $t('ai-buddy.permission.deny'), value: 'deny' },
];

export const querySchema: VbenFormSchema[] = [
  {
    component: 'Input',
    fieldName: 'name',
    label: $t('ai-buddy.permission.name'),
  },
  {
    component: 'Select',
    componentProps: { allowClear: true, options: statusOptions },
    fieldName: 'status',
    label: $t('ai-buddy.permission.status'),
  },
  {
    component: 'Select',
    componentProps: {
      allowClear: true,
      options: [
        { label: $t('ai-buddy.builtin'), value: 'true' },
        { label: $t('ai-buddy.userOwned'), value: 'false' },
      ],
    },
    fieldName: 'builtin',
    label: $t('ai-buddy.owner'),
  },
];

export const columns: VxeGridProps['columns'] = [
  { title: $t('common.table.id'), type: 'seq', width: 60 },
  {
    field: 'name',
    title: $t('ai-buddy.permission.name'),
    minWidth: 156,
    align: 'left',
  },
  {
    field: 'code',
    title: $t('ai-buddy.permission.code'),
    minWidth: 140,
    align: 'left',
  },
  ownerColumn(),
  {
    field: 'status',
    title: $t('ai-buddy.permission.status'),
    width: 96,
    slots: { default: 'status' },
  },
  {
    field: 'description',
    title: $t('ai-buddy.permission.description'),
    minWidth: 220,
    align: 'left',
    showOverflow: 'tooltip',
  },
  { field: 'sort', title: $t('ai-buddy.permission.sort'), width: 80 },
  { field: 'created_time', title: $t('common.table.created_time'), width: 168 },
  { field: 'updated_time', title: $t('common.table.updated_time'), width: 168 },
  {
    field: 'operation',
    title: $t('common.table.operation'),
    width: 196,
    fixed: 'right',
    slots: { default: 'operation' },
  },
];
