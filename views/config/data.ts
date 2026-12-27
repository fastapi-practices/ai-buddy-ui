import type { VbenFormSchema } from '#/adapter/form';

import { h, markRaw } from 'vue';

import { $t } from '@vben/locales';

import {
  AI_BUDDY_AGENT_DURABILITY_ENABLED,
  AI_BUDDY_AGENT_DURABILITY_RECOVERY_ENABLED,
  AI_BUDDY_AGENT_DURABILITY_RECOVERY_INTERVAL_SECONDS,
  AI_BUDDY_AGENT_DURABILITY_STALE_SECONDS,
  AI_BUDDY_AGENT_DYNAMIC_SUBAGENTS_ENABLED,
  AI_BUDDY_AGENT_DYNAMIC_SUBAGENTS_MAX,
  AI_BUDDY_AGENT_FALLBACK_MODELS,
  AI_BUDDY_COMPACTION_KEEP_MESSAGES,
  AI_BUDDY_COMPACTION_MAX_MESSAGES,
  AI_BUDDY_DOC2X_API_KEY,
  AI_BUDDY_DOC2X_API_URL,
  AI_BUDDY_DOCUMENT_EXTRACT_BACKEND,
  AI_BUDDY_EMBEDDING_BACKEND,
  AI_BUDDY_HTTP_MAX_RETRIES,
  AI_BUDDY_KNOWLEDGE_MAX_FILES,
  AI_BUDDY_KNOWLEDGE_MAX_IMAGE_BYTES,
  AI_BUDDY_KNOWLEDGE_MAX_IMAGE_PIXELS,
  AI_BUDDY_KNOWLEDGE_MAX_IMAGES,
  AI_BUDDY_KNOWLEDGE_MAX_PDF_PAGES,
  AI_BUDDY_KNOWLEDGE_MAX_TOTAL_BYTES,
  AI_BUDDY_MARKITDOWN_DOCINTEL_API_KEY,
  AI_BUDDY_MARKITDOWN_DOCINTEL_ENDPOINT,
  AI_BUDDY_MCP_MAX_RETRIES,
  AI_BUDDY_MINERU_API_KEY,
  AI_BUDDY_MISTRAL_API_KEY,
  AI_BUDDY_MISTRAL_API_URL,
  AI_BUDDY_OCR_BACKEND,
  AI_BUDDY_OCR_TIMEOUT_SECONDS,
  AI_BUDDY_ONNX_EMBEDDING_MODEL,
  AI_BUDDY_OPEN_MINERU_API_KEY,
  AI_BUDDY_OPEN_MINERU_API_URL,
  AI_BUDDY_PADDLEOCR_API_URL,
  AI_BUDDY_RAG_CHUNK_CHARS,
  AI_BUDDY_RAG_CHUNK_OVERLAP,
  AI_BUDDY_RAG_TOP_K,
  AI_BUDDY_UNSTRUCTURED_API_KEY,
  AI_BUDDY_UNSTRUCTURED_API_URL,
} from './config-keys';
import FallbackModelSelect from './fallback-model-select.vue';
import OnnxModelPicker from './onnx-model-picker.vue';

const SWITCH_OPTIONS = [
  { label: '开启', value: 'true' },
  { label: '关闭', value: 'false' },
];

function apiKeyLink(href: string) {
  return () =>
    h(
      'a',
      {
        class:
          'text-xs whitespace-nowrap !text-blue-600 underline-offset-2 hover:!underline focus-visible:!underline dark:!text-blue-400',
        href,
        rel: 'noopener noreferrer',
        target: '_blank',
      },
      $t('ai-buddy.configHelp.getKey'),
    );
}

export const segmentationSchema: VbenFormSchema[] = [
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 500,
    fieldName: AI_BUDDY_RAG_CHUNK_CHARS,
    description: $t('ai-buddy.configHelp.chunkSize'),
    label: '切片长度',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 0,
      precision: 0,
    },
    defaultValue: 80,
    fieldName: AI_BUDDY_RAG_CHUNK_OVERLAP,
    description: $t('ai-buddy.configHelp.overlap'),
    label: '切片重叠',
  },
];

export const retrievalSchema: VbenFormSchema[] = [
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 6,
    fieldName: AI_BUDDY_RAG_TOP_K,
    description: $t('ai-buddy.configHelp.retrieval'),
    label: '检索条数',
  },
];

export const knowledgeLimitSchema: VbenFormSchema[] = [
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 200,
    fieldName: AI_BUDDY_KNOWLEDGE_MAX_FILES,
    description: $t('ai-buddy.configHelp.perImport'),
    label: '知识文件数上限',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 104_857_600,
    fieldName: AI_BUDDY_KNOWLEDGE_MAX_TOTAL_BYTES,
    description: $t('ai-buddy.configHelp.totalBytes'),
    label: '知识总量上限',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 200,
    fieldName: AI_BUDDY_KNOWLEDGE_MAX_PDF_PAGES,
    description: $t('ai-buddy.configHelp.pdfPages'),
    label: 'PDF 页数上限',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 200,
    fieldName: AI_BUDDY_KNOWLEDGE_MAX_IMAGES,
    description: $t('ai-buddy.configHelp.perImport'),
    label: '知识图片数上限',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 20_971_520,
    fieldName: AI_BUDDY_KNOWLEDGE_MAX_IMAGE_BYTES,
    description: $t('ai-buddy.configHelp.imageBytes'),
    label: '知识图片字节上限',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 40_000_000,
    fieldName: AI_BUDDY_KNOWLEDGE_MAX_IMAGE_PIXELS,
    description: $t('ai-buddy.configHelp.imagePixels'),
    label: '知识图片像素上限',
  },
];

export const embeddingSchema: VbenFormSchema[] = [
  {
    component: 'Select',
    componentProps: {
      class: 'w-full',
      options: [
        { label: '默认向量模型', value: 'remote' },
        { label: '本地 ONNX / fastembed', value: 'onnx' },
      ],
    },
    defaultValue: 'remote',
    fieldName: AI_BUDDY_EMBEDDING_BACKEND,
    description: $t('ai-buddy.configHelp.embedding'),
    label: '向量化方式',
  },
  {
    component: markRaw(OnnxModelPicker),
    componentProps: {
      class: 'w-full',
      source: 'embedding',
    },
    defaultValue: 'BAAI/bge-small-zh-v1.5',
    dependencies: {
      show: (values) => values[AI_BUDDY_EMBEDDING_BACKEND] === 'onnx',
      triggerFields: [AI_BUDDY_EMBEDDING_BACKEND],
    },
    fieldName: AI_BUDDY_ONNX_EMBEDDING_MODEL,
    description: $t('ai-buddy.configHelp.download'),
    modelPropName: 'value',
    formItemClass:
      'col-span-full !items-start [&_.overflow-hidden]:!overflow-visible [&_[data-state=open]]:!h-auto',
    label: 'ONNX 向量模型',
  },
];

const ragExtractSchema: VbenFormSchema[] = [
  {
    component: 'Select',
    componentProps: {
      class: 'w-full',
      options: [
        { label: '内置解析（pypdf / Office）', value: 'native' },
        { label: 'MarkItDown', value: 'markitdown' },
        { label: 'Unstructured', value: 'unstructured' },
        { label: 'MinerU', value: 'mineru' },
        { label: 'Open MinerU', value: 'open_mineru' },
        { label: 'Doc2X', value: 'doc2x' },
        { label: 'Mistral OCR', value: 'mistral' },
      ],
    },
    defaultValue: 'native',
    fieldName: AI_BUDDY_DOCUMENT_EXTRACT_BACKEND,
    label: '解析引擎',
  },
  {
    component: 'Input',
    dependencies: {
      show: (values) =>
        values[AI_BUDDY_DOCUMENT_EXTRACT_BACKEND] === 'unstructured',
      triggerFields: [AI_BUDDY_DOCUMENT_EXTRACT_BACKEND],
    },
    fieldName: AI_BUDDY_UNSTRUCTURED_API_URL,
    description: $t('ai-buddy.configHelp.officialUrl'),
    label: 'Unstructured URL',
  },
  {
    component: 'InputPassword',
    dependencies: {
      show: (values) =>
        values[AI_BUDDY_DOCUMENT_EXTRACT_BACKEND] === 'unstructured',
      triggerFields: [AI_BUDDY_DOCUMENT_EXTRACT_BACKEND],
    },
    fieldName: AI_BUDDY_UNSTRUCTURED_API_KEY,
    label: 'Unstructured Key',
    suffix: apiKeyLink('https://platform.unstructured.io'),
  },
  {
    component: 'Input',
    dependencies: {
      show: (values) =>
        values[AI_BUDDY_DOCUMENT_EXTRACT_BACKEND] === 'markitdown',
      triggerFields: [AI_BUDDY_DOCUMENT_EXTRACT_BACKEND],
    },
    fieldName: AI_BUDDY_MARKITDOWN_DOCINTEL_ENDPOINT,
    description: $t('ai-buddy.configHelp.localParsing'),
    label: 'Azure 文档智能 Endpoint',
  },
  {
    component: 'InputPassword',
    dependencies: {
      show: (values) =>
        values[AI_BUDDY_DOCUMENT_EXTRACT_BACKEND] === 'markitdown',
      triggerFields: [AI_BUDDY_DOCUMENT_EXTRACT_BACKEND],
    },
    fieldName: AI_BUDDY_MARKITDOWN_DOCINTEL_API_KEY,
    label: 'Azure 文档智能 Key',
    suffix: apiKeyLink('https://portal.azure.com'),
  },
  {
    component: 'InputPassword',
    dependencies: {
      show: (values) => values[AI_BUDDY_DOCUMENT_EXTRACT_BACKEND] === 'mineru',
      triggerFields: [AI_BUDDY_DOCUMENT_EXTRACT_BACKEND],
    },
    fieldName: AI_BUDDY_MINERU_API_KEY,
    label: 'MinerU Token',
    suffix: apiKeyLink('https://mineru.net/apiManage/token'),
  },
  {
    component: 'Input',
    dependencies: {
      show: (values) =>
        values[AI_BUDDY_DOCUMENT_EXTRACT_BACKEND] === 'open_mineru',
      triggerFields: [AI_BUDDY_DOCUMENT_EXTRACT_BACKEND],
    },
    fieldName: AI_BUDDY_OPEN_MINERU_API_URL,
    label: 'Open MinerU URL',
  },
  {
    component: 'InputPassword',
    dependencies: {
      show: (values) =>
        values[AI_BUDDY_DOCUMENT_EXTRACT_BACKEND] === 'open_mineru',
      triggerFields: [AI_BUDDY_DOCUMENT_EXTRACT_BACKEND],
    },
    fieldName: AI_BUDDY_OPEN_MINERU_API_KEY,
    label: 'Open MinerU Key',
  },
  {
    component: 'Input',
    dependencies: {
      show: (values) => values[AI_BUDDY_DOCUMENT_EXTRACT_BACKEND] === 'doc2x',
      triggerFields: [AI_BUDDY_DOCUMENT_EXTRACT_BACKEND],
    },
    fieldName: AI_BUDDY_DOC2X_API_URL,
    description: $t('ai-buddy.configHelp.officialUrl'),
    label: 'Doc2X URL',
  },
  {
    component: 'InputPassword',
    dependencies: {
      show: (values) => values[AI_BUDDY_DOCUMENT_EXTRACT_BACKEND] === 'doc2x',
      triggerFields: [AI_BUDDY_DOCUMENT_EXTRACT_BACKEND],
    },
    fieldName: AI_BUDDY_DOC2X_API_KEY,
    label: 'Doc2X Key',
    suffix: apiKeyLink('https://open.noedgeai.com'),
  },
];

const ragOcrSchema: VbenFormSchema[] = [
  {
    component: 'Select',
    componentProps: {
      class: 'w-full',
      options: [
        { label: 'PaddleOCR', value: 'paddleocr' },
        { label: '本地 ONNX', value: 'onnx' },
        { label: '默认对话模型（需识图能力）', value: 'vision' },
        { label: 'Mistral OCR', value: 'mistral' },
      ],
    },
    defaultValue: 'onnx',
    fieldName: AI_BUDDY_OCR_BACKEND,
    label: 'OCR 方式',
  },
  {
    component: markRaw(OnnxModelPicker),
    componentProps: {
      class: 'w-full',
      source: 'ocr',
    },
    defaultValue: 'rapidocr',
    dependencies: {
      show: (values) => values[AI_BUDDY_OCR_BACKEND] === 'onnx',
      triggerFields: [AI_BUDDY_OCR_BACKEND],
    },
    fieldName: 'ocr_onnx_model',
    description: $t('ai-buddy.configHelp.download'),
    modelPropName: 'value',
    formItemClass:
      'col-span-full !items-start [&_.overflow-hidden]:!overflow-visible [&_[data-state=open]]:!h-auto',
    label: 'ONNX OCR 模型',
  },
  {
    component: 'Input',
    dependencies: {
      show: (values) => values[AI_BUDDY_OCR_BACKEND] === 'paddleocr',
      triggerFields: [AI_BUDDY_OCR_BACKEND],
    },
    fieldName: AI_BUDDY_PADDLEOCR_API_URL,
    description: $t('ai-buddy.configHelp.localOcr'),
    label: 'PaddleOCR URL',
  },
  {
    component: markRaw(OnnxModelPicker),
    componentProps: {
      class: 'w-full',
      source: 'paddleocr',
    },
    defaultValue: 'paddleocr',
    dependencies: {
      show: (values) =>
        values[AI_BUDDY_OCR_BACKEND] === 'paddleocr' &&
        !String(values[AI_BUDDY_PADDLEOCR_API_URL] || '').trim(),
      triggerFields: [AI_BUDDY_OCR_BACKEND, AI_BUDDY_PADDLEOCR_API_URL],
    },
    fieldName: 'paddleocr_model',
    description: $t('ai-buddy.configHelp.download'),
    modelPropName: 'value',
    formItemClass:
      'col-span-full !items-start [&_.overflow-hidden]:!overflow-visible [&_[data-state=open]]:!h-auto',
    label: 'PaddleOCR 模型',
  },
];

function mistralFields(backend: string): VbenFormSchema[] {
  const dependencies = {
    show: (values: Record<string, unknown>) => values[backend] === 'mistral',
    triggerFields: [backend],
  };
  return [
    {
      component: 'Input',
      dependencies,
      fieldName: AI_BUDDY_MISTRAL_API_URL,
      description: $t('ai-buddy.configHelp.officialUrl'),
      label: 'Mistral URL',
    },
    {
      component: 'InputPassword',
      dependencies,
      fieldName: AI_BUDDY_MISTRAL_API_KEY,
      description: $t('ai-buddy.configHelp.mistral'),
      label: 'Mistral Key',
      suffix: apiKeyLink('https://console.mistral.ai/api-keys'),
    },
  ];
}

export const documentExtractSchema: VbenFormSchema[] = [
  ...ragExtractSchema,
  ...mistralFields(AI_BUDDY_DOCUMENT_EXTRACT_BACKEND),
];

export const ocrSchema: VbenFormSchema[] = [
  ...ragOcrSchema,
  ...mistralFields(AI_BUDDY_OCR_BACKEND),
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 300,
    fieldName: AI_BUDDY_OCR_TIMEOUT_SECONDS,
    description: $t('ai-buddy.configHelp.seconds'),
    label: 'OCR 超时',
  },
];

export const runtimeBaseSchema: VbenFormSchema[] = [
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 0,
      precision: 0,
    },
    defaultValue: 5,
    fieldName: AI_BUDDY_HTTP_MAX_RETRIES,
    description: $t('ai-buddy.configHelp.retries'),
    label: '模型请求重试次数',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 0,
      precision: 0,
    },
    defaultValue: 1,
    fieldName: AI_BUDDY_MCP_MAX_RETRIES,
    description: $t('ai-buddy.configHelp.retries'),
    label: 'MCP 调用重试次数',
  },
];

export const conversationSchema: VbenFormSchema[] = [
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 40,
    fieldName: AI_BUDDY_COMPACTION_KEEP_MESSAGES,
    description: $t('ai-buddy.configHelp.keepMessages'),
    help: $t('ai-buddy.configHelp.keepMessagesHelp'),
    label: '压缩保留消息数',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 80,
    fieldName: AI_BUDDY_COMPACTION_MAX_MESSAGES,
    description: $t('ai-buddy.configHelp.compact'),
    help: $t('ai-buddy.configHelp.compactHelp'),
    label: '消息数阈值',
  },
];

export const agentRecoverySchema: VbenFormSchema[] = [
  {
    component: 'Select',
    componentProps: {
      class: 'w-full',
      options: SWITCH_OPTIONS,
    },
    defaultValue: 'false',
    fieldName: AI_BUDDY_AGENT_DURABILITY_ENABLED,
    description: $t('ai-buddy.configHelp.durability'),
    label: '容灾执行',
  },
  {
    component: 'Select',
    componentProps: {
      class: 'w-full',
      options: SWITCH_OPTIONS,
    },
    defaultValue: 'true',
    fieldName: AI_BUDDY_AGENT_DURABILITY_RECOVERY_ENABLED,
    description: $t('ai-buddy.configHelp.recovery'),
    label: '容灾巡检',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 60,
    fieldName: AI_BUDDY_AGENT_DURABILITY_RECOVERY_INTERVAL_SECONDS,
    description: $t('ai-buddy.configHelp.seconds'),
    label: '容灾巡检间隔',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 60,
    fieldName: AI_BUDDY_AGENT_DURABILITY_STALE_SECONDS,
    description: $t('ai-buddy.configHelp.stale'),
    label: '容灾静默阈值',
  },
  {
    component: markRaw(FallbackModelSelect),
    componentProps: {
      class: 'w-full',
    },
    fieldName: AI_BUDDY_AGENT_FALLBACK_MODELS,
    description: $t('ai-buddy.configHelp.fallback'),
    label: '兜底模型',
    modelPropName: 'value',
  },
];

export const dynamicSubagentSchema: VbenFormSchema[] = [
  {
    component: 'Select',
    componentProps: {
      class: 'w-full',
      options: SWITCH_OPTIONS,
    },
    defaultValue: 'true',
    fieldName: AI_BUDDY_AGENT_DYNAMIC_SUBAGENTS_ENABLED,
    description: $t('ai-buddy.configHelp.subagents'),
    label: '动态子代理',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      min: 1,
      precision: 0,
    },
    defaultValue: 3,
    fieldName: AI_BUDDY_AGENT_DYNAMIC_SUBAGENTS_MAX,
    description: $t('ai-buddy.configHelp.subagentLimit'),
    label: '动态子代理上限',
  },
];
