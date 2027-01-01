// 校验失败后的错误字段聚焦：在表单容器内找到首个带 .is-error 的 FitFormItem，
// 并聚焦其内部可交互控件（Input / Textarea / Select / InputNumber / DatePicker）。

const ERROR_CONTROL_SELECTOR = [
  '.fit-form-item.is-error .fit-input__inner',
  '.fit-form-item.is-error textarea',
  '.fit-form-item.is-error .fit-select__input',
  '.fit-form-item.is-error .fit-input-number__inner',
  '.fit-form-item.is-error .fit-date-picker__trigger',
].join(', ')

/** 返回表单容器内首个错误字段的聚焦目标；无错误项时返回 null，不改变当前焦点。 */
export function focusFirstErrorField(root: ParentNode | null): HTMLElement | null {
  if (!root) return null
  const target = root.querySelector<HTMLElement>(ERROR_CONTROL_SELECTOR)
  if (!target) return null
  target.focus()
  return target
}
