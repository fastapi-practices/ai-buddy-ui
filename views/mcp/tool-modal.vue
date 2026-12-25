<script setup lang="ts">
import type { AIMcpCatalog, AIMcpResult, AIMcpToolPolicy } from '../../api';

import { computed, ref } from 'vue';

import { useVbenModal, VbenButton } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { message, Select } from 'antdv-next';

import { inspectAIMcpApi, updateAIMcpToolsApi } from '../../api';

const emit = defineEmits<{ saved: [] }>();
const label = (key: string) => $t(`ai-buddy.mcpManage.${key}`);
const row = ref<AIMcpResult>();
const editable = ref(false);
const loading = ref(false);
const catalog = ref<AIMcpCatalog>();
const policies = ref<Record<string, AIMcpToolPolicy>>({});
let version = 0;

const choices = computed(() => [
  { value: 'allow', label: label('allow') },
  { value: 'ask', label: label('ask') },
  { value: 'deny', label: label('disabled') },
]);
const toolChoices = computed(() => [
  { value: 'inherit', label: label('inherit') },
  ...choices.value,
]);
const tools = computed(() => {
  const entries = new Map(
    catalog.value?.tools.map((tool) => [tool.name, tool]),
  );
  const names = new Set([...entries.keys(), ...Object.keys(policies.value)]);
  names.delete('*');
  return [...names].map((name) => ({ name, detail: entries.get(name) }));
});

function change(name: string, value: unknown) {
  if (value === 'inherit') {
    const copy = { ...policies.value };
    delete copy[name];
    policies.value = copy;
  } else if (value === 'allow' || value === 'ask' || value === 'deny') {
    policies.value = { ...policies.value, [name]: value };
  }
}

async function inspect() {
  if (!row.value || loading.value) return;
  const current = ++version;
  loading.value = true;
  catalog.value = undefined;
  try {
    const data = await inspectAIMcpApi(row.value.id);
    if (version === current) catalog.value = data;
  } catch {
    if (version === current) message.error(label('inspectFailed'));
  } finally {
    if (version === current) loading.value = false;
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (!row.value || !editable.value) return;
    modalApi.lock();
    try {
      await updateAIMcpToolsApi(row.value.id, policies.value);
      message.success($t('ui.actionMessage.operationSuccess'));
      emit('saved');
      await modalApi.close();
    } finally {
      modalApi.unlock();
    }
  },
  onOpenChange(open) {
    ++version;
    if (!open) return;
    const data = modalApi.getData<{ editable: boolean; row: AIMcpResult }>();
    row.value = data.row;
    editable.value = data.editable;
    policies.value = { ...data.row.tool_policies };
    modalApi.setState({ showConfirmButton: data.editable });
    void inspect();
  },
});
</script>

<template>
  <Modal class="w-[720px] max-w-full" :title="row?.name">
    <div class="flex flex-col gap-4">
      <div class="flex items-center gap-3">
        <VbenButton variant="outline" :loading="loading" @click="inspect">
          {{ label('inspect') }}
        </VbenButton>
        <span v-if="catalog" class="text-muted-foreground">
          {{ label('connected') }} · {{ catalog.elapsed_ms }} ms
        </span>
      </div>
      <div v-if="editable" class="flex items-center justify-between">
        <span>{{ label('fallback') }}</span>
        <Select
          class="w-32"
          :value="policies['*'] ?? 'allow'"
          :options="choices"
          @change="change('*', $event)"
        />
      </div>
      <div
        v-for="{ name, detail } in tools"
        :key="name"
        class="flex items-start justify-between gap-4 border-t pt-3"
      >
        <div class="min-w-0 space-y-1 break-words">
          <strong>{{ name }}</strong>
          <span v-if="detail" class="ml-2 text-xs">{{
            detail.read_only ? label('readOnly') : label('mayWrite')
          }}</span>
          <p v-if="detail?.description" class="text-muted-foreground">
            {{ detail.description }}
          </p>
          <p
            v-if="detail && detail.calls !== null"
            class="text-muted-foreground text-xs"
          >
            {{ label('today') }} {{ detail.calls }} · {{ label('errors') }}
            {{ detail.errors }}
            <span v-if="detail.average_ms !== null">
              · {{ label('average') }} {{ detail.average_ms }} ms
            </span>
          </p>
        </div>
        <Select
          v-if="editable"
          class="w-32 shrink-0"
          :value="Object.hasOwn(policies, name) ? policies[name] : 'inherit'"
          :options="toolChoices"
          @change="change(name, $event)"
        />
      </div>
      <div v-if="catalog?.prompts.length" class="border-t pt-3">
        <strong>{{ label('prompts') }}</strong>
        <p v-for="item in catalog.prompts" :key="item.name">
          {{ item.name }} {{ item.description }}
        </p>
      </div>
      <div v-if="catalog?.resources.length" class="border-t pt-3">
        <strong>{{ label('resources') }}</strong>
        <p v-for="item in catalog.resources" :key="item.uri" class="break-all">
          {{ item.name }} · {{ item.uri }}
        </p>
      </div>
    </div>
  </Modal>
</template>
