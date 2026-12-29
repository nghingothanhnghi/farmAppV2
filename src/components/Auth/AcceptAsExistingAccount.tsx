// src/components/Auth/AcceptAsExistingAccount.tsx
// The invited address already has an account: sign in with it, then join. Nothing new is registered.
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import Form, { FormActions, FormGroup, FloatingLabelInput } from '../common/Form';
import Button from '../common/Button';
import PageTitle from '../common/PageTitle';
import InlineNotice from '../common/InlineNotice';
import LinearProgress from '../common/LinearProgress';
import { useAuth } from '../../contexts/authContext';
import { useAlert } from '../../contexts/alertContext';
import { acceptInviteAsExisting } from '../../services/inviteService';
import { getMyTenants } from '../../services/tenantContextService';
import { toApiFailure } from '../../utils/tenantErrors';
import type { InviteLookupResult } from '../../models/interfaces/Tenant';

interface Props {
  invite: InviteLookupResult;
  token: string;
}

const AcceptAsExistingAccount: React.FC<Props> = ({ invite, token }) => {
  const { t } = useTranslation();
  const { setAlert } = useAlert();
  const navigate = useNavigate();
  const { user, loading, login, logout, setShowLoginModal, switchTenant } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const emailMatches = user?.email?.trim().toLowerCase() === invite.email.trim().toLowerCase();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setBusy(true);
    try {
      await login(username.trim(), password);
      setPassword('');
    } catch (err) {
      setAlert({ type: 'error', message: toApiFailure(err, t, 'tenant.accept.sign_in_failed').message });
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = () => {
    logout();
    setShowLoginModal(false); // this page has its own sign-in form
  };

  const handleAccept = async () => {
    setBusy(true);
    try {
      const before = new Set((await getMyTenants()).map((c) => c.client_id));
      await acceptInviteAsExisting(token);
      setAlert({ type: 'success', message: t('tenant.accept.joined', { tenant: invite.tenant_name }) });
      try {
        const joined = (await getMyTenants()).find((c) => !before.has(c.client_id));
        if (joined) {
          await switchTenant(joined.client_id); // reloads into the new tenant
          return;
        }
      } catch {
        // Joined, but not switched: the tenant switcher still offers it.
      }
      navigate('/tenant');
    } catch (err) {
      setAlert({ type: 'error', message: toApiFailure(err, t, 'tenant.errors.save_failed').message });
      setBusy(false);
    }
  };

  if (loading) return <LinearProgress position="absolute" thickness="h-1" duration={3000} />;

  return (
    <div className="space-y-4">
      <PageTitle
        title={t('tenant.accept.existing_title', { tenant: invite.tenant_name })}
        subtitle={t('tenant.accept.existing_subtitle', { email: invite.email, role: invite.role })}
      />

      {!user ? (
        <Form onSubmit={handleSignIn} className="space-y-4">
          <FormGroup>
            <FloatingLabelInput
              id="existing_username"
              name="username"
              type="text"
              label={t('tenant.accept.username')}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              alwaysFloat
              disabled={busy}
              required
            />
          </FormGroup>
          <FormGroup>
            <FloatingLabelInput
              id="existing_password"
              name="password"
              type="password"
              label={t('tenant.accept.password')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              alwaysFloat
              disabled={busy}
              required
            />
          </FormGroup>
          <FormActions className="flex justify-end pt-2">
            <Button type="submit" label={t('tenant.accept.sign_in')} variant="primary" rounded="lg" fullWidth disabled={busy} />
          </FormActions>
          <Link to="/reset-password" className="inline-block text-sm text-blue-600 hover:underline dark:text-blue-400">
            {t('tenant.accept.forgot_password')}
          </Link>
        </Form>
      ) : emailMatches ? (
        <Button
          type="button"
          label={t('tenant.accept.join', { tenant: invite.tenant_name })}
          variant="primary"
          rounded="lg"
          fullWidth
          disabled={busy}
          onClick={handleAccept}
        />
      ) : (
        <>
          <InlineNotice variant="warning">
            {t('tenant.accept.wrong_account', { current: user.email, email: invite.email })}
          </InlineNotice>
          <Button type="button" label={t('tenant.accept.sign_out')} variant="secondary" rounded="lg" fullWidth onClick={handleSignOut} />
        </>
      )}
    </div>
  );
};

export default AcceptAsExistingAccount;
