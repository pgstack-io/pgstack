export const externalLinkAttributes = (href) => {
  if (typeof href !== 'string') return {};
  const url = new URL(href, 'https://pgstack.io');
  if (!['http:', 'https:'].includes(url.protocol)) return {};
  if (url.hostname === 'pgstack.io' || url.hostname.endsWith('.pgstack.io')) return {};
  return { target: '_blank', rel: 'noopener noreferrer' };
};

export default function externalLinks() {
  return (tree) => {
    const visit = (node) => {
      if (node.type === 'element' && node.tagName === 'a') {
        const attributes = externalLinkAttributes(node.properties?.href);
        if (attributes.target) {
          const existing = node.properties.rel;
          const rel = Array.isArray(existing) ? existing : typeof existing === 'string' ? existing.split(/\s+/) : [];
          node.properties.target = attributes.target;
          node.properties.rel = [...new Set([...rel, ...attributes.rel.split(' ')])];
        }
      }
      for (const child of node.children ?? []) visit(child);
    };
    visit(tree);
  };
}
