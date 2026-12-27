<script setup lang="ts">
import type { AIProviderResult } from '../../api';

import { computed, ref } from 'vue';

import { ColPage, useVbenModal } from '@vben/common-ui';

import CapabilitySync from './components/capability-sync.vue';
import ModelPane from './components/model-pane.vue';
import ProviderPane from './components/provider-pane.vue';
import { pickActiveProviderId } from './data';

const providers = ref<AIProviderResult[]>([]);
const activeProviderId = ref<number>();
const modelPaneRef = ref<InstanceType<typeof ModelPane>>();
const [SyncModal, syncApi] = useVbenModal({
  connectedComponent: CapabilitySync,
  destroyOnClose: true,
});

const activeProvider = computed(() => {
  return providers.value.find((item) => item.id === activeProviderId.value);
});

function handleProvidersChange(nextProviders: AIProviderResult[]) {
  providers.value = nextProviders;
  activeProviderId.value = pickActiveProviderId(
    nextProviders,
    activeProviderId.value,
  );
}

function handleProviderSelect(providerId: number) {
  activeProviderId.value = providerId;
}

function syncArchitecture() {
  const row = activeProvider.value;
  if (!row || Number(row.user_id) !== 0) return;
  syncApi.setData({ provider: { id: row.id, name: row.name } }).open();
}
</script>

<template>
  <ColPage
    auto-content-height
    content-class="h-full"
    :left-width="24"
    :resizable="false"
    :right-width="76"
  >
    <template #left>
      <div class="h-full">
        <ProviderPane
          :active-provider-id="activeProviderId"
          @providers-change="handleProvidersChange"
          @select="handleProviderSelect"
          @sync-architecture="syncArchitecture"
        />
      </div>
    </template>

    <SyncModal @saved="modelPaneRef?.refresh()" />
    <ModelPane
      :key="activeProviderId ?? 'empty'"
      ref="modelPaneRef"
      :provider="activeProvider"
    />
  </ColPage>
</template>
