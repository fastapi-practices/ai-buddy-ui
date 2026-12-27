<script setup lang="ts">
import type { AIKnowledgeBaseResult } from '../../api';
import type {
  IndexAction,
  KnowledgePlan,
  KnowledgeVersion,
} from '../../api/knowledge-index';

import { computed, onUnmounted, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { Button, ConfigProvider, Input, message, Spin, Tabs } from 'antdv-next';

import {
  getKnowledgePlan,
  manageKnowledgeVersion,
} from '../../api/knowledge-index';
import VersionRow from './index-version-row.vue';
import { KEYWORD_MODEL_ID } from './knowledge-params';
import Strategy from './strategy.vue';

const base = ref<AIKnowledgeBaseResult>();
const plan = ref<KnowledgePlan>();
const tab = ref('versions');
const revision = ref('');
const appliedRevision = ref('');
const busy = ref(false);
const loading = ref(false);
const failed = ref(false);
const tabs = computed(() => [
  { key: 'versions', label: $t('ai-buddy.index.versions') },
  { key: 'settings', label: $t('ai-buddy.index.settingsTab') },
]);

const active = computed(() => plan.value?.versions.find((row) => row.active));
const matching = computed(() =>
  plan.value?.versions.find(
    (row) => row.id === plan.value?.matching_version_id,
  ),
);
const running = computed(() => plan.value?.versions.find(isRunning));
const history = computed(
  () =>
    plan.value?.versions.filter(
      (row) => !row.active && !isRunning(row) && row.id !== matching.value?.id,
    ) ?? [],
);
const remote = computed(() => {
  if (!plan.value?.model_id || plan.value.model_id === KEYWORD_MODEL_ID) {
    return false;
  }
  if (matching.value) return matching.value.provider_id != null;
  return !!base.value?.provider_id || !base.value?.model_id;
});
const pendingRevision = computed(
  () => remote.value && revision.value.trim() !== appliedRevision.value,
);
const visibleVersions = computed(() => {
  const rows: {
    kind: 'candidate' | 'current' | 'task';
    version?: KnowledgeVersion;
  }[] = [{ kind: 'current', version: active.value }];
  if (plan.value?.plan && !matching.value?.active && !pendingRevision.value) {
    rows.push({ kind: 'candidate', version: matching.value });
  }
  const task = running.value;
  if (task && !task.active && !rows.some((row) => row.version === task)) {
    rows.push({ kind: 'task', version: task });
  }
  return rows;
});

let timer: ReturnType<typeof setTimeout> | undefined;
let sequence = 0;

const [Modal, modalApi] = useVbenModal({
  footer: false,
  onOpenChange(open) {
    clearTimeout(timer);
    ++sequence;
    if (!open) return;
    base.value = modalApi.getData<AIKnowledgeBaseResult>();
    void refresh();
  },
});

function popupContainer(trigger?: HTMLElement) {
  return trigger?.closest<HTMLElement>('[role="dialog"]') ?? document.body;
}

function isRunning(row: KnowledgeVersion) {
  return row.state === 'queued' || row.state === 'building';
}

async function refresh(value = appliedRevision.value) {
  if (!base.value) return;
  clearTimeout(timer);
  const seq = ++sequence;
  loading.value = true;
  try {
    const result = await getKnowledgePlan(base.value.id, value);
    if (seq !== sequence) return;
    plan.value = result;
    failed.value = false;
    appliedRevision.value = value;
    if (running.value || active.value?.details.retry_after) {
      timer = setTimeout(() => refresh(), running.value ? 3000 : 30_000);
    }
  } catch {
    if (seq === sequence) failed.value = true;
  } finally {
    if (seq === sequence) loading.value = false;
  }
}

async function manage(action: IndexAction, row?: KnowledgeVersion) {
  if (!base.value || !plan.value || busy.value || failed.value) return;
  clearTimeout(timer);
  const seq = ++sequence;
  busy.value = true;
  try {
    await manageKnowledgeVersion(
      base.value.id,
      action,
      appliedRevision.value,
      plan.value.plan,
      row?.id,
    );
    message.success({
      key: 'index-operation',
      content: $t('ui.actionMessage.operationSuccess'),
    });
  } finally {
    if (seq === sequence) await refresh();
    busy.value = false;
  }
}

onUnmounted(() => {
  ++sequence;
  clearTimeout(timer);
});
</script>

<template>
  <Modal
    class="w-[700px]"
    content-class="px-4 pb-5 pt-0 sm:px-5"
    :title="$t('ai-buddy.index.title', [base?.name])"
  >
    <ConfigProvider :get-popup-container="popupContainer">
      <Tabs v-if="base" v-model:active-key="tab" :items="tabs">
        <template #rightExtra>
          <Button
            v-if="tab === 'versions'"
            type="text"
            :disabled="busy"
            :loading="loading"
            @click="refresh()"
          >
            <template #icon><IconifyIcon icon="lucide:refresh-cw" /></template>
            {{ $t('ai-buddy.index.refresh') }}
          </Button>
        </template>
        <template #contentRender="{ item }">
          <Strategy
            v-if="item.key === 'settings'"
            :id="base.id"
            @saved="refresh()"
          />
          <div
            v-else-if="failed"
            class="flex min-h-32 flex-col items-center justify-center gap-3"
          >
            {{ $t('ai-buddy.index.loadFailed') }}
            <Button :loading="loading" @click="refresh()">
              {{ $t('ai-buddy.index.retryLoad') }}
            </Button>
          </div>
          <Spin v-else-if="plan" :spinning="busy">
            <div class="flex flex-col gap-4">
              <div
                v-if="plan.temporary_storage"
                class="text-sm text-orange-600 dark:text-orange-400"
              >
                {{ $t('ai-buddy.index.temporary') }}
              </div>
              <VersionRow
                v-for="entry in visibleVersions"
                :key="entry.version?.id ?? entry.kind"
                :kind="entry.kind"
                :version="entry.version"
                :plan="plan"
                :revision="appliedRevision"
                :running="!!running"
                @action="manage"
              />
              <div
                v-if="!plan.plan"
                class="text-sm text-orange-600 dark:text-orange-400"
              >
                {{ $t('ai-buddy.index.unavailable') }}
              </div>
              <details v-if="history.length" class="border-t pt-3">
                <summary class="cursor-pointer font-medium">
                  {{ $t('ai-buddy.index.history', [history.length]) }}
                </summary>
                <div class="divide-y">
                  <VersionRow
                    v-for="version in history"
                    :key="version.id"
                    kind="history"
                    :version="version"
                    :plan="plan"
                    :running="!!running"
                    @action="manage"
                  />
                </div>
              </details>
              <details v-if="remote" class="border-t pt-3">
                <summary class="text-muted-foreground cursor-pointer text-sm">
                  {{ $t('ai-buddy.index.revision') }}
                  <span v-if="pendingRevision" class="text-primary ml-2">{{
                    $t('ai-buddy.index.pendingRevision')
                  }}</span>
                </summary>
                <div class="mt-3 flex gap-2">
                  <Input
                    v-model:value="revision"
                    class="min-w-0 flex-1"
                    :maxlength="128"
                    :placeholder="$t('ai-buddy.index.revisionHint')"
                    @press-enter="refresh(revision.trim())"
                  />
                  <Button :loading="loading" @click="refresh(revision.trim())">
                    {{ $t('ai-buddy.index.preview') }}
                  </Button>
                </div>
              </details>
            </div>
          </Spin>
          <div v-else class="flex min-h-32 items-center justify-center">
            <Spin />
          </div>
        </template>
      </Tabs>
    </ConfigProvider>
  </Modal>
</template>
