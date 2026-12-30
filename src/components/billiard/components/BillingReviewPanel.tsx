// src/components/billiard/components/BillingReviewPanel.tsx
// Screen 13, "List": sessions that still need a billing decision. Shown only to users who may view it.
import React from 'react';
import { IconAlertTriangle } from '@tabler/icons-react';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import ContentList from '../../common/contentList/ContentList';
import ContentListItem from '../../common/contentList/ContentListItem';
import ListItemText from '../../common/contentList/ListItemText';
import { formatDateTime } from '../../../utils/formatters';
import { DEFAULT_CURRENCY, formatMoneyString } from '../../../utils/billiard';
import type { BillingReviewItem } from '../../../models/interfaces/Billiard';

interface Props {
  items: BillingReviewItem[];
  onOpen: (sessionId: number) => void;
}

const BillingReviewPanel: React.FC<Props> = ({ items, onOpen }) => {
  if (items.length === 0) return null;

  return (
    <section
      aria-label="Needs billing review"
      className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-3 dark:border-amber-900 dark:bg-amber-950/30"
    >
      <div className="flex items-center gap-2">
        <IconAlertTriangle size={18} className="text-amber-600 dark:text-amber-300" />
        <h2 className="text-sm font-medium text-amber-900 dark:text-amber-100">Needs billing review</h2>
        <Badge label={String(items.length)} variant="warning" size="xsmall" />
      </div>
      <p className="text-xs text-amber-800 dark:text-amber-200">
        A table controller asked for a package the server could not apply. These sessions cannot be paid until a decision is made.
      </p>
      <ContentList className='divide-amber-200 dark:divide-amber-900'>
        {items.map((it) => (
          <ContentListItem
            key={it.session_id}
            className="py-1.5"
            left={
              <ListItemText
                title={
                  <>
                    {it.table_name} · #{it.session_id}
                  </>
                }
                description={
                  <>
                    {it.reason ?? 'Package could not be applied'}
                    {it.requested_package_id != null ? ` · requested package #${it.requested_package_id}` : ''}
                    {` · ${formatDateTime(it.start_time)}`}
                  </>
                }
              />
            }
            right={
              <>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {formatMoneyString(it.grand_total, DEFAULT_CURRENCY)}
                </span>
                <Button label="Review" variant="secondary" size="sm" rounded="lg" onClick={() => onOpen(it.session_id)} />
              </>
            }
            rightClassName="text-xs text-gray-800 dark:text-gray-100 shrink-0"
          />
        ))}
      </ContentList>
    </section>
  );
};

export default BillingReviewPanel;
