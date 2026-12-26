// 纯工具函数与共享类型入口。本包禁止依赖 vue。
export {
  FIT_DEMO_SOURCE,
  FIT_DEMO_PROTOCOL_VERSION,
  isFitDemoMessage,
  type FitDemoReadyEvent,
  type FitDemoResizeEvent,
  type FitDemoErrorEvent,
  type FitDemoUpdatePropsEvent,
  type FitDemoUpdateThemeEvent,
  type FitDemoResetEvent,
  type FitDemoEvent,
  type FitDemoCommand,
  type FitDemoMessage,
} from './demo-protocol'
