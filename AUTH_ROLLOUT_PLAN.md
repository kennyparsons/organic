# Authentication & Authorization Rollout Plan

This document outlines the strategy for implementing a secure, multi-provider authentication system and a granular entitlement engine for **ORGanic**.

## Architecture Overview

*   **Unified Session:** Regardless of the login method (Okta, SAML, or Local Break-glass), the API issues a standardized **Organic Session JWT**.
*   **Edge Compatibility:** All cryptographic operations use the **Web Crypto API** and the `jose` library to ensure 100% compatibility with Cloudflare Workers.
*   **Organization Context:** Authorization is evaluated per request based on the `X-Org-ID` header and the user's role within that specific organization.

---

## Phase 1: Core Engine (v0.5.0) - [COMPLETED]
*   [x] **Database Updates:** Modified `users` table to support `password_hash`, `provider`, and `last_login_at`.
*   [x] **Cryptography:** Implemented PBKDF2 hashing for local accounts and JWT signing/verification.
*   [x] **Auth Middleware:** Implemented global gatekeeper to protect `/api/*` routes.
*   [x] **Break-glass Login:** Created a local login flow for emergency access.
*   [x] **Authenticated Client:** Created `web/src/lib/api.ts` to automatically inject tokens into frontend requests.

---

## Phase 2: Authorization & Entitlements - [COMPLETED]
We need a system to define what a user *can do* once they are logged in.

### Backend Changes
*   [x] **Permission Registry:** Defined a set of strings (e.g., `org.admin`, `people.edit`).
*   [x] **Role-to-Permission Mapping:** Created a map linking roles (Owner, Member, Viewer) to permission sets.
*   [x] **Middleware Enhancement:** Updated `authMiddleware` to lookup the user's role and inject permissions.
*   [x] **Route Guards:** Implemented enforcement logic in `index.ts`.

---

## Phase 3: Dynamic Okta Integration - [COMPLETED]
Moving Okta configuration from environment variables to the database to allow multi-tenant or UI-driven setup.

### 1. Database Configuration
*   [x] **New Table:** `auth_providers` to store OIDC settings.
*   [x] **Secret Protection:** Added AES-GCM encryption to encrypt Client Secrets.

### 2. OIDC Flow (OpenID Connect)
*   [x] **Manual Handshake:** Implemented Authorization Code Flow in `api/src/auth/oidc.ts`.
*   [x] **JIT Provisioning:** Automatically create users in `users` table on login.

### 3. Frontend UI
*   [x] **Auth Settings Page:** Created `SettingsAuth.tsx` to configure providers.
*   [x] **Callback Handler:** Implemented `/login/callback` to handle redirects.

---

## Phase 4: User Management & Cleanup - [IN PROGRESS]
Ensuring that users can be managed effectively as Global Entities with scoped access.

### Architecture Update: User-Centric Management
*   **Global Scope:** Users exist globally, independent of organizations.
*   **Basic Roles:** Users can have global roles (e.g., `Global Admin` via `is_global_admin` flag).
*   **Assignments:** Organizations "belong" to users via explicit assignments in `org_members` table.

### Backend Changes
*   [ ] **Global User List:** `GET /api/users` (Protected by Global Admin).
*   [ ] **User Detail:** `GET /api/users/:id` includes list of Org Assignments.
*   [ ] **Assignment Management:**
    *   `POST /api/users/:id/assignments`: Grant access to an Org.
    *   `DELETE /api/users/:id/assignments/:orgId`: Revoke access.

### Frontend UI
*   [x] **User List:** `SettingsUsers.tsx` (Needs update to use Global endpoint).
*   [ ] **User Form:** `UserForm.tsx` (Needs major update):
    *   **Identity:** Manage Name, Email, Password, Basic Role (`is_global_admin`).
    *   **Org Access:** List of managed organizations with "Add Assignment" capability.

---

## Security Principles
1.  **Never Store Raw Secrets:** Okta Client Secrets and other 3rd party keys must be encrypted before database insertion.
2.  **Stateless API:** The API relies on JWT signature verification, not server-side sessions, to remain highly scalable on the Edge.
3.  **Token Rotation:** Frontend will clear tokens on `401 Unauthorized` to prevent stale session issues.
4.  **Admin-Only Config:** All authentication settings must be protected by the `auth.settings` entitlement.
