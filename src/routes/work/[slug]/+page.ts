import { error } from '@sveltejs/kit';
import { getWork } from '$lib/utils/work';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
  const work = getWork(params.slug);
  if (!work) throw error(404, 'Case study not found');
  return work;
};
