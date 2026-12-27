<script setup lang="ts">
import type {
  KnowledgePage,
  KnowledgeStrategy,
} from '../../api/knowledge-index';

import { onMounted, ref } from 'vue';

import { $t } from '@vben/locales';

import {
  Button,
  Checkbox,
  Input,
  InputNumber,
  message,
  Select,
  Spin,
  Tag,
} from 'antdv-next';

import {
  getKnowledgeStrategy,
  getKnowledgeWiki,
  saveKnowledgeStrategy,
} from '../../api/knowledge-index';

const props = defineProps<{ id: number }>();
const emit = defineEmits<{ saved: [] }>();
const form = ref<KnowledgeStrategy>();
const loading = ref(false);
const hasReranker = ref(false);
const canReparse = ref(false);
const wikiEnabled = ref(false);
const busy = ref(false);
const pages = ref<KnowledgePage[]>();
const topic = ref('');
const scope = ref('');
const effective = ref('');
const cursor = ref<number>();
const t = (key: string) => $t(`ai-buddy.strategy.${key}`);
const scenarios = [
  'general',
  'policy',
  'manual',
  'finance',
  'marketing',
  'project',
].map((value) => ({ value, label: t(value) }));
const units = ['characters', 'cl100k_base', 'o200k_base'].map((value) => ({
  value,
  label: value === 'characters' ? t(value) : value,
}));
const currencies = ['CNY', 'USD'].map((value) => ({ value, label: value }));

function display(result: Awaited<ReturnType<typeof getKnowledgeStrategy>>) {
  form.value = result.options;
  hasReranker.value = result.reranker_available;
  canReparse.value = result.can_reparse;
  wikiEnabled.value = result.options.wiki;
  resetWiki();
}

function resetWiki() {
  pages.value = undefined;
  cursor.value = undefined;
}

async function browse(more = false) {
  if (busy.value) return;
  busy.value = true;
  try {
    const rows = await getKnowledgeWiki(props.id, {
      topic: topic.value.trim(),
      scope: scope.value.trim() || undefined,
      effective_on: effective.value || undefined,
      before_id: more ? cursor.value : undefined,
    });
    pages.value = more ? [...(pages.value ?? []), ...rows] : rows;
    cursor.value = rows.length === 20 ? rows.at(-1)?.knowledge_id : undefined;
  } finally {
    busy.value = false;
  }
}

async function save() {
  const current = form.value;
  if (!current || busy.value) return;
  busy.value = true;
  try {
    display(
      await saveKnowledgeStrategy(props.id, {
        ...current,
        price_per_million:
          String(current.price_per_million ?? '').trim() || null,
        price_per_page: String(current.price_per_page ?? '').trim() || null,
        keep_days: current.keep_days ?? null,
      }),
    );
    message.success($t('ui.actionMessage.operationSuccess'));
    emit('saved');
  } finally {
    busy.value = false;
  }
}

async function load() {
  loading.value = true;
  try {
    display(await getKnowledgeStrategy(props.id));
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div v-if="loading" class="flex min-h-32 items-center justify-center">
    <Spin />
  </div>
  <div
    v-else-if="!form"
    class="flex min-h-32 flex-col items-center justify-center gap-3"
  >
    {{ $t('ai-buddy.index.loadFailed') }}
    <Button @click="load">{{ $t('ai-buddy.index.retryLoad') }}</Button>
  </div>
  <fieldset v-else class="grid gap-4 text-sm" :disabled="busy">
    <div class="grid gap-3 sm:grid-cols-2">
      <label class="grid gap-1">
        <span>{{ t('mode') }}</span>
        <Select
          v-model:value="form.search"
          :options="
            ['fast', 'standard', 'precise'].map((value) => ({
              value,
              label: t(value),
              disabled: value === 'precise' && !hasReranker,
            }))
          "
        />
      </label>
      <label class="grid gap-1">
        <span>{{ t('scenario') }}</span>
        <Select v-model:value="form.scenario" :options="scenarios" />
      </label>
    </div>
    <div class="text-muted-foreground">{{ t('effect') }}</div>
    <div v-if="!hasReranker" class="text-orange-600">{{ t('missing') }}</div>
    <Checkbox v-model:checked="form.wiki">{{ t('wiki') }}</Checkbox>
    <Checkbox
      v-if="canReparse || form.reparse"
      v-model:checked="form.reparse"
      :disabled="!canReparse"
    >
      {{ t('reparse') }}
    </Checkbox>
    <div v-if="form.reparse" class="text-orange-600">{{ t('caution') }}</div>
    <details class="rounded border p-3">
      <summary class="cursor-pointer">{{ t('cost') }}</summary>
      <div class="my-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label class="grid gap-1">
          <span>{{ t('currency') }}</span>
          <Select v-model:value="form.currency" :options="currencies" />
        </label>
        <label class="grid gap-1">
          <span>{{ t('unit') }}</span>
          <Select v-model:value="form.unit" :options="units" />
        </label>
        <label class="grid gap-1">
          <span>{{ t('million') }}</span>
          <Input v-model:value="form.price_per_million" inputmode="decimal" />
        </label>
        <label class="grid gap-1">
          <span>{{ t('perPage') }}</span>
          <Input v-model:value="form.price_per_page" inputmode="decimal" />
        </label>
      </div>
      <div class="text-muted-foreground">{{ t('costHint') }}</div>
      <label class="mt-3 flex flex-wrap items-center gap-2">
        <span>{{ t('retention') }}</span>
        <InputNumber
          v-model:value="form.keep_days"
          :min="1"
          :max="3650"
          :precision="0"
        />
      </label>
      <div class="text-muted-foreground mt-1">{{ t('retainHint') }}</div>
    </details>
    <div class="flex justify-end">
      <Button type="primary" :loading="busy" @click="save">
        {{ t('save') }}
      </Button>
    </div>
  </fieldset>
  <details v-if="wikiEnabled" class="mt-4 border-t pt-3 text-sm">
    <summary class="cursor-pointer font-medium">{{ t('browse') }}</summary>
    <div class="mt-3 flex flex-wrap gap-2">
      <Input
        v-model:value="topic"
        class="flex-1"
        :maxlength="128"
        :placeholder="t('topic')"
        :disabled="busy"
        @change="resetWiki"
        @press-enter="browse()"
      />
      <Input
        v-model:value="scope"
        class="flex-1"
        :maxlength="256"
        :placeholder="$t('ai-buddy.publication.scopeHint')"
        :disabled="busy"
        @change="resetWiki"
      />
      <Input
        v-model:value="effective"
        class="max-w-40"
        type="date"
        :disabled="busy"
        @change="resetWiki"
      />
      <Button :loading="busy" @click="browse()">{{ t('lookup') }}</Button>
    </div>
    <div v-if="pages?.length === 0" class="mt-3">{{ t('empty') }}</div>
    <article
      v-for="page of pages"
      :key="page.knowledge_id"
      class="mt-3 border-t pt-3"
    >
      <Tag>{{ page.topic }}</Tag>
      <strong>#{{ page.knowledge_id }} · {{ page.title }}</strong>
      <div class="text-muted-foreground mt-1">
        {{ $t(`ai-buddy.publication.${page.status}`) }} {{ page.scope }}
      </div>
      <div class="my-2 break-all">{{ page.summary }}</div>
      <div class="text-muted-foreground">{{ page.headings.join(' · ') }}</div>
      <div v-if="page.related.length">
        {{ t('related') }} #{{ page.related.join(' · #') }}
      </div>
    </article>
    <Button v-if="cursor" class="mt-3" :loading="busy" @click="browse(true)">
      {{ t('more') }}
    </Button>
  </details>
</template>
