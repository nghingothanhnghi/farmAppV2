// src/components/billiard/components/PricingQuotePanel.tsx
// "Preview price": calls GET /billiard/pricing-rules/quote. Writes nothing.
import React, { useState } from 'react';
import { IconSportBillard, IconTimeDuration30 } from '@tabler/icons-react';
import Button from '../../common/Button';
import ContentList from '../../common/contentList/ContentList';
import ContentListItem from '../../common/contentList/ContentListItem';
import ListItemText from '../../common/contentList/ListItemText';
import { FormGroup, FloatingLabelInput, FloatingLabelSelect } from '../../common/Form';
import { billiardService } from '../../../services/billiard_service';
import { usePackages } from '../../../hooks/usePackages';
import { formatDateTime } from '../../../utils/formatters';
import { DEFAULT_CURRENCY, billiardErrorMessage, formatDuration, formatMoneyString } from '../../../utils/billiard';
import { describePricingParams, getBillingPolicyLabel } from '../../../utils/pricing';
import type { BilliardTable, PricingQuote } from '../../../models/interfaces/Billiard';

interface Props {
  tables: BilliardTable[];
}

const PricingQuotePanel: React.FC<Props> = ({ tables }) => {
  const [tableId, setTableId] = useState('');
  const [minutes, setMinutes] = useState('60');
  const [packageId, setPackageId] = useState(''); // '' = priced by the rule, no package
  const { packages } = usePackages();
  const [at, setAt] = useState(''); // datetime-local, no timezone = club-local
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quote, setQuote] = useState<PricingQuote | null>(null);

  const run = async () => {
    const tid = Number(tableId);
    if (!tableId || !Number.isFinite(tid)) return setError('Choose a table.');
    if (!/^\d+$/.test(minutes.trim()) || Number(minutes) < 1) return setError('Minutes must be a whole number of at least 1.');
    setLoading(true);
    setError(null);
    try {
      setQuote(await billiardService.getPricingQuote({
        table_id: tid,
        minutes: Number(minutes),
        at: at || undefined,
        package_id: packageId ? Number(packageId) : undefined,
      }));
    } catch (err) {
      setQuote(null);
      setError(billiardErrorMessage(err, 'Could not get a price preview'));
    } finally {
      setLoading(false);
    }
  };

  const currency = quote?.currency ?? DEFAULT_CURRENCY;
  const paramsText = describePricingParams(quote?.params);

  return (
    <div className="p-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FloatingLabelSelect
          id="quote_table"
          name="quote_table"
          label="Table"
          value={tableId}
          className="w-full"
          onChange={(e) => setTableId(e.target.value)}
          icon={<IconSportBillard size={18} />}
          iconPosition="left"
          required
        >
          <option value="" disabled>
            Select a table
          </option>
          {tables.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </FloatingLabelSelect>
        <FloatingLabelInput
          id="quote_minutes"
          name="quote_minutes"
          type="text"
          label="Minutes played"
          inputMode="numeric"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          icon={<IconTimeDuration30 size={18} />}
          iconPosition="left"
        />
        {packages.length > 0 && (
          <FloatingLabelSelect
            id="quote_package"
            name="quote_package"
            label="Package (optional)"
            value={packageId}
            className="w-full sm:col-span-2"
            onChange={(e) => setPackageId(e.target.value)}
          >
            <option value="">No package (price by rule)</option>
            {packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatDuration(p.duration_minutes)}
              </option>
            ))}
          </FloatingLabelSelect>
        )}
        <FormGroup className="space-y-1 sm:col-span-2">
          <FloatingLabelInput
            id="quote_at"
            name="quote_at"
            type="datetime-local"
            label="Start at (optional)"
            inputMode="numeric"
            value={at}
            onChange={(e) => setAt(e.target.value)}
            alwaysFloat
          />
          <p className="text-[0.625rem] text-gray-500 dark:text-gray-400">Club-local time. Empty = now.</p>
        </FormGroup>
      </div>
      <div className="flex">
        <Button label={loading ? 'Calculating...' : 'Preview price'} rounded="lg" disabled={loading} onClick={run} />
      </div>

      {error && <p className="text-red-500 text-xs">{error}</p>}
      {quote && (
        <ContentList className="text-sm">
          <ContentListItem
            left={<ListItemText title="Priced for" />}
            right={formatDateTime(quote.at)}
          />
          <ContentListItem
            left={<ListItemText title="Rule" />}
            right={quote.rule_name || 'No rule matched (table rate)'}
          />
          {quote.rule_type && (
            <ContentListItem
              left={<ListItemText title="Billing" />}
              right={`${getBillingPolicyLabel(quote.rule_type)}${paramsText ? ` · ${paramsText}` : ''}`}
            />
          )}
          {quote.hourly_rate != null && quote.hourly_rate !== '' && (
            <ContentListItem
              left={<ListItemText title="Rate" />}
              right={`${formatMoneyString(quote.hourly_rate, currency)} / h`}
            />
          )}
          {quote.package_name && (
            <ContentListItem
              left={<ListItemText title="Package" />}
              right={`${quote.package_name}${quote.package_minutes != null ? ` · ${formatDuration(quote.package_minutes)}` : ''}${quote.package_price != null ? ` · ${formatMoneyString(quote.package_price, currency)}` : ''
                }`}
            />
          )}
          {Number(quote.overtime_minutes ?? 0) > 0 && (
            <ContentListItem
              left={<ListItemText title="Extra time (billed by the rule)" />}
              right={formatDuration(Number(quote.overtime_minutes))}
            />
          )}
          <ContentListItem
            left={<ListItemText title={`Table fee (${quote.minutes} min)`} />}
            right={
              <span className="text-base font-bold">
                {formatMoneyString(quote.fee, currency)}
              </span>
            }
          />
        </ContentList>
      )}
    </div>
  );
};

export default PricingQuotePanel;
