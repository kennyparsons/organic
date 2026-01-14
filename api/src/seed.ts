import { drizzle } from 'drizzle-orm/d1';
import { organizations, users, orgMembers, people, relationships } from './db/schema';

export interface Env {
  DB: D1Database;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const db = drizzle(env.DB);
    const url = new URL(request.url);

    if (url.pathname === '/seed') {
      try {
        // 1. Create Organization
        const orgId = crypto.randomUUID();
        await db.insert(organizations).values({
          id: orgId,
          name: 'Acme Corp',
          domain_allowlist: ['acme.com']
        });

        // 2. Create User
        const userId = crypto.randomUUID();
        await db.insert(users).values({
          id: userId,
          email: 'admin@acme.com',
          provider: 'local',
          provider_id: 'admin'
        });

        // 3. Link Member
        await db.insert(orgMembers).values({
          user_id: userId,
          org_id: orgId,
          role: 'owner'
        });

        // 4. Create People
        const ceoId = crypto.randomUUID();
        const vpId = crypto.randomUUID();
        const dirId = crypto.randomUUID();

        await db.insert(people).values([
          {
            id: ceoId,
            org_id: orgId,
            name: 'Alice CEO',
            title: 'Chief Executive Officer',
            effective_role: 'Executive',
            email: 'alice@acme.com',
            status: 'active'
          },
          {
            id: vpId,
            org_id: orgId,
            name: 'Bob VP',
            title: 'VP of Engineering',
            effective_role: 'VP',
            email: 'bob@acme.com',
            status: 'active'
          },
          {
            id: dirId,
            org_id: orgId,
            name: 'Charlie Director',
            title: 'Director of Product',
            effective_role: 'Director',
            email: 'charlie@acme.com',
            status: 'active'
          }
        ]);

        // 5. Create Relationships
        await db.insert(relationships).values([
          {
            id: crypto.randomUUID(),
            org_id: orgId,
            from_person_id: vpId,
            to_person_id: ceoId,
            type: 'manager'
          },
          {
            id: crypto.randomUUID(),
            org_id: orgId,
            from_person_id: dirId,
            to_person_id: vpId,
            type: 'manager'
          }
        ]);

        return new Response(JSON.stringify({ 
          message: 'Seeded successfully', 
          orgId, 
          userId,
          people: { ceoId, vpId, dirId }
        }), {
          headers: { 'Content-Type': 'application/json' }
        });

      } catch (e) {
        return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500 });
      }
    }

    return new Response('Not Found', { status: 404 });
  }
};
