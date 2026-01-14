import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { drizzle } from 'drizzle-orm/d1'
import { users, organizations, orgMembers, people, relationships, partnerProfiles, authProviders } from './db/schema'
import { eq, sql, and } from 'drizzle-orm'
import { authMiddleware } from './middleware/auth'
import { verifyPassword, signSessionToken, encrypt, decrypt, hashPassword } from './auth/crypto'
import { PERMISSIONS } from './auth/permissions'
import * as oidc from './auth/oidc'

type Bindings = {
  DB: D1Database
  JWT_SECRET: string
  FRONTEND_URL: string
}

type Variables = {
  db: ReturnType<typeof drizzle>
  user?: any
  orgId?: string
  permissions?: string[]
}

const app = new Hono<{ Bindings: Bindings, Variables: Variables }>()

// 1. CORS
app.use('/*', cors())

// 2. DB Injection (Must be before Auth to provide DB context)
app.use('/*', async (c, next) => {
  const db = drizzle(c.env.DB)
  c.set('db', db)
  await next()
})

// 3. Authentication (Applies to all /api routes)
app.use('/api/*', authMiddleware)

// --- Public Routes ---

app.get('/', (c) => {
  return c.text('Organic API is running. use /api/health to check connection.')
})

app.get('/api/health', async (c) => {
  try {
    const result = await c.var.db.select().from(organizations).limit(1)
    return c.json({ status: 'ok', db_connected: true, orgs_count: result.length })
  } catch (e) {
    return c.json({ status: 'error', message: (e as Error).message }, 500)
  }
})

// --- Auth Routes ---

app.post('/api/auth/login', async (c) => {
  const db = c.var.db;
  const { email, password } = await c.req.json();

  const user = await db.select().from(users).where(eq(users.email, email)).get();

  if (!user || !user.password_hash) {
    return c.json({ error: 'Invalid credentials' }, 401);
  }

  const isValid = await verifyPassword(password, user.password_hash);
  if (!isValid) {
    return c.json({ error: 'Invalid credentials' }, 401);
  }

  // Update last login
  await db.update(users)
    .set({ last_login_at: new Date() })
    .where(eq(users.id, user.id));

  // Issue Token
  if (!c.env.JWT_SECRET) return c.json({ error: 'Server Error' }, 500);
  
  const token = await signSessionToken({
    sub: user.id,
    email: user.email,
    provider: user.provider
  }, c.env.JWT_SECRET);

  return c.json({ 
    token, 
    user: { 
      id: user.id, 
      email: user.email, 
      name: user.name,
      is_global_admin: !!user.is_global_admin 
    } 
  });
});

app.get('/api/auth/okta/login', async (c) => {
  const db = c.var.db;
  const orgId = c.req.query('org_id');
  if (!orgId) return c.json({ error: 'org_id required' }, 400);

  const provider = await db.select().from(authProviders)
    .where(and(eq(authProviders.org_id, orgId), eq(authProviders.type, 'okta'), eq(authProviders.is_active, true)))
    .get();

  if (!provider) return c.json({ error: 'Okta not configured for this org' }, 404);

  const discovery = await oidc.getDiscoveryDoc(provider.issuer_url);
  const state = crypto.randomUUID(); // In a real app, store this in KV/Cache to verify callback
  
  const url = oidc.getAuthUrl({
    issuerUrl: provider.issuer_url,
    clientId: provider.client_id,
    clientSecret: '', // Not needed for redirect
    redirectUri: `${c.env.FRONTEND_URL || 'http://localhost:5173'}/login/callback`
  }, discovery, state);

  return c.json({ url, state });
});

app.post('/api/auth/okta/callback', async (c) => {
  const db = c.var.db;
  const { code, org_id } = await c.req.json(); // org_id is optional if we search all active providers

  // 1. Find the provider
  // For now, we'll find the first active okta provider. 
  // Ideally, state would contain the orgId or providerId.
  const provider = await db.select().from(authProviders)
    .where(and(eq(authProviders.type, 'okta'), eq(authProviders.is_active, true)))
    .get();

  if (!provider) return c.json({ error: 'Auth provider not found' }, 404);

  // 2. Handshake
  const secret = c.env.JWT_SECRET;
  const clientSecret = provider.client_secret_enc ? await decrypt(provider.client_secret_enc, secret) : '';
  const discovery = await oidc.getDiscoveryDoc(provider.issuer_url);
  
  const config: oidc.OIDCConfig = {
    issuerUrl: provider.issuer_url,
    clientId: provider.client_id,
    clientSecret,
    redirectUri: `${c.env.FRONTEND_URL || 'http://localhost:5173'}/login/callback`
  };

  try {
    const tokens = await oidc.exchangeCodeForToken(config, discovery, code);
    const payload = await oidc.verifyIdToken(tokens.id_token, config, discovery);

    // 3. JIT Provisioning
    let user = await db.select().from(users).where(eq(users.email, payload.email)).get();

    if (!user) {
      const id = crypto.randomUUID();
      await db.insert(users).values({
        id,
        email: payload.email,
        name: payload.name || payload.email.split('@')[0],
        provider: 'okta',
        provider_id: payload.sub,
        last_login_at: new Date(),
      });
      user = await db.select().from(users).where(eq(users.id, id)).get();
    } else {
      await db.update(users).set({ last_login_at: new Date() }).where(eq(users.id, user.id));
    }

    // 4. Issue Organic Session Token
    const token = await signSessionToken({
      sub: user!.id,
      email: user!.email,
      provider: 'okta'
    }, secret);

    return c.json({ 
      token, 
      user: { 
        id: user!.id, 
        email: user!.email, 
        name: user!.name,
        is_global_admin: !!user!.is_global_admin 
      } 
    });

  } catch (err) {
    console.error('OKTA CALLBACK ERROR:', err);
    return c.json({ error: (err as Error).message }, 500);
  }
});

// --- Settings: Auth Providers ---

app.get('/api/settings/auth-providers', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.AUTH_MANAGE)) return c.json({ error: 'Forbidden' }, 403);

  const db = c.var.db;
  const orgId = c.var.orgId;
  if (!orgId) return c.json({ error: 'Missing X-Org-ID' }, 400);

  const results = await db.select().from(authProviders).where(eq(authProviders.org_id, orgId));
  // Mask the secret
  return c.json(results.map(p => ({ ...p, client_secret_enc: p.client_secret_enc ? '********' : null })));
});

app.post('/api/settings/auth-providers', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.AUTH_MANAGE)) return c.json({ error: 'Forbidden' }, 403);

  const db = c.var.db;
  const orgId = c.var.orgId;
  const body = await c.req.json();
  if (!orgId) return c.json({ error: 'Missing X-Org-ID' }, 400);

  const secret = c.env.JWT_SECRET;
  const encryptedSecret = body.client_secret ? await encrypt(body.client_secret, secret) : null;

  const id = crypto.randomUUID();
  await db.insert(authProviders).values({
    id,
    org_id: orgId,
    type: body.type || 'okta',
    name: body.name,
    issuer_url: body.issuer_url,
    client_id: body.client_id,
    client_secret_enc: encryptedSecret,
    is_active: true
  });

  return c.json({ id, success: true });
});

// --- User Management Routes ---

app.get('/api/settings/permissions', (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.AUTH_MANAGE)) return c.json({ error: 'Forbidden' }, 403);
  return c.json(Object.values(PERMISSIONS));
});

// Get Users (Global or Org-scoped)
app.get('/api/settings/users', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.AUTH_MANAGE)) return c.json({ error: 'Forbidden' }, 403);

  const db = c.var.db;
  const orgId = c.var.orgId;
  const user = c.var.user;

  // Check if Global Admin
  const currentUser = await db.select().from(users).where(eq(users.id, user.sub)).get();
  const isGlobalAdmin = currentUser?.is_global_admin;

  if (isGlobalAdmin) {
    // Return ALL users
    const allUsers = await db.select().from(users);
    return c.json(allUsers);
  } else {
    // Return Org users
    if (!orgId) return c.json({ error: 'Missing X-Org-ID' }, 400);
    const results = await db.select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: orgMembers.role,
      last_login_at: users.last_login_at
    })
    .from(users)
    .innerJoin(orgMembers, eq(users.id, orgMembers.user_id))
    .where(eq(orgMembers.org_id, orgId));
    return c.json(results);
  }
});

// Get Single User with Assignments
app.get('/api/settings/users/:id', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.AUTH_MANAGE)) return c.json({ error: 'Forbidden' }, 403);

  const db = c.var.db;
  const userId = c.req.param('id');

  const userRecord = await db.select().from(users).where(eq(users.id, userId)).get();
  if (!userRecord) return c.json({ error: 'User not found' }, 404);

  const assignments = await db.select({
    orgId: organizations.id,
    orgName: organizations.name,
    role: orgMembers.role,
    custom_permissions: orgMembers.custom_permissions
  })
  .from(orgMembers)
  .innerJoin(organizations, eq(orgMembers.org_id, organizations.id))
  .where(eq(orgMembers.user_id, userId));

  return c.json({ ...userRecord, assignments });
});

// Create User (Global)
app.post('/api/settings/users', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.AUTH_MANAGE)) return c.json({ error: 'Forbidden' }, 403);

  const db = c.var.db;
  const body = await c.req.json(); // email, name, password, is_global_admin
  
  try {
    let user = await db.select().from(users).where(eq(users.email, body.email)).get();
    if (user) return c.json({ error: 'User already exists' }, 400);

    const userId = crypto.randomUUID();
    const password_hash = body.password ? await hashPassword(body.password) : null;
    
    await db.insert(users).values({
      id: userId,
      email: body.email,
      name: body.name,
      provider: body.password ? 'local' : 'okta',
      provider_id: body.password ? 'local' : 'okta',
      password_hash,
      is_global_admin: body.is_global_admin || false,
    });

    return c.json({ id: userId, success: true });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Update User (Global)
app.put('/api/settings/users/:id', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.AUTH_MANAGE)) return c.json({ error: 'Forbidden' }, 403);

  const db = c.var.db;
  const userId = c.req.param('id');
  const body = await c.req.json(); // name, is_global_admin

  await db.update(users)
    .set({ 
      name: body.name,
      is_global_admin: body.is_global_admin
    })
    .where(eq(users.id, userId));

  return c.json({ success: true });
});

// Delete User (Global)
app.delete('/api/settings/users/:id', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.AUTH_MANAGE)) return c.json({ error: 'Forbidden' }, 403);

  const db = c.var.db;
  const userId = c.req.param('id');
  const user = c.var.user;

  if (userId === user.sub) {
    return c.json({ error: 'Cannot remove yourself' }, 400);
  }

  // Delete from users table (cascades to org_members)
  await db.delete(users).where(eq(users.id, userId));

  return c.json({ success: true });
});

// Add Assignment
app.post('/api/settings/users/:id/assignments', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.AUTH_MANAGE)) return c.json({ error: 'Forbidden' }, 403);

  const db = c.var.db;
  const userId = c.req.param('id');
  const { orgId, role } = await c.req.json();

  await db.insert(orgMembers).values({
    user_id: userId,
    org_id: orgId,
    role: role,
    custom_permissions: []
  });

  return c.json({ success: true });
});

// Remove Assignment
app.delete('/api/settings/users/:id/assignments/:orgId', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.AUTH_MANAGE)) return c.json({ error: 'Forbidden' }, 403);

  const db = c.var.db;
  const userId = c.req.param('id');
  const orgId = c.req.param('orgId');

  await db.delete(orgMembers)
    .where(and(eq(orgMembers.user_id, userId), eq(orgMembers.org_id, orgId)));

  return c.json({ success: true });
});

// --- Organization Routes ---

app.get('/api/organizations', async (c) => {
  const db = c.var.db
  const result = await db.select().from(organizations)
  return c.json(result)
})

app.post('/api/organizations', async (c) => {
  const db = c.var.db
  const body = await c.req.json()
  
  try {
    const newOrgId = crypto.randomUUID()
    
    await db.insert(organizations).values({
      id: newOrgId,
      name: body.name,
      domain_allowlist: body.domain_allowlist || []
    })

    const userId = c.var.user?.sub;
    if (userId) {
      await db.insert(orgMembers).values({
        user_id: userId,
        org_id: newOrgId,
        role: 'owner'
      })
    }

    return c.json({ id: newOrgId, name: body.name })
  } catch (e) {
    console.error('CREATE ORG ERROR:', e);
    return c.json({ error: (e as Error).message }, 500)
  }
})

app.delete('/api/organizations/:id', async (c) => {
  const db = c.var.db
  const id = c.req.param('id')
  try {
    await db.delete(organizations).where(eq(organizations.id, id))
    return c.json({ message: 'Deleted successfully' })
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500)
  }
})

app.put('/api/organizations/:id', async (c) => {
  const db = c.var.db
  const id = c.req.param('id')
  const body = await c.req.json()
  try {
    await db.update(organizations)
      .set({
        name: body.name,
        domain_allowlist: body.domain_allowlist
      })
      .where(eq(organizations.id, id))
    return c.json({ id, ...body })
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500)
  }
})

// --- People Routes ---

app.get('/api/people', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.PEOPLE_READ)) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const db = c.var.db
  const orgId = c.var.orgId
  if (!orgId) return c.json({ error: 'Missing X-Org-ID' }, 400)

  const result = await db.select().from(people).where(eq(people.org_id, orgId))
  return c.json(result)
})

app.get('/api/relationships', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.PEOPLE_READ)) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const db = c.var.db
  const orgId = c.var.orgId
  if (!orgId) return c.json({ error: 'Missing X-Org-ID' }, 400)

  const result = await db.select().from(relationships).where(eq(relationships.org_id, orgId))
  return c.json(result)
})

app.post('/api/relationships', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.PEOPLE_WRITE)) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const db = c.var.db
  const orgId = c.var.orgId
  const body = await c.req.json()
  if (!orgId) return c.json({ error: 'Missing X-Org-ID' }, 400)

  try {
    const id = crypto.randomUUID()
    await db.insert(relationships).values({
      id,
      org_id: orgId,
      from_person_id: body.fromPersonId,
      to_person_id: body.toPersonId,
      type: body.type || 'manager'
    })
    return c.json({ id, ...body })
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500)
  }
})

app.get('/api/people/:id', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.PEOPLE_READ)) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const db = c.var.db
  const orgId = c.var.orgId
  const id = c.req.param('id')
  if (!orgId) return c.json({ error: 'Missing X-Org-ID' }, 400)

  const person = await db.select().from(people)
    .where(sql`${people.id} = ${id} AND ${people.org_id} = ${orgId}`)
    .get()

  if (!person) return c.json({ error: 'Person not found' }, 404)

  const reportsTo = await db.select({
    id: relationships.id,
    type: relationships.type,
    other_person: {
      id: people.id,
      name: people.name,
      title: people.title,
      email: people.email
    }
  })
  .from(relationships)
  .leftJoin(people, eq(relationships.to_person_id, people.id))
  .where(and(eq(relationships.from_person_id, id), eq(relationships.org_id, orgId)))
  
  const directReports = await db.select({
    id: relationships.id,
    type: relationships.type,
    other_person: {
      id: people.id,
      name: people.name,
      title: people.title,
      email: people.email
    }
  })
  .from(relationships)
  .leftJoin(people, eq(relationships.from_person_id, people.id))
  .where(and(eq(relationships.to_person_id, id), eq(relationships.org_id, orgId)))

  return c.json({ ...person, reportsTo, directReports })
})

app.post('/api/people', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.PEOPLE_WRITE)) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const db = c.var.db
  const orgId = c.var.orgId
  const body = await c.req.json()
  if (!orgId) return c.json({ error: 'Missing X-Org-ID' }, 400)

  try {
    const id = crypto.randomUUID()
    await db.insert(people).values({
      id,
      org_id: orgId,
      name: body.name,
      title: body.title,
      department: body.department,
      email: body.email,
      phone: body.phone,
      location: body.location,
      linkedin_url: body.linkedin_url,
      bio: body.bio,
      effective_role: body.effective_role,
      status: body.status || 'active'
    })
    
    if (body.managers && Array.isArray(body.managers)) {
      for (const mgrId of body.managers) {
        await db.insert(relationships).values({
          id: crypto.randomUUID(),
          org_id: orgId,
          from_person_id: id,
          to_person_id: mgrId,
          type: 'manager'
        })
      }
    }

    if (body.directReports && Array.isArray(body.directReports)) {
      for (const reportId of body.directReports) {
        await db.insert(relationships).values({
          id: crypto.randomUUID(),
          org_id: orgId,
          from_person_id: reportId,
          to_person_id: id,
          type: 'manager'
        })
      }
    }

    if (body.otherRelationships && Array.isArray(body.otherRelationships)) {
      for (const rel of body.otherRelationships) {
        await db.insert(relationships).values({
          id: crypto.randomUUID(),
          org_id: orgId,
          from_person_id: id,
          to_person_id: rel.id,
          type: rel.type
        })
      }
    }

    return c.json({ id, ...body })
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500)
  }
})

app.put('/api/people/:id', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.PEOPLE_WRITE)) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const db = c.var.db
  const orgId = c.var.orgId
  const id = c.req.param('id')
  const body = await c.req.json()
  if (!orgId) return c.json({ error: 'Missing X-Org-ID' }, 400)

  try {
    await db.update(people)
      .set({
        name: body.name,
        title: body.title,
        department: body.department,
        email: body.email,
        phone: body.phone,
        location: body.location,
        linkedin_url: body.linkedin_url,
        bio: body.bio,
        effective_role: body.effective_role,
        status: body.status,
        updated_at: new Date()
      })
      .where(sql`${people.id} = ${id} AND ${people.org_id} = ${orgId}`)
    
    if (body.managers !== undefined) {
      await db.delete(relationships).where(and(eq(relationships.from_person_id, id), eq(relationships.org_id, orgId), eq(relationships.type, 'manager')))
      if (Array.isArray(body.managers)) {
        for (const mgrId of body.managers) {
           await db.insert(relationships).values({ id: crypto.randomUUID(), org_id: orgId, from_person_id: id, to_person_id: mgrId, type: 'manager' })
        }
      }
    }

    if (body.directReports !== undefined) {
      await db.delete(relationships).where(and(eq(relationships.to_person_id, id), eq(relationships.org_id, orgId), eq(relationships.type, 'manager')))
      if (Array.isArray(body.directReports)) {
        for (const reportId of body.directReports) {
           await db.insert(relationships).values({ id: crypto.randomUUID(), org_id: orgId, from_person_id: reportId, to_person_id: id, type: 'manager' })
        }
      }
    }

    if (body.otherRelationships !== undefined) {
      await db.delete(relationships).where(and(eq(relationships.from_person_id, id), eq(relationships.org_id, orgId), sql`${relationships.type} != 'manager'`))
      if (Array.isArray(body.otherRelationships)) {
        for (const rel of body.otherRelationships) {
           await db.insert(relationships).values({ id: crypto.randomUUID(), org_id: orgId, from_person_id: id, to_person_id: rel.id, type: rel.type })
        }
      }
    }

    return c.json({ id, ...body })
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500)
  }
})

// --- Partner Profile Routes ---

app.get('/api/partner-profile', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.ORG_READ)) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const db = c.var.db
  const orgId = c.var.orgId
  if (!orgId) return c.json({ error: 'Missing X-Org-ID' }, 400)

  let profile = await db.select().from(partnerProfiles).where(eq(partnerProfiles.orgId, orgId)).get()
  if (!profile) {
    const org = await db.select().from(organizations).where(eq(organizations.id, orgId)).get()
    const id = crypto.randomUUID()
    profile = { id, orgId, name: org?.name || 'New Partner', domain: '', status: 'active', profileBlocks: [], createdAt: new Date(), updatedAt: new Date() }
    await db.insert(partnerProfiles).values(profile)
  }
  return c.json(profile)
})

app.put('/api/partner-profile', async (c) => {
  const permissions = c.var.permissions || [];
  if (!permissions.includes(PERMISSIONS.ORG_WRITE)) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const db = c.var.db
  const orgId = c.var.orgId
  const body = await c.req.json()
  if (!orgId) return c.json({ error: 'Missing X-Org-ID' }, 400)

  try {
    await db.update(partnerProfiles)
      .set({ name: body.name, domain: body.domain, status: body.status, profileBlocks: body.profileBlocks, updatedAt: new Date() })
      .where(eq(partnerProfiles.orgId, orgId))
    return c.json({ success: true })
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500)
  }
})

export default app