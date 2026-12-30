import React, { useRef } from "react";
import { useTranslation } from "react-i18next";
import { FormGroup, FormLabel, FormInput, FormCheckbox } from "../../common/Form";
import FileInput from "../../common/FileInput";
import RichTextEditor from "../../common/RichTextEditor";
import QRCodeImage from "../../common/QRCodeImage";
import type { ProductCreate } from "../../../models/interfaces/Product";
import ProductImage from "../../common/ProductImage";
import Button from "../../common/Button";
import { formatNumber } from "../../../utils/formatters";

interface ProductInfoFormProps {
  data: ProductCreate;
  isViewMode: boolean;
  onChange: (field: keyof ProductCreate, value: any) => void;
  onImageChange: (file: File | null) => void;

  qrCodeUrl?: string;
  onRegenerateQr?: () => void;
  mode: "add" | "edit" | "view";
}

const ProductInfoForm: React.FC<ProductInfoFormProps> = ({
  data,
  isViewMode,
  onChange,
  onImageChange,

  qrCodeUrl,
  onRegenerateQr,
  mode
}) => {
  const { t } = useTranslation();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <>
      {/* Name + Active */}
      <FormGroup className="grid gap-x-8 gap-y-2 lg:gap-y-6 sm:grid-cols-[1fr_3fr]">
        <div className="space-y-1">
          <FormLabel htmlFor="name">{t('input.product_name.label')}</FormLabel>
          <p className="text-xs leading-5 text-gray-600 dark:text-gray-400">{t('input.product_name.helper')}</p>
        </div>
        <div className="space-y-3">
          <FormInput
            id="name"
            type="text"
            value={data.name}
            onChange={(e) => onChange("name", e.target.value)}
            disabled={isViewMode}
            required
          />
          <FormCheckbox
            id="is_active"
            label={t('toggle.product_active.label')}
            checked={data.is_active ?? false}
            onChange={(e) => onChange("is_active", e.target.checked)}
            disabled={isViewMode}
          />
        </div>
      </FormGroup>

      <hr role="presentation" className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>

      {/* SKU */}
      <FormGroup className="grid gap-x-8 gap-y-2 lg:gap-y-6 sm:grid-cols-[1fr_3fr]">
        <div className="space-y-1">
          <FormLabel htmlFor="sku">{t('input.product_sku.label')}</FormLabel>
          <p className="text-xs leading-5 text-gray-600 dark:text-gray-400">{t('input.product_sku.helper')}</p>
        </div>
        <FormInput
          id="sku"
          type="text"
          value={data.sku ?? ""}
          onChange={(e) => onChange("sku", e.target.value)}
          disabled={isViewMode}
          required
        />
      </FormGroup>

      <hr role="presentation" className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>

      {/* Description */}
      <FormGroup className="grid gap-x-8 gap-y-2 lg:gap-y-6 sm:grid-cols-[1fr_3fr]">
        <div className="space-y-1">
          <FormLabel htmlFor="description">{t('input.product_dsc.label')}</FormLabel>
          <p className="text-xs leading-5 text-gray-600 dark:text-gray-400">{t('input.product_dsc.helper')}</p>
        </div>

        <RichTextEditor
          value={data.description || ""}
          onChange={(html) => onChange("description", html)}
          toolbar={{
            image: false,
            heading: false,
            bulletList: false,
            orderedList: false,
            strike: false,
          }}
          readOnly={isViewMode}
        />
      </FormGroup>

      <hr role="presentation" className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>

      {/* Base Price */}
      <FormGroup className="grid gap-x-8 gap-y-2 lg:gap-y-6 sm:grid-cols-[1fr_3fr]">
        <div className="space-y-1">
          <FormLabel htmlFor="base_price">{t('input.product_base_price.label')}</FormLabel>
          <p className="text-xs leading-5 text-gray-600 dark:text-gray-400">{t('input.product_base_price.helper')}</p>
        </div>
        <FormInput
          id="base_price"
          type="text"
          inputMode="numeric"
          value={formatNumber(data.base_price, "", 0, "vi-VN")}
          onChange={(e) =>
            onChange("base_price", Number(e.target.value.replace(/\D/g, "")) || 0)
          }
          disabled={isViewMode}
          required
        />
      </FormGroup>

      <hr role="presentation" className="my-10 w-full border-t border-zinc-950/5 dark:border-white/5"></hr>

      {/* Image */}
      <FormGroup className="grid gap-x-8 gap-y-2 lg:gap-y-6 sm:grid-cols-[1fr_3fr]">
        <div className='space-y-1'>
          <FormLabel htmlFor="image">{t('input.product_featured_image.label')}</FormLabel>
          <p className="text-xs leading-5 text-gray-600 dark:text-gray-400">{t('input.product_featured_image.helper')}</p>
        </div>
        <div className="space-y-1">
          <div className="aspect-square w-full lg:w-[255px] bg-gray-100 dark:bg-gray-950 flex items-center justify-center overflow-hidden rounded-lg">
            <ProductImage
              imageUrl={data.image_url}
              alt={data.name || "Product image"}
              size={255}
              rounded="lg"
              className="w-full h-auto aspect-square"
            />
          </div>
          {!isViewMode && (
            <FileInput
              id="image"
              inputRef={fileInputRef}
              accept="image/*"
              label="Upload Image"
              onChange={(e) =>
                onImageChange(e.target.files?.[0] || null)
              }
            />
          )}
        </div>
      </FormGroup>
      {/* QR Code */}
      {mode !== "add" && (
        <FormGroup className="grid gap-x-8 gap-y-2 lg:gap-y-6 sm:grid-cols-[1fr_3fr]">
          <div className='space-y-1'>
            <FormLabel htmlFor="">QR Code</FormLabel>
          </div>
          <div className="flex items-center gap-3">
            <QRCodeImage
              imageUrl={qrCodeUrl}
              size={64}
              rounded="md"
              border
            />

            {!isViewMode && (
              <Button
                type="button"
                label="Regenerate QR Code"
                onClick={onRegenerateQr}
                rounded='lg'
              />
            )}
          </div>
        </FormGroup>
      )}
    </>
  );
};

export default ProductInfoForm;
