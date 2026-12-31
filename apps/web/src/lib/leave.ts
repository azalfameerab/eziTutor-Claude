/**
 * Goes to the home page with a full reload after logging out. This removes private
 * data from memory, and dashboards do not get a chance to redirect to the login page.
 */
export const leave = () => window.location.assign('/');
