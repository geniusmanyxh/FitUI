<script setup lang="ts" vapor>
import { reactive, useTemplateRef } from 'vue'
import type { FitCheckboxValue } from '@geniusmanyxh/fit-ui/checkbox'
import type { FitFormRule } from '@geniusmanyxh/fit-ui/form'
import { useMessage } from '@geniusmanyxh/fit-ui/message'
import { DEPARTMENT_OPTIONS, PERMISSION_OPTIONS, ROLE_OPTIONS } from '../data/seed'
import { migrationStore } from '../store'
import type { ProfileDraft } from '../types'
import { cloneDraft, createProfileRules, PROFILE_LIMITS, toProfileDraft } from '../utils/profile'

// 本组件不手写 Fit* 组件导入：由 @geniusmanyxh/fit-ui/vite 的 Vapor 自动导入插件
// 按需注入子路径 import（子路径入口自动关联主题、自身及依赖样式）。
interface FormHandle {
  validate: () => Promise<boolean>
  clearValidate: () => void
}

const store = migrationStore
const message = useMessage()
const formRef = useTemplateRef<FormHandle>('form')
const draft = reactive<ProfileDraft>(cloneDraft(toProfileDraft(store.profile)))
const rules: Record<string, FitFormRule[]> = createProfileRules()

function onDepartmentChange(value: string | number | (string | number)[]): void {
  draft.department = String(Array.isArray(value) ? (value[0] ?? '') : value)
}

function onRoleChange(value: string | number | (string | number)[]): void {
  draft.role = String(Array.isArray(value) ? (value[0] ?? '') : value)
}

function onPermissionsChange(value: FitCheckboxValue[]): void {
  draft.permissions = value.filter((item): item is string => typeof item === 'string')
}

function onNotificationsChange(value: boolean | string | number): void {
  draft.notifications = value === true
}

async function handleSave(): Promise<void> {
  if (store.saving) return
  const form = formRef.value
  if (form) await form.validate()
  const result = await store.saveProfile(draft)
  if (result.ok) {
    Object.assign(draft, toProfileDraft(store.profile))
    message.success({ content: `已保存「${store.profile.name}」的资料与权限` })
    return
  }
  if (result.errors) {
    message.warning({ content: '表单校验未通过，请检查标红字段' })
    return
  }
  if (result.error) {
    message.danger({ content: `保存失败：${result.error}`, duration: 0 })
  }
}

function handleReset(): void {
  if (store.saving) return
  Object.assign(draft, toProfileDraft(store.profile))
  formRef.value?.clearValidate()
  message.info({ content: '已恢复为上次保存的内容' })
}
</script>

<template>
  <FitCard class="mig-card mig-profile-card" shadow="always" data-testid="mig-profile-card">
    <div class="mig-card__head">
      <div>
        <h2 class="mig-section-title">用户资料与权限</h2>
        <p class="mig-section-desc">
          1.x FForm / FInput / FSelect / FCheckboxGroup / FSwitch 迁移为 2.0 Fit* 组件；本卡片由
          Vapor 自动导入插件按需注入子路径。
        </p>
      </div>
      <span class="mig-chip" data-testid="mig-profile-name">{{ store.profile.name }}</span>
    </div>

    <FitAlert
      v-if="store.saveError"
      type="danger"
      title="保存失败"
      show-icon
      data-testid="mig-save-error"
    >
      {{ store.saveError }}
    </FitAlert>

    <FitForm
      ref="form"
      :model="draft"
      :rules="rules"
      label-position="top"
      data-testid="mig-profile-form"
    >
      <div class="mig-form-grid">
        <FitFormItem label="姓名" prop="name">
          <FitInput
            v-model="draft.name"
            label="姓名"
            placeholder="请输入姓名"
            :maxlength="PROFILE_LIMITS.nameMax"
            data-testid="mig-name"
          />
        </FitFormItem>
        <FitFormItem label="邮箱" prop="email">
          <FitInput
            v-model="draft.email"
            label="邮箱"
            placeholder="name@example.com"
            data-testid="mig-email"
          />
        </FitFormItem>
        <FitFormItem label="手机号" prop="phone">
          <FitInput
            v-model="draft.phone"
            label="手机号"
            placeholder="请输入 11 位手机号"
            :maxlength="11"
            data-testid="mig-phone"
          />
        </FitFormItem>
        <FitFormItem label="部门" prop="department">
          <FitSelect
            :model-value="draft.department"
            :options="DEPARTMENT_OPTIONS"
            label="部门"
            placeholder="请选择部门"
            data-testid="mig-department"
            @update:model-value="onDepartmentChange"
          />
        </FitFormItem>
        <FitFormItem label="角色" prop="role">
          <FitSelect
            :model-value="draft.role"
            :options="ROLE_OPTIONS"
            label="角色"
            placeholder="请选择角色"
            data-testid="mig-role"
            @update:model-value="onRoleChange"
          />
        </FitFormItem>
        <FitFormItem label="接收通知" prop="notifications">
          <div class="mig-switch-row">
            <FitSwitch
              :model-value="draft.notifications"
              aria-label="接收通知"
              data-testid="mig-notifications"
              @update:model-value="onNotificationsChange"
            />
            <span class="mig-switch-row__text">
              {{ draft.notifications ? '开启站内与邮件通知' : '已关闭通知' }}
            </span>
          </div>
        </FitFormItem>
      </div>

      <FitFormItem label="权限" prop="permissions">
        <FitCheckboxGroup
          :model-value="draft.permissions"
          aria-label="权限"
          data-testid="mig-permissions"
          @update:model-value="onPermissionsChange"
        >
          <FitCheckbox
            v-for="option in PERMISSION_OPTIONS"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </FitCheckboxGroup>
      </FitFormItem>

      <FitFormItem label="个人简介" prop="bio">
        <FitTextarea
          v-model="draft.bio"
          label="个人简介"
          placeholder="选填，最多 120 字"
          :maxlength="PROFILE_LIMITS.bioMax"
          show-word-limit
          :rows="2"
          data-testid="mig-bio"
        />
      </FitFormItem>
    </FitForm>

    <div class="mig-form-actions">
      <FitButton
        color="primary"
        variant="solid"
        :loading="store.saving"
        data-testid="mig-save"
        @click="handleSave"
      >
        保存资料与权限
      </FitButton>
      <FitButton :disabled="store.saving" data-testid="mig-reset" @click="handleReset">
        恢复上次保存
      </FitButton>
      <span class="mig-form-actions__hint" data-testid="mig-profile-updated">
        最近保存：{{ store.profile.updatedAt }}
      </span>
    </div>
  </FitCard>
</template>

<style scoped>
.mig-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 var(--fit-space-16);
}

.mig-switch-row {
  display: flex;
  align-items: center;
  gap: var(--fit-space-8);
  min-height: var(--fit-control-height-md);
}

.mig-switch-row__text {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.mig-form-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
  margin-top: var(--fit-space-4);
}

.mig-form-actions__hint {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

@media (max-width: 639px) {
  .mig-form-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
