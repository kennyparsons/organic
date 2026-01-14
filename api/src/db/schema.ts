import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// --- 1. Organizations ---
export const organizations = sqliteTable('organizations', {
  id: text('id').primaryKey(), // UUID
  name: text('name').notNull(),
  domain_allowlist: text('domain_allowlist', { mode: 'json' }), // JSON Array
  created_at: integer('created_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

// --- 2. Users ---
export const users = sqliteTable('users', {
  id: text('id').primaryKey(), // UUID
  email: text('email').notNull().unique(),
  name: text('name'),
  provider: text('provider').notNull().default('local'), // 'local' | 'okta'
  provider_id: text('provider_id').notNull(),
  password_hash: text('password_hash'),
  last_login_at: integer('last_login_at', { mode: 'timestamp' }),
  is_global_admin: integer('is_global_admin', { mode: 'boolean' }).default(false),
});

// --- 3. Org Members ---
export const orgMembers = sqliteTable('org_members', {
  user_id: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  org_id: text('org_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  role: text('role').notNull(), // 'owner', 'contributor', 'viewer'
  custom_permissions: text('custom_permissions', { mode: 'json' }).$type<string[]>(), // Overrides
}, (table) => {
  return {
    pk: primaryKey({ columns: [table.user_id, table.org_id] }),
  };
});

// --- 4. People ---
export const people = sqliteTable('people', {
  id: text('id').primaryKey(), // UUID
  org_id: text('org_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  title: text('title'),
  effective_role: text('effective_role'),
  email: text('email'),
  phone: text('phone'),
  department: text('department'),
  location: text('location'),
  linkedin_url: text('linkedin_url'),
  bio: text('bio'),
  status: text('status').notNull().default('active'), // 'active', 'draft', 'archived'
  created_at: integer('created_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
  updated_at: integer('updated_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

// --- 5. Relationships ---
export const relationships = sqliteTable('relationships', {
  id: text('id').primaryKey(), // UUID
  org_id: text('org_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  from_person_id: text('from_person_id').notNull().references(() => people.id, { onDelete: 'cascade' }),
  to_person_id: text('to_person_id').notNull().references(() => people.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // 'manager', 'project', 'functional', 'mentor'
});

// --- 6. Change Requests ---
export const changeRequests = sqliteTable('change_requests', {
  id: text('id').primaryKey(), // UUID
  org_id: text('org_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  requester_id: text('requester_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  target_person_id: text('target_person_id').references(() => people.id, { onDelete: 'cascade' }), // Nullable for new person
  data_payload: text('data_payload', { mode: 'json' }).notNull(), // JSON Snapshot
  status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected'
  reviewerId: text('reviewer_id').references(() => users.id),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

// Partner Profiles
export const partnerProfiles = sqliteTable('partner_profiles', {
  id: text('id').primaryKey(),
  orgId: text('org_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  domain: text('domain'),
  status: text('status').notNull().default('active'), // 'active' | 'prospective' | 'churned'
  profileBlocks: text('profile_blocks', { mode: 'json' }).$type<any[]>().notNull(), // JSON array of blocks
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

// --- 8. Auth Providers ---
export const authProviders = sqliteTable('auth_providers', {
  id: text('id').primaryKey(),
  org_id: text('org_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // 'okta' | 'saml'
  name: text('name').notNull(),
  issuer_url: text('issuer_url').notNull(),
  client_id: text('client_id').notNull(),
  client_secret_enc: text('client_secret_enc'), // Encrypted
  is_active: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});
