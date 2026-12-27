<script setup lang="ts">
import type {
  AIArchitectureChange,
  AIArchitectureItem,
  AIArchitecturePreview,
  AIProviderResult,
} from '../../../api';

import { computed, onUnmounted, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { RotateCw } from '@vben/icons';
import { $t } from '@vben/locales';

import {
  Button,
  Checkbox,
  message,
  Pagination,
  Select,
  Spin,
  Tabs,
  Tag,
} from 'antdv-next';

import {
  previewAIModelsArchitectureApi,
  syncAIModelsArchitectureApi,
} from '../../../api';

const emit = defineEmits<{ saved: [] }>();
const t = (key: string, params: (number | string)[] = []) =>
  $t(`ai-buddy.capabilitySync.${key}`, params);
const provider = ref<Pick<AIProviderResult, 'id' | 'name'>>();
const scope = ref<'all' | 'current'>('current');
const preview = ref<AIArchitecturePreview>();
const loading = ref(false);
const saving = ref(false);
const selected = ref(new Set<number>());
const versions = ref(new Map<number, string>());
const activeTab = ref('update');
const page = ref(1);
const pageSize = 8;
let sequence = 0;

const scopes = computed(() => [
  ...(provider.value
    ? [{ value: 'current', label: t('current', [provider.value.name]) }]
    : []),
  { value: 'all', label: t('all') },
]);
const groups = computed(() => {
  const items = preview.value?.items ?? [];
  return {
    update: items.filter((item) => item.status === 'update'),
    review: items.filter((item) => item.status === 'review'),
    skipped: items.filter(
      (item) => item.status === 'blocked' || item.status === 'skipped',
    ),
  };
});
const tabs = computed(() =>
  Object.entries(groups.value).map(([key, items]) => ({
    key,
    label: t(key, [items.length]),
    disabled: !items.length,
  })),
);
const entries = computed(
  () => groups.value[activeTab.value as keyof typeof groups.value],
);
const visible = computed(() =>
  entries.value
    .slice((page.value - 1) * pageSize, page.value * pageSize)
    .map((item) => {
      const candidates = item.candidates ?? [];
      const chosen = candidates.find(
        (option) => option.candidate_id === versions.value.get(item.id),
      );
      return {
        item,
        comparison: chosen ?? item,
        needsChoice: candidates.length > 0 && chosen?.status !== 'review',
        options: candidates.map((candidate) => ({
          value: candidate.candidate_id,
          label: [candidate.model_id, candidate.source]
            .filter(Boolean)
            .join(' · '),
        })),
      };
    }),
);
const confirmations = computed(() =>
  groups.value.review.filter((item) => selected.value.has(item.id)),
);
const allSafe = computed(() =>
  groups.value.update.every((item) => selected.value.has(item.id)),
);

const [Modal, modalApi] = useVbenModal({
  onOpenChange(open) {
    ++sequence;
    if (!open) return;
    const data = modalApi.getData<{
      provider: Pick<AIProviderResult, 'id' | 'name'>;
    }>();
    provider.value = data.provider;
    scope.value = 'current';
    void load();
  },
  async onConfirm() {
    if (
      !preview.value?.preview_id ||
      loading.value ||
      saving.value ||
      !selected.value.size
    )
      return;
    saving.value = true;
    modalApi.lock();
    try {
      const choices = [...versions.value].filter(([id]) =>
        selected.value.has(id),
      );
      const result = await syncAIModelsArchitectureApi({
        ...(choices.length
          ? { candidate_ids: Object.fromEntries(choices) }
          : {}),
        preview_id: preview.value.preview_id,
        model_ids: [...selected.value],
        confirmed_ids: confirmations.value.map((item) => item.id),
      });
      message.success(
        $t('ai-buddy.modelManage.architectureUpdated', [result.updated_count]),
      );
      emit('saved');
      await modalApi.close();
    } catch {
      await load();
    } finally {
      saving.value = false;
      modalApi.unlock();
    }
  },
});

async function load() {
  if (!provider.value) return;
  const seq = ++sequence;
  loading.value = true;
  selected.value.clear();
  versions.value.clear();
  preview.value = undefined;
  try {
    const result = await previewAIModelsArchitectureApi(
      scope.value === 'current' ? provider.value.id : null,
    );
    if (seq !== sequence) return;
    preview.value = result;
    selected.value = new Set(groups.value.update.map((item) => item.id));
    activeTab.value =
      tabs.value.find((item) => !item.disabled)?.key ?? 'update';
    page.value = 1;
  } catch {
    if (seq === sequence) preview.value = undefined;
  } finally {
    if (seq === sequence) loading.value = false;
  }
}

function changeVersion(id: number, value: unknown) {
  selected.value.delete(id);
  if (typeof value === 'string') versions.value.set(id, value);
  else versions.value.delete(id);
}

function toggle(item: AIArchitectureItem, checked: boolean) {
  if (checked) selected.value.add(item.id);
  else selected.value.delete(item.id);
}

function formatValue(
  field: string,
  value: AIArchitectureChange['before'],
): string {
  if (value === null) return t('unknown');
  if (typeof value === 'number') return value.toLocaleString();
  if (Array.isArray(value))
    return value.length
      ? value.map((key) => t(`value.${key}`)).join(' / ')
      : t('none');
  if (typeof value === 'string')
    return field === 'kind' ? t(`value.${value}`) : value;
  const levels = (value.levels ?? []).map((key) => t(`value.${key}`));
  if (value.can_disable) levels.unshift(t('off'));
  if (value.default_level)
    levels.push(t('default', [t(`value.${value.default_level}`)]));
  return levels.join(' / ') || t('none');
}

onUnmounted(() => {
  ++sequence;
});
</script>

<template>
  <Modal
    class="w-[720px]"
    content-class="p-4 sm:p-5"
    :title="$t('ai-buddy.modelManage.syncArchitecture')"
    :confirm-disabled="!selected.size || loading || saving"
    :confirm-text="t('apply', [selected.size])"
  >
    <div class="space-y-4 text-sm">
      <div class="flex items-center gap-3">
        <span class="shrink-0">{{ t('scope') }}</span>
        <Select
          v-model:value="scope"
          class="min-w-0 flex-1"
          :options="scopes"
          :get-popup-container="
            (node) => node.closest('[role=dialog]') || node.parentElement
          "
          :disabled="saving"
          @change="load"
        />
        <Button :disabled="saving" :loading="loading" @click="load">
          <template #icon><RotateCw class="size-4" /></template>
          {{ t('refresh') }}
        </Button>
      </div>
      <div v-if="loading" class="flex min-h-40 items-center justify-center">
        <Spin />
      </div>
      <div v-else-if="!preview" class="text-destructive py-8 text-center">
        {{ t('failed') }}
      </div>
      <template v-else>
        <p class="text-muted-foreground">
          {{
            t('summary', [
              preview.items.length + preview.unchanged,
              preview.unchanged,
            ])
          }}
        </p>
        <div v-if="!preview.items.length" class="py-8 text-center">
          {{ t(preview.unchanged ? 'upToDate' : 'empty') }}
        </div>
        <template v-else>
          <Tabs
            v-model:active-key="activeTab"
            :items="tabs"
            @change="page = 1"
          />
          <Checkbox
            v-if="activeTab === 'update'"
            :checked="allSafe"
            :indeterminate="
              !allSafe && groups.update.some((item) => selected.has(item.id))
            "
            @update:checked="
              (checked) =>
                groups.update.forEach((item) => toggle(item, checked))
            "
          >
            {{ t('selectSafe') }}
          </Checkbox>
          <p
            v-else-if="activeTab === 'review'"
            class="text-orange-600 dark:text-orange-400"
          >
            {{ t('warning') }}
          </p>
          <div class="divide-y rounded-lg border px-4">
            <section
              v-for="{ item, comparison, needsChoice, options } in visible"
              :key="item.id"
              class="space-y-2 py-3"
            >
              <div
                class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1"
              >
                <Checkbox
                  v-if="activeTab !== 'skipped'"
                  :checked="selected.has(item.id)"
                  :disabled="needsChoice || saving"
                  class="min-w-0 break-all font-medium"
                  @update:checked="(checked) => toggle(item, checked)"
                >
                  <span class="text-foreground">{{ item.model_id }}</span>
                </Checkbox>
                <strong v-else class="break-all">{{ item.model_id }}</strong>
                <span class="text-muted-foreground text-xs">
                  {{ item.provider_name }}
                  {{ item.source ? ` · models.dev / ${item.source}` : '' }}
                </span>
              </div>
              <div v-if="options.length" class="flex items-center gap-3">
                <span class="text-muted-foreground shrink-0 text-xs">{{
                  t('version')
                }}</span>
                <Select
                  class="min-w-0 flex-1"
                  :aria-label="t('version')"
                  :placeholder="t('chooseVersion')"
                  :value="versions.get(item.id)"
                  :options="options"
                  :disabled="saving"
                  :get-popup-container="
                    (node) =>
                      node.closest('[role=dialog]') || node.parentElement
                  "
                  allow-clear
                  @change="(value) => changeVersion(item.id, value)"
                />
              </div>
              <p
                v-if="comparison.status === 'unchanged'"
                class="text-muted-foreground text-xs"
              >
                {{ t('sameVersion') }}
              </p>
              <div
                v-if="comparison.reasons.length"
                class="flex flex-wrap items-center gap-1"
              >
                <Tag v-if="comparison.status === 'blocked'" color="red">
                  {{ t('blocked') }}
                </Tag>
                <span class="text-muted-foreground text-xs">{{
                  comparison.reasons
                    .map((key) => t(`reason.${key}`))
                    .join(' · ')
                }}</span>
              </div>
              <div
                v-for="change in comparison.changes"
                :key="change.field"
                class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[9rem_minmax(0,1fr)_auto_minmax(0,1fr)]"
              >
                <span class="col-span-3 sm:col-span-1">
                  {{ t(`field.${change.field}`) }}
                  <Tag
                    v-if="change.manual && change.field !== 'kind'"
                    color="orange"
                  >
                    {{ t('protected') }}
                  </Tag>
                </span>
                <span class="text-muted-foreground break-words">{{
                  formatValue(change.field, change.before)
                }}</span>
                <span class="text-muted-foreground">→</span>
                <span class="break-words font-medium">{{
                  formatValue(change.field, change.after)
                }}</span>
              </div>
            </section>
          </div>
          <Pagination
            v-if="entries.length > pageSize"
            v-model:current="page"
            :page-size="pageSize"
            :total="entries.length"
            :show-size-changer="false"
            size="small"
          />
        </template>
      </template>
    </div>
    <template #prepend-footer>
      <span
        v-if="confirmations.length"
        class="mr-auto text-sm text-orange-600 dark:text-orange-400"
      >
        {{ t('confirmed', [confirmations.length]) }}
      </span>
    </template>
  </Modal>
</template>
