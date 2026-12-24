// src/hooks/useProduct.ts
import { useState, useEffect, useCallback } from "react";
import { productService } from "../services/productService";
import type { Product, ProductCreate, ProductUpdate, ProductVariant } from "../models/interfaces/Product";

export const useProduct = (enabled = true) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [variantSKUs, setVariantSKUs] = useState<string[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ✅ Fetch all products
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await productService.getAll();
      setProducts(data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to load products");
      console.error("Fetch products error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // ✅ Fetch single product
  const fetchProduct = useCallback(async (id: number) => {
    setLoading(true);
    try {
      const data = await productService.getById(id);
      setSelectedProduct(data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to fetch product");
    } finally {
      setLoading(false);
    }
  }, []);

  // ✅ Create product
  const createProduct = useCallback(async (data: ProductCreate) => {
    try {
      const newProduct = await productService.create(data);
      setProducts((prev) => [newProduct, ...prev]);
      return newProduct;
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to create product");
      throw err;
    }
  }, []);

  // ✅ Update product
  const updateProduct = useCallback(async (id: number, data: ProductUpdate) => {
    try {
      const updated = await productService.update(id, data);
      setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
      if (selectedProduct?.id === id) setSelectedProduct(updated);
      return updated;
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to update product");
      throw err;
    }
  }, [selectedProduct]);

  const regenerateQrCode = useCallback(async (productId: number) => {
    try {
      const updated = await productService.regenerateQrCode(productId);

      // ✅ update product list
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? updated : p))
      );

      // ✅ update selected product (important for edit form UI)
      if (selectedProduct?.id === productId) {
        setSelectedProduct(updated);
      }

      return updated;
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to regenerate QR code");
      throw err;
    }
  }, [selectedProduct]);

  // ✅ Delete product
  const deleteProduct = useCallback(async (id: number) => {
    try {
      await productService.delete(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to delete product");
      throw err;
    }
  }, []);

  // ✅ Upload product image
  const uploadProductImage = useCallback(async (productId: number, file: File) => {
    try {
      const updated = await productService.uploadProductImage(productId, file);
      setProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
      return updated;
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to upload product image");
      throw err;
    }
  }, []);

  // --- Variants ---
  const fetchAllVariantSKUs = useCallback(async () => {
    try {
      const skus = await productService.getAllVariantSKUs();
      setVariantSKUs(skus);
      return skus;
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to load variant SKUs");
      throw err;
    }
  }, []);

  // Variant endpoints return a single variant (not the whole product),
  // so merge it into local state instead of replacing the product.
  const mergeVariant = useCallback((productId: number | undefined, variant: ProductVariant) => {
    const merge = (p: Product): Product => {
      const variants = p.variants || [];
      const exists = variants.some((v) => v.id === variant.id);
      return {
        ...p,
        variants: exists
          ? variants.map((v) => (v.id === variant.id ? variant : v))
          : [...variants, variant],
      };
    };
    const owns = (p: Product) =>
      (productId !== undefined && p.id === productId) ||
      (p.variants || []).some((v) => v.id === variant.id);

    setProducts((prev) => prev.map((p) => (owns(p) ? merge(p) : p)));
    setSelectedProduct((prev) => (prev && owns(prev) ? merge(prev) : prev));
  }, []);

  const createVariant = useCallback(async (productId: number, variant: ProductVariant) => {
    try {
      const created = await productService.createVariant(productId, variant);
      mergeVariant(productId, created);
      return created;
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to create variant");
      throw err;
    }
  }, [mergeVariant]);

  const updateVariant = useCallback(async (variantId: number, data: Partial<ProductVariant>) => {
    try {
      const updated = await productService.updateVariant(variantId, data);
      mergeVariant(undefined, updated);
      return updated;
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to update variant");
      throw err;
    }
  }, [mergeVariant]);

  const deleteVariant = useCallback(async (variantId: number) => {
    try {
      const updatedProduct = await productService.deleteVariant(variantId);
      // After deletion, refetch product or remove variant from local state
      await fetchProducts();
      if (selectedProduct) await fetchProduct(selectedProduct.id);
      return updatedProduct;
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to delete variant");
      throw err;
    }
  }, [fetchProducts, fetchProduct, selectedProduct]);

  const uploadVariantImage = useCallback(async (variantId: number, file: File) => {
    try {
      const updated = await productService.uploadVariantImage(variantId, file);
      mergeVariant(undefined, updated);
      return updated;
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to upload variant image");
      throw err;
    }
  }, [mergeVariant]);

  // Auto load products, variants on mount
  useEffect(() => {
    if (!enabled) {
      // Logged out or module off: do not keep the previous session's data.
      setProducts([]);
      setSelectedProduct(null);
      setVariantSKUs([]);
      setError(null);
      return;
    }
    fetchProducts();
    fetchAllVariantSKUs();   // 👈 NEW
  }, [enabled, fetchProducts, fetchAllVariantSKUs]);

  return {
    products,
    selectedProduct,
    loading,
    error,
    variantSKUs,
    actions: {
      fetchProducts,
      fetchProduct,
      createProduct,
      updateProduct,
      deleteProduct,
      uploadProductImage,
      fetchAllVariantSKUs,
      createVariant,
      updateVariant,
      regenerateQrCode,
      deleteVariant,
      uploadVariantImage,
    },
  };
};
