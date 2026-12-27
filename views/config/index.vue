<script setup lang="ts">
import type { MenuItemType } from 'antdv-next';

import { computed, h, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { breakpointsTailwind, useBreakpoints } from '@vueuse/core';
import { Menu, Select } from 'antdv-next';

import { aiConfigMenus, configGroups } from './config-menu';
import ConfigPane from './config-pane.vue';
import SearchSettings from './search-settings.vue';

const activeKey = ref(aiConfigMenus[0]?.key ?? '');
const activeMenu = computed(() =>
  aiConfigMenus.find((item) => item.key === activeKey.value),
);
const isMobile = useBreakpoints(breakpointsTailwind).smaller('md');
const groups = computed(() =>
  configGroups.map((key) => ({
    key,
    label: $t(`ai-buddy.configGroups.${key}`),
    options: aiConfigMenus
      .filter((menu) => menu.group === key)
      .map((menu) => ({
        label: $t(`ai-buddy.configMenu.${menu.key}`),
        value: menu.key,
        iconClass: menu.icon,
      })),
  })),
);
const items = computed<MenuItemType[]>(() =>
  groups.value.map((group) => ({
    key: group.key,
    label: group.label,
    type: 'group',
    children: group.options.map(({ iconClass, label, value }) => ({
      key: value,
      label,
      icon: () => h('span', { class: [iconClass, 'size-4'] }),
    })),
  })),
);
</script>

<template>
  <Page auto-content-height>
    <div
      class="bg-card flex h-full min-h-0 flex-col overflow-hidden rounded-[var(--radius)] md:flex-row"
    >
      <div v-if="isMobile" class="border-b p-3">
        <Select
          v-model:value="activeKey"
          class="w-full"
          :aria-label="$t('ai-buddy.config')"
          :options="groups"
          :virtual="false"
        />
      </div>
      <nav
        v-else
        class="config-nav w-52 shrink-0 overflow-y-auto border-r py-2"
        :aria-label="$t('ai-buddy.config')"
      >
        <Menu
          :items="items"
          mode="inline"
          :inline-indent="16"
          :selected-keys="[activeKey]"
          @click="({ key }) => (activeKey = String(key))"
        />
      </nav>
      <section
        v-if="activeMenu"
        :key="activeKey"
        class="min-w-0 flex-1 overflow-y-auto p-4 md:p-6"
      >
        <SearchSettings v-if="activeKey === 'searchEngine'" />
        <div v-else class="max-w-4xl">
          <h2 class="mb-5 text-lg font-semibold">
            {{ $t(`ai-buddy.configMenu.${activeKey}`) }}
          </h2>
          <ConfigPane :is-mobile="isMobile" :menu="activeMenu" />
        </div>
      </section>
    </div>
  </Page>
</template>

<style scoped>
.config-nav :deep(.ant-menu-root) {
  background: transparent;
  border-inline-end: 0 !important;
}

.config-nav :deep(.ant-menu-item) {
  height: 36px;
  margin-block: 2px;
  line-height: 36px;
}
</style>
