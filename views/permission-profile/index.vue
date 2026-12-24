<script setup lang="ts">
import type { AIPermissionProfileResult } from '../../api';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { computed, ref } from 'vue';

import { useAccess } from '@vben/access';
import { Page, VbenButton } from '@vben/common-ui';
import { MaterialSymbolsAdd } from '@vben/icons';
import { $t } from '@vben/locales';
import { useUserStore } from '@vben/stores';

import { Button, message, Popconfirm, Tag } from 'antdv-next';

import { useVbenVxeGrid } from '#/adapter/vxe-table';

import {
  deleteAIPermissionProfileApi,
  getAIPermissionProfileListApi,
} from '../../api';
import { columns, querySchema } from './data';
import ProfileModal from './profile-modal.vue';

const editor = ref<InstanceType<typeof ProfileModal>>();
const { hasAccessByCodes } = useAccess();
const userStore = useUserStore();
const superuser = computed(() => Boolean(userStore.userInfo?.is_superuser));

function canManage(row: AIPermissionProfileResult) {
  return (
    superuser.value ||
    (!row.builtin && String(row.user_id) === String(userStore.userInfo?.id))
  );
}

const gridOptions: VxeTableGridOptions<AIPermissionProfileResult> = {
  height: 'auto',
  rowConfig: { keyField: 'id' },
  toolbarConfig: {
    custom: true,
    refresh: true,
    refreshOptions: { code: 'query' },
    zoom: true,
  },
  columns,
  proxyConfig: {
    ajax: {
      query: ({ page }, formValues) =>
        getAIPermissionProfileListApi({
          ...formValues,
          builtin: formValues.builtin
            ? formValues.builtin === 'true'
            : undefined,
          page: page.currentPage,
          size: page.pageSize,
        }),
    },
  },
};

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions,
  formOptions: {
    collapsed: true,
    showCollapseButton: true,
    submitButtonOptions: { content: $t('common.form.query') },
    schema: querySchema,
  },
});

async function removeProfile(row: AIPermissionProfileResult) {
  await deleteAIPermissionProfileApi(row.id);
  message.success($t('ui.actionMessage.deleteSuccess', [row.name]));
  await gridApi.query();
}
</script>

<template>
  <Page auto-content-height>
    <Grid>
      <template #toolbar-actions>
        <VbenButton
          v-if="hasAccessByCodes(['ai:permission-profile:add'])"
          @click="editor?.open()"
        >
          <MaterialSymbolsAdd class="size-5" />
          {{
            $t(
              superuser
                ? 'ai-buddy.permission.addSystem'
                : 'ai-buddy.permission.addPersonal',
            )
          }}
        </VbenButton>
      </template>
      <template #status="{ row }">
        <Tag :color="row.status ? 'success' : 'default'">
          {{
            $t(
              row.status
                ? 'ai-buddy.permission.enabled'
                : 'ai-buddy.permission.disabled',
            )
          }}
        </Tag>
      </template>
      <template #operation="{ row }">
        <Button size="small" type="link" @click="editor?.open(row, true)">
          {{ $t('ai-buddy.permission.view') }}
        </Button>
        <template v-if="canManage(row)">
          <Button
            v-if="hasAccessByCodes(['ai:permission-profile:edit'])"
            size="small"
            type="link"
            @click="editor?.open(row)"
          >
            {{ $t('ai-buddy.permission.edit') }}
          </Button>
          <Popconfirm
            v-if="hasAccessByCodes(['ai:permission-profile:del'])"
            :title="$t('ai-buddy.permission.confirmDelete', [row.name])"
            @confirm="removeProfile(row)"
          >
            <Button danger size="small" type="link">
              {{ $t('ai-buddy.permission.delete') }}
            </Button>
          </Popconfirm>
        </template>
      </template>
    </Grid>
    <ProfileModal ref="editor" :system="superuser" @saved="gridApi.query()" />
  </Page>
</template>
