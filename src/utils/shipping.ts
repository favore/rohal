import { Product } from '../types';

export type DeliveryEstimate = 'Next Day Delivery' | '2-3 Days';

/**
 * Derives the delivery estimate for a product based on its shipping category or attributes.
 * Returns either 'Next Day Delivery' or '2-3 Days'.
 */
export function getProductDeliveryEstimate(product: Product): DeliveryEstimate {
  // If explicitly specified on the product
  if (product.deliveryEstimate) {
    return product.deliveryEstimate;
  }

  // Check shipping category
  if (product.shippingCategory) {
    const sc = product.shippingCategory.toLowerCase().trim();
    if (
      sc === 'next_day' ||
      sc === 'express' ||
      sc === '1-day' ||
      sc.includes('next') ||
      sc.includes('express') ||
      sc.includes('same')
    ) {
      return 'Next Day Delivery';
    }
    if (
      sc === 'standard' ||
      sc === '2-3' ||
      sc === '2-3 days' ||
      sc === 'bulky' ||
      sc === 'freight' ||
      sc.includes('2-3') ||
      sc.includes('standard') ||
      sc.includes('heavy')
    ) {
      return '2-3 Days';
    }
  }

  // If express delivery is explicitly turned off
  if (product.isExpressDelivery === false) {
    return '2-3 Days';
  }

  // Bulky / heavier hardware categories default to '2-3 Days'
  if (
    product.category === 'Power & UPS' ||
    product.category === 'Audio & Appliances' ||
    product.subcategory === 'TVs & Entertainment' ||
    product.subcategory === 'Kitchen Appliances'
  ) {
    return '2-3 Days';
  }

  // Fast-dispatch electronics (laptops, phones, accessories, barcode scanners, thermal printers)
  return 'Next Day Delivery';
}
