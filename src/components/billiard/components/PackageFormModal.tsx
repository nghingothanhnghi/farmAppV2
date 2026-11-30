// src/components/billiard/components/PackageFormModal.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconTrash } from '@tabler/icons-react';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import InlineNotice from '../../common/InlineNotice';
import NumberInput from '../../common/NumberInput';
import { FormGroup, FormLabel, FormSelect, FloatingLabelInput } from '../../common/Form';
import { useProductContext } from '../../../contexts/productContext';
import { formatMoney } from '../../../utils/currency';
import { formatNumber } from '../../../utils/formatters';
import type {
  BilliardPackage,
  PackageCreatePayload,
  PackageUpdatePayload,
} from '../../../models/interfaces/Billiard';
import type { SavePackageResult } from '../../../hooks/usePackages';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** null = create */
  pkg: BilliardPackage | null;
  saving: boolean;
  onSubmit: (id: number | null, payload: PackageCreatePayload | PackageUpdatePayload) => Promise<SavePackageResult>;
}

interface ItemRow {
  product_id: number;
  included_quantity: number;
}

interface FormState {
  name: string;
  duration: string;
  price: string; // digits only: VND has no decimals
  items: ItemRow[];
}

const EMPTY: FormState = { name: '', duration: '', price: '', items: [] };

const fromPackage = (p: BilliardPackage): FormState => ({
  name: p.name,
  duration: String(p.duration_minutes),
  price: String(Math.round(Number(p.price))),
  items: (p.items ?? []).map((i) => ({ product_id: i.product_id, included_quantity: i.included_quantity })),
});

const sameItems = (a: ItemRow[], b: ItemRow[]) => {
  if (a.length !== b.length) return false;
  const byId = new Map(b.map((i) => [i.product_id, i.included_quantity]));
  return a.every((i) => byId.get(i.product_id) === i.included_quantity);
};

function validate(f: FormState): Record<string, string> {
  const e: Record<string, string> = {};
  if (f.name.trim().length < 2) e.name = 'Name is required (min 2 characters).';
  if (!/^\d+$/.test(f.duration) || Number(f.duration) < 1 || Number(f.duration) > 1440)
    e.duration = 'Whole minutes between 1 and 1440.';
  if (!/^\d+$/.test(f.price)) e.price = 'Enter the package price (0 or more).';
  if (f.items.some((i) => !Number.isInteger(i.included_quantity) || i.included_quantity < 1))
    e.items = 'Each included product needs a quantity of at least 1.';
  return e;
}

const FieldError: React.FC<{ msg?: string }> = ({ msg }) =>
  msg ? <p className="text-red-500 text-xs">{msg}</p> : null;

const PackageFormModal: React.FC<Props> = ({ isOpen, onClose, pkg, saving, onSubmit }) => {
  const { t } = useTranslation();
  // The menu has no club scope yet, so only is_active products are offered and the server is the judge.
  const { products, actions: productActions } = useProductContext();
  const [f, setF] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [pick, setPick] = useState('');

  const isEditing = pkg !== null;

  useEffect(() => {
    if (isOpen) {
      setF(pkg ? fromPackage(pkg) : EMPTY);
      setErrors({});
      setServerError(null);
      setPick('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, pkg?.id]);

  const activeProducts = useMemo(() => products.filter((p) => p.is_active !== false), [products]);
  const productName = (id: number) =>
    activeProducts.find((p) => p.id === id)?.name ??
    pkg?.items.find((i) => i.product_id === id)?.product_name ??
    `Product #${id}`;
  const isInactive = (id: number) => !activeProducts.some((p) => p.id === id);
  // each product once
  const available = activeProducts.filter((p) => !f.items.some((i) => i.product_id === p.id));

  const addItem = () => {
    if (!pick) return;
    setF((s) => ({ ...s, items: [...s.items, { product_id: Number(pick), included_quantity: 1 }] }));
    setPick('');
  };

  const handleSubmit = async () => {
    const e = validate(f);
    setErrors(e);
    setServerError(null);
    if (Object.keys(e).length > 0) return;

    const current = {
      name: f.name.trim(),
      duration_minutes: Number(f.duration),
      price: Number(f.price),
    };

    let result: SavePackageResult;
    if (!pkg) {
      result = await onSubmit(null, { ...current, items: f.items });
    } else {
      // PUT: send only what changed. `items` is sent only when the list changed (a list replaces all items).
      const orig = fromPackage(pkg);
      const body: PackageUpdatePayload = {};
      if (current.name !== pkg.name) body.name = current.name;
      if (current.duration_minutes !== pkg.duration_minutes) body.duration_minutes = current.duration_minutes;
      if (f.price !== orig.price) body.price = current.price;
      if (!sameItems(f.items, orig.items)) body.items = f.items;
      if (Object.keys(body).length === 0) {
        onClose();
        return;
      }
      result = await onSubmit(pkg.id, body);
    }

    if (result === true) {
      onClose();
      return;
    }
    if (result.status === 409) setErrors({ name: result.message }); // name already used in this club
    else {
      setServerError(result.message);
      if (result.status === 400) productActions.fetchProducts(); // a product is missing or inactive: reload the menu
    }
  };

  const fields = (
    <div className="px-7 pb-4 space-y-4 min-h-[260px]">
      <FormGroup className="space-y-1">
        <FloatingLabelInput
          id="package_name"
          name="package_name"
          type="text"
          label={t('billiard_tables.packages.name', { defaultValue: 'Package name' })}
          value={f.name}
          placeholder="2 hours + 2 beers"
          alwaysFloat
          onChange={(e) => setF((s) => ({ ...s, name: e.target.value }))}
          disabled={saving}
          required
        />
        <FieldError msg={errors.name} />
      </FormGroup>

      <div className="grid grid-cols-2 gap-3">
        <FormGroup className="space-y-1">
          <FloatingLabelInput
            id="package_duration"
            name="package_duration"
            type="text"
            inputMode="numeric"
            label={t('billiard_tables.packages.duration', { defaultValue: 'Duration (minutes)' })}
            value={f.duration}
            placeholder="120"
            alwaysFloat
            onChange={(e) => setF((s) => ({ ...s, duration: e.target.value.replace(/\D/g, '') }))}
            disabled={saving}
            required
          />
          <FieldError msg={errors.duration} />
        </FormGroup>

        <FormGroup className="space-y-1">
          <FloatingLabelInput
            id="package_price"
            name="package_price"
            type="text"
            inputMode="numeric"
            label={t('billiard_tables.packages.price', { defaultValue: 'Price (table time)' })}
            value={f.price ? formatNumber(Number(f.price), '', 0, 'vi-VN') : ''}
            placeholder="150.000"
            alwaysFloat
            onChange={(e) => setF((s) => ({ ...s, price: e.target.value.replace(/\D/g, '') }))}
            disabled={saving}
            required
          />
          <FieldError msg={errors.price} />
        </FormGroup>
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400">
        {t('billiard_tables.packages.price_note', {
          defaultValue:
            'The price covers table time only. Drinks and food are charged separately, except the products included below.',
        })}
      </p>

      <div className="space-y-2">
        <FormLabel htmlFor="package_pick">
          {t('billiard_tables.packages.included', { defaultValue: 'Included products (free)' })}
        </FormLabel>

        {f.items.length === 0 && (
          <p className="text-xs text-gray-400">
            {t('billiard_tables.packages.no_items', { defaultValue: 'No products included.' })}
          </p>
        )}

        <ul className="space-y-2">
          {f.items.map((it) => (
            <li key={it.product_id} className="flex items-center justify-between gap-2">
              <span className="min-w-0 flex-1 truncate text-sm text-gray-800 dark:text-gray-100">
                {productName(it.product_id)}
                {isInactive(it.product_id) && (
                  <span className="ml-1 text-xs text-amber-600"> (not on the active menu)</span>
                )}
              </span>
              <NumberInput
                id={`package_item_${it.product_id}`}
                value={it.included_quantity}
                min={1}
                max={999}
                disabled={saving}
                onChange={(q) =>
                  setF((s) => ({
                    ...s,
                    items: s.items.map((x) => (x.product_id === it.product_id ? { ...x, included_quantity: q } : x)),
                  }))
                }
              />
              <Button
                label="Remove"
                variant="danger"
                rounded="full"
                iconOnly
                icon={<IconTrash size={15} />}
                disabled={saving}
                onClick={() => setF((s) => ({ ...s, items: s.items.filter((x) => x.product_id !== it.product_id) }))}
              />
            </li>
          ))}
        </ul>
        <FieldError msg={errors.items} />

        <div className="flex items-center gap-2">
          <FormSelect
            id="package_pick"
            value={pick}
            onChange={(e) => setPick(e.target.value)}
            className="w-full"
            disabled={saving || available.length === 0}
          >
            <option value="">Add a product…</option>
            {available.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatMoney(p.base_price)}
              </option>
            ))}
          </FormSelect>
          <Button label="Add" variant="secondary" rounded="lg" disabled={saving || !pick} onClick={addItem} />
        </div>
      </div>

      {isEditing && (
        <InlineNotice variant="info">
          <p className="text-xs">
            {t('billiard_tables.packages.edit_note', {
              defaultValue: 'Changes apply to new sessions only. Bills that already used this package are not re-priced.',
            })}
          </p>
        </InlineNotice>
      )}

      {serverError && <p className="text-red-500 text-xs">{serverError}</p>}
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={saving ? () => {} : onClose}
      title={
        isEditing
          ? t('billiard_tables.packages.edit_title', { defaultValue: 'Edit package' })
          : t('billiard_tables.packages.new_title', { defaultValue: 'New package' })
      }
      size="small"
      content={fields}
      actions={
        <div className="flex gap-4">
          <Button
            label={saving ? t('btn.saving') : isEditing ? t('btn.update') : t('btn.save')}
            onClick={handleSubmit}
            disabled={saving}
            className="min-w-[150px]"
            rounded="lg"
          />
          <Button
            label={t('btn.cancel')}
            variant="secondary"
            onClick={onClose}
            disabled={saving}
            className="min-w-[150px]"
            rounded="lg"
          />
        </div>
      }
    />
  );
};

export default PackageFormModal;
