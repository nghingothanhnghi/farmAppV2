// src/components/TenantPage/components/TenantDomainsSection.tsx
// Tenant admin only (the parent decides): add, verify, set primary, disable/enable and delete domains.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconAlertCircle, IconCirclePlus, IconCopy } from '@tabler/icons-react';
import Button from '../../common/Button';
import Badge, { type BadgeVariant } from '../../common/Badge';
import Modal from '../../common/Modal';
import Form, { FloatingLabelInput } from '../../common/Form';
import LinearProgress from '../../common/LinearProgress';
import ContentList from '../../common/contentList/ContentList';
import { useAlert } from '../../../contexts/alertContext';
import { getStatus, toApiFailure } from '../../../utils/tenantErrors';
import {
  addTenantDomain,
  deleteTenantDomain,
  getTenantDomains,
  updateTenantDomain,
  verifyTenantDomain,
  type TenantDomain,
  type TenantDomainStatus,
} from '../../../services/tenantDomainService';

const STATUS_VARIANT: Record<TenantDomainStatus, BadgeVariant> = {
  pending: 'warning',
  active: 'success',
  disabled: 'gray',
};

const HOSTNAME = /^(?=.{1,253}$)([^\s./:@]+\.)+[^\s./:@]{2,}$/;

/** "https://Shop.Example.com/path" -> "shop.example.com" */
const toHostname = (input: string) =>
  input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[/?#].*$/, '')
    .replace(/:\d+$/, '')
    .replace(/\.$/, '');

const TenantDomainsSection: React.FC = () => {
  const { t } = useTranslation();
  const { setAlert } = useAlert();

  const [domains, setDomains] = useState<TenantDomain[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const guard = useRef(false); // one write at a time

  const [adding, setAdding] = useState(false);
  const [hostname, setHostname] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<TenantDomain | null>(null);

  const load = useCallback(async () => {
    try {
      setDomains(await getTenantDomains());
      setLoadError(null);
    } catch (err) {
      setLoadError(toApiFailure(err, t, 'tenant.errors.load_failed').message);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  /** Runs one write, then reloads: the server owns status and the primary flag. */
  const run = async (action: () => Promise<unknown>, success: string) => {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    try {
      await action();
      setAlert({ type: 'success', message: success });
    } catch (err) {
      setAlert({ type: 'error', message: toApiFailure(err, t, 'tenant.errors.save_failed').message });
    } finally {
      await load(); // also after a failure: the list may be out of date
      guard.current = false;
      setBusy(false);
    }
  };

  const openAdd = () => {
    setHostname('');
    setFormError(null);
    setAdding(true);
  };

  const closeAdd = () => {
    if (!busy) setAdding(false);
  };

  const handleAdd = async () => {
    if (guard.current) return;
    const value = toHostname(hostname);
    if (!HOSTNAME.test(value)) {
      setFormError(t('tenant.domains.invalid_hostname'));
      return;
    }
    guard.current = true;
    setBusy(true);
    setFormError(null);
    try {
      await addTenantDomain({ hostname: value });
      setAdding(false);
      setAlert({ type: 'success', message: t('tenant.domains.added') });
      await load();
    } catch (err) {
      const failure = toApiFailure(err, t, 'tenant.errors.save_failed');
      setFormError(failure.fieldErrors.hostname ?? failure.message);
    } finally {
      guard.current = false;
      setBusy(false);
    }
  };

  const handleVerify = async (domain: TenantDomain) => {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    try {
      await verifyTenantDomain(domain.id);
      setAlert({ type: 'success', message: t('tenant.domains.verified') });
    } catch (err) {
      // 422 is the ordinary "DNS record not there yet" answer, not a fault.
      setAlert(
        getStatus(err) === 422
          ? { type: 'warning', message: t('tenant.domains.not_verified') }
          : { type: 'error', message: toApiFailure(err, t, 'tenant.errors.save_failed').message },
      );
    } finally {
      await load();
      guard.current = false;
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const { id } = deleting;
    await run(() => deleteTenantDomain(id), t('tenant.domains.deleted'));
    setDeleting(null);
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setAlert({ type: 'success', message: t('tenant.domains.copied') });
    } catch {
      setAlert({ type: 'error', message: t('tenant.domains.copy_failed') });
    }
  };

  const dnsRow = (label: string, value: string) => (
    <div className="flex items-center gap-2">
      <span className="w-12 shrink-0 text-gray-500 dark:text-gray-400">{label}</span>
      <code className="min-w-0 flex-1 break-all text-gray-900 dark:text-gray-100">{value || '—'}</code>
      <Button
        label={`${t('tenant.domains.copy')} ${label}`}
        icon={<IconCopy size={14} />}
        iconOnly
        variant="secondary"
        size="xs"
        rounded="full"
        className="bg-transparent shrink-0"
        disabled={!value}
        onClick={() => copy(value)}
      />
    </div>
  );

  return (
    <section className="border-t border-gray-200 dark:border-white/5 pt-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-gray-900 dark:text-gray-100">
            {t('tenant.domains.title')}
            {!loading && !loadError && <span className="ml-1 text-gray-400">({domains.length})</span>}
          </h2>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            {t('tenant.domains.description')}
          </p>
        </div>
        <Button
          label={t('tenant.domains.add')}
          icon={<IconCirclePlus size={16} />}
          variant="outline"
          size="sm"
          rounded="lg"
          className="shrink-0"
          disabled={busy}
          onClick={openAdd}
        />
      </div>

      {loading ? (
        <LinearProgress thickness="h-1" duration={3000} />
      ) : loadError ? (
        <div role="alert" className="flex items-center justify-between gap-3 text-sm text-red-600">
          <span>{loadError}</span>
          <Button label={t('tenant.retry')} variant="secondary" size="sm" rounded="lg" onClick={() => load()} />
        </div>
      ) : domains.length === 0 ? (
        <p className="py-2 text-sm text-gray-500 dark:text-gray-400">{t('tenant.domains.empty')}</p>
      ) : (
        <ContentList>
          {domains.map((domain) => {
            return (
              <li key={domain.id} className="py-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="break-all text-sm font-medium text-gray-900 dark:text-gray-100">
                      {domain.hostname}
                    </span>
                    <Badge label={t(`tenant.domains.status.${domain.status}`)} variant={STATUS_VARIANT[domain.status]} />
                    {domain.is_primary && <Badge label={t('tenant.domains.primary')} variant="primary" />}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {domain.status === 'pending' && (
                      <Button
                        label={t('tenant.domains.verify')}
                        size="xs"
                        rounded="lg"
                        disabled={busy}
                        onClick={() => handleVerify(domain)}
                      />
                    )}
                    {domain.status === 'active' && !domain.is_primary && (
                      <Button
                        label={t('tenant.domains.set_primary')}
                        variant="outline"
                        size="xs"
                        rounded="lg"
                        disabled={busy}
                        onClick={() =>
                          run(() => updateTenantDomain(domain.id, { is_primary: true }), t('tenant.domains.primary_set'))
                        }
                      />
                    )}
                    {domain.status === 'disabled' ? (
                      <Button
                        label={t('tenant.domains.enable')}
                        variant="outline"
                        size="xs"
                        rounded="lg"
                        disabled={busy}
                        onClick={() =>
                          run(() => updateTenantDomain(domain.id, { enabled: true }), t('tenant.domains.enabled'))
                        }
                      />
                    ) : (
                      <Button
                        label={t('tenant.domains.disable')}
                        variant="secondary"
                        size="xs"
                        rounded="lg"
                        disabled={busy}
                        onClick={() =>
                          run(() => updateTenantDomain(domain.id, { enabled: false }), t('tenant.domains.disabled'))
                        }
                      />
                    )}
                    <Button
                      label={t('tenant.domains.delete')}
                      variant="link"
                      linkColor="red"
                      size="xs"
                      className="px-2"
                      disabled={busy}
                      onClick={() => setDeleting(domain)}
                    />
                  </div>
                </div>

                {domain.status === 'pending' && (
                  <div className="rounded-md bg-gray-50 dark:bg-gray-900 p-2 text-xs space-y-1">
                    <p className="text-gray-600 dark:text-gray-400">
                      {t('tenant.domains.dns_help')}
                    </p>
                    {dnsRow(t('tenant.domains.record_name'), domain.verification.record_name)}
                    {dnsRow(t('tenant.domains.record_value'), domain.verification.expected_value)}
                  </div>
                )}
              </li>
            );
          })}
        </ContentList>
      )}

      <Modal
        isOpen={adding}
        onClose={closeAdd}
        title={t('tenant.domains.add')}
        size="small"
        content={
          <Form
            onSubmit={(e) => {
              e.preventDefault();
              handleAdd();
            }}
            className="px-7 pb-4 space-y-1"
          >
            <FloatingLabelInput
              id="tenant_domain_hostname"
              name="hostname"
              label={t('tenant.domains.hostname')}
              placeholder="shop.example.com"
              value={hostname}
              alwaysFloat
              onChange={(e) => {
                setHostname(e.target.value);
                setFormError(null);
              }}
              disabled={busy}
              required
            />
            {formError && (
              <p role="alert" className="text-xs text-red-500">
                {formError}
              </p>
            )}
          </Form>
        }
        actions={
          <div className="flex gap-4">
            <Button
              label={busy ? t('btn.saving') : t('tenant.domains.add')}
              rounded="lg"
              className="min-w-[150px]"
              disabled={busy || !hostname.trim()}
              onClick={handleAdd}
            />
            <Button
              label={t('tenant.cancel')}
              variant="secondary"
              rounded="lg"
              className="min-w-[150px]"
              disabled={busy}
              onClick={closeAdd}
            />
          </div>
        }
      />

      <Modal
        showCloseButton={false}
        size="xsmall"
        isOpen={deleting !== null}
        onClose={() => !busy && setDeleting(null)}
        content={
          <div className="px-10 pt-6 pb-10 text-center text-sm space-y-2">
            <IconAlertCircle size={64} className="mx-auto mb-4 text-red-500" />
            <p className="text-base font-semibold break-all">
              {t('tenant.domains.delete_title', { hostname: deleting?.hostname ?? '' })}
            </p>
            <p className="text-gray-500 dark:text-gray-300">
              {deleting?.is_primary
                ? t('tenant.domains.delete_primary_note')
                : t('tenant.domains.delete_note')}
            </p>
          </div>
        }
        actions={
          <div className="flex gap-3">
            <Button
              label={t('tenant.domains.delete')}
              variant="danger"
              rounded="lg"
              className="min-w-[100px]"
              disabled={busy}
              onClick={handleDelete}
            />
            <Button
              label={t('tenant.cancel')}
              variant="secondary"
              rounded="lg"
              className="min-w-[100px]"
              disabled={busy}
              onClick={() => setDeleting(null)}
            />
          </div>
        }
      />
    </section>
  );
};

export default TenantDomainsSection;
