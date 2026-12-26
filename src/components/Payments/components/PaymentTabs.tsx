// src/components/payment/PaymentTabs.tsx
import React, { useState, useEffect } from "react";
import Tabs from "../../common/Tabs";
import Button from "../../common/Button";
import OrderForm from "./OrderForm";
import { IconPencil, IconPlus, IconX } from "@tabler/icons-react";

interface PaymentTab {
  id: string;
  label: string;
  type: "create" | "view" | "edit";
  data?: any; // Payment data if viewing/editing
  saved?: boolean; // Form has saved and is showing its success screen
}

/** Turns a tab into the read-only view of its payment */
const toViewTab = (tab: PaymentTab): PaymentTab => ({
  id: `view-${tab.data.id}`,
  label: `#${tab.data.reference_id ?? tab.data.id}`,
  type: "view",
  data: tab.data,
});

interface PaymentTabsProps {
  onPaymentCreated?: (payment: any) => void; // <-- add this
  initialPayment?: any; // 👈 payment to open initially
  onAllTabsClosed?: () => void;
  onCartEmpty?: () => void;
}

const PaymentTabs: React.FC<PaymentTabsProps> = ({ onPaymentCreated, initialPayment, onAllTabsClosed, onCartEmpty }) => {
  // ✅ Initialize based on initialPayment
  const [tabs, setTabs] = useState<PaymentTab[]>(() =>
    initialPayment
      ? [
        {
          id: `view-${initialPayment.id}`,
          label: `#${initialPayment.reference_id ?? initialPayment.id}`,
          type: "view",
          data: initialPayment,
        },
      ]
      : [{ id: "new", label: "#Draft", type: "create" }]
  );
  const [activeTab, setActiveTab] = useState<string>(() =>
    initialPayment ? `view-${initialPayment.id}` : "new"
  );


  useEffect(() => {
    if (initialPayment) {
      openViewTab(initialPayment);
    }
  }, [initialPayment]);

  /** Store the saved payment, but keep the form mounted so its success screen shows */
  const markSaved = (id: string, payment: any) => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, data: payment, label: `#${payment.reference_id ?? payment.id}`, saved: true }
          : t
      )
    );
  };

  /** Switch tabs; a saved form that is left behind becomes a view tab */
  const selectTab = (id: string) => {
    setTabs((prev) => prev.map((t) => (t.saved && t.id !== id ? toViewTab(t) : t)));
    setActiveTab(id);
  };

  /** "View payment" on the success screen */
  const showSaved = (id: string) => {
    const tab = tabs.find((t) => t.id === id);
    if (!tab?.saved) return;
    const view = toViewTab(tab);
    setTabs((prev) => prev.map((t) => (t.id === id ? view : t)));
    setActiveTab(view.id);
  };

  const openViewTab = (payment: any) => {
    const viewId = `view-${payment.id}`;
    const editId = `edit-${payment.id}`;

    setTabs((prev) => {
      // If already have a view tab, just activate
      if (prev.some((t) => t.id === viewId)) {
        setActiveTab(viewId);
        return prev;
      }

      // If currently an edit tab, convert it back to view
      if (prev.some((t) => t.id === editId)) {
        return prev.map((t) =>
          t.id === editId
            ? {
              ...t,
              id: viewId,
              label: `#${payment.reference_id ?? payment.id}`,
              type: "view",
              data: payment,
            }
            : t
        );
      }

      // Otherwise create a fresh view tab
      return [
        ...prev,
        {
          id: viewId,
          label: `#${payment.reference_id ?? payment.id}`,
          type: "view",
          data: payment,
        },
      ];
    });

    setActiveTab(viewId);
  };

  const openEditTab = (payment: any) => {
    const viewId = `view-${payment.id}`;
    const editId = `edit-${payment.id}`;

    setTabs((prev) => {
      let updatedTabs = [...prev];

      // 🔹 Remove current view tab if open
      updatedTabs = updatedTabs.filter((t) => t.id !== viewId);

      // 🔹 If we already have an edit tab, just activate it
      if (updatedTabs.some((t) => t.id === editId)) {
        setActiveTab(editId);
        return updatedTabs;
      }

      // 🔹 Add a new edit tab
      updatedTabs.push({
        id: editId,
        label: `#${payment.reference_id ?? payment.id} (edit)`,
        type: "edit",
        data: payment,
      });

      setActiveTab(editId);
      return updatedTabs;
    });
  };

  const closeTab = (id: string) => {
    const index = tabs.findIndex((t) => t.id === id);
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);

    // ✅ If no tabs left, trigger parent close
    if (remaining.length === 0) {
      onAllTabsClosed?.();
      return;
    }

    // Closing the active tab moves to its right neighbour, or the left one at the end
    if (activeTab === id) {
      setActiveTab(remaining[Math.min(index, remaining.length - 1)].id);
    }
  };

  const openNewTab = () => {
    const id = `new-${Date.now()}`;
    setTabs((prev) => [...prev, { id, label: "#Draft", type: "create" }]);
    selectTab(id);
  };

  const tabItems = tabs.map((tab) => ({
    id: tab.id,
    label: (
      <div className="flex min-w-0 items-center gap-2">
        <span className="block max-w-[80px] truncate" title={tab.label}>{tab.label}</span>
        <span
          onClick={(e) => {
            e.stopPropagation();
            closeTab(tab.id);
          }}
          className="text-gray-400 hover:text-red-500 shrink-0"
        >
          <IconX size={14} />
        </span>
      </div>
    ),
    content:
      tab.type === "create" ? (
        <OrderForm
          key={tab.id} // each tab gets its own form state
          onDone={() => showSaved(tab.id)}
          onCreated={(payment) => {
            markSaved(tab.id, payment);
            // 🔥 Notify parent (PaymentManagementPage)
            onPaymentCreated?.(payment);
          }}
          onCartEmpty={onCartEmpty}
        />
      ) : tab.type === "view" ? (
        <div>
          <h2 className="text-xl font-bold">
            Payment #{tab.data.reference_id ?? tab.data.id}
          </h2>
          <p>Amount: {tab.data.amount}</p>
          <p>Status: {tab.data.status}</p>
          <button
            className="mt-2 text-blue-500 underline"
            onClick={() => openEditTab(tab.data)}
          >
            <IconPencil size={14} className="inline mr-1" /> Edit
          </button>
        </div>
      ) : (
        <OrderForm
          key={tab.id}
          onDone={() => showSaved(tab.id)}
          mode="edit"
          initialData={tab.data}
          onUpdated={(updated) => markSaved(tab.id, updated)}
          onCartEmpty={onCartEmpty}
        />
      ),
  }));

  return (
      <Tabs
        tabs={tabItems}
        activeTab={activeTab}
        onTabChange={selectTab}
        variant="pill"
        className="px-4 bg-gray-200 dark:bg-gray-800"
        equalWidth={false}
        rounded={false}
        rightActions={
          <Button
            label="New"
            icon={<IconPlus size={16} />}
            variant="primary"
            size="sm"
            rounded="md"
            onClick={openNewTab}
          />
        }
      />
  );
};

export default PaymentTabs;
