// src/components/Product/ProductManagementPage.tsx
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { IconCirclePlus } from "@tabler/icons-react";
import { ProductList } from "./components/ProductList";
import PageTitle from "../common/PageTitle";
import Button from "../common/Button";
import SideContentPanel from "../common/SideContentPanel";
import { useSideContent } from "../../hooks/useSideContent";
import useHasAnyRole from "../../hooks/useHasAnyRole";
import { MANAGER_ROLES } from "../../config/roleAccess";
import ProductForm from "./components/ProductForm";

type PanelState =
    | { mode: "add" }
    | { mode: "edit"; productId: number }
    | { mode: "view"; productId: number }
    | null;

const ProductManagementPage: React.FC = () => {
    const { sideOpen, openSide, closeSide } = useSideContent();
    const { t } = useTranslation();
    // Staff can only view; the server enforces the same rule.
    const canEdit = useHasAnyRole(MANAGER_ROLES);

    // ✅ NEW: store state instead of JSX
    const [panel, setPanel] = useState<PanelState>(null);


    const handleAddProduct = () => {
        setPanel({ mode: "add" });
        openSide(null); // just open panel
    };

    const handleEditProduct = (productId: number) => {
        setPanel({ mode: "edit", productId });
        openSide(null); // just open panel
    };

    const handleViewProduct = (productId: number) => {
        setPanel({ mode: "view", productId });
        openSide(null);
    };

    const handleClose = () => {
        closeSide();
        setPanel(null);
    };


    return (
        <div className="">
            <PageTitle
                title={t("products.page_title")}
                subtitle={t("products.sub_title")}
                actions={canEdit && (
                    <Button
                        type="button"
                        label={t("btn.add_product")}
                        onClick={handleAddProduct}
                        variant="secondary"
                        icon={<IconCirclePlus size={16} className="text-gray-500" />}
                        iconPosition='left'
                        rounded='lg'
                    />
                )}
            />
            <div className="mx-auto">
                <ProductList onView={handleViewProduct} canEdit={canEdit} onEdit={handleEditProduct} />
            </div>
            {/* ✅ Slide-in side panel */}
            {/* ✅ Render ProductForm HERE (stable) */}
            <SideContentPanel
                open={sideOpen}
                onClose={handleClose}
                // title={
                //     panel?.mode === "add"
                //         ? t("products.side_panel.add_product")
                //         : panel?.mode === "edit"
                //             ? t("products.side_panel.edit_product")
                //             : ""
                // }
                title={
                    panel?.mode === "add"
                        ? t("products.side_panel.add_product")
                        : panel?.mode === "edit"
                            ? t("products.side_panel.edit_product")
                            : panel?.mode === "view"
                                ? t("products.side_panel.view_product")
                                : ""
                }
            >
                {panel && (
                    <ProductForm
                        // key={panel.mode + (panel as any).productId} // ✅ prevent stale data
                        // mode={panel.mode}
                        // productId={
                        //     panel.mode === "edit" ? panel.productId : undefined
                        // }
                        key={panel.mode + (panel.mode === "add" ? "" : panel.productId)}
                        mode={panel.mode}
                        productId={
                            panel.mode === "add" ? undefined : panel.productId
                        }
                        onSuccess={handleClose}
                        onCancel={handleClose}
                    />
                )}
            </SideContentPanel>

        </div>
    );
};

export default ProductManagementPage;
