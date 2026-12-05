/**
 * @file roleHome.js
 * @description Workspace entry route of each signed-in role.
 *
 * Single source for every place that sends a user "home": the sign-in redirect,
 * the public navbar's "My space" action and the showcase in sign-in-only mode.
 * Role values mirror the backend JWT `role` claim.
 */

const ROLE_HOME = Object.freeze({
  ADMIN:          () => '/admin/dashboard',
  DIRECTOR:       () => '/director/dashboard',
  CAMPUS_MANAGER: (user) => (user.campusId || user.id ? `/campus/${user.campusId || user.id}` : null),
  STUDENT:        () => '/student',
  TEACHER:        () => '/teacher',
  PARENT:         () => '/parent',
  MENTOR:         () => '/mentor',
  PARTNER:        () => '/partner',
  STAFF:          () => '/staff',
});

/**
 * Entry route for a signed-in user, or null when the role is unknown.
 * @param {{ role?: string, id?: string, campusId?: string } | null} user
 * @returns {string|null}
 */
export function roleHome(user) {
  const resolve = user?.role ? ROLE_HOME[user.role] : null;
  return resolve ? resolve(user) : null;
}
