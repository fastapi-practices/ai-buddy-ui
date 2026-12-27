<script setup lang="ts">
import type {
  SearchPolicy,
  SearchProvider,
  SearchSettings,
} from '../../api/search-settings';

import { computed, onMounted, ref, toRaw } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { RotateCw } from '@vben/icons';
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
  getSearchSettings,
  saveSearchSettings,
} from '../../api/search-settings';

const t = (key: string, args: (number | string)[] = []) =>
  $t(`ai-buddy.searchSettings.${key}`, args);
const hintClass = 'text-muted-foreground mt-1 text-xs leading-5';
const data = ref<SearchSettings>();
const draft = ref<SearchPolicy>();
const editing = ref<SearchProvider['engine']>();
const busy = ref(false);
const secret = ref('');
const trusted = ref('');
const blocked = ref('');
const removeKey = ref(false);
const rows = computed(() =>
  [...(data.value?.policy.providers ?? [])].sort(
    (a, b) => (a.priority ?? 101) - (b.priority ?? 101),
  ),
);
const provider = computed(() =>
  draft.value?.providers.find((item) => item.engine === editing.value),
);
const scope = computed({
  get: () => (draft.value?.allow_global ? 'global' : 'cn'),
  set: (value: string) => {
    if (draft.value) draft.value.allow_global = value === 'global';
  },
});
const names = computed(() => ({
  baidu: t('baidu'),
  doubao: t('doubao'),
  bocha: t('bocha'),
  tavily: 'Tavily',
  exa: 'Exa',
  keenable: 'Keenable',
  duckduckgo: 'DuckDuckGo',
}));
const portals = {
  baidu: 'https://console.bce.baidu.com/qianfan/',
  doubao: 'https://console.volcengine.com/',
  bocha: 'https://open.bochaai.com/',
  tavily: 'https://app.tavily.com/home',
  exa: 'https://dashboard.exa.ai',
  keenable: 'https://keenable.ai',
  duckduckgo: '',
};
const metrics = ['empty', 'failures'] as const;
function rate(engine: string, metric: (typeof metrics)[number]) {
  const usage = data.value?.usage?.[engine];
  return usage?.calls
    ? `${((usage[metric] / usage.calls) * 100).toFixed(1)}%`
    : '—';
}
function status(item: SearchProvider) {
  if (data.value?.automatic.includes(item.engine)) return 'ready';
  if (item.priority == null) return 'unrouted';
  if (
    !['duckduckgo', 'keenable'].includes(item.engine) &&
    !data.value?.configured.includes(item.engine)
  )
    return 'pending';
  return 'excluded';
}
async function refresh() {
  busy.value = true;
  try {
    data.value = await getSearchSettings();
  } finally {
    busy.value = false;
  }
}
const [Modal, modalApi] = useVbenModal({
  onClosed() {
    secret.value = '';
    removeKey.value = false;
    draft.value = undefined;
  },
  async onConfirm() {
    if (!draft.value || !data.value) return;
    const credentials: Record<string, string> = {};
    const current = provider.value;
    if (current) {
      if (
        [current.timeout, current.limit, current.price_per_thousand].some(
          (value) => !Number.isFinite(value),
        )
      ) {
        message.warning(t('complete'));
        return;
      }
      current.priority ??= null;
      if (removeKey.value || secret.value.trim())
        credentials[current.engine] = removeKey.value
          ? ''
          : secret.value.trim();
      if (
        current.endpoint !==
          rows.value.find((item) => item.engine === current.engine)?.endpoint &&
        data.value.configured.includes(current.engine) &&
        !(current.engine in credentials)
      ) {
        message.warning(t('newKey'));
        return;
      }
    }
    if (!Number.isFinite(draft.value.deep_budget)) {
      message.warning(t('complete'));
      return;
    }
    draft.value.trusted_domains = domains(trusted.value);
    draft.value.blocked_domains = domains(blocked.value);
    if (
      draft.value.blocked_domains.length &&
      draft.value.strategy === 'builtin'
    ) {
      message.warning(t('nativeBlocked'));
      return;
    }
    modalApi.lock();
    try {
      await saveSearchSettings(draft.value, credentials);
      message.success($t('ui.actionMessage.operationSuccess'));
      await modalApi.close();
      await refresh();
    } finally {
      modalApi.unlock();
    }
  },
});
function edit(engine?: SearchProvider['engine']) {
  if (!data.value) return;
  secret.value = '';
  removeKey.value = false;
  editing.value = engine;
  draft.value = structuredClone(toRaw(data.value.policy));
  trusted.value = draft.value.trusted_domains.join(', ');
  blocked.value = draft.value.blocked_domains.join(', ');
  modalApi.open();
}
function domains(value: string) {
  return [...new Set(value.split(/[\s,，]+/).filter(Boolean))];
}
onMounted(refresh);
</script>

<template>
  <Spin :spinning="busy">
    <div class="space-y-5 pb-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0 flex-1 basis-72">
          <h2 class="text-lg font-semibold">{{ t('title') }}</h2>
          <p v-if="data" class="text-muted-foreground mt-1 text-sm leading-6">
            {{
              t(
                data.policy.strategy === 'builtin'
                  ? 'native'
                  : data.policy.strategy,
              )
            }}
            ·
            {{
              !data.active
                ? t('disabled')
                : data.policy.strategy === 'builtin'
                  ? t('nativeRoute')
                  : data.automatic.length
                    ? t('route', [
                        data.automatic
                          .map((engine) => names[engine])
                          .join(' → '),
                      ])
                    : t('setup')
            }}
          </p>
        </div>
        <div class="flex items-center gap-2">
          <Button :aria-label="t('refresh')" :disabled="busy" @click="refresh">
            <template #icon><RotateCw class="size-4" /></template>
          </Button>
          <Button type="primary" :disabled="!data" @click="edit()">
            {{ t('policy') }}
          </Button>
        </div>
      </div>
      <div v-if="data" class="overflow-x-auto rounded-lg border">
        <table class="w-full whitespace-nowrap text-left text-sm">
          <thead class="bg-muted/50 text-muted-foreground">
            <tr>
              <th
                v-for="key in [
                  'provider',
                  'status',
                  'priority',
                  'calls',
                  'emptyRate',
                  'failure',
                  'latency',
                  'cost',
                  'action',
                ]"
                :key="key"
                class="px-3 py-3 font-medium"
              >
                {{ t(key) }}
              </th>
            </tr>
          </thead>
          <tbody class="divide-y">
            <tr v-for="p in rows" :key="p.engine" class="hover:bg-muted/30">
              <td class="px-3 py-3 font-medium">{{ names[p.engine] }}</td>
              <td class="px-3">
                <Tag :color="status(p) === 'ready' ? 'success' : 'default'">
                  {{ t(status(p)) }}
                </Tag>
              </td>
              <td class="px-3">
                {{ p.priority ?? '—' }}
              </td>
              <td class="px-3 tabular-nums">
                {{ data.usage?.[p.engine]?.calls ?? '—' }}
              </td>
              <td
                v-for="metric in metrics"
                :key="metric"
                class="px-3 tabular-nums"
              >
                {{ rate(p.engine, metric) }}
              </td>
              <td class="px-3 tabular-nums">
                {{
                  data.usage?.[p.engine]?.calls
                    ? `${data.usage[p.engine]!.latency_ms} ms`
                    : '—'
                }}
              </td>
              <td class="px-3 tabular-nums">
                {{
                  data.usage?.[p.engine] &&
                  (data.usage[p.engine]!.estimated_cost || p.price_per_thousand)
                    ? `¥${data.usage[p.engine]!.estimated_cost.toFixed(3)}`
                    : '—'
                }}
              </td>
              <td class="px-3">
                <Button type="link" class="!px-0" @click="edit(p.engine)">
                  {{ t('edit') }}
                </Button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="data" class="text-muted-foreground text-xs">
        {{ data.usage ? t('note') : t('unavailable') }}
      </p>
      <p v-else-if="!busy" class="py-10 text-center">{{ t('failed') }}</p>
    </div>
  </Spin>
  <Modal
    class="w-[520px]"
    :title="editing ? names[editing] : t('policy')"
    :confirm-text="t('save')"
  >
    <div v-if="data && draft" class="space-y-4 px-1 text-sm">
      <template v-if="provider">
        <template v-if="provider.engine !== 'duckduckgo'">
          <div class="space-y-1.5">
            <div class="flex justify-between">
              <span>
                API Key
                {{ provider.engine === 'keenable' ? t('optional') : '' }}
              </span>
              <a
                :href="portals[provider.engine]"
                target="_blank"
                rel="noopener noreferrer"
                class="text-xs whitespace-nowrap !text-blue-600 underline-offset-2 hover:!underline focus-visible:!underline dark:!text-blue-400"
              >
                {{ $t('ai-buddy.configHelp.getKey') }}
              </a>
            </div>
            <Input.Password
              v-model:value="secret"
              :disabled="removeKey"
              autocomplete="new-password"
              :placeholder="
                data.configured.includes(provider.engine)
                  ? t('keep')
                  : t('enterKey')
              "
            />
            <Checkbox
              v-if="data.configured.includes(provider.engine)"
              v-model:checked="removeKey"
            >
              {{ t('clearKey') }}
            </Checkbox>
          </div>
          <label class="block space-y-1.5">
            <span>{{ t('endpoint') }}</span>
            <Input
              v-model:value="provider.endpoint"
              allow-clear
              :placeholder="data.endpoints[provider.engine]"
            />
          </label>
        </template>
        <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-3">
          <label class="space-y-1.5">
            <span>{{ t('priority') }}</span>
            <InputNumber
              v-model:value="provider.priority"
              :placeholder="t('unrouted')"
              :min="1"
              :max="100"
              :precision="0"
              class="!w-full"
            />
          </label>
          <p class="sm:order-last sm:col-span-3" :class="hintClass">
            {{ t('priorityHint') }}
          </p>
          <label class="mt-4 space-y-1.5 sm:mt-0">
            <span>{{ t('limit') }}</span>
            <InputNumber
              v-model:value="provider.limit"
              :min="1"
              :max="10"
              :precision="0"
              class="!w-full"
            />
          </label>
          <label class="mt-4 space-y-1.5 sm:mt-0">
            <span>{{ t('timeout') }}</span>
            <InputNumber
              v-model:value="provider.timeout"
              :min="2"
              :max="30"
              :precision="0"
              class="!w-full"
            />
          </label>
        </div>
        <label class="block space-y-1.5">
          <span>{{ t('price') }}</span>
          <InputNumber
            v-model:value="provider.price_per_thousand"
            :min="0"
            :max="100000"
            :precision="3"
            class="!w-full"
          />
        </label>
        <details>
          <summary class="cursor-pointer">
            {{ t('region') }} · {{ t(provider.region) }}
          </summary>
          <div class="mt-3">
            <label class="block">
              <span class="sr-only">{{ t('region') }}</span>
              <Select
                v-model:value="provider.region"
                class="w-full"
                :options="[
                  { label: t('cn'), value: 'cn' },
                  { label: t('global'), value: 'global' },
                ]"
                :disabled="provider.engine === 'duckduckgo'"
                :get-popup-container="(node) => node.parentElement"
              />
            </label>
            <p :class="hintClass">
              {{ t('regionHint') }}
            </p>
          </div>
        </details>
      </template>
      <template v-else>
        <div>
          <label class="block space-y-1.5">
            <span>{{ t('strategy') }}</span>
            <Select
              v-model:value="draft.strategy"
              class="w-full"
              :options="[
                { label: t('smart'), value: 'smart' },
                { label: t('deep'), value: 'deep' },
                { label: t('native'), value: 'builtin' },
              ]"
              :get-popup-container="(node) => node.parentElement"
            />
          </label>
          <p :class="hintClass">
            {{
              t(
                draft.strategy === 'builtin'
                  ? 'nativeHint'
                  : draft.strategy === 'deep'
                    ? 'deepHint'
                    : 'smartHint',
              )
            }}
          </p>
        </div>
        <template v-if="draft.strategy !== 'builtin'">
          <div
            v-if="draft.strategy === 'deep'"
            class="flex items-center justify-between"
          >
            <span>{{ t('budget') }}</span>
            <InputNumber
              v-model:value="draft.deep_budget"
              :min="2"
              :max="10"
              :precision="0"
            />
          </div>
          <label class="block space-y-1.5">
            <span>{{ t('trusted') }}</span>
            <Input.TextArea
              v-model:value="trusted"
              placeholder="gov.cn, example.com"
              :rows="2"
            />
          </label>
        </template>
        <div v-if="draft.strategy !== 'builtin' || blocked.trim()">
          <label class="block space-y-1.5">
            <span>{{ t('blocked') }}</span>
            <Input.TextArea
              v-model:value="blocked"
              placeholder="example.com"
              :rows="2"
            />
          </label>
          <p v-if="draft.strategy !== 'builtin'" :class="hintClass">
            {{ t('domains') }}
          </p>
        </div>
        <details v-if="draft.strategy !== 'builtin'">
          <summary class="cursor-pointer">
            {{ t('scope') }} ·
            {{ t(draft.allow_global ? 'worldwide' : 'domestic') }}
          </summary>
          <div class="mt-3">
            <label class="block">
              <span class="sr-only">{{ t('scope') }}</span>
              <Select
                v-model:value="scope"
                class="w-full"
                :options="[
                  { label: t('domestic'), value: 'cn' },
                  { label: t('worldwide'), value: 'global' },
                ]"
                :get-popup-container="(node) => node.parentElement"
              />
            </label>
            <p :class="hintClass">
              {{ t('scopeHint') }}
            </p>
          </div>
        </details>
      </template>
    </div>
  </Modal>
</template>
