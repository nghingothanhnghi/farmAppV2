// src/models/interfaces/Tenant.ts
// Aliases onto the generated OpenAPI schema (src/api/schema.d.ts). Nothing here is hand-written:
// regenerate the schema with `npm run gen:api` and these types follow.
import type { components, paths } from '../../api/schema';

type Schemas = components['schemas'];

export type Tenant = Schemas['TenantOut'];
export type TenantCreate = Schemas['TenantCreate'];
export type TenantRename = Schemas['TenantRename'];
export type TenantPlatformUpdate = Schemas['TenantPlatformUpdate'];

export type Invite = Schemas['InviteOut'];
export type InviteCreate = Schemas['InviteCreate'];
export type InviteLookupRequest = Schemas['InviteLookup'];
export type InviteLookupResult = Schemas['InviteLookupOut'] & {
  /** The address already has an account: sign in, then accept. */
  existing_account?: boolean;
};
export type InviteAccept = Schemas['InviteAccept'];
export type InviteMessage = Schemas['InviteMessage'];

export type MemberRoleAssign = Schemas['MemberRoleAssign'];
export type MemberStatus = Schemas['MemberStatus'];

export type TenantListQuery = NonNullable<paths['/tenants']['get']['parameters']['query']>;
export type InviteListQuery = NonNullable<paths['/invites']['get']['parameters']['query']>;

/** Invite lifecycle values the backend sends in `InviteOut.status` (typed as plain string in the schema). */
export const INVITE_STATUSES = ['pending', 'accepted', 'revoked', 'expired'] as const;
export type InviteStatus = (typeof INVITE_STATUSES)[number];
