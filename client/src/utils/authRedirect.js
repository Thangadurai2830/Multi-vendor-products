/**
 * Returns the default redirect path after login/register based on user role.
 * Admin → admin dashboard, Vendor → vendor dashboard, Customer/other → home or saved "from" path.
 * @param {string} role - User role: 'admin' | 'vendor' | 'customer'
 * @param {string} [from] - Optional path the user was trying to access (e.g. from location.state?.from?.pathname)
 * @returns {string} Path to navigate to
 */
export function getDefaultRedirectPath(role, from) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'vendor') return '/vendor/dashboard';
  return from || '/';
}
