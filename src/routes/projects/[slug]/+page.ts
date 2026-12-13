import { error } from '@sveltejs/kit';
import { getProject, projectItems } from '$lib/utils/projects';
import type { EntryGenerator, PageLoad } from './$types';

// Old project URLs (from the previous version of the site) are not prerendered and simply 404.
export const entries: EntryGenerator = () => projectItems.filter((p) => p.page).map((p) => ({ slug: p.slug }));

export const load: PageLoad = ({ params }) => {
  const project = getProject(params.slug);
  if (!project) throw error(404, 'Project not found');
  return project;
};
