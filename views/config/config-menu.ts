import type { VbenFormSchema } from '#/adapter/form';

import { isEditableAIConfigKey } from './config-keys';
import {
  agentRecoverySchema,
  conversationSchema,
  documentExtractSchema,
  dynamicSubagentSchema,
  embeddingSchema,
  knowledgeLimitSchema,
  ocrSchema,
  retrievalSchema,
  runtimeBaseSchema,
  segmentationSchema,
} from './data';

export const configGroups = ['sources', 'files', 'knowledge', 'agent'] as const;

export type AIConfigMenu = {
  group: (typeof configGroups)[number];
  icon: string;
  key: string;
  keys: string[];
  schema: VbenFormSchema[];
  usesOnnx?: boolean;
};

function createMenu(menu: Omit<AIConfigMenu, 'keys'>): AIConfigMenu {
  return {
    ...menu,
    keys: menu.schema
      .map((item) => item.fieldName)
      .filter(isEditableAIConfigKey),
  };
}

export const aiConfigMenus: AIConfigMenu[] = [
  createMenu({
    group: 'sources',
    key: 'searchEngine',
    icon: 'icon-[carbon--search]',
    schema: [],
  }),
  createMenu({
    group: 'files',
    key: 'documentExtract',
    icon: 'icon-[carbon--document]',
    schema: documentExtractSchema,
  }),
  createMenu({
    group: 'files',
    key: 'ocr',
    icon: 'icon-[carbon--image]',
    schema: ocrSchema,
    usesOnnx: true,
  }),
  createMenu({
    group: 'knowledge',
    key: 'embedding',
    icon: 'icon-[carbon--data-base]',
    schema: embeddingSchema,
    usesOnnx: true,
  }),
  createMenu({
    group: 'knowledge',
    key: 'segmentation',
    icon: 'icon-[carbon--cut]',
    schema: segmentationSchema,
  }),
  createMenu({
    group: 'knowledge',
    key: 'retrieval',
    icon: 'icon-[carbon--search-advanced]',
    schema: retrievalSchema,
  }),
  createMenu({
    group: 'knowledge',
    key: 'knowledgeLimit',
    icon: 'icon-[carbon--meter]',
    schema: knowledgeLimitSchema,
  }),
  createMenu({
    group: 'agent',
    key: 'conversation',
    icon: 'icon-[carbon--chat]',
    schema: conversationSchema,
  }),
  createMenu({
    group: 'agent',
    key: 'runtime',
    icon: 'icon-[carbon--settings]',
    schema: runtimeBaseSchema,
  }),
  createMenu({
    group: 'agent',
    key: 'agentRecovery',
    icon: 'icon-[carbon--restart]',
    schema: agentRecoverySchema,
  }),
  createMenu({
    group: 'agent',
    key: 'dynamicSubagent',
    icon: 'icon-[carbon--flow]',
    schema: dynamicSubagentSchema,
  }),
];
