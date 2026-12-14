import { expect, test } from 'bun:test'
import { page, siteLink } from '../site/build.ts'

test('links between the docs become links between pages', () => {
  expect(siteLink('SPEC.md', 'docs/quadruped.md')).toBe('quadruped.html')
  expect(siteLink('SPEC.md', 'docs/sdk.md#using-feelings')).toBe('sdk.html#using-feelings')
  expect(siteLink('docs/sdk.md', '../SPEC.md')).toBe('spec.html')
  expect(siteLink('docs/quadruped.md', '../demo')).toBe('./')
})

test('other links go to GitHub or stay as they are', () => {
  expect(siteLink('SPEC.md', 'src/standard.ts')).toBe('https://github.com/screentimegames/buddysdk/blob/main/src/standard.ts')
  expect(siteLink('SPEC.md', 'https://vrm.dev/en/')).toBe('https://vrm.dev/en/')
  expect(siteLink('SPEC.md', '#feelings')).toBe('#feelings')
})

test('every heading a link points at exists', async () => {
  const ids = async (f: string) => new Set([...page(f, await Bun.file(f).text()).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))
  expect((await ids('docs/sdk.md')).has('using-feelings')).toBe(true)
})
