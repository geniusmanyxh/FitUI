<script setup lang="ts" vapor>
import { computed, reactive, useTemplateRef, watch } from 'vue'
import { FitAlert } from '@geniusmanyxh/fit-ui/alert'
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitDatePicker } from '@geniusmanyxh/fit-ui/date-picker'
import { FitDrawer } from '@geniusmanyxh/fit-ui/drawer'
import { FitForm, FitFormItem, type FitFormRule } from '@geniusmanyxh/fit-ui/form'
import { FitInput } from '@geniusmanyxh/fit-ui/input'
import { FitInputNumber } from '@geniusmanyxh/fit-ui/input-number'
import { FitSelect } from '@geniusmanyxh/fit-ui/select'
import { FitTextarea } from '@geniusmanyxh/fit-ui/textarea'
import { FitUpload, type FitUploadFile, type FitUploadRequest } from '@geniusmanyxh/fit-ui/upload'
import CustomerSelect from './customer-select.vue'
import { useViewportWidth } from '../composables/use-viewport'
import { findCustomer } from '../data/seed'
import { adminStore } from '../store'
import { focusFirstErrorField } from '../utils/error-focus'
import type { Order, OrderDraft, OrderUpdate } from '../types'
import { isOrderPriority, isOrderStatus, PRIORITY_OPTIONS, STATUS_OPTIONS } from '../utils/format'

interface FormHandle {
  validate: () => Promise<boolean>
}

const store = adminStore
const formRef = useTemplateRef<FormHandle>('form')
const drawerBodyRef = useTemplateRef<HTMLElement>('drawerBody')
const viewportWidth = useViewportWidth()
const drawerSize = computed(() => Math.min(680, Math.max(320, viewportWidth.value)))
const maxUploadSize = 5 * 1024 * 1024

function emptyDraft(): OrderDraft {
  return {
    customerId: '',
    product: '',
    amount: null,
    status: 'pending',
    priority: 'normal',
    createdAt: null,
    contact: '',
    phone: '',
    address: '',
    note: '',
    attachments: [],
  }
}

const draft = reactive<OrderDraft>(emptyDraft())

function toDraft(order: Order): OrderDraft {
  return {
    customerId: order.customerId,
    product: order.product,
    amount: order.amount,
    status: order.status,
    priority: order.priority,
    createdAt: order.createdAt,
    contact: order.contact,
    phone: order.phone,
    address: order.address,
    note: order.note,
    attachments: order.attachments.map((file) => ({ ...file })),
  }
}

watch(
  () => store.editingOrder,
  (order) => {
    if (!order) return
    Object.assign(draft, toDraft(order))
  },
  { immediate: true },
)

const drawerTitle = computed(() => {
  const order = store.editingOrder
  return order ? `编辑订单 ${order.id}` : '编辑订单'
})

const rules: Record<string, FitFormRule[]> = {
  customerId: [{ required: true, message: '请选择客户', trigger: 'change' }],
  product: [
    { required: true, message: '请输入商品名称', trigger: 'change' },
    { min: 2, max: 40, message: '商品名称长度需为 2-40 个字符', trigger: 'change' },
  ],
  amount: [
    { required: true, message: '请输入订单金额', trigger: 'change' },
    {
      trigger: 'change',
      validator: (_rule, value, callback) => {
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          callback('请输入有效的订单金额')
          return
        }
        if (value <= 0) {
          callback('订单金额必须大于 0')
          return
        }
        callback()
      },
    },
  ],
  status: [{ required: true, message: '请选择订单状态', trigger: 'change' }],
  priority: [{ required: true, message: '请选择优先级', trigger: 'change' }],
  createdAt: [{ required: true, message: '请选择下单日期', trigger: 'change' }],
  contact: [{ required: true, message: '请输入联系人', trigger: 'change' }],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'change' },
    { pattern: /^1\d{10}$/, message: '请输入 11 位手机号', trigger: 'change' },
  ],
  address: [
    { required: true, message: '请输入收货地址', trigger: 'change' },
    { min: 5, max: 120, message: '收货地址长度需为 5-120 个字符', trigger: 'change' },
  ],
  note: [{ max: 200, message: '备注不能超过 200 个字符', trigger: 'change' }],
  attachments: [
    {
      trigger: 'change',
      validator: (_rule, value, callback) => {
        const files = Array.isArray(value) ? (value as FitUploadFile[]) : []
        if (files.some((file) => file.status === 'uploading')) {
          callback('请等待附件上传完成')
          return
        }
        if (files.some((file) => file.status === 'error')) {
          callback('存在上传失败的附件，请重试或移除')
          return
        }
        callback()
      },
    },
  ],
}

const uploadRequest: FitUploadRequest = (file, signal, onProgress) =>
  store.uploadAttachment(file, signal, onProgress)

function onStatusChange(value: string | number | (string | number)[]): void {
  const next = String(value)
  if (isOrderStatus(next)) draft.status = next
}

function onPriorityChange(value: string | number | (string | number)[]): void {
  const next = String(value)
  if (isOrderPriority(next)) draft.priority = next
}

function handleBeforeClose(): boolean {
  return !store.saving
}

function onDrawerClose(): void {
  store.closeDrawer()
}

function cancel(): void {
  if (store.saving) return
  store.closeDrawer()
}

async function handleSave(): Promise<void> {
  // 保存期间防重复提交：进行中直接忽略后续触发
  if (store.saving) return
  const form = formRef.value
  const editing = store.editingOrder
  if (!form || !editing) return
  const ok = await form.validate()
  if (!ok) {
    // 校验失败后焦点回到首个错误字段
    focusFirstErrorField(drawerBodyRef.value)
    return
  }
  const amount = draft.amount
  const createdAt = draft.createdAt
  if (amount === null || !createdAt) return
  const customer = findCustomer(draft.customerId)
  const update: OrderUpdate = {
    customerId: draft.customerId,
    customerName: customer?.name ?? editing.customerName,
    product: draft.product.trim(),
    amount,
    status: draft.status,
    priority: draft.priority,
    createdAt,
    contact: draft.contact.trim(),
    phone: draft.phone.trim(),
    address: draft.address.trim(),
    note: draft.note.trim(),
    attachments: draft.attachments.map((file) => ({ ...file })),
  }
  await store.saveOrder(editing.id, update)
}
</script>

<template>
  <FitDrawer
    v-model:open="store.drawerOpen"
    :title="drawerTitle"
    :size="drawerSize"
    destroy-on-close
    :before-close="handleBeforeClose"
    @close="onDrawerClose"
  >
    <div ref="drawerBody" class="order-drawer" data-testid="admin-drawer">
      <FitAlert
        v-if="store.saveError"
        type="danger"
        title="保存失败"
        show-icon
        data-testid="admin-save-error"
      >
        <div class="order-drawer__error-body">
          <span>{{ store.saveError }}</span>
          <FitButton
            size="sm"
            color="primary"
            variant="solid"
            :disabled="store.saving"
            data-testid="admin-save-retry"
            @click="handleSave"
          >
            重试
          </FitButton>
        </div>
      </FitAlert>
      <FitForm
        ref="form"
        :model="draft"
        :rules="rules"
        label-position="top"
        data-testid="admin-order-form"
      >
        <FitFormItem label="客户" prop="customerId">
          <CustomerSelect
            v-model="draft.customerId"
            label="客户"
            placeholder="搜索并选择客户"
            test-id="admin-form-customer"
          />
        </FitFormItem>
        <FitFormItem label="商品名称" prop="product">
          <FitInput
            v-model="draft.product"
            label="商品名称"
            placeholder="请输入商品名称"
            data-testid="admin-form-product"
          />
        </FitFormItem>
        <div class="order-drawer__row">
          <FitFormItem label="订单金额" prop="amount">
            <FitInputNumber
              v-model="draft.amount"
              label="订单金额"
              placeholder="请输入金额"
              :min="0"
              :max="999999"
              :precision="2"
              :step="100"
              data-testid="admin-form-amount"
            />
          </FitFormItem>
          <FitFormItem label="订单状态" prop="status">
            <FitSelect
              :model-value="draft.status"
              :options="STATUS_OPTIONS"
              label="订单状态"
              data-testid="admin-form-status"
              @update:model-value="onStatusChange"
            />
          </FitFormItem>
        </div>
        <div class="order-drawer__row">
          <FitFormItem label="优先级" prop="priority">
            <FitSelect
              :model-value="draft.priority"
              :options="PRIORITY_OPTIONS"
              label="优先级"
              data-testid="admin-form-priority"
              @update:model-value="onPriorityChange"
            />
          </FitFormItem>
          <FitFormItem label="下单日期" prop="createdAt">
            <FitDatePicker
              v-model="draft.createdAt"
              label="下单日期"
              clearable
              placeholder="请选择下单日期"
              data-testid="admin-form-created-at"
            />
          </FitFormItem>
        </div>
        <div class="order-drawer__row">
          <FitFormItem label="联系人" prop="contact">
            <FitInput
              v-model="draft.contact"
              label="联系人"
              placeholder="请输入联系人"
              data-testid="admin-form-contact"
            />
          </FitFormItem>
          <FitFormItem label="联系电话" prop="phone">
            <FitInput
              v-model="draft.phone"
              label="联系电话"
              placeholder="请输入 11 位手机号"
              data-testid="admin-form-phone"
            />
          </FitFormItem>
        </div>
        <FitFormItem label="收货地址" prop="address">
          <FitTextarea
            v-model="draft.address"
            label="收货地址"
            placeholder="请输入收货地址"
            :rows="2"
            data-testid="admin-form-address"
          />
        </FitFormItem>
        <FitFormItem label="备注" prop="note">
          <FitTextarea
            v-model="draft.note"
            label="备注"
            placeholder="选填，最多 200 字"
            :maxlength="200"
            show-word-limit
            :rows="2"
            data-testid="admin-form-note"
          />
        </FitFormItem>
        <FitFormItem label="附件" prop="attachments">
          <FitUpload
            v-model="draft.attachments"
            :upload="uploadRequest"
            multiple
            drag
            accept="image/*,.pdf,.txt"
            :max-count="5"
            :max-size="maxUploadSize"
            tip="支持图片、PDF、TXT，单个不超过 5MB，最多 5 个"
            label="附件上传"
            data-testid="admin-form-upload"
          />
        </FitFormItem>
      </FitForm>
    </div>
    <template #footer>
      <div class="order-drawer__footer">
        <FitButton :disabled="store.saving" data-testid="admin-drawer-cancel" @click="cancel">
          取消
        </FitButton>
        <FitButton
          color="primary"
          variant="solid"
          class="order-drawer__save"
          :disabled="store.saving"
          :loading="store.saving"
          data-testid="admin-drawer-save"
          @click="handleSave"
        >
          保存
        </FitButton>
      </div>
    </template>
  </FitDrawer>
</template>

<style scoped>
.order-drawer {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
}

/* 顶置标签模式下表单项与内容均占满分配宽度（商品/地址/备注/附件等独占整行，
   成对字段占满各自网格列），修复内容收缩为控件自然宽的问题。 */
.order-drawer :deep(.fit-form--top .fit-form-item) {
  align-items: stretch;
}

.order-drawer :deep(.fit-form-item__content) {
  align-items: stretch;
}

/* 金额输入默认 150px 固定宽，在抽屉网格内需占满分配列以保持双列对齐 */
.order-drawer :deep(.fit-input-number) {
  width: 100%;
}

.order-drawer__row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--fit-space-12);
}

.order-drawer__error-body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-12);
}

.order-drawer__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--fit-space-8);
  width: 100%;
}

/* 主要操作位置稳定：保存按钮宽度不随 loading 态（含旋转图标）变化 */
.order-drawer__save {
  min-width: 88px;
}

@media (max-width: 559px) {
  .order-drawer__row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
