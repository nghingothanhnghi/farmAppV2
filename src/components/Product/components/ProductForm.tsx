import React, { useEffect, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { generateSKU, generateVariantSKU } from "../../../utils/product";
import { generateDraftId } from "../../../utils/uuid";
import Form, { FormActions } from "../../common/Form";
import Button from "../../common/Button";
import type { Product, ProductCreate, ProductVariant } from "../../../models/interfaces/Product";
import { useAlert } from '../../../contexts/alertContext';
import { useProductContext } from "../../../contexts/productContext";
import ProductInfoForm from "./ProductInfoForm";
import ProductVariantsForm, {
    type DraftVariant,
} from "./ProductVariantsForm";

interface ProductFormProps {
    mode: "add" | "edit" | "view";
    productId?: number;
    onSuccess?: (product: Product) => void;
    onCancel?: () => void;
}

const ProductForm: React.FC<ProductFormProps> = ({ mode, productId, onSuccess, onCancel }) => {
    const { t } = useTranslation();

    const { setAlert } = useAlert();
    const { selectedProduct, actions, loading, variantSKUs } = useProductContext();

    const [formData, setFormData] = useState<ProductCreate>({
        name: "",
        description: "",
        base_price: 0,
        sku: "",
        is_active: true,
        image_url: "",
        variants: [],
    });

    const [imageFile, setImageFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const isViewMode = mode === "view";

    // Guards against double-submit, and remembers the product created in "add" mode
    // so a retry after a partial failure updates it instead of creating it again.
    const [submitting, setSubmitting] = useState(false);
    const [createdProductId, setCreatedProductId] = useState<number | null>(null);

    // SKUs of the variants that already belong to the product being edited.
    const ownSKUs = useMemo(
        () =>
            new Set(
                mode === "add"
                    ? []
                    : (selectedProduct?.variants || []).map((v) => v.sku).filter(Boolean) as string[]
            ),
        [selectedProduct, mode]
    );

    // SKUs used by OTHER products' variants (own variants excluded so editing never flags them).
    const takenElsewhere = useMemo(
        () => variantSKUs.filter((s) => !ownSKUs.has(s)),
        [variantSKUs, ownSKUs]
    );

    /* -------------------------------------------------- */
    /* Load + sync product                                 */
    /* -------------------------------------------------- */
    useEffect(() => {
        if ((mode === "edit" || mode === "view") && productId) {
            actions.fetchProduct(productId);
        }
    }, [mode, productId]);

    // Sync form data when selected product loads
    useEffect(() => {
        if (selectedProduct && (mode === "edit" || mode === "view")) {
            setFormData((prev) => {
                // prevent useless re-render
                if (prev.sku === selectedProduct.sku) return prev;

                return {
                    name: selectedProduct.name || "",
                    description: selectedProduct.description || "",
                    base_price: selectedProduct.base_price || 0,
                    sku: selectedProduct.sku || "",
                    is_active: selectedProduct.is_active ?? true,
                    image_url: selectedProduct.image_url || "",
                    variants: (selectedProduct.variants || []).map((v) => ({ ...v, saved: true })),
                };
            });

            // ✅ seed preview with the existing server image (if any)
            setPreviewUrl(selectedProduct.image_url || null);
        }
    }, [selectedProduct, mode]);

    // Auto-generate SKU when name changes (add mode only)
    useEffect(() => {
        if (mode === "add" && formData.name && !formData.sku) {
            setFormData(prev => ({
                ...prev,
                sku: generateSKU(prev.name)
            }));
        }
    }, [formData.name, formData.sku, mode]);

    // ✅ Cleanup any dangling blob URL when component unmounts
    useEffect(() => {
        return () => {
            if (previewUrl?.startsWith("blob:")) {
                URL.revokeObjectURL(previewUrl);
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ✅ Creates a local preview and feeds it into formData.image_url
    // so ProductInfoForm renders the picked image immediately.
    const handleImageChange = (file: File | null) => {
        // revoke old blob before creating a new one
        if (previewUrl?.startsWith("blob:")) {
            URL.revokeObjectURL(previewUrl);
        }

        setImageFile(file);

        if (file) {
            const url = URL.createObjectURL(file);
            setPreviewUrl(url);
            setFormData(prev => ({ ...prev, image_url: url }));
        } else {
            // no file selected — fall back to existing server image (edit mode) or empty (add mode)
            const fallback = selectedProduct?.image_url || "";
            setPreviewUrl(fallback || null);
            setFormData(prev => ({ ...prev, image_url: fallback }));
        }
    };

    /* -------------------------------------------------- */
    /* Draft / unsaved detection                           */
    /* -------------------------------------------------- */

    const hasUnsavedVariants = useMemo(() => {
        // Only drafts the user hasn't clicked "Save Variant" on count as unsaved
        return (formData.variants || []).some((v: any) => v.saved === false);
    }, [formData.variants]);

    /* -------------------------------------------------- */
    /* Handlers                                            */
    /* -------------------------------------------------- */

    const handleChange = (field: string, value: any) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const upsertVariant = (variant: DraftVariant) => {
        setFormData(prev => {
            const variants = [...(prev.variants || [])];

            const index = variants.findIndex((v: any) =>
                v.id
                    ? v.id === variant.id
                    : v._draftId && v._draftId === variant._draftId
            );

            if (index > -1) {
                variants[index] = variant;
            } else {
                variants.push(variant);
            }

            return { ...prev, variants };
        });
    };

    const deleteVariant = async (variant: DraftVariant) => {
        try {
            // Existing variants must be removed on the server too
            if (variant.id) {
                await actions.deleteVariant(variant.id);
            }
            setFormData(prev => ({
                ...prev,
                variants: (prev.variants || []).filter(v => v !== variant),
            }));
        } catch (err: any) {
            setAlert({
                type: "error",
                message: err?.response?.data?.detail || "Failed to delete variant.",
            });
        }
    };

    const handleRegenerateQr = async () => {
        if (!productId) return;

        try {
            await actions.regenerateQrCode(productId);

            setAlert({
                type: "success",
                message: "QR code regenerated successfully!",
            });
        } catch {
            setAlert({
                type: "error",
                message: "Failed to regenerate QR code.",
            });
        }
    };

    // Strip UI-only fields before sending a variant to the API
    // (blob: preview URLs are local only; the image is uploaded separately)
    const cleanVariant = (v: DraftVariant): ProductVariant => {
        const { _draftId, saved, _file, id, ...rest } = v;
        if (rest.image_url?.startsWith("blob:")) delete rest.image_url;
        return rest;
    };

    // Record the server id on the draft so a retry never POSTs it again
    const markVariantSaved = (draft: DraftVariant, created?: ProductVariant) => {
        setFormData((prev) => ({
            ...prev,
            variants: (prev.variants || []).map((x: any) =>
                (draft._draftId && x._draftId === draft._draftId) || (draft.id && x.id === draft.id)
                    ? { ...x, ...(created || {}), id: created?.id ?? x.id, saved: true, _file: undefined }
                    : x
            ),
        }));
    };

    const isVariantChanged = (v: DraftVariant, original?: ProductVariant) => {
        if (!original) return true;
        if (v._file) return true;
        return (
            v.name !== original.name ||
            (v.sku ?? "") !== (original.sku ?? "") ||
            Number(v.price) !== Number(original.price) ||
            Number(v.stock ?? 0) !== Number(original.stock ?? 0) ||
            JSON.stringify(v.attributes ?? {}) !== JSON.stringify(original.attributes ?? {})
        );
    };

    const markVariantDirty = (variant: DraftVariant) => {
        setFormData(prev => ({
            ...prev,
            variants: (prev.variants || []).map((v: any) =>
                (variant.id && v.id === variant.id) ||
                    (variant._draftId && v._draftId === variant._draftId)
                    ? { ...v, saved: false }
                    : v
            ),
        }));
    };

    const addVariant = () => {
        if (isViewMode) return;

        setFormData((prev) => ({
            ...prev,
            variants: [
                ...(prev.variants || []),
                {
                    _draftId: generateDraftId(),
                    name: "",
                    price: 0,
                    sku: "",
                    saved: false,
                } as DraftVariant,
            ],
        }));
    };

    /* ---------------------------------- */
    /* Submit                             */
    /* ---------------------------------- */

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (submitting) return;

        if (hasUnsavedVariants) {
            setAlert({
                type: "warning",
                message: "Please save all variant changes before submitting the product.",
            });
            return;
        }

        const draftVariants = ((formData.variants || []) as DraftVariant[]).filter((v) => v.name?.trim());

        // Pre-flight SKU check: duplicates inside the form, or used by another product
        const seen = new Set<string>();
        for (const v of draftVariants) {
            const sku = v.sku?.trim();
            if (!sku) continue;
            if (seen.has(sku) || takenElsewhere.includes(sku)) {
                setAlert({ type: "error", message: `Variant SKU "${sku}" is already in use.` });
                return;
            }
            seen.add(sku);
        }

        setSubmitting(true);
        try {
            // Variants and the preview blob URL are never sent with the product.
            // Variants are saved ONLY through the variant endpoints below, once each.
            const { image_url: _img, variants: _variants, ...productPayload } = formData;

            let product: Product;
            let targetId: number | undefined = productId ?? createdProductId ?? undefined;

            if (mode === "add" && !targetId) {
                product = await actions.createProduct(productPayload as ProductCreate);
                targetId = product.id;
                setCreatedProductId(product.id);
            } else if (targetId && mode !== "view") {
                product = await actions.updateProduct(targetId, productPayload);
            } else {
                return;
            }

            const originals = new Map((selectedProduct?.variants || []).map((x) => [x.id, x]));
            const usedSKUs = [...variantSKUs, ...draftVariants.map((x) => x.sku || "")];

            // Pass 1: update existing variants (only the ones that changed)
            for (const v of draftVariants.filter((x) => x.id)) {
                if (!isVariantChanged(v, originals.get(v.id))) continue;
                await actions.updateVariant(v.id!, cleanVariant(v));
                if (v._file) await actions.uploadVariantImage(v.id!, v._file);
                markVariantSaved(v);
            }

            // Pass 2: create new variants exactly once, recording the id as soon as it exists
            for (const v of draftVariants.filter((x) => !x.id)) {
                const sku = v.sku || generateVariantSKU(product.sku!, v.name, usedSKUs);
                usedSKUs.push(sku);

                // The API returns the created variant itself
                const created = await actions.createVariant(targetId!, cleanVariant({ ...v, sku }));
                markVariantSaved(v, created);

                if (v._file && created?.id) {
                    const withImage = await actions.uploadVariantImage(created.id, v._file);
                    markVariantSaved(v, withImage);
                }
            }

            if (imageFile) {
                await actions.uploadProductImage(targetId!, imageFile);
            }

            setAlert({
                type: "success",
                message: mode === "add" ? "Product created successfully!" : "Product updated successfully!",
            });

            await actions.fetchProducts();
            await actions.fetchAllVariantSKUs();

            onSuccess?.(product);
        } catch (err: any) {
            console.error("Error saving product:", err);
            setAlert({
                type: "error",
                message: err?.response?.data?.detail || "Failed to save product.",
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Form onSubmit={handleSubmit} className="space-y-6 pb-20 p-4">
            {/* Basic Information */}
            <ProductInfoForm
                data={formData}
                isViewMode={isViewMode}
                onChange={handleChange}
                onImageChange={handleImageChange}

                qrCodeUrl={selectedProduct?.qr_code_url}
                onRegenerateQr={handleRegenerateQr}
                mode={mode}
            />

            {/* Variants */}
            {/* <FormGroup className="grid gap-4">
                {(formData.variants as DraftVariant[]).map((variant, idx) => (
                    <ProductVariantForm
                        key={variant.id || variant._draftId || idx}
                        variant={variant}
                        productSKU={formData.sku || ""} // <-- pass parent SKU
                        existingSKUs={(formData.variants || [])
                            .filter((_, i) => i !== idx)
                            .map(v => v.sku || "")
                            .filter(Boolean)}
                        variantSKUs={takenElsewhere}
                        onSave={(v, file) => {
                            if (file) (v as any)._file = file;
                            upsertVariant(v as DraftVariant);
                        }}
                        onDelete={() => deleteVariant(variant)}
                        disabled={isViewMode}
                    />
                ))}

                {!isViewMode && (
                    <Button
                        label="Add Variant"
                        variant="secondary"
                        onClick={() =>
                            setFormData(prev => ({
                                ...prev,
                                variants: [
                                    ...(prev.variants || []),
                                    {
                                        _draftId: generateDraftId(),
                                        name: "",
                                        price: 0,
                                        sku: "",
                                        saved: false,
                                    } as DraftVariant,
                                ],
                            }))
                        }
                        rounded="lg"
                    />
                )}
            </FormGroup> */}

            {/* Variants */}
            <ProductVariantsForm
                variants={(formData.variants || []) as DraftVariant[]}
                productSKU={formData.sku || ""}
                variantSKUs={takenElsewhere}
                onSave={(variant, file) => {
                    if (file) variant._file = file;
                    upsertVariant(variant);
                }}
                onDelete={deleteVariant}
                onAdd={addVariant}
                onDirty={markVariantDirty}
                disabled={isViewMode}
            />

            {/* --- Actions --- */}
            <FormActions className="flex justify-end gap-3 absolute bottom-0 right-0 w-full bg-white dark:bg-gray-900 p-4 border-t border-gray-200 dark:border-gray-700">
                {onCancel && (
                    <Button
                        type="button"
                        label={t('btn.cancel')}
                        variant="secondary"
                        onClick={onCancel}
                        disabled={loading}
                        rounded="lg"
                    />
                )}

                {!isViewMode && (
                    <Button
                        type="submit"
                        label={mode === "add" ? t('btn.add_product') : t('btn.edit_product')}
                        variant="primary"
                        disabled={loading || submitting || hasUnsavedVariants}
                        rounded="lg"
                    />
                )}
            </FormActions>
        </Form>
    );
};

export default ProductForm;
