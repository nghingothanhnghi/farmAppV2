// src/components/Product/components/ProductVariantsForm.tsx
import React from "react";
import { FormGroup } from "../../common/Form";
import Button from "../../common/Button";
import type { ProductVariant } from "../../../models/interfaces/Product";
import ProductVariantForm from "./ProductVariantForm";

export interface DraftVariant extends ProductVariant {
    _draftId?: string;
    saved?: boolean;
    _file?: File;
}

interface ProductVariantsFormProps {
    variants: DraftVariant[];
    productSKU: string;
    variantSKUs: string[];
    onSave: (variant: DraftVariant, file?: File) => void;
    onDelete: (variant: DraftVariant) => void;
    onAdd: () => void;
    onDirty: (variant: DraftVariant) => void;
    disabled?: boolean;
}

const ProductVariantsForm: React.FC<ProductVariantsFormProps> = ({
    variants,
    productSKU,
    variantSKUs,
    onSave,
    onDelete,
    onAdd,
    onDirty,
    disabled = false,
}) => {
    return (
        <FormGroup className="grid gap-4">
            {variants.map((variant, idx) => (
                <ProductVariantForm
                    key={variant.id || variant._draftId || idx}
                    variant={variant}
                    productSKU={productSKU}
                    existingSKUs={variants
                        .filter((_, i) => i !== idx)
                        .map((v) => v.sku || "")
                        .filter(Boolean)}
                    variantSKUs={variantSKUs}
                    onSave={onSave}
                    onDelete={() => onDelete(variant)}
                    onDirty={() => onDirty(variant)}
                    disabled={disabled}
                />
            ))}

            {!disabled && (
                <Button
                    type="button"
                    label="Add Variant"
                    variant="secondary"
                    onClick={onAdd}
                    rounded="lg"
                />
            )}
        </FormGroup>
    );
};

export default ProductVariantsForm;