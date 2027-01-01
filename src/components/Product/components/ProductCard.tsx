// src/components/Product/components/ProductCard.tsx
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { IconTrash, IconEdit, IconEye } from '@tabler/icons-react';
import { formatMoney } from "../../../utils/currency";
import type { Product } from "../../../models/interfaces/Product";
import Button from "../../common/Button";
import { HoverSlideIn } from "../../common/HoverSlideIn";
import ProductImage from "../../common/ProductImage";
import CartActionButton from "../../common/cart/CartActionButton";

interface ProductCardProps {
    product: Product;
    onDelete?: (id: number) => void;
    onEdit?: (id: number) => void;
    onView?: (id: number) => void;
    canEdit?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
    product,
    onDelete,
    onEdit,
    onView,
    canEdit = false,
}) => {
    const { t } = useTranslation();
    const [isHovered, setIsHovered] = useState(false);

    // ✅ Log product image URL when component renders
    useEffect(() => {
        console.log("🖼️ Product:", product.name);
        console.log("→ image_url from API:", product.image_url);
    }, [product]);

    return (
        <div
            className="
                relative
                flex flex-col
                overflow-hidden 
                transition-all 
                duration-300 
                hover:shadow-lg 
                hover:-translate-y-1
            "
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div
                className="cursor-pointer flex flex-col items-center"
            >
                <div className="aspect-square w-full bg-gray-100 dark:bg-gray-950 flex items-center justify-center overflow-hidden rounded-lg">
                    {product.image_url ? (
                        <ProductImage
                            imageUrl={product.image_url}
                            alt={product.name}
                            size={200} // width/height of the card image
                            rounded="lg"
                            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                        />
                    ) : (
                        <span className="text-gray-400 text-sm">No Image</span>
                    )}
                </div>
                <div className="w-full p-4 space-y-1">
                    <div className="space-y-0.5">
                        <p className="text-gray-800 dark:text-gray-400 text-xs">{formatMoney(product.base_price)}</p>
                        <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-300">{product.name}</h3>
                    </div>

                    <p className="text-gray-600 leading-5 dark:text-gray-500 text-xs line-clamp-2">
                        {product.description ? (
                            <span
                                dangerouslySetInnerHTML={{
                                    __html: product.description,
                                }}
                            />
                        ) : (
                            "No description"
                        )}
                    </p>
                </div>
            </div>
            <HoverSlideIn
                isHovered={isHovered}
                from="top"
                className="absolute top-4 right-4"
            >
                <div className="bg-white dark:bg-gray-900 space-x-1 rounded-full shadow-md flex items-center p-1">
                    <CartActionButton product={product} size="sm" rounded="full" />
                    <Button
                        variant="secondary"
                        icon={<IconEye size={18} />}
                        iconOnly
                        label={t("btn.view")}
                        className="bg-transparent"
                        onClick={() => onView?.(product.id)}
                        rounded="full"
                        size="sm"
                    />
                    {canEdit && (
                        <>
                            <Button
                                variant="secondary"
                                icon={<IconEdit size={18} />}
                                iconOnly
                                label={t("btn.edit")}
                                className="bg-transparent"
                                onClick={() => onEdit?.(product.id)}
                                rounded="full"
                                size="sm"
                            />

                            <Button
                                variant="secondary"
                                icon={<IconTrash size={18} />}
                                iconOnly
                                label="Delete"
                                className='bg-transparent'
                                onClick={() => onDelete?.(product.id)}
                                rounded='full'
                                size="sm"
                            />
                        </>
                    )}
                </div>
            </HoverSlideIn>
        </div>
    );
};
