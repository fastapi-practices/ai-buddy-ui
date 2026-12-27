<script setup lang="ts">
import type {
  AIKnowledgeBaseResult,
  AIKnowledgeDocumentResult,
} from '../../api';
import type { DocumentPublication } from '../../api/knowledge-index';

import { onMounted, ref } from 'vue';

import { $t } from '@vben/locales';

import { Input, message, Modal, Select, Spin } from 'antdv-next';

import {
  getDocumentPublication,
  updateDocumentPublication,
} from '../../api/knowledge-index';

const props = defineProps<{
  base: AIKnowledgeBaseResult;
  doc: AIKnowledgeDocumentResult;
}>();
const emit = defineEmits<{ close: [] }>();
const form = ref<DocumentPublication>();
const saving = ref(false);
const options = ['reference', 'published', 'draft', 'withdrawn']
  .filter((item) => item !== 'published' || Number(props.base.user_id) === 0)
  .map((value) => ({ value, label: $t(`ai-buddy.publication.${value}`) }));

onMounted(async () => {
  try {
    form.value = await getDocumentPublication(props.base.id, props.doc.id);
  } catch {
    emit('close');
  }
});

async function save() {
  if (!form.value || saving.value) return;
  const { effective_from, effective_until, scope, status } = form.value;
  if (effective_from && effective_until && effective_from > effective_until) {
    message.warning($t('ai-buddy.publication.invalid'));
    return;
  }
  saving.value = true;
  try {
    await updateDocumentPublication(props.base.id, props.doc.id, {
      effective_from: effective_from || null,
      effective_until: effective_until || null,
      scope: scope?.trim() || null,
      status,
    });
    message.success($t('ui.actionMessage.operationSuccess'));
    emit('close');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Modal
    :open="true"
    :title="$t('ai-buddy.publication.title')"
    :confirm-loading="saving"
    @cancel="emit('close')"
    @ok="save"
  >
    <div v-if="form" class="mt-4 flex flex-col gap-4">
      <div class="break-all font-medium">{{ doc.title }}</div>
      <label class="grid gap-1">
        {{ $t('ai-buddy.publication.status') }}
        <Select v-model:value="form.status" :options="options" />
      </label>
      <label class="grid gap-1">
        {{ $t('ai-buddy.publication.scope') }}
        <Input
          v-model:value="form.scope"
          :maxlength="256"
          :placeholder="$t('ai-buddy.publication.scopeHint')"
        />
      </label>
      <div class="grid grid-cols-2 gap-3">
        <label class="grid gap-1">
          {{ $t('ai-buddy.publication.from') }}
          <Input v-model:value="form.effective_from" type="date" />
        </label>
        <label class="grid gap-1">
          {{ $t('ai-buddy.publication.until') }}
          <Input v-model:value="form.effective_until" type="date" />
        </label>
      </div>
      <p class="text-muted-foreground text-sm">
        {{ $t('ai-buddy.publication.note') }}
      </p>
    </div>
    <Spin v-else />
  </Modal>
</template>
