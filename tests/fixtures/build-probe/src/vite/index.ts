// 由 @fit-internal/generators 生成，禁止手改。

import { whitelist } from '../generated/whitelist'
import { createVaporAutoImport } from './plugin'

const packageName = '@fit-fixtures/build-probe'

export default function fitVaporPlugin() {
  const components = Object.fromEntries(
    Object.entries(whitelist).map(([name, dir]) => [name, `${packageName}/${dir}`]),
  )
  return createVaporAutoImport({ components })
}

export { createVaporAutoImport }
