import { createMiddleware } from 'hono/factory';
import { verifySessionToken } from '../auth/crypto';
import { getPermissionsForRole, PERMISSIONS } from '../auth/permissions';
import { orgMembers, users } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';

type AuthEnv = {
  Bindings: {
    JWT_SECRET: string;
    DB: D1Database;
  };
  Variables: {
    db: ReturnType<typeof drizzle>;
    user?: any;
    orgId?: string;
    permissions?: string[];
  }
};

export const authMiddleware = createMiddleware<AuthEnv>(async (c, next) => {
  // 1. Skip auth for public routes (login, health)
  const path = c.req.path;
  if (path.startsWith('/api/auth') || path.startsWith('/api/health')) {
    await next();
    return;
  }

  // 2. Extract Token
  const authHeader = c.req.header('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized: Missing Token' }, 401);
  }
  const token = authHeader.split(' ')[1];

  // 3. Verify Token
  const secret = c.env.JWT_SECRET;
  if (!secret) {
    console.error('JWT_SECRET is not set');
    return c.json({ error: 'Internal Server Error' }, 500);
  }

  const payload = await verifySessionToken(token, secret);
  if (!payload) {
    return c.json({ error: 'Unauthorized: Invalid Token' }, 401);
  }

  // 4. Set Context
  c.set('user', payload);
  
  // 5. Handle Org Context & Permissions
  const orgIdHeader = c.req.header('X-Org-ID');
  let permissions: string[] = [];

  if (orgIdHeader) {
    c.set('orgId', orgIdHeader);
  }

  const db = c.var.db;
  if (db) {
    try {
      // Check for Global Admin
      const userRecord = await db.select().from(users).where(eq(users.id, payload.sub)).get();
      
      if (userRecord?.is_global_admin) {
        // Grant ALL permissions
        permissions = Object.values(PERMISSIONS);
      } else if (orgIdHeader) {
        // Query Role & Custom Permissions
        const memberRecord = await db.select()
          .from(orgMembers)
          .where(and(
            eq(orgMembers.user_id, payload.sub),
            eq(orgMembers.org_id, orgIdHeader)
          ))
          .get();

        if (memberRecord) {
          const rolePermissions = getPermissionsForRole(memberRecord.role);
          const customPermissions = memberRecord.custom_permissions || [];
          // Combine unique permissions
          permissions = Array.from(new Set([...rolePermissions, ...customPermissions]));
        }
      }
    } catch (e) {
      console.error('Failed to fetch permissions:', e);
    }
  }

  c.set('permissions', permissions);

  await next();
});