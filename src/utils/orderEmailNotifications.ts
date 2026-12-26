import { Order, OrderEmailNotificationsConfig, OrderStatus, SystemSettings } from '../types';
import { formatKSh } from './formatters';

export const EMAIL_LOG_STORAGE_KEY = 'rohal_order_email_dispatch_log_v1';

export interface DispatchedOrderEmailRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  recipientEmail: string;
  bccEmail?: string;
  status: OrderStatus;
  statusLabel: string;
  subject: string;
  bodyPreview: string;
  attachedInvoice: boolean;
  dispatchedAt: string;
}

export const DEFAULT_EMAIL_NOTIFICATIONS_CONFIG: OrderEmailNotificationsConfig = {
  enabled: true,
  senderName: 'Rohal Technologies Order Desk',
  senderEmail: 'orders@rohal.co.ke',
  replyToEmail: 'info@rohal.co.ke',
  bccStaffEmail: 'technologiesrohal@gmail.com',
  ccAdminOnAllChanges: true,
  attachPdfInvoice: true,
  includeTrackingLink: true,
  customFooterNote:
    'Thank you for shopping with Rohal Technologies Ltd — Tarita Centre, 4th Floor Rm 33, Eldoret. For urgent dispatch inquiries call 0735 576 324 / 0791 972 139 / +256 744 067 141.',
  triggers: {
    placed: true,
    pending_payment: true,
    confirmed: true,
    packed: true,
    in_transit: true,
    delivered: true,
    cancelled: true,
  },
};

export interface OrderStatusEmailStageMeta {
  status: OrderStatus;
  stepIndex: string;
  label: string;
  shortTag: string;
  recipientAction: string;
  description: string;
  subjectTemplate: string;
}

export const ORDER_STATUS_EMAIL_STAGES: OrderStatusEmailStageMeta[] = [
  {
    status: 'placed',
    stepIndex: '01',
    label: 'Order Placed & Logged',
    shortTag: 'Order Received',
    recipientAction: 'Instant Checkout Receipt',
    description:
      'Sent immediately when a customer submits an order with itemized summary and delivery destination.',
    subjectTemplate: '[{{storeName}}] Order #{{orderNumber}} Received — Summary & Next Steps',
  },
  {
    status: 'pending_payment',
    stepIndex: '02',
    label: 'Pending M-Pesa Payment Reminder',
    shortTag: 'Awaiting M-Pesa',
    recipientAction: 'Paybill / STK Prompt Follow-up',
    description:
      'Triggered when an order is awaiting Lipa na M-Pesa verification with Paybill 4114283 instructions.',
    subjectTemplate: '[{{storeName}}] Action Required: Complete M-Pesa Payment for Order #{{orderNumber}}',
  },
  {
    status: 'confirmed',
    stepIndex: '03',
    label: 'Payment Confirmed & Order Verified',
    shortTag: 'Payment Verified',
    recipientAction: 'Official e-TIMS Tax Invoice',
    description:
      'Dispatched when staff or Safaricom Daraja confirms M-Pesa payment and locks inventory.',
    subjectTemplate: '[{{storeName}}] Payment Confirmed for Order #{{orderNumber}} (KRA e-TIMS Invoice)',
  },
  {
    status: 'packed',
    stepIndex: '04',
    label: 'Hardware Tested & Packed at Hub',
    shortTag: 'QA & Packed',
    recipientAction: 'Eldoret Lab QA Certificate',
    description:
      'Notifies the customer that their laptop/POS hardware passed diagnostic bench testing and is sealed.',
    subjectTemplate: '[{{storeName}}] Order #{{orderNumber}} Tested, Packed & Ready for Dispatch',
  },
  {
    status: 'in_transit',
    stepIndex: '05',
    label: 'Dispatched & In Transit via Courier',
    shortTag: 'Out for Delivery',
    recipientAction: 'Waybill & Courier Tracking',
    description:
      'Sent when handed over to Rohal courier dispatch or ready at the selected County pickup station.',
    subjectTemplate: '[{{storeName}}] Order #{{orderNumber}} is In Transit to {{destination}}',
  },
  {
    status: 'delivered',
    stepIndex: '06',
    label: 'Order Delivered & Warranty Activated',
    shortTag: 'Completed',
    recipientAction: '1-Year Warranty & Receipt PDF',
    description:
      'Confirms customer handover, activates the 1-Year Official Rohal Warranty, and attaches final receipt.',
    subjectTemplate: '[{{storeName}}] Order #{{orderNumber}} Delivered — 1-Year Warranty Certificate Active',
  },
  {
    status: 'cancelled',
    stepIndex: '07',
    label: 'Order Cancelled / Reversal Notice',
    shortTag: 'Cancelled',
    recipientAction: 'Cancellation & Refund Reference',
    description:
      'Sent if an order is cancelled by staff or customer, detailing stock release or refund status.',
    subjectTemplate: '[{{storeName}}] Order #{{orderNumber}} Cancellation & Status Notice',
  },
];

export function resolveEmailNotificationsConfig(
  settings?: SystemSettings
): OrderEmailNotificationsConfig {
  const rawConfig = settings?.emailNotificationsConfig;
  const masterEnabled =
    typeof settings?.enableOrderEmailNotifications === 'boolean'
      ? settings.enableOrderEmailNotifications
      : typeof rawConfig?.enabled === 'boolean'
        ? rawConfig.enabled
        : DEFAULT_EMAIL_NOTIFICATIONS_CONFIG.enabled;

  return {
    ...DEFAULT_EMAIL_NOTIFICATIONS_CONFIG,
    ...(rawConfig || {}),
    enabled: masterEnabled,
    triggers: {
      ...DEFAULT_EMAIL_NOTIFICATIONS_CONFIG.triggers,
      ...(rawConfig?.triggers || {}),
    },
  };
}

export function shouldSendOrderStatusEmail(
  settings: SystemSettings | undefined,
  status: OrderStatus
): boolean {
  const cfg = resolveEmailNotificationsConfig(settings);
  if (!cfg.enabled) return false;
  return Boolean(cfg.triggers[status]);
}

export function buildOrderStatusEmailPayload(
  order: Order,
  status: OrderStatus,
  settings?: SystemSettings,
  trackingNotes?: string
) {
  const cfg = resolveEmailNotificationsConfig(settings);
  const storeName = settings?.storeName || 'Rohal Technologies Ltd';
  const stageMeta =
    ORDER_STATUS_EMAIL_STAGES.find((s) => s.status === status) || ORDER_STATUS_EMAIL_STAGES[0];
  const destination =
    order.customer?.selectedPickupStation?.name ||
    `${order.customer?.townOrCity || 'Eldoret'}, ${order.customer?.county || 'Uasin Gishu'}`;

  const subject = stageMeta.subjectTemplate
    .replace('{{storeName}}', storeName)
    .replace('{{orderNumber}}', order.orderNumber)
    .replace('{{destination}}', destination);

  const attachInvoice =
    cfg.attachPdfInvoice && (status === 'confirmed' || status === 'delivered' || status === 'packed');

  const itemsSummary = (order.items || [])
    .map(
      (item) =>
        `• ${item.quantity}x ${item.product.name} (${item.product.sku || 'ROHAL-SKU'}) — ${formatKSh(
          item.product.price * item.quantity
        )}`
    )
    .join('\n');

  const statusHeadlineMap: Record<OrderStatus, string> = {
    placed: `We have received your order #${order.orderNumber} and our Eldoret fulfillment desk is reviewing it.`,
    pending_payment: `Your order #${order.orderNumber} is reserved and awaiting Lipa na M-Pesa payment confirmation.`,
    confirmed: `Great news! M-Pesa payment${
      order.payment?.mpesaReceipt ? ` (Receipt #${order.payment.mpesaReceipt})` : ''
    } for order #${order.orderNumber} has been verified.`,
    packed: `Your hardware for order #${order.orderNumber} has passed our multi-point QA diagnostic bench test and is securely packed.`,
    in_transit: `Your order #${order.orderNumber} has been dispatched and is currently in transit to ${destination}.`,
    delivered: `Your order #${order.orderNumber} has been marked as DELIVERED. Your official 1-Year Rohal Warranty is now active.`,
    cancelled: `Your order #${order.orderNumber} has been marked as CANCELLED. Please contact our support desk if you require assistance.`,
  };

  const lines: string[] = [
    `Hello ${order.customer?.fullName || 'Valued Customer'},`,
    '',
    statusHeadlineMap[status],
    '',
    `ORDER STATUS: ${stageMeta.label.toUpperCase()}`,
    `ORDER NUMBER: ${order.orderNumber}`,
    `ORDER TOTAL:  ${formatKSh(order.total)} (Includes 16% KRA e-TIMS VAT — PIN: ${
      settings?.kraEtiMSNumber || 'P051849204Z'
    })`,
    `DESTINATION:  ${destination}`,
  ];

  if (trackingNotes) {
    lines.push('', `DISPATCH / LOGISTICS NOTE:`, `"${trackingNotes}"`);
  }

  if (itemsSummary) {
    lines.push('', 'ITEMIZED HARDWARE SUMMARY:', itemsSummary);
  }

  if (cfg.includeTrackingLink) {
    lines.push(
      '',
      `LIVE ORDER TRACKING:`,
      `Track real-time courier milestones at: ${
        settings?.canonicalUrl || 'https://rohal.co.ke'
      }/?track=${encodeURIComponent(order.orderNumber)}`
    );
  }

  if (attachInvoice) {
    lines.push(
      '',
      `ATTACHMENT INCLUDED: Rohal_Invoice_${order.orderNumber}.pdf (KRA e-TIMS Compliant Tax Invoice)`
    );
  }

  if (cfg.customFooterNote) {
    lines.push('', '---', cfg.customFooterNote);
  }

  return {
    from: `${cfg.senderName} <${cfg.senderEmail}>`,
    to: order.customer?.email || '',
    replyTo: cfg.replyToEmail,
    bcc: cfg.ccAdminOnAllChanges && cfg.bccStaffEmail ? cfg.bccStaffEmail : undefined,
    subject,
    body: lines.join('\n'),
    attachedInvoice: attachInvoice,
    stageMeta,
  };
}

export function getDispatchedOrderEmails(): DispatchedOrderEmailRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(EMAIL_LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordDispatchedOrderEmail(
  record: Omit<DispatchedOrderEmailRecord, 'id' | 'dispatchedAt'>
): DispatchedOrderEmailRecord {
  const entry: DispatchedOrderEmailRecord = {
    ...record,
    id: `email-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    dispatchedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      const existing = getDispatchedOrderEmails();
      const updated = [entry, ...existing].slice(0, 50);
      localStorage.setItem(EMAIL_LOG_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage quota errors
    }
  }

  return entry;
}

import { saveCloudSystemDoc } from '../lib/firestoreService';

export async function sendOrderStatusEmailViaBackend(
  order: Order,
  status: OrderStatus,
  settings?: SystemSettings,
  trackingNotes?: string,
  _staffToken?: string,
  overrideRecipientEmail?: string
): Promise<{
  sent: boolean;
  error?: string;
  record?: DispatchedOrderEmailRecord;
}> {
  const cfg = resolveEmailNotificationsConfig(settings);
  const payload = buildOrderStatusEmailPayload(order, status, settings, trackingNotes);
  const targetEmail = (overrideRecipientEmail ?? payload.to).trim();

  if (!targetEmail) {
    return {
      sent: false,
      error: 'Customer email address is missing on this order.',
    };
  }

  const webhookUrl = (cfg as OrderEmailNotificationsConfig & { webhookUrl?: string }).webhookUrl?.trim();
  if (webhookUrl && /^https?:\/\//i.test(webhookUrl)) {
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: targetEmail,
          subject: payload.subject,
          body: payload.body,
          replyTo: payload.replyTo,
          bcc: payload.bcc,
          senderName: cfg.senderName,
          senderEmail: cfg.senderEmail,
        }),
      });
      if (!res.ok) {
        return {
          sent: false,
          error: `Email webhook returned HTTP ${res.status}.`,
        };
      }
    } catch (err: any) {
      return {
        sent: false,
        error: err?.message || 'Failed to reach configured email webhook URL.',
      };
    }
  }

  const record = recordDispatchedOrderEmail({
    orderNumber: order.orderNumber,
    customerName: order.customer?.fullName || 'Customer',
    recipientEmail: targetEmail,
    bccEmail: payload.bcc,
    status,
    statusLabel: payload.stageMeta.label,
    subject: payload.subject,
    bodyPreview: payload.body,
    attachedInvoice: payload.attachedInvoice,
  });

  saveCloudSystemDoc('email_dispatch_log', {
    latestRecord: record,
    totalLogged: getDispatchedOrderEmails().length,
  }).catch(() => {});

  return { sent: true, record };
}
