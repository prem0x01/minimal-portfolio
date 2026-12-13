import { marked } from 'marked';
import projects from '$lib/data/projects.json';

const sources = import.meta.glob('/src/content/projects/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export type Project = (typeof projects)[number];

export const projectItems: Project[] = projects;

export function getProject(slug: string): { item: Project; html: string } | null {
  const item = projects.find((p) => p.slug === slug && p.page);
  const source = sources[`/src/content/projects/${slug}.md`];
  if (!item || source === undefined) return null;
  return { item, html: marked.parse(source, { async: false }) as string };
}
