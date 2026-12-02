
// src/components/billiard/components/DiscountModal.tsx

import React, { useEffect, useState } from 'react';
import * as Yup from 'yup';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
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
}

const DiscountModal: React.FC<Props> = ({
    isOpen,
    onClose,
    busy,
    onSubmit,
}) => {
    type DiscountType = 'amount' | 'percent';
    const [discountType, setDiscountType] =
        useState<DiscountType>('amount');
    const [amount, setAmount] = useState('');
    const [percent, setPercent] = useState('');
    const [reason, setReason] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    // Reset the form whenever the modal opens.
    useEffect(() => {
        if (isOpen) {
            setAmount('');
            setPercent('');
            setDiscountType('amount');
            setReason('');
            setErrors({});
        }
    }, [isOpen]);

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
            size="xsmall"
            isOpen={isOpen}
            onClose={busy ? () => { } : onClose}
            title="Apply discount"
            content={
                <div className="space-y-3 px-6 py-5 text-sm">
                    <p>
                        Enter an amount or percent, not both. A reason is required for a
                        non-zero discount. Enter amount 0 to remove it.
                    </p>

                    {/* Discount type selector */}
                    {/* <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
                        <button
                            type="button"
                            onClick={() => handleTypeChange('amount')}
                            disabled={busy}
                            className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${discountType === 'amount'
                                ? 'bg-white text-cyan-700 shadow-sm dark:bg-gray-700 dark:text-cyan-300'
                                : 'text-gray-500 dark:text-gray-400'
                                }`}
                        >
                            Fixed amount (₫)
                        </button>

                        <button
                            type="button"
                            onClick={() => handleTypeChange('percent')}
                            disabled={busy}
                            className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${discountType === 'percent'
                                ? 'bg-white text-cyan-700 shadow-sm dark:bg-gray-700 dark:text-cyan-300'
                                : 'text-gray-500 dark:text-gray-400'
                                }`}
                        >
                            Percentage (%)
                        </button>
                    </div> */}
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
                        <FloatingLabelInput
                            id="discount-value"
                            name="discount-value"
                            type="text"
                            inputMode={discountType === 'amount' ? 'numeric' : 'decimal'}
                            label={
                                discountType === 'amount'
                                    ? 'Discount amount (VND)'
                                    : 'Discount percentage (%)'
                            }
                            placeholder={
                                discountType === 'amount'
                                    ? 'Enter discount amount'
                                    : 'Enter percentage'
                            }
                            value={discountType === 'amount' ? amount : percent}
                            onChange={(e) => {
                                if (discountType === 'amount') {
                                    handleAmountChange(e.target.value);
                                } else {
                                    handlePercentChange(e.target.value);
                                }
                            }}
                            alwaysFloat
                            disabled={busy}
                            className="w-full"
                        />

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
                    />
                </div>
            }
        />
    );
};

export default DiscountModal;
