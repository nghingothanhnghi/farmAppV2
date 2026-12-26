// src/components/Payments/components/OrderForm.tsx
import React, { useState, useEffect, useRef } from "react";
import { formatCurrency, parseLocaleNumber } from "../../../utils/formatters";
import { parseApiErrors } from "../../../utils/errorUtils";
import WizardLayout from "../../common/WizardLayout";
import { useAuth } from "../../../contexts/authContext";
import { useAlert } from "../../../contexts/alertContext";
import { paymentService } from "../../../services/paymentService";
import type { PaymentCreate } from "../../../models/interfaces/Payment";
import { FormGroup, FormLabel, FormInput, FormSelect } from "../../common/Form";
import InlineNotice from "../../common/InlineNotice";
import Button from "../../common/Button";
import { useCart } from "../../../contexts/cartContext";
import CartItemList from "../../common/cart/CartItemList";
import CartSummary from "../../common/cart/CartSummary";

interface OrderFormProps {
  onCreated?: (payment: any) => void;
  mode?: "create" | "edit";
  initialData?: any;
  onUpdated?: (payment: any) => void;
  onCartEmpty?: () => void;
  /** Called from the success screen when the user wants to see the saved payment */
  onDone?: () => void;
}

const OrderForm: React.FC<OrderFormProps> = ({ onCreated, mode = "create", initialData, onUpdated, onCartEmpty, onDone }) => {
  const { user, isAuthenticated, setShowLoginModal } = useAuth();
  const { setAlert } = useAlert();
  const { items, totalAmount, clearCart } = useCart();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [order, setOrder] = useState<Partial<PaymentCreate & { status?: string; extra_metadata?: any }>>({
    client_id: initialData?.client_id || "",
    provider: initialData?.provider || "manual",
    amount: initialData?.amount || 0,
    currency: initialData?.currency || "VND",
    status: initialData?.status || "pending",
    extra_metadata: initialData?.extra_metadata || {},
  });
  const [confirmation, setConfirmation] = useState<any>(null);

  // Blocks a second submit before React has re-rendered
  const submittingRef = useRef(false);
  // Lets us tell "cart was just emptied" apart from "cart was already empty"
  const previousItemCount = useRef(items.length);

  // Sync the order amount with the cart when creating a payment
  useEffect(() => {
    const previousCount = previousItemCount.current;
    previousItemCount.current = items.length;

    if (mode !== "create") return;

    if (items.length === 0) {
      // Opened with an empty cart: keep the panel open for manual entry.
      // submittingRef: we emptied the cart ourselves after a successful payment.
      if (previousCount === 0 || submittingRef.current) return;

      setOrder(prev => ({ ...prev, amount: 0, extra_metadata: {} }));
      onCartEmpty?.();
      return;
    }

    setOrder(prev => ({
      ...prev,
      amount: totalAmount,
      extra_metadata: {
        ...prev.extra_metadata,
        cart_items: items.map(i => ({
          id: i.id,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          total: i.total,
        })),
      },
    }));
  }, [items, totalAmount, mode]);

  /** Returns true when the payment was saved. */
  const submit = async (): Promise<boolean> => {
    if (!isAuthenticated || !user) {
      setShowLoginModal(true);
      return false;
    }
    if (submittingRef.current) return false;

    submittingRef.current = true;
    setLoading(true);
    setSubmitError(null);

    let succeeded = false;
    try {
      if (mode === "edit" && initialData) {
        const updated = await paymentService.updatePayment(initialData.id, {
          status: order.status || initialData.status,
          extra_metadata: order.extra_metadata || initialData.extra_metadata,
        });
        setConfirmation(updated);
        onUpdated?.(updated);
      } else {
        const created = await paymentService.createPayment({
          ...order,
          user_id: user.id,
          client_id: order.client_id ?? "default-client",
          provider: order.provider ?? "manual",
          amount: Number(order.amount),
        } as PaymentCreate);
        setConfirmation(created);
        onCreated?.(created);
        clearCart();
      }
      succeeded = true;
      return true;
    } catch (err: any) {
      const message =
        err?.response?.status === 403
          ? "You don't have permission to do this. Please contact an administrator."
          : parseApiErrors(err).message;
      setSubmitError(message);
      setAlert({ type: "error", message });
      return false;
    } finally {
      setLoading(false);
      // Stay locked after success so the same order can't be sent twice
      if (!succeeded) submittingRef.current = false;
    }
  };

  const goNext = async () => {
    if (currentStep === steps.length - 1) return;

    // The step before the last one submits
    if (currentStep === steps.length - 2 && !(await submit())) return;

    setCurrentStep((prev) => prev + 1);
  };

  const goBack = () => {
    setSubmitError(null);
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const steps = [
    {
      title: "Order Details",
      component: (
        <div className="space-y-4 p-4">
          {mode === "create" && (
            <>
              <CartItemList showControls={false} />
              <CartSummary />
            </>
          )}
          <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
            <div className='space-y-1'>
              <FormLabel htmlFor="client_id">Client ID</FormLabel>
            </div>
            <FormInput
              id="client_id"
              type="text"
              value={order.client_id ?? ""}
              onChange={(e) => setOrder({ ...order, client_id: e.target.value })}
            />
          </FormGroup>
          <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
            <div className='space-y-1'>
              <FormLabel htmlFor="provider">Provider</FormLabel>
            </div>
            <FormSelect
              id="provider"
              value={order.provider ?? "manual"}
              onChange={(e) => setOrder({ ...order, provider: e.target.value })}
            >
              <option value="manual">Manual</option>
              <option value="stripe">Stripe</option>
              <option value="paypal">PayPal</option>
            </FormSelect>
          </FormGroup>
          <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
            <div className='space-y-1'>
              <FormLabel htmlFor="amount">Amount</FormLabel>
            </div>
            <div className="flex items-center gap-2">
              <FormInput
                id="amount"
                type="text"
                inputMode="decimal"
                value={order.amount ? formatCurrency(order.amount) : ""}
                onChange={(e) => setOrder({ ...order, amount: parseLocaleNumber(e.target.value) })}
                className="flex-1"
                placeholder="Enter amount"
              />
              <FormInput
                id="currency"
                type="text"
                value={order.currency ?? "VND"}
                onChange={(e) => setOrder({ ...order, currency: e.target.value })}
                className="w-24 text-center"
                placeholder="VND"
              />
            </div>
          </FormGroup>
          {mode === "edit" && (
            <FormGroup className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
              <div className='space-y-1'>
                <FormLabel htmlFor="status">Status</FormLabel>
              </div>
              <FormSelect
                id="status"
                value={order.status ?? "pending"}
                onChange={(e) => setOrder({ ...order, status: e.target.value })}
              >
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </FormSelect>
            </FormGroup>
          )}
        </div>
      ),
    },
    {
      title: "Review",
      // No Back/Next while the request is running
      hideBack: loading,
      hideNext: loading,
      component: (
        <div className="space-y-4 p-4">
          <p><strong>Client:</strong> {order.client_id || "N/A"}</p>
          <p><strong>Provider:</strong> {order.provider}</p>
          <p><strong>Amount:</strong> {order.amount
            ? `${formatCurrency(order.amount)} ${order.currency ?? ""}`
            : "N/A"}</p>
          {mode === "edit" && <p><strong>Status:</strong> {order.status}</p>}
          {!isAuthenticated && (
            <p className="text-red-500">⚠️ You must log in before confirming.</p>
          )}
          {loading && (
            <p role="status" className="text-sm text-gray-500">
              {mode === "edit" ? "Updating payment..." : "Creating order..."}
            </p>
          )}
          {submitError && (
            <InlineNotice variant="danger">
              {submitError} Press Next to try again.
            </InlineNotice>
          )}
        </div>
      ),
    },
    {
      title: "Confirmation",
      component: (
        <div className="space-y-4 text-center">
          {confirmation && (
            <>
              <h2 className="text-xl font-semibold text-green-600">
                ✅ {mode === "edit" ? "Payment Updated!" : "Order Created!"}
              </h2>
              <p>{mode === "edit" ? "Payment" : "Order"} ID: {confirmation.id}</p>
              <p>Status: {confirmation.status}</p>
              {onDone && (
                <Button label="View payment" variant="primary" rounded="lg" onClick={onDone} />
              )}
            </>
          )}
        </div>
      ),
      hideNav: true,
    },
  ];

  return (
    <WizardLayout
      steps={steps}
      currentStep={currentStep}
      goNext={goNext}
      goBack={goBack}
      navPosition="absolute"
    />
  );
};

export default OrderForm;
