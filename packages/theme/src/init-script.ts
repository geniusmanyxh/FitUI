import { FIT_THEME_ATTRIBUTE, FIT_THEME_STORAGE_KEY } from './constants'

/** 首屏防闪烁脚本选项。 */
export interface ThemeInitScriptOptions {
  /** localStorage 存储键，默认 `fit-theme`（多应用实例可各自隔离）。 */
  storageKey?: string
}

/**
 * 生成首屏防闪烁内联脚本（ES5 IIFE 字符串）。
 * 在 `<head>` 中、任何样式渲染前执行：读取持久化选择 → 校验 →
 * system 用 matchMedia 解析 → 立即在 `<html>` 上设置 `data-fit-theme`，
 * 避免暗色用户首屏白闪。任何异常静默吞掉，交由 CSS prefers-color-scheme 兜底。
 */
export function createThemeInitScript(options: ThemeInitScriptOptions = {}): string {
  const key = JSON.stringify(options.storageKey ?? FIT_THEME_STORAGE_KEY)
  const attr = JSON.stringify(FIT_THEME_ATTRIBUTE)
  return (
    '(function(){try{' +
    'var k=' +
    key +
    ';' +
    'var m=null;' +
    'try{m=window.localStorage.getItem(k);}catch(e){}' +
    'if(m!=="light"&&m!=="dark"&&m!=="system"){m="system";}' +
    'var r=m;' +
    'if(m==="system"){' +
    'r=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";' +
    '}' +
    'document.documentElement.setAttribute(' +
    attr +
    ',r);' +
    '}catch(e){}})();'
  )
}
