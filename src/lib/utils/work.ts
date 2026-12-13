import { marked } from 'marked';
import work from '$lib/data/work.json';

const sources = import.meta.glob('/src/content/work/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export type WorkItem = (typeof work)[number];

export const workItems: WorkItem[] = work;

export function getWork(slug: string): { item: WorkItem; html: string } | null {
  const item = work.find((w) => w.slug === slug);
  const source = sources[`/src/content/work/${slug}.md`];
  if (!item || source === undefined) return null;
  return { item, html: marked.parse(source, { async: false }) as string };
}
