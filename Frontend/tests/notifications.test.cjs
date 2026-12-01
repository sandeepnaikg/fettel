const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const vm = require('node:vm')
const ts = require('typescript')

const source = fs.readFileSync(path.join(__dirname, '../lib/notifications.ts'), 'utf8')
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
})

function createRuntime({ expoGo = false, nativeApplication = true, environment = 'bare' } = {}) {
  const calls = { import: 0, install: 0 }
  const moduleExports = {}
  vm.runInNewContext(outputText, {
    exports: moduleExports,
    require(name) {
      if (name === 'react-native') return { Platform: { OS: 'android' } }
      if (name === 'expo-constants') return { executionEnvironment: environment }
      if (name === 'expo') {
        return {
          isRunningInExpoGo: () => expoGo,
          requireOptionalNativeModule: () => nativeApplication ? {} : null,
        }
      }
      if (name === 'expo-notifications') {
        calls.import += 1
        if (!nativeApplication) throw new Error("Cannot find native module 'ExpoApplication'")
        return { setNotificationHandler: () => { calls.install += 1 } }
      }
      throw new Error(`Unexpected import: ${name}`)
    },
  })
  return { calls, api: moduleExports }
}

test('recognises Android Expo Go even when Constants reports a bare runtime', async () => {
  const { api, calls } = createRuntime({ expoGo: true })
  assert.equal(await api.requestNotificationPermissionsAsync(), false)
  assert.equal(calls.import, 0)
})

test('skips notifications if ExpoApplication is absent from the native runtime', async () => {
  const { api, calls } = createRuntime({ nativeApplication: false })
  await api.installNotificationHandler()
  assert.equal(calls.import, 0)
})

test('still installs the notification handler in a supported native build', async () => {
  const { api, calls } = createRuntime()
  await api.installNotificationHandler()
  await api.installNotificationHandler()
  assert.deepEqual(calls, { import: 1, install: 1 })
})
