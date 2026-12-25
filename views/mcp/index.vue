<script setup lang="ts">
import type { AIMcpResult } from '../../api';
import type { AIMcpFormValues } from './mcp-params';

import type { VbenFormProps } from '#/adapter/form';
import type {
  OnActionClickParams,
  VxeTableGridOptions,
} from '#/adapter/vxe-table';

import { computed, onBeforeUnmount, ref } from 'vue';

import { Page, useVbenModal, VbenButton } from '@vben/common-ui';
import { MaterialSymbolsAdd } from '@vben/icons';
import { $t } from '@vben/locales';
import { useUserStore } from '@vben/stores';

import { message } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';

import {
  createAIMcpApi,
  deleteAIMcpApi,
  discoverAIMcpOAuthApi,
  getAIMcpListApi,
  importAIMcpApi,
  updateAIMcpApi,
} from '../../api';
import {
  createMcpSchema,
  importMcpSchema,
  queryMcpSchema,
  useMcpColumns,
} from './data';
import { parseStandardMcpJson } from './mcp-import';
import {
  canConfigureMcpOAuth,
  shouldDiscoverMcpOAuth,
} from './mcp-oauth-params';
import { createAIMcpPayload, toAIMcpFormValues } from './mcp-params';
import OAuthConfigModal from './oauth-config-modal.vue';
import ToolModal from './tool-modal.vue';

const userStore = useUserStore();
const isSuperuser = computed(() =>
  Boolean(
    (userStore.userInfo as null | { is_superuser?: boolean })?.is_superuser,
  ),
);

const formOptions: VbenFormProps = {
  collapsed: true,
  showCollapseButton: true,
  submitButtonOptions: {
    content: $t('common.form.query'),
  },
  schema: queryMcpSchema,
};

const gridOptions: VxeTableGridOptions<AIMcpResult> = {
  rowConfig: {
    keyField: 'id',
  },
  checkboxConfig: {
    highlight: true,
  },
  height: 'auto',
  exportConfig: {},
  printConfig: {},
  toolbarConfig: {
    custom: true,
    refresh: true,
    refreshOptions: {
      code: 'query',
    },
    zoom: true,
  },
  columns: useMcpColumns(onActionClick, () => isSuperuser.value),
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getAIMcpListApi({
          page: page.currentPage,
          size: page.pageSize,
          ...formValues,
        });
      },
    },
  },
};

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions,
  gridOptions,
});

function onRefresh() {
  gridApi.query();
}

let selection = 0;
onBeforeUnmount(() => {
  selection++;
});

async function detectOAuth(row: AIMcpResult) {
  const version = ++selection;
  try {
    const discovery = await discoverAIMcpOAuthApi(row.id);
    if (version === selection && discovery) {
      oauthModalApi.setData({ row, discovery }).open();
    }
  } catch {
    if (version === selection)
      oauthModalApi.setData({ row, discovery: null }).open();
  }
}

function onActionClick({ code, row }: OnActionClickParams<AIMcpResult>) {
  selection++;
  switch (code) {
    case 'delete': {
      deleteAIMcpApi(row.id).then(() => {
        message.success({
          content: $t('ui.actionMessage.deleteSuccess', [row.name]),
          key: 'action_process_msg',
        });
        onRefresh();
      });
      break;
    }
    case 'edit': {
      modalApi.setData(row).open();
      break;
    }
    case 'inspect': {
      toolModalApi.setData({ row, editable: isSuperuser.value }).open();
      break;
    }
    case 'oauth': {
      if (canConfigureMcpOAuth(row, isSuperuser.value)) {
        oauthModalApi.setData({ row }).open();
      }
      break;
    }
  }
}

const [ToolsModal, toolModalApi] = useVbenModal({
  connectedComponent: ToolModal,
  destroyOnClose: true,
});

const [OAuthModal, oauthModalApi] = useVbenModal({
  connectedComponent: OAuthConfigModal,
  destroyOnClose: true,
});

const [Form, formApi] = useVbenForm({
  layout: 'vertical',
  showDefaultActions: false,
  schema: createMcpSchema(),
});

const formData = ref<AIMcpResult>();

const modalTitle = computed(() => {
  return formData.value?.id
    ? $t('ui.actionTitle.edit', ['MCP'])
    : $t('ui.actionTitle.create', ['MCP']);
});

const [Modal, modalApi] = useVbenModal({
  destroyOnClose: true,
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }

    modalApi.lock();

    try {
      const values = await formApi.getValues<AIMcpFormValues>();
      const data = createAIMcpPayload(values);
      const previous = formData.value;
      let saved: AIMcpResult;
      if (previous) {
        await updateAIMcpApi(previous.id, data);
        saved = { ...previous, ...data };
      } else {
        saved = await createAIMcpApi(data);
      }
      message.success($t('ui.actionMessage.operationSuccess'));
      await modalApi.close();
      onRefresh();
      if (
        saved &&
        shouldDiscoverMcpOAuth(
          { ...saved, headers: data.headers, url: data.url },
          isSuperuser.value,
          previous,
        )
      ) {
        void detectOAuth(saved);
      }
    } finally {
      modalApi.unlock();
    }
  },
  onOpenChange(isOpen) {
    if (isOpen) {
      selection++;
      const data = modalApi.getData<AIMcpResult>();
      formApi.resetForm();
      formApi.setState({
        schema: createMcpSchema(!data?.user_id),
      });
      if (data) {
        formData.value = data;
        formApi.setValues(toAIMcpFormValues(data));
      } else {
        formData.value = undefined;
        formApi.setValues(toAIMcpFormValues());
      }
    }
  },
});

const [ImportForm, importFormApi] = useVbenForm({
  layout: 'vertical',
  showDefaultActions: false,
  schema: importMcpSchema,
});

const [ImportModal, importModalApi] = useVbenModal({
  destroyOnClose: true,
  async onConfirm() {
    const { valid } = await importFormApi.validate();
    if (!valid) {
      return;
    }

    const { jsonText } = await importFormApi.getValues<{
      jsonText: string;
    }>();

    importModalApi.lock();
    try {
      parseStandardMcpJson(jsonText);
      const result = await importAIMcpApi({ config: jsonText });
      if (result.created > 0) {
        message.success($t('ai-buddy.mcpManage.imported', [result.created]));
      }
      if (result.skipped.length > 0) {
        message.warning(
          $t('ai-buddy.mcpManage.skipped', [result.skipped.join(', ')]),
        );
      }
      if (result.created === 0 && result.skipped.length === 0) {
        message.warning($t('ai-buddy.mcpManage.empty'));
      }
      await importModalApi.close();
      onRefresh();
    } finally {
      importModalApi.unlock();
    }
  },
  onOpenChange(isOpen) {
    if (isOpen) {
      selection++;
      importFormApi.resetForm();
    }
  },
});
</script>

<template>
  <Page auto-content-height>
    <Grid>
      <template #toolbar-actions>
        <VbenButton @click="() => modalApi.setData(null).open()">
          <MaterialSymbolsAdd class="size-5" />
          新增 MCP
        </VbenButton>
        <VbenButton
          class="ml-2"
          variant="outline"
          @click="() => importModalApi.setData(null).open()"
        >
          <MaterialSymbolsAdd class="size-5" />
          标准导入
        </VbenButton>
      </template>
    </Grid>
    <Modal content-class="px-4 py-4 md:px-5 md:py-5" :title="modalTitle">
      <Form />
    </Modal>
    <ImportModal content-class="px-4 py-4 md:px-5 md:py-5" title="导入 MCP">
      <ImportForm />
    </ImportModal>
    <OAuthModal />
    <ToolsModal @saved="onRefresh" />
  </Page>
</template>
