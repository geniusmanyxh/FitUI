// E03 专项场景：Form 100 字段校验（50 个必填错误）与局部更新（单字段受控更新）。
// 计时口径：校验为点击校验按钮 → 100 字段校验完成 + nextTick；局部更新为模型赋值 + nextTick。
import { createVaporApp, nextTick } from 'vue'
import FormView from '../components/form-view.vue'
import { assertCondition, assertCount, assertEqual, assertIncludes } from './assertions'
import {
  FORM_FIELD_COUNT,
  formModel,
  formResult,
  resetFormModel,
  waitForFormValidation,
} from './form-state'

export async function runFormValidate(): Promise<number> {
  resetFormModel('mixed')
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(FormView)
  app.mount(host)
  await nextTick()
  const submit = host.querySelector<HTMLButtonElement>('[data-bench-submit]')
  if (!submit) throw new Error('未找到表单校验按钮')
  const done = waitForFormValidation()
  const start = performance.now()
  submit.click()
  await done
  await nextTick()
  const elapsed = performance.now() - start
  assertEqual(formResult.value, 'invalid', 'Form 100 字段校验结果')
  assertCount(host.querySelectorAll('.fit-form-item__error').length, 50, 'Form 100 字段错误数')
  assertCount(host.querySelectorAll('input').length, FORM_FIELD_COUNT, 'Form 100 字段输入框数')
  assertIncludes(
    host.querySelector('.fit-form-item__error')?.textContent,
    '必填',
    'Form 100 字段错误文案',
  )
  app.unmount()
  host.remove()
  return elapsed
}

export async function runFormUpdate(): Promise<number> {
  resetFormModel('valid')
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(FormView)
  app.mount(host)
  await nextTick()
  const inputs = [...host.querySelectorAll<HTMLInputElement>('input')]
  assertCount(inputs.length, FORM_FIELD_COUNT, 'Form 100 字段输入框数')
  const start = performance.now()
  formModel.field50 = '局部更新值'
  await nextTick()
  const elapsed = performance.now() - start
  const updated = host.querySelector<HTMLInputElement>('#bench-form-field-50')
  assertCondition(updated !== null, 'Form 局部更新目标输入框')
  assertEqual(updated?.value, '局部更新值', 'Form 局部更新值')
  assertEqual(inputs[0]?.value, '值-1', 'Form 局部更新未影响其他字段')
  app.unmount()
  host.remove()
  return elapsed
}
