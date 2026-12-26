import { CartItem, CustomPickupStation, Product, ShippingRules } from '../types';
import { PickupStation } from '../data/kenyaLocations';

export type UrgencyLevel = 'standard' | 'express' | 'priority';

export interface ShippingCalculationResult {
  // Primary user calculation factors: Weight, Delicate, Urgency, Range [50 - 1500]
  totalWeightKg: number;
  weightFee: number;
  isDelicate: boolean;
  delicateFee: number;
  delicateItemsCount: number;
  urgencyLevel: UrgencyLevel;
  urgencyFee: number;
  urgencyLabel: string;
  minFee: number;
  maxFee: number;
  isNearPickingPoint: boolean;
  estimatedTransitDays: string;

  // Base logistics & destination
  baseFee: number;
  distanceZone: 'local' | 'regional' | 'national' | 'remote';
  distanceZoneLabel: string;
  rawCalculatedFee: number;
  totalDeliveryFee: number; // Strictly clamped between 50 bob and 1500 KSh

  // Strict rule: NO FREE SHIPPING
  isFreeDelivery: boolean; // Always false per user requirement

  // Convenience properties for compatibility
  sizeCategory: 'small' | 'medium' | 'bulky';
  sizeSurcharge: number;
  sizeLabel: string;
  insuranceFee: number;
  isInsured: boolean;
  securityLevel: 'standard' | 'high_security';
  securityFee: number;
  securityLabel: string;
  zoneName: string;
  zoneBaseFee: number;
  itemSizeSurcharge: number;
  valueInsuranceFee: number;
  maxSizeCategory: string;
}

export type DynamicShippingBreakdown = ShippingCalculationResult;

export const DEFAULT_SHIPPING_RULES: ShippingRules = {
  // Destination Base Rates (Eldoret / Rift Valley / National / Remote)
  localBaseFee: 50, // As cheap as 50 bob near picking point / Eldoret local
  regionalBaseFee: 140, // Rift Valley & Western
  nationalBaseFee: 220, // Nairobi / Mombasa / Central
  remoteCountySurcharge: 120, // Remote frontier counties
  perKmRate: 15,
  eldoretLocalKm: 15,

  // Pickup station near picking point base (50 bob like Jumia checkout)
  nearPickupStationBaseFee: 50,
  pickupTransitDays: '3 - 5 Business Days',

  // Weight Calculation: Base tier includes 1.5kg, then KSh 45 per kg
  baseWeightAllowanceKg: 1.5,
  perKgRate: 45,

  // Delicate & Fragile Electronics Protection
  delicateHandlingFee: 120,

  // Urgency Delivery Speeds
  standardUrgencyFee: 0, // 3 - 5 Days Economy Pickup (Cheapest)
  expressUrgencyFee: 200, // 1 Day Next-Day Express
  priorityUrgencyFee: 420, // Under 12h Same-Day Rush Dispatch

  // Strict Limits (As cheap as 50 bob up to KSh 1,500)
  minFee: 50, // 50 bob floor when near picking point
  maxFee: 1500,

  // Size & security compatibility
  smallItemSurcharge: 0,
  mediumItemSurcharge: 60,
  bulkyItemSurcharge: 180,
  enableValueInsurance: false,
  highValueThreshold: 50000,
  valueInsuranceRatePercent: 0.5,
  maxValueInsuranceFee: 300,
  standardSecurityFee: 0,
  highSecurityEscortFee: 180,
};

const REMOTE_COUNTIES = new Set([
  'Turkana',
  'West Pokot',
  'Samburu',
  'Marsabit',
  'Mandera',
  'Wajir',
  'Garissa',
  'Isiolo',
  'Lamu',
  'Tana River',
]);

const REGIONAL_COUNTIES = new Set([
  'Trans Nzoia',
  'Nandi',
  'Elgeyo Marakwet',
  'Bungoma',
  'Kakamega',
  'Vihiga',
  'Baringo',
  'Kericho',
  'Bomet',
]);

/**
 * Returns the estimated or declared weight of a product in kilograms
 */
export function getProductWeightKg(product: Product): number {
  if (typeof product.weightKg === 'number' && product.weightKg > 0) {
    return product.weightKg;
  }

  // Parse weight if specified in specs
  if (product.specs?.weight) {
    const raw = String(product.specs.weight).toLowerCase().trim();
    const kgMatch = raw.match(/([\d.]+)\s*kg/);
    if (kgMatch) return parseFloat(kgMatch[1]);
    const gMatch = raw.match(/([\d.]+)\s*g/);
    if (gMatch) return parseFloat(gMatch[1]) / 1000;
  }

  const name = (product.name || '').toLowerCase();
  const cat = (product.category || '').toLowerCase();
  const subcat = (product.subcategory || '').toLowerCase();

  // Heavy / Bulky Hardware
  if (
    cat.includes('power') ||
    subcat.includes('ups') ||
    name.includes('ups') ||
    name.includes('desktop') ||
    name.includes('microtower') ||
    name.includes('tower') ||
    name.includes('workstation') ||
    name.includes('laserjet') ||
    name.includes('all-in-one') ||
    name.includes('32"') ||
    name.includes('43"') ||
    subcat.includes('tvs')
  ) {
    return 7.5;
  }

  // Desktop Monitors
  if (name.includes('monitor') || subcat.includes('monitor')) {
    return 3.8;
  }

  // POS Terminals, Cash Drawers & Receipt Printers
  if (
    cat.includes('pos') ||
    name.includes('pos terminal') ||
    name.includes('cash drawer') ||
    name.includes('thermal printer')
  ) {
    return 2.5;
  }

  // Laptops & Notebooks
  if (
    cat.includes('laptop') ||
    name.includes('laptop') ||
    name.includes('elitebook') ||
    name.includes('latitude') ||
    name.includes('thinkpad') ||
    name.includes('macbook') ||
    name.includes('notebook')
  ) {
    return 2.1;
  }

  // Medium Electronics (Tablets, CCTV kits, Routers, Scanners)
  if (
    name.includes('tablet') ||
    name.includes('cctv') ||
    name.includes('camera') ||
    name.includes('router') ||
    name.includes('scanner')
  ) {
    return 0.9;
  }

  // Smartphones
  if (cat.includes('smartphone') || name.includes('phone') || name.includes('galaxy') || name.includes('iphone')) {
    return 0.35;
  }

  // Computer Accessories & Components (RAM, SSD, Cables, Mice, Chargers)
  if (
    cat.includes('accessories') ||
    name.includes('ram') ||
    name.includes('ssd') ||
    name.includes('cable') ||
    name.includes('mouse') ||
    name.includes('adapter')
  ) {
    return 0.25;
  }

  return 1.0;
}

/**
 * Determines whether a product is fragile/delicate and requires special cushioned packaging
 */
export function isProductDelicate(product: Product): boolean {
  if (typeof product.isDelicate === 'boolean') {
    return product.isDelicate;
  }

  const name = (product.name || '').toLowerCase();
  const cat = (product.category || '').toLowerCase();
  const subcat = (product.subcategory || '').toLowerCase();

  // Glass screens, LED/OLED panels, optical laser scanners, delicate motherboards
  if (
    cat.includes('laptop') ||
    name.includes('laptop') ||
    name.includes('screen') ||
    name.includes('display') ||
    name.includes('monitor') ||
    name.includes('tv') ||
    cat.includes('smartphone') ||
    name.includes('tablet') ||
    name.includes('laser') ||
    name.includes('thermal') ||
    name.includes('camera') ||
    subcat.includes('tvs')
  ) {
    return true;
  }

  return false;
}

/**
 * Categorizes an item based on its weight and category
 */
export function getProductSizeCategory(item: CartItem): 'small' | 'medium' | 'bulky' {
  const weight = getProductWeightKg(item.product);
  if (weight >= 5.0) return 'bulky';
  if (weight >= 1.5) return 'medium';
  return 'small';
}

/**
 * Calculates delivery cost strictly based on:
 * 1. WEIGHT (kg)
 * 2. DELICATE / FRAGILE nature
 * 3. URGENCY (standard, express, priority)
 * 4. STRICT RANGE: KSh 80 to KSh 1,500
 * 5. NO FREE SHIPPING (all orders contribute to authentic logistics)
 */
export function calculateDynamicShipping({
  cartItems,
  county,
  deliveryType,
  activeStation,
  urgencyLevel = 'standard',
  securityLevel = 'standard',
  rules = DEFAULT_SHIPPING_RULES,
}: {
  cartItems: CartItem[];
  county: string;
  deliveryType: 'pickup_station' | 'doorstep_courier';
  activeStation?: PickupStation | CustomPickupStation;
  urgencyLevel?: UrgencyLevel;
  securityLevel?: 'standard' | 'high_security';
  rules?: ShippingRules;
  freeDeliveryThreshold?: number; // Ignored per mandate: "no free shipping"
}): ShippingCalculationResult {
  const r = { ...DEFAULT_SHIPPING_RULES, ...(rules || {}) };
  const safeItems = Array.isArray(cartItems) ? cartItems : [];

  // 1. CALCULATE TOTAL WEIGHT
  let totalWeightKg = 0;
  let delicateItemsCount = 0;
  let hasDelicate = false;

  for (const item of safeItems) {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const itemWeight = getProductWeightKg(item.product);
    totalWeightKg += itemWeight * qty;

    if (isProductDelicate(item.product)) {
      hasDelicate = true;
      delicateItemsCount += qty;
    }
  }

  // Round weight to 1 decimal place (e.g. 2.4 kg)
  totalWeightKg = Math.round(totalWeightKg * 10) / 10;
  if (totalWeightKg === 0) totalWeightKg = 1.0;

  // Weight cost component:
  // Base weight allowance: 1.0 kg included in base logistics
  // Beyond base allowance: charged at perKgRate
  const baseWeightAllowance = r.baseWeightAllowanceKg ?? 1;
  const perKgRate = r.perKgRate ?? 45;
  const excessWeight = Math.max(0, totalWeightKg - baseWeightAllowance);
  const weightFee = Math.round(excessWeight * perKgRate);

  // 2. CALCULATE DELICATE / FRAGILE HANDLING SURCHARGE
  let delicateFee = 0;
  if (hasDelicate) {
    const baseDelicate = r.delicateHandlingFee ?? 120;
    // Base delicate fee + KSh 25 per additional delicate item (capped at 280)
    delicateFee = Math.min(280, baseDelicate + Math.max(0, delicateItemsCount - 1) * 25);
  }

  // 3. CALCULATE URGENCY SURCHARGE & ESTIMATED TRANSIT
  let urgencyFee = 0;
  let urgencyLabel = 'Standard Economy Dispatch (2 - 3 Days)';
  let estimatedTransitDays = '2 - 3 Business Days';

  if (urgencyLevel === 'priority') {
    urgencyFee = r.priorityUrgencyFee ?? 420;
    urgencyLabel = 'Same-Day Priority Rush (Under 12h Dispatch)';
    estimatedTransitDays = 'Same-Day (Under 12h)';
  } else if (urgencyLevel === 'express') {
    urgencyFee = r.expressUrgencyFee ?? 200;
    urgencyLabel = 'Next-Day Express Dispatch (Within 24h)';
    estimatedTransitDays = '1 - 2 Business Days';
  } else {
    urgencyFee = r.standardUrgencyFee ?? 0;
    if (deliveryType === 'pickup_station') {
      urgencyLabel = 'Economy Pickup Station (3 - 5 Days • Cheapest)';
      estimatedTransitDays = r.pickupTransitDays || '3 - 5 Business Days';
    } else {
      urgencyLabel = 'Standard Economy Courier (2 - 3 Days)';
      estimatedTransitDays = '2 - 3 Business Days';
    }
  }

  // 4. DESTINATION & BASE LOGISTICS RATE
  const cleanedCounty = (county || '').trim();
  let distanceZone: 'local' | 'regional' | 'national' | 'remote' = 'national';
  let distanceZoneLabel = 'National Major Metro Transit';

  if (!cleanedCounty) {
    distanceZone = 'national';
    distanceZoneLabel = 'Location Pending';
  } else if (cleanedCounty.toLowerCase().includes('uasin gishu') || cleanedCounty.toLowerCase() === 'eldoret') {
    distanceZone = 'local';
    distanceZoneLabel = 'Eldoret / Uasin Gishu Local Route';
  } else if (REMOTE_COUNTIES.has(cleanedCounty)) {
    distanceZone = 'remote';
    distanceZoneLabel = 'Frontier / Remote County Route';
  } else if (REGIONAL_COUNTIES.has(cleanedCounty)) {
    distanceZone = 'regional';
    distanceZoneLabel = 'North Rift & Western Regional Route';
  } else {
    distanceZone = 'national';
    distanceZoneLabel = 'National Upcountry Route';
  }

  // 5. NEAR PICKING POINT (50 BOB LIKE JUMIA CHECKOUT)
  // If customer chooses a pickup station near them (in their ward/subcounty or Eldoret local):
  // As requested: "if someone is near picking point ,make it as cheap as 50 bob just like jumia checkout"
  let isNearPickingPoint = false;
  let baseFee = 50;

  if (deliveryType === 'pickup_station') {
    // Pickup stations take 3 - 5 days but are the cheapest channel
    isNearPickingPoint = true; // Any customer choosing a pickup station in their neighborhood is near that picking point
    baseFee = r.nearPickupStationBaseFee ?? 50; // 50 bob
    if (distanceZone === 'remote') {
      baseFee = 90;
    }
  } else {
    switch (distanceZone) {
      case 'local':
        baseFee = r.localBaseFee ?? 80;
        break;
      case 'regional':
        baseFee = r.regionalBaseFee ?? 140;
        break;
      case 'remote':
        baseFee = (r.nationalBaseFee ?? 220) + (r.remoteCountySurcharge ?? 120);
        break;
      case 'national':
      default:
        baseFee = r.nationalBaseFee ?? 220;
        break;
    }
  }

  // 6. SECURITY ESCORT SURCHARGE (if explicitly requested)
  let securityFee = 0;
  let securityLabel = 'Standard Rohal Transit';
  if (securityLevel === 'high_security') {
    securityFee = r.highSecurityEscortFee ?? 180;
    securityLabel = 'High-Security Armed Insured Escort (Tamper-Proof & OTP)';
  }

  // 7. RAW TOTAL AND STRICT RANGE ENFORCEMENT [50 to 1500]
  // For near picking point economy pickup, standard handling is covered at 50 bob
  const effectiveDelicateFee = isNearPickingPoint && deliveryType === 'pickup_station' && totalWeightKg <= 2 ? 0 : delicateFee;
  const rawCalculatedFee = baseFee + weightFee + effectiveDelicateFee + urgencyFee + securityFee;

  // Strict clamp: Min KSh 50 (50 bob floor for near picking point), Max KSh 1,500
  const minLimit = isNearPickingPoint || deliveryType === 'pickup_station' ? 50 : (r.minFee ?? 50);
  const maxLimit = r.maxFee ?? 1500;
  const totalDeliveryFee = Math.min(maxLimit, Math.max(minLimit, Math.round(rawCalculatedFee)));

  // Size categorisation for legacy display
  let sizeCategory: 'small' | 'medium' | 'bulky' = 'small';
  if (totalWeightKg >= 5.0) {
    sizeCategory = 'bulky';
  } else if (totalWeightKg >= 1.8) {
    sizeCategory = 'medium';
  }

  return {
    totalWeightKg,
    weightFee,
    isDelicate: hasDelicate,
    delicateFee,
    delicateItemsCount,
    urgencyLevel,
    urgencyFee,
    urgencyLabel,
    minFee: minLimit,
    maxFee: maxLimit,
    isNearPickingPoint,
    estimatedTransitDays,

    baseFee,
    distanceZone,
    distanceZoneLabel,
    rawCalculatedFee,
    totalDeliveryFee,

    // NO FREE SHIPPING: Always false
    isFreeDelivery: false,

    // Compatibility breakdown
    sizeCategory,
    sizeSurcharge: weightFee,
    sizeLabel: `${totalWeightKg} kg Weight Surcharge`,
    insuranceFee: delicateFee,
    isInsured: hasDelicate,
    securityLevel,
    securityFee,
    securityLabel,
    zoneName: distanceZoneLabel,
    zoneBaseFee: baseFee,
    itemSizeSurcharge: weightFee,
    valueInsuranceFee: delicateFee,
    maxSizeCategory: sizeCategory,
  };
}
