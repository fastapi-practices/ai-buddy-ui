<script setup lang="ts">
import type {
  IndexAction,
  KnowledgePlan,
  KnowledgeVersion,
} from '../../api/knowledge-index';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, Popconfirm, Progress, Tag } from 'antdv-next';

import { KEYWORD_MODEL_ID } from './knowledge-params';

const props = defineProps<{
  kind: 'candidate' | 'current' | 'history' | 'task';
  plan: KnowledgePlan;
  revision?: string;
  running: boolean;
  version?: KnowledgeVersion;
}>();
const emit = defineEmits<{ action: [IndexAction, KnowledgeVersion?] }>();
const expanded = ref(false);
const candidate = computed(() => props.kind === 'candidate');
const current = computed(() => props.kind === 'current');
const model = computed(() => {
  const id =
    props.version?.model_id ?? (candidate.value ? props.plan.model_id : null);
  if (id === KEYWORD_MODEL_ID) {
    return $t('ai-buddy.knowledgeManage.embeddingKeyword');
  }
  return id || $t('ai-buddy.index.legacy');
});
const scenario = computed(
  () =>
    props.version?.details.scenario ||
    (candidate.value ? props.plan.scenario : 'general'),
);
const working = computed(
  () =>
    props.version?.state === 'queued' || props.version?.state === 'building',
);
const ready = computed(
  () =>
    props.version?.state === 'ready' &&
    !props.version.details.deferred &&
    (current.value || props.version.processed === props.plan.documents),
);
const status = computed(() => {
  if (working.value && props.version?.details.job === 'estimate')
    return 'estimating';
  const state = props.version?.state;
  if (state === 'ready' && !ready.value) return 'stale';
  return state;
});
const cost = computed(() => props.version?.details.cost);
const canEstimate = computed(
  () => candidate.value && !working.value && props.version?.state !== 'ready',
);
const label = (key: string) => $t(`ai-buddy.index.${key}`);
</script>

<template>
  <section
    class="space-y-3 text-sm"
    :class="kind === 'history' ? 'py-4' : 'rounded-lg border p-4'"
  >
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0 space-y-1.5">
        <div class="flex flex-wrap items-center gap-2">
          <Tag v-if="current" color="green">{{ label('current') }}</Tag>
          <Tag v-else-if="candidate" color="blue">{{ label('next') }}</Tag>
          <span class="break-all font-medium">{{ model }}</span>
          <span
            v-if="version?.revision || (candidate && revision)"
            class="text-muted-foreground break-all"
          >
            {{ version?.revision || revision }}
          </span>
          <Tag v-if="version?.details.pinned">{{ label('pinned') }}</Tag>
        </div>
        <div
          class="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1"
        >
          <span v-if="current">{{
            $t('ai-buddy.index.documents', [plan.documents])
          }}</span>
          <span v-if="version || candidate">{{
            $t(`ai-buddy.strategy.${scenario}`)
          }}</span>
          <span
            v-if="status && !(current && ready)"
            :class="{ 'text-destructive': status === 'failed' }"
          >
            {{ label(status) }}
          </span>
          <span v-if="candidate && plan.reparse">{{
            $t('ai-buddy.strategy.extract')
          }}</span>
        </div>
      </div>
      <Button
        v-if="version || candidate"
        type="text"
        size="small"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        {{ label(expanded ? 'collapse' : 'details') }}
        <IconifyIcon
          :icon="expanded ? 'lucide:chevron-up' : 'lucide:chevron-down'"
        />
      </Button>
    </div>

    <div v-if="version && working" aria-live="polite">
      <div class="text-muted-foreground">
        {{
          $t('ai-buddy.index.processed', [version.processed, plan.documents])
        }}
      </div>
      <Progress
        v-if="plan.documents"
        :percent="
          Math.min(100, Math.floor((100 * version.processed) / plan.documents))
        "
        :show-info="false"
        size="small"
      />
    </div>
    <p
      v-if="version?.details.error"
      class="text-destructive break-all"
      :class="{ 'line-clamp-2': !expanded }"
    >
      {{ version.details.error }}
    </p>
    <p
      v-if="current && version?.details.deferred"
      class="text-orange-600 dark:text-orange-400"
    >
      {{ label('deferred')
      }}{{ label(version.details.retry_after || working ? 'retry' : 'paused') }}
    </p>
    <p
      v-if="cost && (expanded || (candidate && !working && !ready))"
      class="text-muted-foreground"
    >
      <template v-if="expanded">
        {{
          $t('ai-buddy.strategy.amount', [
            cost.units,
            cost.unit === 'characters'
              ? $t('ai-buddy.strategy.characters')
              : cost.unit,
            cost.pages,
          ])
        }}
      </template>
      <template v-else>{{ label('cost') }}</template>
      <strong class="text-foreground ml-1">
        {{
          cost.amount === null
            ? $t('ai-buddy.strategy.unknown')
            : `${cost.amount} ${cost.currency}`
        }}
      </strong>
      <template v-if="cost.unpriced">
        {{ $t('ai-buddy.strategy.pending', [cost.unpriced]) }}
      </template>
    </p>
    <p v-if="candidate && !working" class="text-muted-foreground">
      {{ label(ready ? 'reuse' : plan.reparse ? 'reparseNote' : 'note') }}
    </p>
    <div v-if="expanded" class="bg-muted/50 space-y-2 rounded-md p-3">
      <div>
        {{
          $t('ai-buddy.index.settings', [
            version?.chunk_chars ?? plan.chunk_chars,
            version?.overlap ?? plan.overlap,
          ])
        }}
        <span v-if="version?.details.ocr"> · {{ version.details.ocr }}</span>
      </div>
      <div v-if="version" class="text-muted-foreground">
        {{
          $t(
            version.details.job === 'estimate'
              ? 'ai-buddy.index.estimateProgress'
              : 'ai-buddy.index.progress',
            [
              version.processed,
              plan.documents,
              version.chunks,
              version.computed,
            ],
          )
        }}
      </div>
      <div v-if="version && !working" class="flex flex-wrap items-center gap-2">
        <Button
          v-if="ready"
          size="small"
          :disabled="running"
          @click="emit('action', 'prepare', version)"
        >
          {{ label('verify') }}
        </Button>
        <Button
          size="small"
          @click="
            emit('action', version.details.pinned ? 'unpin' : 'pin', version)
          "
        >
          {{
            $t(
              version.details.pinned
                ? 'ai-buddy.strategy.unpin'
                : 'ai-buddy.strategy.pin',
            )
          }}
        </Button>
        <Popconfirm
          v-if="!current && !version.details.pinned"
          placement="topRight"
          :title="label('confirmDiscard')"
          :ok-text="label('discard')"
          :ok-button-props="{ danger: true }"
          @confirm="emit('action', 'discard', version)"
        >
          <Button class="ml-auto" danger type="text" size="small">
            {{ label('discard') }}
          </Button>
        </Popconfirm>
      </div>
    </div>
    <div
      v-if="
        candidate ||
        (version && (!current || !ready || version.details.retry_after))
      "
      class="flex flex-wrap items-center justify-end gap-2"
    >
      <Button v-if="working" @click="emit('action', 'cancel', version)">
        {{
          label(
            version?.details.job === 'estimate' ? 'cancelEstimate' : 'cancel',
          )
        }}
      </Button>
      <template v-else>
        <Button
          v-if="current && version?.details.retry_after"
          @click="emit('action', 'cancel', version)"
        >
          {{ label('pauseRetry') }}
        </Button>
        <Button
          v-if="canEstimate"
          :disabled="running"
          @click="emit('action', 'estimate')"
        >
          {{ label(status === 'estimated' ? 'estimateAgain' : 'estimate') }}
        </Button>
        <Popconfirm
          v-if="version && !current && ready"
          placement="topRight"
          :title="label('confirmPublish')"
          :ok-text="label('publish')"
          @confirm="emit('action', 'publish', version)"
        >
          <Button :type="candidate ? 'primary' : 'default'">
            {{ label('publish') }}
          </Button>
        </Popconfirm>
        <Button
          v-else-if="!ready"
          :type="candidate ? 'primary' : 'default'"
          :disabled="running"
          @click="emit('action', 'prepare', candidate ? undefined : version)"
        >
          {{ label(current || status === 'stale' ? 'verify' : 'prepare') }}
        </Button>
      </template>
    </div>
  </section>
</template>
