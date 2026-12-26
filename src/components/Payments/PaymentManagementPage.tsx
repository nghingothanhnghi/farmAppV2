// src/components/Payments/PaymentManagementPage.tsx
import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAlert } from "../../contexts/alertContext";
import { paymentService } from "../../services/paymentService";
import type { PaymentOut, PaymentStatus } from "../../models/interfaces/Payment";
import PageTitle from "../common/PageTitle";
import DataGrid from "../common/dataGrid/dataGrid";
import Button from "../common/Button";
import Badge from "../common/Badge";
import DropdownButton from "../common/DropdownButton";
import Modal from "../common/Modal";
import LinearProgress from "../common/LinearProgress";
import { IconAlertCircle, IconEye, IconReceiptRefund, IconCirclePlus } from "@tabler/icons-react";
import { useAuth } from '../../contexts/authContext';
import PaymentTabs from "./components/PaymentTabs";
import useHasAnyRole from "../../hooks/useHasAnyRole";
import SideContentPanel from "../common/SideContentPanel";
import { useSideContent } from "../../hooks/useSideContent";
import { formatCurrency } from "../../utils/formatters";
import { parseApiErrors } from "../../utils/errorUtils";
import { useLocation } from "react-router";

const STATUS_VARIANTS = {
    pending: "warning",
    completed: "success",
    failed: "danger",
    refunded: "secondary",
} as const satisfies Record<PaymentStatus, string>;

/** Only a completed Stripe payment can be refunded through the API. */
const canRefund = (payment: PaymentOut) =>
    payment.status === "completed" && payment.provider === "stripe";

const PaymentManagementPage: React.FC = () => {
    const { t } = useTranslation();
    const location = useLocation();
    const { user } = useAuth();
    const { setAlert } = useAlert();
    const isSuperAdmin = useHasAnyRole(["super_admin"]);
    const [payments, setPayments] = useState<PaymentOut[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [confirmModalOpen, setConfirmModalOpen] = useState(false);
    const [selectedPayment, setSelectedPayment] = useState<PaymentOut | null>(null);
    const [refunding, setRefunding] = useState(false);
    const refundingRef = useRef(false);

    const sideContent = useSideContent();
    const [initialPayment, setInitialPayment] = useState<PaymentOut | undefined>(undefined);

    useEffect(() => {
        // When the user arrives from the cart, open the panel
        if (location.state?.fromCart) {
            openPaymentTabs();
        }
    }, [location.state]);

    const fetchPayments = useCallback(async () => {
        if (!user) return;

        setLoadError(null);
        try {
            const results = isSuperAdmin
                ? await paymentService.listAllPayments()
                : (await paymentService.getPaymentsByUser(user.id)).results;
            setPayments(results);
        } catch (err) {
            console.error("Failed to fetch payments:", err);
            const { message } = parseApiErrors(err);
            setLoadError(message);
            setAlert({ message: `Failed to fetch payments: ${message}`, type: "error" });
        } finally {
            setLoading(false);
        }
    }, [user, isSuperAdmin, setAlert]);

    useEffect(() => {
        fetchPayments();
    }, [fetchPayments]);

    const handleStatusChange = async (paymentId: number, newStatus: PaymentStatus) => {
        try {
            const updated = await paymentService.updatePayment(paymentId, { status: newStatus });
            setPayments((prev) =>
                prev.map((p) => (p.id === paymentId ? { ...p, status: updated.status } : p))
            );
            setAlert({ message: `Payment status updated to ${updated.status}`, type: "success" });
        } catch (err) {
            console.error("Failed to update status:", err);
            setAlert({ message: `Failed to update status: ${parseApiErrors(err).message}`, type: "error" });
        }
    };

    const closeRefundModal = () => {
        if (refundingRef.current) return;
        setConfirmModalOpen(false);
        setSelectedPayment(null);
    };

    const handleRefund = async () => {
        if (!selectedPayment || refundingRef.current) return;
        refundingRef.current = true;
        setRefunding(true);
        try {
            const updated = await paymentService.refundStripePayment(selectedPayment.reference_id);
            setPayments((prev) =>
                prev.map((p) => (p.id === selectedPayment.id ? { ...p, status: updated.status } : p))
            );
            setAlert({
                message: `Payment ${selectedPayment.reference_id} refunded.`,
                type: "success",
            });
            setConfirmModalOpen(false);
            setSelectedPayment(null);
        } catch (err) {
            // Keep the dialog open so the user can retry or cancel
            console.error("Refund failed:", err);
            setAlert({ message: `Refund failed: ${parseApiErrors(err).message}`, type: "error" });
        } finally {
            refundingRef.current = false;
            setRefunding(false);
        }
    };

    const handlePaymentCreated = (payment: PaymentOut) => {
        setPayments((prev) => [payment, ...prev]);
        setAlert({ message: `Payment #${payment.reference_id ?? payment.id} created!`, type: "success" });
    };

    const openPaymentTabs = (payment?: PaymentOut) => {
        setInitialPayment(payment);
        sideContent.openSide();
    };

    const columnDefs = useMemo(
        () => [
            { headerName: t("dataGrid.headerName.reference"), field: "reference_id", flex: 1 },
            { headerName: t("dataGrid.headerName.provider"), field: "provider", flex: 1 },
            {
                headerName: t("dataGrid.headerName.amount"),
                field: "amount",
                flex: 1,
                valueFormatter: (params: any) => {
                    const amount = Number(params.value);
                    const currency = params.data?.currency || "";
                    return `${formatCurrency(amount)} ${currency}`;
                },
            },
            {
                headerName: t("dataGrid.headerName.status"),
                field: "status",
                width: 140,
                cellRenderer: ({ value }: { value: PaymentStatus }) => (
                    <Badge label={value} variant={STATUS_VARIANTS[value] ?? "gray"} />
                ),
            },
            {
                headerName: "",
                field: "actions",
                pinned: "right",
                filter: false,
                sortable: false,
                resizable: false,
                width: 250,
                cellRenderer: ({ data }: { data: PaymentOut }) => (
                    <div className="flex items-center gap-2 justify-center h-full">
                        <Button
                            icon={<IconEye size={16} stroke={1.5} />}
                            iconOnly
                            variant="secondary"
                            onClick={() => openPaymentTabs(data)}
                            label="View"
                            size='xs'
                            rounded="full"
                            className='bg-transparent'
                        />
                        <DropdownButton
                            label="Set Status"
                            variant="secondary"
                            size="xs"
                            items={[
                                { label: "Pending", value: "pending", disabled: data.status === "pending" },
                                { label: "Completed", value: "completed", disabled: data.status === "completed" },
                                { label: "Failed", value: "failed", disabled: data.status === "failed" },
                                { label: "Refunded", value: "refunded", disabled: data.status === "refunded" },
                            ]}
                            onSelect={(item) => handleStatusChange(data.id, item.value as PaymentStatus)}
                        />
                        <Button
                            icon={<IconReceiptRefund size={16} stroke={1.5} />}
                            iconOnly
                            label="Refund"
                            variant="secondary"
                            size="xs"
                            disabled={!canRefund(data)}
                            onClick={() => {
                                setSelectedPayment(data);
                                setConfirmModalOpen(true);
                            }}
                            rounded="full"
                        />
                    </div>
                ),
            },
        ],
        [t]
    );

    if (loading) {
        return <LinearProgress position="absolute" thickness="h-1" duration={3000} />;
    }

    return (
        <div className="flex flex-col h-full min-h-0">
            <PageTitle
                title={t("payment.payment_title")}
                subtitle={t("payment.payment_description")}
                actions={(
                    <Button
                        type="button"
                        label={t('btn.new_payment')}
                        onClick={() => openPaymentTabs()}
                        variant="secondary"
                        icon={<IconCirclePlus size={16} className="text-gray-500" />}
                        iconPosition='left'
                        rounded='lg'
                    />
                )}
            />

            <SideContentPanel
                title="Payment Detail"
                open={sideContent.sideOpen}
                onClose={sideContent.closeSide}
            >
                <PaymentTabs
                    onPaymentCreated={handlePaymentCreated}
                    initialPayment={initialPayment}
                    onAllTabsClosed={() => sideContent.closeSide()}
                    onCartEmpty={() => sideContent.closeSide()}
                />
            </SideContentPanel>

            {loadError && (
                <div role="alert" className="mb-3 flex items-center gap-3 text-sm text-red-600">
                    <span>{loadError}</span>
                    <Button label="Retry" variant="secondary" size="xs" rounded="lg" onClick={fetchPayments} />
                </div>
            )}

            <div style={{ flex: '1 1 auto', minHeight: 0 }}>
                <DataGrid
                    rowData={payments}
                    columnDefs={columnDefs}
                    pagination
                    paginationPageSize={10}
                    height="auto"
                />
            </div>

            <Modal
                showCloseButton={false}
                size="xsmall"
                isOpen={confirmModalOpen}
                onClose={closeRefundModal}
                content={
                    <div className="text-sm px-10 pt-6 pb-10 text-center">
                        <IconAlertCircle size={64} className="text-red-500 mb-4 mx-auto" />
                        Are you sure you want to refund{" "}
                        <strong>
                            {selectedPayment
                                ? `${formatCurrency(Number(selectedPayment.amount))} ${selectedPayment.currency}`
                                : ""}
                        </strong>{" "}
                        for payment <strong>{selectedPayment?.reference_id}</strong>?
                    </div>
                }
                actions={
                    <div className="flex gap-4">
                        <Button
                            label={refunding ? "Refunding..." : t('btn.yes_refund')}
                            variant="danger"
                            onClick={handleRefund}
                            disabled={refunding}
                            className="min-w-[150px]"
                            rounded="lg"
                        />
                        <Button
                            label={t('btn.cancel')}
                            variant="secondary"
                            onClick={closeRefundModal}
                            disabled={refunding}
                            className="min-w-[150px]"
                            rounded="lg"
                        />
                    </div>
                }
            />
        </div>
    );
};

export default PaymentManagementPage;