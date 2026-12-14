// Build the website into dist/site: the live demo as the home page, and the spec and docs as pages.
//
//   bun run site
//
// The Markdown files stay the source: each becomes a page here, and a link from one to another is
// turned into a link between pages. A link to anything else in the repo goes to GitHub.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, posix } from 'node:path'

const ROOT = join(import.meta.dir, '..')
const OUT = join(ROOT, 'dist', 'site')
const REPO = 'https://github.com/screentimegames/buddysdk'
const PAGES: Record<string, { out: string; label: string }> = {
  'SPEC.md': { out: 'spec.html', label: 'Spec' },
  'docs/quadruped.md': { out: 'quadruped.html', label: 'Four legs' },
  'docs/sdk.md': { out: 'sdk.html', label: 'SDK' },
}

const nav = `<nav><a href="./">Demo</a>${Object.values(PAGES).map((p) => `<a href="${p.out}">${p.label}</a>`).join('')}<a href="${REPO}">GitHub</a></nav>`
const footer = '<footer>Buddy SDK is from <a href="https://screentime.games">Screentime Games</a>. Open source under Apache-2.0. An independent project, not affiliated with or endorsed by the VRM Consortium.</footer>'

/** Where a relative link in the file `from` goes on the site. */
export function siteLink(from: string, href: string): string {
  if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(href)) return href
  const [path = '', hash] = href.split('#')
  const file = posix.join(posix.dirname(from), path)
  const tail = hash ? `#${hash}` : ''
  if (file === 'demo') return './'
  return PAGES[file] ? PAGES[file].out + tail : `${REPO}/blob/main/${file}${tail}`
}

/** A Markdown file of this repo as a page. */
export function page(file: string, markdown: string): string {
  const title = /^# (.+)$/m.exec(markdown)?.[1] ?? 'Buddy SDK'
  const body = Bun.markdown.html(markdown, { headings: { ids: true } })
    .replace(/href="([^"]*)"/g, (_, href: string) => `href="${siteLink(file, href)}"`)
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Buddy SDK</title>
<link rel="stylesheet" href="site.css">
</head>
<body>
${nav}
<main>
${body}</main>
${footer}
</body>
</html>
`
}

if (import.meta.main) {
  rmSync(OUT, { recursive: true, force: true })
  mkdirSync(OUT, { recursive: true })
  const built = await Bun.build({ entrypoints: [join(ROOT, 'demo', 'index.html')], outdir: OUT, minify: true })
  if (!built.success) throw new Error(built.logs.map(String).join('\n'))
  const home = join(OUT, 'index.html')
  writeFileSync(home, readFileSync(home, 'utf8').replace('<body>', `<body>\n${nav}`)
    .replace(`${REPO}/blob/main/SPEC.md`, 'spec.html').replace('</body>', `${footer}\n</body>`))
  writeFileSync(join(OUT, 'site.css'), readFileSync(join(ROOT, 'site', 'site.css')))
  for (const [file, p] of Object.entries(PAGES)) writeFileSync(join(OUT, p.out), page(file, readFileSync(join(ROOT, file), 'utf8')))
  console.log(`built the site in ${OUT}`)
}
