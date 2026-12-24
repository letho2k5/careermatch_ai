/** Destinations verified against the ST-05 Figma prototype. */
export type RoleDestination = 'signup' | 'employer-login' | 'admin-login';

export function roleDestination(index: number): RoleDestination | null {
  switch (index) {
    case 0: return 'signup';
    case 1: return 'employer-login';
    case 2: return 'admin-login';
    default: return null;
  }
}
