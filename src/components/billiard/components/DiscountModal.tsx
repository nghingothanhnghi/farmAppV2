
// src/components/billiard/components/DiscountModal.tsx

import React, { useEffect, useState } from 'react';
import * as Yup from 'yup';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import InlineNotice from '../../common/InlineNotice';
import MoneyInput from '../../common/MoneyInput';
import Tabs from '../../common/Tabs';
import { IconCurrencyDong, IconPercentage } from '@tabler/icons-react';
import {
    FormGroup,
    FloatingLabelInput,
    FloatingLabelTextarea,
} from '../../common/Form';
import type { SessionDiscountPayload } from '../../../models/interfaces/Billiard';
import {
    discountSchema,
    isRemoval,
    type DiscountFormValues,
} from '../../../validation/discountValidation';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    busy: boolean;
    onSubmit: (data: SessionDiscountPayload) => Promise<unknown>;
    initialDiscount: {
        discount?: string;
        discount_percent?: string | null;
        discount_reason?: string | null;
    };
}

const DiscountModal: React.FC<Props> = ({
    isOpen,
    onClose,
    busy,
    onSubmit,
    initialDiscount,
}) => {
    type DiscountType = 'amount' | 'percent';
    const [discountType, setDiscountType] =
        useState<DiscountType>('amount');
    const [amount, setAmount] = useState('');
    const [percent, setPercent] = useState('');
    const [reason, setReason] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    const initialAmount = initialDiscount.discount;
    const initialPercent = initialDiscount.discount_percent;
    const initialReason = initialDiscount.discount_reason;

    useEffect(() => {
        if (!isOpen) return;

        const percent = Number(initialPercent ?? 0);
        const amount = Number(initialAmount ?? 0);
        const hasPercent = Number.isFinite(percent) && percent > 0;
        const hasAmount = Number.isFinite(amount) && amount > 0;

        setDiscountType(hasPercent ? 'percent' : 'amount');
        setAmount(!hasPercent && hasAmount ? String(amount) : '');
        setPercent(hasPercent ? String(percent) : '');
        setReason(initialReason ?? '');
        setErrors({});
    }, [isOpen, initialAmount, initialPercent, initialReason]);

    // useEffect(() => {
    //     if (!isOpen) return;

    //     const existingAmount = Number(initialDiscount.discount ?? 0);
    //     const existingPercent = Number(initialDiscount.discount_percent ?? 0);

    //     setAmount(existingAmount > 0 ? String(existingAmount) : '');
    //     setPercent(existingPercent > 0 ? String(existingPercent) : '');

    //     setDiscountType(existingPercent > 0 ? 'percent' : 'amount');
    //     setReason(initialDiscount.discount_reason ?? '');
    //     setErrors({});
    // }, [isOpen, initialDiscount]);

    const handleSubmit = async () => {
        const values: DiscountFormValues = {
            amount,
            percent,
            reason,
        };

        try {
            await discountSchema.validate(values, {
                abortEarly: false,
            });
        } catch (err) {
            if (err instanceof Yup.ValidationError) {
                const validationErrors: Record<string, string> = {};

                err.inner.forEach((item) => {
                    if (item.path && !validationErrors[item.path]) {
                        validationErrors[item.path] = item.message;
                    }
                });

                setErrors(validationErrors);
            }

            return;
        }

        setErrors({});

        // Removing a discount sends only `{ amount: 0 }`; a reason is not needed.
        const payload: SessionDiscountPayload = isRemoval(amount, percent)
            ? { amount: 0 }
            : {
                amount: amount === '' ? undefined : Number(amount),
                percent: percent === '' ? undefined : Number(percent),
                reason: reason.trim(),
            };

        const result = await onSubmit(payload);

        if (result) {
            onClose();
        }
    };

    const handleAmountChange = (value: string) => {
        const sanitized = value.replace(/\D/g, '');

        setAmount(sanitized);

        if (sanitized) {
            setPercent('');
        }

        setErrors((prev) => ({
            ...prev,
            amount: '',
            percent: '',
        }));
    };

    const handlePercentChange = (value: string) => {
        setPercent(value);

        if (value) {
            setAmount('');
        }

        setErrors((prev) => ({
            ...prev,
            amount: '',
            percent: '',
        }));
    };

    const handleTypeChange = (type: DiscountType) => {
        setDiscountType(type);
        setAmount('');
        setPercent('');

        setErrors((prev) => ({
            ...prev,
            amount: '',
            percent: '',
        }));
    };

    return (
        <Modal
            showCloseButton={false}
            size="small"
            isOpen={isOpen}
            onClose={busy ? () => { } : onClose}
            title="Apply discount"
            content={
                <div className="space-y-3 px-6 pb-5 text-sm">
                    <InlineNotice variant="info">
                        Enter an amount or percent, not both. A reason is required for a
                        non-zero discount. Enter amount 0 to remove it.
                    </InlineNotice>

                    {/* Discount type selector */}
                    <Tabs
                        variant="pill"
                        activeTab={discountType}
                        onTabChange={(id) => handleTypeChange(id as DiscountType)}
                        className="w-full"
                        tabs={[
                            {
                                id: 'amount',
                                label: 'Fixed amount',
                                icon: <IconCurrencyDong size={18} />,
                                content: null,
                            },
                            {
                                id: 'percent',
                                label: 'Percentage',
                                icon: <IconPercentage size={18} />,
                                content: null,
                            },
                        ]}
                    />

                    {/* Active discount input */}
                    <FormGroup className="space-y-1">
                        {discountType === 'amount' ? (
                            <MoneyInput
                                id="discount-value"
                                label="Discount amount (VND)"
                                placeholder="Enter discount amount"
                                value={amount}
                                onChange={handleAmountChange}
                                disabled={busy}
                            />
                        ) : (
                            <FloatingLabelInput
                                id="discount-value"
                                name="discount-value"
                                type="text"
                                inputMode="decimal"
                                label="Discount percentage (%)"
                                placeholder="Enter percentage"
                                value={percent}
                                onChange={(e) => handlePercentChange(e.target.value)}
                                alwaysFloat
                                disabled={busy}
                                className="w-full"
                            />
                        )}

                        {errors[discountType] && (
                            <p className="text-xs text-red-500">
                                {errors[discountType]}
                            </p>
                        )}
                    </FormGroup>


                    {/* Required reason */}
                    <FormGroup className="space-y-1">
                        <FloatingLabelTextarea
                            id="discount-reason"
                            label={isRemoval(amount, percent) ? 'Discount reason (not needed to remove)' : 'Discount reason'}
                            placeholder="Enter reason for discount"
                            value={reason}
                            onChange={(e) => {
                                setReason(e.target.value);
                                setErrors((prev) => ({
                                    ...prev,
                                    reason: '',
                                }));
                            }}
                            rows={3}
                            alwaysFloat
                            disabled={busy}
                            className="w-full"
                        />

                        {errors.reason && (
                            <p className="text-xs text-red-500">
                                {errors.reason}
                            </p>
                        )}
                    </FormGroup>

                </div>
            }
            actions={
                <div className="flex gap-3">
                    <Button
                        label={busy ? 'Saving...' : isRemoval(amount, percent) ? 'Remove discount' : 'Save discount'}
                        rounded="lg"
                        disabled={busy || (!amount && !percent)}
                        onClick={handleSubmit}
                    />

                    <Button
                        label="Cancel"
                        variant="secondary"
                        rounded="lg"
                        disabled={busy}
                        onClick={onClose}
                        className="min-w-[150px]"
                    />
                </div>
            }
        />
    );
};

export default DiscountModal;
