// src/hooks/useInvites.ts
// Invitations of the caller's tenant (super_admin: of the tenant picked in the filter).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../contexts/alertContext';
import { createInvite, getInvites, revokeInvite } from '../services/inviteService';
import { toApiFailure, type ApiFailure } from '../utils/tenantErrors';
import type { Invite, InviteCreate } from '../models/interfaces/Tenant';

export function useInvites({ enabled, clientId }: { enabled: boolean; clientId?: string }) {
  const { t } = useTranslation();
  const { setAlert } = useAlert();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const guard = useRef(false);

  const fetchInvites = useCallback(async () => {
    setLoading(true);
    try {
      setInvites(await getInvites(clientId ? { client_id: clientId } : {}));
      setError(null);
    } catch (err) {
      setInvites([]);
      setError(toApiFailure(err, t, 'tenant.errors.load_failed').message);
    } finally {
      setLoading(false);
    }
  }, [clientId, t]);

  useEffect(() => {
    if (enabled) fetchInvites();
  }, [enabled, fetchInvites]);

  /** Errors are returned (shown inside the form) rather than alerted. */
  const invite = async (data: InviteCreate): Promise<true | ApiFailure> => {
    if (guard.current) return { message: '', fieldErrors: {} };
    guard.current = true;
    setSaving(true);
    try {
      await createInvite(data);
      setAlert({ type: 'success', message: t('tenant.messages.invitation_sent', { email: data.email }) });
      if (enabled) await fetchInvites();
      return true;
    } catch (err) {
      return toApiFailure(err, t, 'tenant.errors.save_failed');
    } finally {
      guard.current = false;
      setSaving(false);
    }
  };

  const revoke = async (inviteId: number): Promise<boolean> => {
    if (guard.current) return false;
    guard.current = true;
    setSaving(true);
    try {
      await revokeInvite(inviteId, clientId);
      setAlert({ type: 'success', message: t('tenant.messages.invitation_revoked') });
      await fetchInvites();
      return true;
    } catch (err) {
      setAlert({ type: 'error', message: toApiFailure(err, t, 'tenant.errors.save_failed').message });
      return false;
    } finally {
      guard.current = false;
      setSaving(false);
    }
  };

  return { invites, loading, error, saving, actions: { fetchInvites, invite, revoke } };
}
