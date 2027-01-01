// src/components/Auth/AcceptInvitePage.tsx
// Public page (outside the auth layout): /accept-invite?token=...
// The token is read from the URL only. It is never written to storage and never logged.
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import * as Yup from 'yup';
import { IconCheck, IconX, IconEye, IconEyeOff, IconMailOff } from '@tabler/icons-react';
import Form, { FormActions, FormGroup, FloatingLabelInput } from '../common/Form';
import Button from '../common/Button';
import PageTitle from '../common/PageTitle';
import LinearProgress from '../common/LinearProgress';
import Badge from '../common/Badge';
import { getPasswordChecks } from '../../validation/authValidation';
import { acceptInviteSchema } from '../../validation/tenantValidation';
import { acceptInvite, lookupInvite } from '../../services/inviteService';
import { useAlert } from '../../contexts/alertContext';
import { useAuth } from '../../contexts/authContext';
import useToggle from '../../hooks/useToggle';
import { getStatus, toApiFailure } from '../../utils/tenantErrors';
import type { InviteLookupResult } from '../../models/interfaces/Tenant';
import AcceptAsExistingAccount from './AcceptAsExistingAccount';

type Phase = 'loading' | 'invalid' | 'ready';

const FieldError: React.FC<{ msg?: string }> = ({ msg }) =>
  msg ? <p className="text-red-500 text-xs mt-1">{msg}</p> : null;

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 bg-mesh transition-colors duration-300">
    <div className="w-full max-w-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-xl rounded-2xl p-6 sm:p-10 transition-colors duration-300">
      {children}
    </div>
  </div>
);

const AcceptInvitePage: React.FC = () => {
  const { t } = useTranslation();
  const { setAlert } = useAlert();
  const { token: sessionToken, logout, setShowLoginModal } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [phase, setPhase] = useState<Phase>('loading');
  const [invite, setInvite] = useState<InviteLookupResult | null>(null);

  const [form, setForm] = useState({
    username: '',
    password: '',
    first_name: '',
    last_name: '',
    phone_number: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const { value: showPassword, toggle: togglePassword } = useToggle();
  const passwordChecks = getPasswordChecks(form.password);

  useEffect(() => {
    if (!token) {
      setPhase('invalid');
      return;
    }
    let cancelled = false;
    lookupInvite(token)
      .then((data) => {
        if (cancelled) return;
        setInvite(data);
        setPhase('ready');
      })
      .catch(() => {
        // 400 = invalid / expired / used. Any other failure gets the same neutral screen.
        if (!cancelled) setPhase('invalid');
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await acceptInviteSchema.validate(form, { abortEarly: false });
      setFieldErrors({});
    } catch (err) {
      if (err instanceof Yup.ValidationError) {
        const next: Record<string, string> = {};
        err.inner.forEach((v) => {
          if (v.path && !next[v.path]) next[v.path] = t(v.message);
        });
        setFieldErrors(next);
      }
      return;
    }

    setSaving(true);
    try {
      await acceptInvite({
        token,
        username: form.username.trim(),
        password: form.password,
        first_name: form.first_name.trim() || undefined,
        last_name: form.last_name.trim() || undefined,
        phone_number: form.phone_number.trim() || undefined,
      });
      setAlert({ type: 'success', message: t('tenant.accept.success') });
      // Someone else may be signed in on this browser: the login page would send the
      // new person straight into that account, so end that session first.
      if (sessionToken) {
        logout();
        setShowLoginModal(false); // the login page has its own form
      }
      navigate('/login');
    } catch (err) {
      const status = getStatus(err);
      const detail = (err as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
      if (status === 409 && typeof detail === 'string' && /sign in/i.test(detail)) {
        // The account was created after the link was opened.
        setInvite((prev) => (prev ? { ...prev, existing_account: true } : prev));
      } else if (status === 409) {
        setFieldErrors({ username: t('tenant.accept.username_taken') });
      } else if (status === 400) {
        setPhase('invalid');
      } else {
        const failure = toApiFailure(err, t, 'tenant.errors.save_failed');
        if (status === 422 && Object.keys(failure.fieldErrors).length > 0) setFieldErrors(failure.fieldErrors);
        setAlert({ type: 'error', message: failure.message });
      }
    } finally {
      setSaving(false);
    }
  };

  if (phase === 'loading') {
    return <LinearProgress position="absolute" thickness="h-1" duration={3000} />;
  }

  if (phase === 'invalid' || !invite) {
    return (
      <Shell>
        <div className="text-center space-y-4">
          <IconMailOff size={64} stroke={1.5} className="mx-auto text-red-500" />
          <h1 className="text-xl font-semibold text-zinc-950 dark:text-white">{t('tenant.accept.invalid_title')}</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">{t('tenant.accept.invalid_message')}</p>
          <Link to="/login" className="inline-block text-sm text-blue-600 hover:underline dark:text-blue-400">
            {t('tenant.accept.go_to_login')}
          </Link>
        </div>
      </Shell>
    );
  }

  if (invite.existing_account) {
    return (
      <Shell>
        <AcceptAsExistingAccount invite={invite} token={token} />
      </Shell>
    );
  }

  return (
    <Shell>
      <PageTitle title={t('tenant.accept.title')} subtitle={t('tenant.accept.subtitle')} />
      <Form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <span>{t('tenant.accept.joining')}</span>
          <strong>{invite.tenant_name}</strong>
          <span>{t('tenant.accept.as')}</span>
          <Badge label={invite.role} variant="primary" />
        </div>

        <FormGroup>
          <FloatingLabelInput
            id="invite_email"
            name="email"
            type="email"
            label={t('tenant.fields.email')}
            value={invite.email}
            onChange={() => undefined}
            alwaysFloat
            disabled
          />
        </FormGroup>

        <FormGroup>
          <FloatingLabelInput
            id="invite_username"
            name="username"
            type="text"
            label={t('tenant.accept.username')}
            value={form.username}
            onChange={handleChange}
            alwaysFloat
            disabled={saving}
            required
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{t('tenant.accept.username_hint')}</p>
          <FieldError msg={fieldErrors.username} />
        </FormGroup>

        <FormGroup>
          <div className="relative">
            <FloatingLabelInput
              id="invite_password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              label={t('tenant.accept.password')}
              value={form.password}
              onChange={handleChange}
              alwaysFloat
              disabled={saving}
              required
            />
            <Button
              onClick={togglePassword}
              variant="link"
              icon={showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
              iconOnly
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-800"
              size="sm"
              rounded="full"
            />
          </div>
          <FieldError msg={fieldErrors.password} />
          {form.password && (
            <ul className="my-3 space-y-1 text-sm">
              {passwordChecks.map((check, index) => (
                <li key={index} className="flex items-center gap-2">
                  {check.valid ? (
                    <IconCheck className="text-green-500 w-4 h-4" />
                  ) : (
                    <IconX className="text-gray-400 w-4 h-4" />
                  )}
                  <span
                    className={check.valid ? 'text-green-600 dark:text-green-400' : 'text-gray-600 dark:text-gray-400'}
                  >
                    {t(`tenant.accept.password_checks.${index}`, { defaultValue: check.label })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </FormGroup>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormGroup>
            <FloatingLabelInput
              id="invite_first_name"
              name="first_name"
              type="text"
              label={t('tenant.accept.first_name')}
              value={form.first_name}
              onChange={handleChange}
              alwaysFloat
              disabled={saving}
            />
            <FieldError msg={fieldErrors.first_name} />
          </FormGroup>
          <FormGroup>
            <FloatingLabelInput
              id="invite_last_name"
              name="last_name"
              type="text"
              label={t('tenant.accept.last_name')}
              value={form.last_name}
              onChange={handleChange}
              alwaysFloat
              disabled={saving}
            />
            <FieldError msg={fieldErrors.last_name} />
          </FormGroup>
        </div>

        <FormGroup>
          <FloatingLabelInput
            id="invite_phone"
            name="phone_number"
            type="tel"
            label={t('tenant.accept.phone')}
            value={form.phone_number}
            onChange={handleChange}
            alwaysFloat
            disabled={saving}
          />
          <FieldError msg={fieldErrors.phone_number} />
        </FormGroup>

        <FormActions className="flex justify-end pt-2">
          <Button
            type="submit"
            label={saving ? t('btn.saving') : t('tenant.accept.submit')}
            variant="primary"
            rounded="lg"
            fullWidth
            disabled={saving}
          />
        </FormActions>
      </Form>
    </Shell>
  );
};

export default AcceptInvitePage;
