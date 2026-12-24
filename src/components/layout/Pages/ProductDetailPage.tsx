import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { productService } from '../../../services/productService';
import type { Product } from '../../../models/interfaces/Product';
import Spinner from '../../common/Spinner';

type ErrorKey = 'product_detail.not_found' | 'product_detail.load_failed';

const ProductDetailPage: React.FC = () => {
  const { id } = useParams();
  const { t } = useTranslation();
  const [product, setProduct] = useState<Product | null>(null);
  const [errorKey, setErrorKey] = useState<ErrorKey | null>(null);

  useEffect(() => {
    let cancelled = false;
    setProduct(null);
    setErrorKey(null);
    productService
      .getById(Number(id))
      .then((data) => {
        if (!cancelled) setProduct(data);
      })
      .catch((err) => {
        if (cancelled) return;
        const notFound = axios.isAxiosError(err) && err.response?.status === 404;
        setErrorKey(notFound ? 'product_detail.not_found' : 'product_detail.load_failed');
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (errorKey) {
    return <div className="text-red-500 font-semibold text-center mt-10">{t(errorKey)}</div>;
  }
  if (!product) return <Spinner size={48} colorClass="border-white" borderClass="border-4" />;

  return (
    <div>
      <h1>{product.name}</h1>
      <img src={product.image_url} alt={product.name} />
      {/* HTML from the rich text editor; the API strips scripts before sending it. */}
      <div
        className="[&_h2]:text-xl [&_h3]:text-lg [&_h2]:font-semibold [&_h3]:font-semibold [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_a]:underline"
        dangerouslySetInnerHTML={{ __html: product.description ?? '' }}
      />
    </div>
  );
};

export default ProductDetailPage;
