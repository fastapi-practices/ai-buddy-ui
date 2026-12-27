import type { AIKnowledgeBaseResult } from '../../api';
import type { KnowledgeEmbeddingMode } from './knowledge-params';

import type { VbenFormSchema } from '#/adapter/form';
import type { OnActionClickFn, VxeGridProps } from '#/adapter/vxe-table';

import { useAccess } from '@vben/access';
import { $t } from '@vben/locales';
import { useUserStore } from '@vben/stores';

import OnnxModelPicker from '../config/onnx-model-picker.vue';
import { ownerColumn } from '../owner';
import { KEYWORD_MODEL_ID } from './knowledge-params';

export const queryKnowledgeSchema: VbenFormSchema[] = [
  {
    component: 'Input',
    fieldName: 'name',
    label: $t('ai-buddy.knowledgeManage.name'),
  },
];

export function useKnowledgeColumns(
  onActionClick?: OnActionClickFn<AIKnowledgeBaseResult>,
): VxeGridProps['columns'] {
  const { hasAccessByCodes } = useAccess();
  const user = useUserStore();
  return [
    {
      field: 'seq',
      title: $t('common.table.id'),
      type: 'seq',
      width: 60,
    },
    {
      field: 'name',
      title: $t('ai-buddy.knowledgeManage.name'),
      width: 220,
      align: 'left',
    },
    ownerColumn(),
    {
      field: 'description',
      title: $t('ai-buddy.knowledgeManage.description'),
      align: 'left',
    },
    {
      field: 'model_id',
      title: $t('ai-buddy.index.candidate'),
      width: 180,
      align: 'left',
      formatter: ({ cellValue }) =>
        cellValue === KEYWORD_MODEL_ID
          ? $t('ai-buddy.knowledgeManage.embeddingKeyword')
          : cellValue || $t('ai-buddy.knowledgeManage.embeddingDefault'),
    },
    {
      field: 'created_time',
      title: $t('common.table.created_time'),
      width: 168,
    },
    {
      field: 'operation',
      title: $t('common.table.operation'),
      align: 'center',
      fixed: 'right',
      width: 310,
      cellRender: {
        attrs: {
          nameField: 'name',
          nameTitle: $t('ai-buddy.knowledge'),
          onClick: onActionClick,
        },
        name: 'CellOperation',
        options: [
          {
            code: 'documents',
            text: $t('ai-buddy.knowledgeManage.documents'),
          },
          {
            code: 'indexes',
            text: $t('ai-buddy.index.open'),
            show: (row: AIKnowledgeBaseResult) =>
              Boolean(user.userInfo?.is_superuser) ||
              (String(row.user_id) === String(user.userInfo?.id) &&
                hasAccessByCodes(['ai:knowledge:edit'])),
          },
          'edit',
          'delete',
        ],
      },
    },
  ];
}

export function createKnowledgeBaseSchema(
  providerOptions: { label: string; value: number }[],
  modelOptions: { label: string; value: string }[],
  onProviderChange?: (providerId?: number) => void,
  onEmbeddingModeChange?: (mode: KnowledgeEmbeddingMode) => void,
): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      componentProps: {
        maxlength: 128,
      },
      fieldName: 'name',
      label: $t('ai-buddy.knowledgeManage.name'),
      rules: 'required',
    },
    {
      component: 'Textarea',
      componentProps: {
        maxlength: 512,
      },
      fieldName: 'description',
      label: $t('ai-buddy.knowledgeManage.description'),
    },
    {
      component: 'Select',
      componentProps: {
        class: 'w-full',
        options: [
          {
            label: $t('ai-buddy.knowledgeManage.embeddingDefault'),
            value: 'default',
          },
          {
            label: $t('ai-buddy.knowledgeManage.embeddingKeyword'),
            value: 'keyword',
          },
          {
            label: $t('ai-buddy.knowledgeManage.embeddingRemote'),
            value: 'remote',
          },
          {
            label: $t('ai-buddy.knowledgeManage.embeddingLocal'),
            value: 'local',
          },
        ],
        onChange: (value: KnowledgeEmbeddingMode) =>
          onEmbeddingModeChange?.(value),
      },
      defaultValue: 'default',
      fieldName: 'embedding_mode',
      help: $t('ai-buddy.knowledgeManage.embeddingHelp'),
      label: $t('ai-buddy.knowledgeManage.embeddingMode'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        class: 'w-full',
        options: providerOptions,
        onChange: (value: number | undefined) => onProviderChange?.(value),
      },
      dependencies: {
        show: (values) => values.embedding_mode === 'remote',
        triggerFields: ['embedding_mode'],
      },
      fieldName: 'provider_id',
      label: $t('ai-buddy.knowledgeManage.embeddingProvider'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        class: 'w-full',
        options: modelOptions,
      },
      dependencies: {
        show: (values) => values.embedding_mode === 'remote',
        triggerFields: ['embedding_mode'],
      },
      fieldName: 'model_id',
      label: $t('ai-buddy.knowledgeManage.embeddingModel'),
    },
    {
      component: OnnxModelPicker,
      componentProps: {
        class: 'w-full',
        downloadable: false,
        source: 'embedding',
      },
      dependencies: {
        show: (values) => values.embedding_mode === 'local',
        triggerFields: ['embedding_mode'],
      },
      fieldName: 'local_model_id',
      help: $t('ai-buddy.onnxDownloadHint'),
      label: $t('ai-buddy.knowledgeManage.localEmbeddingModel'),
      modelPropName: 'value',
    },
  ];
}
