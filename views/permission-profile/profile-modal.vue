<script setup lang="ts">
import type {
  AIPermissionProfileParams,
  AIPermissionProfileResult,
  AIPermissionRuleParams,
} from '../../api';

import { ref } from 'vue';

import { useVbenModal, VbenHelpTooltip } from '@vben/common-ui';
import { IconifyIcon, MaterialSymbolsAdd } from '@vben/icons';
import { $t } from '@vben/locales';

import {
  Button,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Select,
  Switch,
  TextArea,
  Tooltip,
} from 'antdv-next';

import {
  createAIPermissionProfileApi,
  getAIPermissionProfileDetailApi,
  updateAIPermissionProfileApi,
} from '../../api';
import { actionOptions, statusOptions } from './data';

const props = defineProps<{ system: boolean }>();
const emit = defineEmits<{ saved: [] }>();
const profileId = ref<AIPermissionProfileResult['id']>();
const readOnly = ref(false);
const form = ref<AIPermissionProfileParams>({ name: '', sort: 0, status: 1 });
const rules = ref<(AIPermissionRuleParams & { key: number })[]>([]);
let ruleKey = 0;
let initialRules: AIPermissionRuleParams[] = [];

function addRule() {
  rules.value.push({
    key: ruleKey++,
    tool_name: '',
    action: 'ask',
    enabled: true,
    priority: 0,
  });
}

function ruleValues(): AIPermissionRuleParams[] {
  return rules.value.map(({ tool_name, action, enabled, priority }) => ({
    tool_name: tool_name.trim(),
    action,
    enabled,
    priority: priority ?? 0,
  }));
}

async function open(row?: AIPermissionProfileResult, view = false) {
  const detail = row
    ? await getAIPermissionProfileDetailApi(row.id)
    : undefined;
  profileId.value = detail?.id;
  readOnly.value = view;
  form.value = {
    code: detail?.code ?? '',
    name: detail?.name ?? '',
    description: detail?.description ?? '',
    status: detail?.status ?? 1,
    sort: detail?.sort ?? 0,
  };
  rules.value = (detail?.rules ?? []).map((rule) => ({
    ...rule,
    key: ruleKey++,
  }));
  initialRules = ruleValues();
  const createTitle = props.system
    ? 'ai-buddy.permission.addSystem'
    : 'ai-buddy.permission.addPersonal';
  const detailTitle = view
    ? 'ai-buddy.permission.details'
    : 'ai-buddy.permission.editTitle';
  modalApi.setState({
    title: $t(detail ? detailTitle : createTitle),
    showConfirmButton: !view,
    cancelText: view ? $t('common.close') : $t('common.cancel'),
  });
  modalApi.open();
}

defineExpose({ open });

const [Modal, modalApi] = useVbenModal({
  class: 'w-[min(820px,95vw)]',
  destroyOnClose: true,
  confirmText: $t('common.save'),
  async onConfirm() {
    if (readOnly.value) return;
    const name = form.value.name.trim();
    const code = form.value.code?.trim();
    if (!name) {
      message.warning($t('ai-buddy.permission.nameRequired'));
      return;
    }
    if (
      (code || profileId.value) &&
      !/^[a-z][a-z0-9_-]{1,63}$/.test(code ?? '')
    ) {
      message.warning($t('ai-buddy.permission.invalidCode'));
      return;
    }
    const items = ruleValues();
    const names = new Set<string>();
    for (const [index, rule] of items.entries()) {
      if (!/^[\w.:*+-]{1,128}$/.test(rule.tool_name)) {
        message.warning($t('ai-buddy.permission.invalidTool', [index + 1]));
        return;
      }
      if (names.has(rule.tool_name)) {
        message.warning(
          $t('ai-buddy.permission.duplicateTool', [rule.tool_name]),
        );
        return;
      }
      names.add(rule.tool_name);
    }

    const data: AIPermissionProfileParams = {
      code: code || null,
      name,
      description: form.value.description?.trim() || null,
      status: form.value.status,
      sort: form.value.sort ?? 0,
    };
    if (
      !profileId.value ||
      JSON.stringify(items) !== JSON.stringify(initialRules)
    ) {
      data.rules = items;
    }

    modalApi.lock();
    try {
      await (profileId.value
        ? updateAIPermissionProfileApi(profileId.value, data)
        : createAIPermissionProfileApi(data, props.system));
      message.success($t('ui.actionMessage.operationSuccess'));
      await modalApi.close();
      emit('saved');
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal>
    <Form layout="vertical" :disabled="readOnly" :model="form">
      <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        <FormItem required :label="$t('ai-buddy.permission.name')">
          <Input
            v-model:value="form.name"
            :maxlength="128"
            :placeholder="$t('ui.placeholder.input')"
          />
        </FormItem>
        <FormItem
          :required="!!profileId"
          :label="$t('ai-buddy.permission.code')"
        >
          <Input
            v-model:value="form.code"
            :maxlength="64"
            :placeholder="
              profileId
                ? $t('ui.placeholder.input')
                : $t('ai-buddy.permission.autoCode')
            "
          />
        </FormItem>
        <FormItem :label="$t('ai-buddy.permission.status')">
          <Select
            v-model:value="form.status"
            :options="statusOptions"
            :placeholder="$t('ui.placeholder.select')"
          />
        </FormItem>
        <FormItem :label="$t('ai-buddy.permission.sort')">
          <InputNumber
            v-model:value="form.sort"
            class="w-full"
            :placeholder="$t('ui.placeholder.input')"
            :precision="0"
          />
        </FormItem>
      </div>
      <FormItem :label="$t('ai-buddy.permission.description')">
        <TextArea
          v-model:value="form.description"
          :maxlength="512"
          :placeholder="$t('ui.placeholder.input')"
          :rows="2"
        />
      </FormItem>
      <div class="mb-2 flex items-center justify-between">
        <div class="flex items-center font-medium">
          {{ $t('ai-buddy.permission.rules') }}
          <VbenHelpTooltip trigger-class="size-3.5 ml-1">
            {{ $t('ai-buddy.permission.rulesHelp') }}
          </VbenHelpTooltip>
        </div>
        <Tooltip v-if="!readOnly" :title="$t('ai-buddy.permission.addRule')">
          <Button
            type="text"
            :aria-label="$t('ai-buddy.permission.addRule')"
            @click="addRule"
          >
            <template #icon><MaterialSymbolsAdd class="size-5" /></template>
          </Button>
        </Tooltip>
      </div>
      <div v-if="rules.length" class="@container rounded-md border">
        <table class="w-full table-fixed text-left text-sm @max-xl:block">
          <thead class="bg-muted @max-xl:hidden">
            <tr>
              <th class="px-3 py-2">{{ $t('ai-buddy.permission.tool') }}</th>
              <th class="w-36 p-2">{{ $t('ai-buddy.permission.action') }}</th>
              <th class="w-28 p-2">{{ $t('ai-buddy.permission.priority') }}</th>
              <th class="w-20 p-2">{{ $t('ai-buddy.permission.enabled') }}</th>
              <th v-if="!readOnly" class="w-12"></th>
            </tr>
          </thead>
          <tbody class="@max-xl:block">
            <tr
              v-for="(rule, index) in rules"
              :key="rule.key"
              class="border-t @max-xl:grid @max-xl:grid-cols-2 @max-xl:gap-3 @max-xl:p-3 @max-xl:first:border-t-0"
            >
              <td class="px-3 py-2 @max-xl:col-span-2 @max-xl:p-0">
                <Input
                  v-model:value="rule.tool_name"
                  :maxlength="128"
                  :placeholder="$t('ai-buddy.permission.tool')"
                  :aria-label="$t('ai-buddy.permission.tool')"
                />
              </td>
              <td class="p-2 @max-xl:p-0">
                <span class="text-muted-foreground mb-1 block @xl:hidden">{{
                  $t('ai-buddy.permission.action')
                }}</span>
                <Select
                  v-model:value="rule.action"
                  class="w-full"
                  :options="actionOptions"
                  :placeholder="$t('ui.placeholder.select')"
                  :aria-label="$t('ai-buddy.permission.action')"
                />
              </td>
              <td class="p-2 @max-xl:p-0">
                <span class="text-muted-foreground mb-1 block @xl:hidden">{{
                  $t('ai-buddy.permission.priority')
                }}</span>
                <InputNumber
                  v-model:value="rule.priority"
                  class="w-full"
                  :placeholder="$t('ui.placeholder.input')"
                  :precision="0"
                  :aria-label="$t('ai-buddy.permission.priority')"
                />
              </td>
              <td
                class="p-2 @max-xl:flex @max-xl:items-center @max-xl:gap-2 @max-xl:p-0"
              >
                <span class="text-muted-foreground @xl:hidden">{{
                  $t('ai-buddy.permission.enabled')
                }}</span>
                <Switch
                  v-model:checked="rule.enabled"
                  :aria-label="$t('ai-buddy.permission.enabled')"
                />
              </td>
              <td v-if="!readOnly" class="@max-xl:text-right">
                <Button
                  danger
                  type="text"
                  :aria-label="$t('ai-buddy.permission.removeRule')"
                  @click="rules.splice(index, 1)"
                >
                  <IconifyIcon icon="lucide:trash-2" />
                </Button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div
        v-else
        class="text-muted-foreground rounded-md border border-dashed p-5 text-center"
      >
        {{ $t('ai-buddy.permission.noRules') }}
      </div>
    </Form>
  </Modal>
</template>
