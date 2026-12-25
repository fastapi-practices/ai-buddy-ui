<script setup lang="ts">
import type {
  AIMcpOAuthConfigResult,
  AIMcpOAuthDiscovery,
  AIMcpResult,
} from '../../api';
import type { AIMcpOAuthFormValues } from './mcp-oauth-params';

import { computed, ref } from 'vue';

import { useVbenModal, VbenButton } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';
import { useUserStore } from '@vben/stores';

import { useClipboard } from '@vueuse/core';
import { Input, message, Popconfirm } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';

import {
  discoverAIMcpOAuthApi,
  getAIMcpOAuthConfigApi,
  registerAIMcpOAuthApi,
  updateAIMcpOAuthConfigApi,
} from '../../api';
import {
  canConfigureMcpOAuth,
  createAIMcpOAuthPayload,
  getMcpOAuthConfigIssue,
  toAIMcpOAuthFormValues,
} from './mcp-oauth-params';
import { createMcpOAuthSchema } from './oauth-data';

const userStore = useUserStore();
const isSuperuser = computed(() =>
  Boolean(
    (userStore.userInfo as null | { is_superuser?: boolean })?.is_superuser,
  ),
);
const row = ref<AIMcpResult>();
const config = ref<AIMcpOAuthConfigResult>();
const loading = ref(false);
const loadFailed = ref(false);
const saving = ref(false);
const discovery = ref<AIMcpOAuthDiscovery>();
const manual = ref(false);
let requestVersion = 0;

const { copy } = useClipboard({ legacy: true });
const label = (key: string) => $t(`ai-buddy.mcpManage.oauth.${key}`);

const [Form, formApi] = useVbenForm({
  layout: 'vertical',
  schema: createMcpOAuthSchema(),
  showDefaultActions: false,
});

function showForm() {
  manual.value = true;
  modalApi.setState({ showConfirmButton: true });
}

async function register() {
  if (
    !row.value ||
    saving.value ||
    config.value?.configured ||
    !config.value?.redirect_uri ||
    !discovery.value?.registration_url
  )
    return;
  const version = requestVersion;
  saving.value = true;
  modalApi.lock();
  try {
    await registerAIMcpOAuthApi(row.value.id, discovery.value);
    if (version !== requestVersion) return;
    message.success($t('ui.actionMessage.operationSuccess'));
    await loadConfig();
  } catch {
    if (version === requestVersion) showForm();
  } finally {
    saving.value = false;
    modalApi.unlock();
  }
}

async function loadConfig(detected?: AIMcpOAuthDiscovery | null) {
  const currentRow = row.value;
  if (!currentRow || loading.value) {
    return;
  }
  const version = ++requestVersion;
  loading.value = true;
  loadFailed.value = false;
  manual.value = false;
  config.value = undefined;
  discovery.value = undefined;
  modalApi.setState({
    showConfirmButton: false,
    confirmDisabled: true,
    loading: true,
  });
  try {
    const result = await getAIMcpOAuthConfigApi(currentRow.id);
    if (version !== requestVersion) {
      return;
    }
    formApi.setState({
      schema: createMcpOAuthSchema(result.has_client_secret),
    });
    const values = toAIMcpOAuthFormValues(result);
    if (!result.configured) {
      if (detected === undefined && !currentRow.url?.includes('?')) {
        detected = await discoverAIMcpOAuthApi(currentRow.id).catch(() => null);
        if (version !== requestVersion) return;
      }
      if (detected) {
        discovery.value = detected;
        values.authorization_url = detected.authorization_url;
        values.token_url = detected.token_url;
        values.token_endpoint_auth_method = detected.auth_method;
      }
    }
    await formApi.setValues(values);
    if (version !== requestVersion) return;
    config.value = result;
    if (!result.configured && !discovery.value?.registration_url) showForm();
  } catch {
    if (version === requestVersion) {
      loadFailed.value = true;
    }
  } finally {
    if (version === requestVersion) {
      loading.value = false;
      modalApi.setState({
        confirmDisabled: !config.value,
        loading: false,
      });
    }
  }
}

async function copyRedirectUri() {
  if (!config.value?.redirect_uri) {
    return;
  }
  try {
    await copy(config.value.redirect_uri);
    message.success(label('copied'));
  } catch {
    message.error(label('copyFailed'));
  }
}

const [Modal, modalApi] = useVbenModal({
  confirmDisabled: true,
  confirmText: $t('common.save'),
  async onConfirm() {
    const currentRow = row.value;
    const currentConfig = config.value;
    if (
      !currentRow ||
      !currentConfig ||
      !manual.value ||
      loading.value ||
      saving.value
    ) {
      return;
    }
    const version = requestVersion;
    const rowId = currentRow.id;
    if (!canConfigureMcpOAuth(currentRow, isSuperuser.value)) {
      message.warning(label('unavailable'));
      return;
    }

    saving.value = true;
    modalApi.lock();
    try {
      const { valid } = await formApi.validate();
      if (!valid) {
        return;
      }
      const values = await formApi.getValues<AIMcpOAuthFormValues>();
      const issue = getMcpOAuthConfigIssue(
        values,
        currentConfig.has_client_secret,
      );
      if (issue) {
        message.warning(label(`validation.${issue}`));
        return;
      }
      if (version !== requestVersion || row.value?.id !== rowId) {
        return;
      }
      await updateAIMcpOAuthConfigApi(
        currentRow.id,
        createAIMcpOAuthPayload(values),
      );
      if (version !== requestVersion || row.value?.id !== rowId) {
        return;
      }
      await formApi.setValues({ client_secret: '' });
      if (version !== requestVersion) return;
      message.success($t('ui.actionMessage.operationSuccess'));
      await loadConfig();
    } catch {
      // 请求错误由统一拦截器提示，保存失败时保留草稿
    } finally {
      saving.value = false;
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen) {
    const version = ++requestVersion;
    discovery.value = undefined;
    manual.value = false;
    config.value = undefined;
    loadFailed.value = false;
    loading.value = false;
    modalApi.setState({
      showConfirmButton: false,
      confirmDisabled: true,
      loading: false,
    });
    await formApi.resetForm();
    if (version !== requestVersion) return;
    if (!isOpen) {
      row.value = undefined;
      return;
    }
    const input = modalApi.getData<{
      discovery?: AIMcpOAuthDiscovery | null;
      row: AIMcpResult;
    }>();
    row.value = input.row;
    if (!row.value || !canConfigureMcpOAuth(row.value, isSuperuser.value)) {
      message.warning(label('unavailable'));
      modalApi.close();
      return;
    }
    await loadConfig(input.discovery);
  },
});
</script>

<template>
  <Modal content-class="px-4 py-4 md:px-5 md:py-5" :title="label('title')">
    <div v-if="loadFailed" class="flex items-center gap-3 py-4">
      <span>{{ label('loadFailed') }}</span>
      <VbenButton variant="outline" :loading="loading" @click="loadConfig()">
        {{ label('retry') }}
      </VbenButton>
    </div>
    <div v-if="config && !manual" class="flex flex-col items-start gap-3">
      <strong>{{ row?.name }}</strong>
      <template v-if="config.configured">
        <span>{{ config.enabled ? label('active') : label('inactive') }}</span>
        <span class="text-muted-foreground break-all">{{
          config.authorization_url
        }}</span>
        <VbenButton variant="outline" @click="showForm">
          {{ label('edit') }}
        </VbenButton>
      </template>
      <template v-else-if="discovery?.registration_url">
        <div class="break-all">
          {{ label('detected') }} · {{ discovery.issuer }}
        </div>
        <span v-if="!config.redirect_uri" class="text-destructive">{{
          label('redirectMissing')
        }}</span>
        <Popconfirm
          :title="$t('ai-buddy.mcpManage.registerConfirm')"
          :description="discovery.registration_url"
          @confirm="register"
        >
          <VbenButton :loading="saving" :disabled="!config.redirect_uri">
            {{ $t('ai-buddy.mcpManage.register') }}
          </VbenButton>
        </Popconfirm>
        <VbenButton variant="link" :disabled="saving" @click="showForm">
          {{ label('existing') }}
        </VbenButton>
      </template>
    </div>
    <div
      v-if="
        config && manual && !config.configured && !discovery?.registration_url
      "
      class="mb-4 text-muted-foreground"
    >
      {{ label('manual') }}
    </div>
    <Form v-show="config && manual">
      <template #redirect_uri="slotProps">
        <Input
          :id="slotProps.id"
          readonly
          :placeholder="label('redirectMissing')"
          :value="config?.redirect_uri"
        >
          <template #suffix>
            <button
              type="button"
              class="flex text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              :aria-label="label('copyRedirectUri')"
              :title="label('copyRedirectUri')"
              :disabled="!config?.redirect_uri"
              @click="copyRedirectUri"
            >
              <IconifyIcon class="size-4" icon="lucide:copy" />
            </button>
          </template>
        </Input>
      </template>
    </Form>
  </Modal>
</template>
