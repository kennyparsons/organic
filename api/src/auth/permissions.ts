// Permission Constants
export const PERMISSIONS = {
  ORG_READ: 'org.read',
  ORG_WRITE: 'org.write',
  ORG_DELETE: 'org.delete',
  PEOPLE_READ: 'people.read',
  PEOPLE_WRITE: 'people.write',
  AUTH_MANAGE: 'auth.manage',
} as const;

// Role Definitions
const ROLE_PERMISSIONS: Record<string, string[]> = {
  owner: [
    PERMISSIONS.ORG_READ,
    PERMISSIONS.ORG_WRITE,
    PERMISSIONS.ORG_DELETE,
    PERMISSIONS.PEOPLE_READ,
    PERMISSIONS.PEOPLE_WRITE,
    PERMISSIONS.AUTH_MANAGE,
  ],
  admin: [
    PERMISSIONS.ORG_READ,
    PERMISSIONS.ORG_WRITE,
    PERMISSIONS.PEOPLE_READ,
    PERMISSIONS.PEOPLE_WRITE,
    PERMISSIONS.AUTH_MANAGE,
  ],
  member: [
    PERMISSIONS.ORG_READ,
    PERMISSIONS.PEOPLE_READ,
  ],
  viewer: [
    PERMISSIONS.ORG_READ,
    PERMISSIONS.PEOPLE_READ,
  ],
};

// Evaluator
export function getPermissionsForRole(role: string): string[] {
  return ROLE_PERMISSIONS[role] || [];
}
