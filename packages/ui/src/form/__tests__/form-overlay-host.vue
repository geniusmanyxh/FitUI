<script setup lang="ts" vapor>
import { ref, watch } from 'vue'
import { FitButton } from '../../button'
import { FitDialog } from '../../dialog'
import { FitDrawer } from '../../drawer'
import FitForm from '../form.vue'
import FitFormItem from '../form-item.vue'

interface OverlayModel {
  [key: string]: unknown
  name: string
  email: string
  note: string
}

interface FormExpose {
  validate: () => Promise<boolean>
  resetFields: (props?: string | string[]) => void
  clearValidate: (props?: string | string[]) => void
}

const { model } = defineProps<{ model: OverlayModel }>()

const dialogOpen = ref(false)
const drawerOpen = ref(false)
const dialogForm = ref<FormExpose | null>(null)
const drawerForm = ref<FormExpose | null>(null)
const dialogResult = ref('')
const drawerResult = ref('')

const rules = {
  name: [{ required: true, message: '请输入姓名' }],
  email: [
    { required: true, message: '请输入邮箱' },
    { type: 'email' as const, message: '邮箱格式不正确' },
  ],
  note: [{ required: true, message: '请输入备注' }],
}

watch(dialogOpen, (open) => {
  if (open) {
    dialogResult.value = ''
  } else {
    dialogForm.value?.resetFields()
  }
})
watch(drawerOpen, (open) => {
  if (open) {
    drawerResult.value = ''
  } else {
    drawerForm.value?.resetFields()
  }
})

async function submitDialog() {
  const ok = await dialogForm.value?.validate()
  dialogResult.value = String(ok)
  if (ok) dialogOpen.value = false
}
async function submitDrawer() {
  const ok = await drawerForm.value?.validate()
  drawerResult.value = String(ok)
  if (ok) drawerOpen.value = false
}
</script>

<template>
  <div class="overlay-host">
    <button class="open-dialog" type="button" @click="dialogOpen = true">open dialog</button>
    <button class="open-drawer" type="button" @click="drawerOpen = true">open drawer</button>
    <span class="dialog-result">{{ dialogResult }}</span>
    <span class="drawer-result">{{ drawerResult }}</span>
    <FitDialog v-model:open="dialogOpen" title="编辑信息">
      <FitForm ref="dialogForm" :model="model" :rules="rules" label-width="80px">
        <FitFormItem label="姓名" prop="name">
          <input v-model="model.name" class="dialog-name-input" />
        </FitFormItem>
        <FitFormItem label="邮箱" prop="email">
          <input v-model="model.email" class="dialog-email-input" />
        </FitFormItem>
        <FitFormItem label="备注" prop="note">
          <input v-model="model.note" class="dialog-note-input" />
        </FitFormItem>
      </FitForm>
      <template #footer>
        <FitButton class="dialog-cancel" @click="dialogOpen = false">取消</FitButton>
        <FitButton class="dialog-submit" color="primary" variant="solid" @click="submitDialog">
          保存
        </FitButton>
      </template>
    </FitDialog>
    <FitDrawer v-model:open="drawerOpen" title="编辑信息" show-footer>
      <FitForm ref="drawerForm" :model="model" :rules="rules" label-width="80px">
        <FitFormItem label="姓名" prop="name">
          <input v-model="model.name" class="drawer-name-input" />
        </FitFormItem>
        <FitFormItem label="邮箱" prop="email">
          <input v-model="model.email" class="drawer-email-input" />
        </FitFormItem>
        <FitFormItem label="备注" prop="note">
          <input v-model="model.note" class="drawer-note-input" />
        </FitFormItem>
      </FitForm>
      <template #footer>
        <FitButton class="drawer-cancel" @click="drawerOpen = false">取消</FitButton>
        <FitButton class="drawer-submit" color="primary" variant="solid" @click="submitDrawer">
          保存
        </FitButton>
      </template>
    </FitDrawer>
  </div>
</template>
