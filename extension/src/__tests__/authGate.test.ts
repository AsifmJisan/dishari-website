import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import module from 'node:module'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// Stub .svg imports for Node ESM test runner
;(module as any).registerHooks?.({
  load(url: string, context: any, nextLoad: any) {
    if (url.endsWith('.svg')) {
      return { format: 'module', shortCircuit: true, source: 'export default "mock-svg-url"' }
    }
    return nextLoad(url, context)
  },
})

describe('Extension Sign-In Gate', () => {
  it('renders only the sign-in screen when unauthenticated (no AI chat or service actions)', async () => {
    const { default: App } = await import('../sidepanel/App')
    const html = renderToStaticMarkup(React.createElement(App))
    assert.ok(html.includes('data-testid="sign-in-gate"'), 'Sign-in gate should be rendered')
    assert.ok(html.includes('Dishari-তে সাইন ইন করুন'), 'Web login button should be rendered')
    assert.equal(html.includes('data-testid="ai-guide-panel"'), false, 'AI chat must not render before sign-in')
    assert.equal(html.includes('data-testid="marksheet-panel"'), false, 'Marksheet panel must not render before sign-in')
  })
})
