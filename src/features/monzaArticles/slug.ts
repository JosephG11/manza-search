const RESERVED = new Set(['new', 'wiki', 'edit', 'images'])

export function slugify(title: string) {
  const slug = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')

  return RESERVED.has(slug) ? `${slug}-article` : slug
}
