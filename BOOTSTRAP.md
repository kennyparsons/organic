# Organic - Project Bootstrap & Architecture Guide

This document serves as the primary source of truth for the **Organic** application. It merges the specific functional requirements of the "Organic" crowdsourced org chart tool with the organization's established architectural and design principles.

---

## 1. Project Overview

**Organic** is a multi-tenant, serverless application designed to crowdsource organizational charts. It allows users within an organization to collaborate on building accurate reporting structures, managing profiles, and visualizing teams, all governed by a peer-review workflow.

### Core Value Proposition
*   **Crowdsourcing:** Empower employees to keep the org chart up-to-date.
*   **Accuracy:** Peer-review workflows ensure data integrity.
*   **Visualization:** Interactive, graph-based views of complex reporting lines (matrix, functional, administrative).

---

## 2. Technology Stack & Architecture

We adhere to a modern, edge-first stack designed for performance, low operational overhead, and developer experience.

### A. Infrastructure
*   **Runtime & API:** [Cloudflare Workers](https://workers.cloudflare.com/) (Serverless, V8-based).
*   **Database:** [Cloudflare D1](https://developers.cloudflare.com/d1/) (SQLite at the Edge).
*   **Frontend Hosting:** Cloudflare Pages.
*   **Authentication:** Integration with Google OAuth & Okta (via OIDC).

### B. Application Framework
*   **Backend Framework:** [Hono](https://hono.dev/) (Lightweight, web-standards compliant).
*   **Frontend Framework:** [React](https://react.dev/) (v18+) + [Vite](https://vitejs.dev/).
*   **Styling:** [Tailwind CSS](https://tailwindcss.com/) (Utility-first).
*   **ORM:** [Drizzle ORM](https://orm.drizzle.team/) (Type-safe, lightweight).

---

## 3. Data Architecture & Schema

### A. Core Principles
1.  **UUIDs Everywhere:** All primary keys MUST be UUID v4 or v7 (stored as TEXT).
2.  **Multi-Tenancy (Hard Isolation):**
    *   The "Organization" (or "Project") is the hard isolation boundary.
    *   Every query MUST filter by `org_id` (or `project_id`) to prevent data leaks.
3.  **Cascading Deletes:** Enforce `ON DELETE CASCADE` on foreign keys to prevent orphaned records.

### B. Domain Model

#### 1. Organization (The Tenant)
*   `id`: UUID (PK)
*   `name`: String
*   `domain_allowlist`: JSON Array (e.g., `["acme.com"]`)
*   `created_at`: Timestamp

#### 2. User (The Actor)
*   `id`: UUID (PK)
*   `email`: String (Unique)
*   `provider`: String ('google' | 'okta')
*   `provider_id`: String

#### 3. OrgMember (Access Control)
*   `user_id`: UUID (FK -> User)
*   `org_id`: UUID (FK -> Organization)
*   `role`: Enum ('owner', 'contributor', 'viewer')
*   *Composite PK: (user_id, org_id)*

#### 4. Person (The Node)
*   `id`: UUID (PK)
*   `org_id`: UUID (FK -> Organization)
*   `name`: String
*   `title`: String
*   `effective_role`: String (e.g., "VP", "Director", "IC")
*   `email`: String
*   `phone`: String
*   `department`: String
*   `location`: String
*   `linkedin_url`: String
*   `bio`: Text
*   `status`: Enum ('active', 'draft', 'archived')
*   `created_at`: Timestamp
*   `updated_at`: Timestamp

#### 5. Relationship (The Edge)
*   `id`: UUID (PK)
*   `org_id`: UUID (FK -> Organization)
*   `from_person_id`: UUID (FK -> Person) - *The "Report"*
*   `to_person_id`: UUID (FK -> Person) - *The "Manager"*
*   `type`: Enum ('manager', 'project', 'functional', 'mentor')
*   *Supports 1-to-Many and Many-to-Many (Matrix) structures.*

#### 6. ChangeRequest (The Workflow)
*   `id`: UUID (PK)
*   `org_id`: UUID (FK -> Organization)
*   `requester_id`: UUID (FK -> User)
*   `target_person_id`: UUID (Nullable FK -> Person) - *Null for new person*
*   `data_payload`: JSON (Snapshot of proposed changes)
*   `status`: Enum ('pending', 'approved', 'rejected')
*   `reviewer_id`: UUID (Nullable FK -> User)
*   `created_at`: Timestamp

---

## 4. Security & Access Control

### A. Zero Trust API
*   **The API is the boundary.** The Frontend is untrusted.
*   **Header Authentication:** All requests must include valid Auth tokens.
*   **Context Header:** `X-Org-ID` (or `X-Project-ID`) must be sent with requests to identify the target tenant.
*   **Middleware Checks:**
    1.  **Authentication:** Validate Token.
    2.  **Membership:** Verify User is a member of `X-Org-ID`.
    3.  **Authorization:** Verify User has permission (e.g., `org:write`) for the action.

### B. Workflow Enforcement
*   **Direct Writes vs. Proposals:**
    *   **Owners/Admins:** Can write directly to `Person` and `Relationship` tables.
    *   **Contributors:** Writes are intercepted and diverted to `ChangeRequest` table.
    *   **Viewers:** Read-only.

---

## 5. Visual Design Principles

**Aesthetic:** "Professional Simplicity" (Clean SaaS).

### A. Layout
*   **Pattern:** **List-Detail-Edit**.
    *   **List (`/people`):** Searchable, filterable grid/table.
    *   **Detail (`/people/:id`):** Read-only view with rich context (Reports To, Direct Reports).
    *   **Edit (`/people/:id/edit`):** Full page/modal form.
*   **Spacing:** 8px grid (Tailwind `p-2`, `m-4`, `gap-6`).
*   **Container:** `max-w-5xl` centered content.

### B. Color Palette
*   **Primary:** Blue (`blue-600`) for actions.
*   **Background:** Light Gray (`gray-50`) for app background.
*   **Surface:** White (`white`) for cards.
*   **Status:** Green (Success), Red (Danger/Reject), Yellow (Pending).

### C. Components
*   **Icons:** [Lucide React](https://lucide.dev/) only.
*   **Avatars:** Rounded-full with initials or images.
*   **Inputs:** Standard rounded border (`border-gray-300`), focus ring (`ring-blue-500`).

---

## 6. Functional Modules (The "App")

### Module 1: Dashboard (`/`)
*   **Goal:** High-level overview.
*   **Content:** Select Organization context. Summary stats (Total People, Pending Requests).

### Module 2: Org Chart (`/chart`)
*   **Goal:** Visualization.
*   **Tech:** React Flow + Dagre (Auto-layout).
*   **Features:**
    *   Pan/Zoom canvas.
    *   Nodes showing Name, Title, Role, Photo.
    *   Edges representing reporting lines (Solid = Manager, Dotted = Project).
    *   Sidebar/Overlay for switching Organizations.

### Module 3: People Directory (`/people`)
*   **Goal:** Management.
*   **View:** List/Grid of all profiles.
*   **Actions:** "Add Person" (navigates to form).
*   **Search:** Filter by Name, Title.

### Module 4: Person Profile (`/people/:id`)
*   **Goal:** Detailed View.
*   **Content:** Contact info, Bio, Social links.
*   **Context:** "Reports To" (Manager card), "Direct Reports" (List).
*   **Actions:** "Edit Profile".

### Module 5: Review Queue (`/requests`)
*   **Goal:** Governance.
*   **Content:** List of pending `ChangeRequest` items.
*   **Actions:** Approve (Apply JSON payload to DB), Reject (Mark status).
*   **Logic:**
    *   If `target_person_id` is null -> Create new Person.
    *   If `target_person_id` exists -> Update existing Person.

---

## 7. Development Guidelines

1.  **Schema First:** Changes start with `drizzle-kit generate`.
2.  **API Second:** Implement endpoints in `api/src`.
3.  **UI Last:** Build React components to consume API.
4.  **Type Safety:** Share TypeScript interfaces (e.g., `Person`, `ChangeRequest`) between API and Web via a shared package or direct import if monorepo.

This document guides the re-bootstrapping of the **Organic** project.
