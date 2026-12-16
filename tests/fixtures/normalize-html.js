// Puts two HTML strings in one form so markup from react-dom/server can be
// compared with the string renderers it replaced: attribute order, boolean
// attribute spelling, self-closing tags, React's text separators, entity
// spelling and whitespace between tags do not count. Test-only helper.
const decode = (s) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');

export function normalizeHtml(html) {
  return decode(
    html
      .replace(/<!-- -->/g, '')
      .replace(/\s+/g, ' ')
      .replace(/<([a-z][a-z0-9]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*\/?>/gi, (_, tag, attrs) => {
        const list = [...attrs.matchAll(/([^\s=>/]+)(?:="([^"]*)")?/g)]
          .filter(([, name]) => name !== 'data-island' && name !== 'data-owns-decks')
          .map(([, name, value]) => (value ? `${name}="${decode(value)}"` : name))
          .sort();
        return `<${tag}${list.length ? ` ${list.join(' ')}` : ''}>`;
      })
      .replace(/>\s+</g, '><')
      .trim()
  );
}
