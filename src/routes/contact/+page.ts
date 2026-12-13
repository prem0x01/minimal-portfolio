import { redirect } from '@sveltejs/kit';

// The contact form was removed; email is linked on the home page and in the footer.
export const load = () => {
  throw redirect(301, '/');
};
