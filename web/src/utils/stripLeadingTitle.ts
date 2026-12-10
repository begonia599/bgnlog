// Many articles open with `# <title>` in their Markdown, which repeats the
// page header right above it. Drop that first-line H1 when it matches the
// article title, so the header is shown once (and the TOC doesn't list it).
export function stripLeadingTitle(markdown: string, title: string): string {
  if (!markdown) return markdown
  const m = markdown.match(/^\s*#[ \t]+(.+?)[ \t#]*(?:\r?\n|$)/)
  if (!m || normalize(m[1]) !== normalize(title)) return markdown
  return markdown.slice(m[0].length).replace(/^\s*\n/, '')
}

function normalize(s: string): string {
  return s.replace(/\s+/g, '').toLowerCase()
}
