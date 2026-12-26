import React, { useState } from 'react';
import {
  Mail,
  Bell,
  Check,
  Send,
  FileText,
  Eye,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Order, OrderEmailNotificationsConfig, OrderStatus, SystemSettings } from '../../types';
import {
  DEFAULT_EMAIL_NOTIFICATIONS_CONFIG,
  ORDER_STATUS_EMAIL_STAGES,
  buildOrderStatusEmailPayload,
  getDispatchedOrderEmails,
  resolveEmailNotificationsConfig,
  sendOrderStatusEmailViaBackend,
  DispatchedOrderEmailRecord,
} from '../../utils/orderEmailNotifications';

interface AdminEmailNotificationsSectionProps {
  formData: SystemSettings;
  setFormData: React.Dispatch<React.SetStateAction<SystemSettings>>;
  orders?: Order[];
  staffToken?: string;
  onSaveImmediate?: (updatedSettings: SystemSettings) => void;
  onNotify?: (message: string) => void;
}

export const AdminEmailNotificationsSection: React.FC<AdminEmailNotificationsSectionProps> = ({
  formData,
  setFormData,
  orders = [],
  staffToken,
  onSaveImmediate,
  onNotify,
}) => {
  const emailConfig = resolveEmailNotificationsConfig(formData);
  const [previewStatus, setPreviewStatus] = useState<OrderStatus>('confirmed');
  const [testRecipient, setTestRecipient] = useState<string>(
    formData.email || 'info@rohal.co.ke'
  );
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testStatusBanner, setTestStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [dispatchLog, setDispatchLog] = useState<DispatchedOrderEmailRecord[]>(() =>
    getDispatchedOrderEmails()
  );

  const updateEmailConfig = (
    updater: (prev: OrderEmailNotificationsConfig) => OrderEmailNotificationsConfig
  ) => {
    const nextConfig = updater(emailConfig);
    const nextFormData: SystemSettings = {
      ...formData,
      enableOrderEmailNotifications: nextConfig.enabled,
      emailNotificationsConfig: nextConfig,
    };
    setFormData(nextFormData);
    return nextFormData;
  };

  const handleToggleMaster = (enabled: boolean) => {
    const nextSettings = updateEmailConfig((prev) => ({
      ...prev,
      enabled,
    }));
    if (onSaveImmediate) {
      onSaveImmediate(nextSettings);
    }
    onNotify?.(
      enabled
        ? 'Automated email notifications for order status changes enabled.'
        : 'Automated email notifications for order status changes paused.'
    );
  };

  const handleToggleStatusTrigger = (status: OrderStatus, checked: boolean) => {
    updateEmailConfig((prev) => ({
      ...prev,
      triggers: {
        ...prev.triggers,
        [status]: checked,
      },
    }));
  };

  const handleSetAllTriggers = (state: 'all' | 'essential' | 'none') => {
    updateEmailConfig((prev) => ({
      ...prev,
      enabled: state !== 'none' ? true : prev.enabled,
      triggers: {
        placed: state === 'all' || state === 'essential',
        pending_payment: state === 'all',
        confirmed: state === 'all' || state === 'essential',
        packed: state === 'all',
        in_transit: state === 'all' || state === 'essential',
        delivered: state === 'all' || state === 'essential',
        cancelled: state === 'all' || state === 'essential',
      },
    }));
  };

  const activeStageCount = ORDER_STATUS_EMAIL_STAGES.filter(
    (s) => emailConfig.triggers[s.status]
  ).length;

  const activePreviewOrder: Order | null = orders.length > 0 ? orders[0] : null;
  const templateBaseOrder: Order = activePreviewOrder || {
    id: 'template-order',
    orderNumber: 'ROH-PENDING',
    date: new Date().toISOString(),
    items: [],
    subtotal: 0,
    discount: 0,
    deliveryFee: 0,
    total: 0,
    customer: {
      fullName: 'Customer',
      phoneNumber: formData.phone1 || '',
      email: testRecipient || formData.email || '',
      county: '',
      subcounty: '',
      ward: '',
      townOrCity: '',
      deliveryAddress: formData.address || '',
      deliveryMethod: 'Standard Delivery',
    },
    payment: {
      method: 'mpesa',
      mpesaPhone: formData.phone1 || '',
      status: 'pending',
    },
    status: previewStatus,
    timeline: [],
  };

  const previewPayload = buildOrderStatusEmailPayload(
    {
      ...templateBaseOrder,
      customer: {
        ...templateBaseOrder.customer,
        email: testRecipient || templateBaseOrder.customer?.email || '',
      },
      status: previewStatus,
    },
    previewStatus,
    {
      ...formData,
      enableOrderEmailNotifications: emailConfig.enabled,
      emailNotificationsConfig: emailConfig,
    },
    activePreviewOrder?.timeline?.slice(-1)[0]?.description
  );

  const handleSendTestEmail = async () => {
    const recipient = (testRecipient || formData.email || '').trim();
    if (!recipient) {
      setTestStatusBanner({
        type: 'error',
        text: 'Please enter a recipient email address first.',
      });
      return;
    }

    setIsSendingTest(true);
    setTestStatusBanner(null);

    try {
      const result = await sendOrderStatusEmailViaBackend(
        templateBaseOrder,
        previewStatus,
        {
          ...formData,
          enableOrderEmailNotifications: emailConfig.enabled,
          emailNotificationsConfig: emailConfig,
        },
        activePreviewOrder?.timeline?.slice(-1)[0]?.description,
        staffToken,
        recipient
      );

      if (!result.sent) {
        const errMsg = result.error || 'Failed to dispatch email via backend SMTP.';
        setTestStatusBanner({ type: 'error', text: errMsg });
        onNotify?.(errMsg);
        return;
      }

      setDispatchLog(getDispatchedOrderEmails());
      const okMsg = `Live SMTP "${previewPayload.stageMeta.shortTag}" email sent to ${recipient}`;
      setTestStatusBanner({ type: 'success', text: okMsg });
      onNotify?.(okMsg);
    } catch (err: any) {
      const errMsg = err?.message || 'Network error calling email dispatch endpoint.';
      setTestStatusBanner({ type: 'error', text: errMsg });
      onNotify?.(errMsg);
    } finally {
      setIsSendingTest(false);
    }
  };

  return (
    <div
      id="admin-order-email-notifications-section"
      className="space-y-5 text-xs"
    >
      {/* Section Header & Master Toggle Bar */}
      <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-amber-400 shrink-0" />
            <h3 className="text-sm font-bold tracking-tight text-white">
              Automated Email Notifications for Order Status Changes
            </h3>
          </div>
          <p className="text-[11px] text-slate-300 max-w-2xl leading-relaxed">
            Automatically dispatch transactional customer emails and KRA e-TIMS PDF tax invoices whenever staff update an order status in the Orders &amp; Deliveries desk.
          </p>
          <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-400 font-mono tabular-nums">
            <span>
              Status: {emailConfig.enabled ? 'Active Automated Dispatch' : 'Paused (Manual Only)'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {activeStageCount} / {ORDER_STATUS_EMAIL_STAGES.length} Status Triggers Enabled
            </span>
            <span aria-hidden="true">·</span>
            <span>Sender: {emailConfig.senderEmail}</span>
          </div>
        </div>

        {/* Master Toggle Control */}
        <div className="flex items-center gap-3 bg-slate-950/90 px-3.5 py-2.5 rounded-lg border border-slate-800 shrink-0">
          <label
            htmlFor="toggle-automated-order-emails"
            className="flex items-center gap-3 cursor-pointer select-none"
          >
            <div className="text-right">
              <div className="text-xs font-bold text-white whitespace-nowrap">
                {emailConfig.enabled ? 'Automated Emails On' : 'Automated Emails Off'}
              </div>
              <div className="text-[10px] text-slate-400 whitespace-nowrap">
                Master Order Status Trigger
              </div>
            </div>

            <div className="relative inline-flex items-center">
              <input
                id="toggle-automated-order-emails"
                type="checkbox"
                checked={emailConfig.enabled}
                onChange={(e) => handleToggleMaster(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-amber-400 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
            </div>
          </label>
        </div>
      </div>

      {/* Per-Status Lifecycle Triggers Table/Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-amber-600" />
              <span>Order Status Change Notification Triggers</span>
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Choose which order status transitions automatically email the customer and dispatch team.
            </p>
          </div>

          {/* Preset Filter / Action Controls */}
          <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-lg self-start sm:self-auto">
            <button
              type="button"
              onClick={() => handleSetAllTriggers('all')}
              className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-white text-slate-900 hover:bg-amber-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Enable All (7)
            </button>
            <button
              type="button"
              onClick={() => handleSetAllTriggers('essential')}
              className="px-2.5 py-1 text-[11px] font-semibold rounded-md text-slate-700 hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Essential Only (5)
            </button>
            <button
              type="button"
              onClick={() => handleSetAllTriggers('none')}
              className="px-2.5 py-1 text-[11px] font-semibold rounded-md text-slate-700 hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Mute All
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {ORDER_STATUS_EMAIL_STAGES.map((stage) => {
            const isStageEnabled = Boolean(emailConfig.triggers[stage.status]);
            const isEffective = emailConfig.enabled && isStageEnabled;

            return (
              <div
                key={stage.status}
                className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  isEffective ? 'bg-white hover:bg-slate-50/70' : 'bg-slate-50/60 opacity-75'
                }`}
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-bold text-slate-400 tabular-nums">
                      {stage.stepIndex}.
                    </span>
                    <label
                      htmlFor={`email-trigger-${stage.status}`}
                      className="font-bold text-slate-900 text-xs cursor-pointer"
                    >
                      {stage.label}
                    </label>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-[11px] text-slate-600">
                      status: {stage.status}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[11px] text-amber-700 font-medium">
                      {stage.recipientAction}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">{stage.description}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => setPreviewStatus(stage.status)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                      previewStatus === stage.status
                        ? 'border-amber-500 bg-amber-50 text-amber-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>Preview</span>
                  </button>

                  <label
                    htmlFor={`email-trigger-${stage.status}`}
                    className="inline-flex items-center gap-2 cursor-pointer select-none min-w-[92px] justify-end"
                  >
                    <input
                      id={`email-trigger-${stage.status}`}
                      type="checkbox"
                      checked={isStageEnabled}
                      disabled={!emailConfig.enabled}
                      onChange={(e) => handleToggleStatusTrigger(stage.status, e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-amber-500 w-4 h-4 cursor-pointer disabled:cursor-not-allowed"
                    />
                    <span
                      className={`text-[11px] font-bold tabular-nums ${
                        isEffective ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {isEffective ? 'Enabled' : 'Muted'}
                    </span>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sender Identity, Routing & Attachment Rules */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="border-b border-slate-200 pb-2 flex items-center justify-between">
          <div>
            <h4 className="font-bold text-slate-900 text-xs">
              Email Sender Identity, BCC Audit &amp; Invoice Attachments
            </h4>
            <p className="text-[11px] text-slate-500">
              Configure the outbound sender headers and automatic KRA e-TIMS PDF invoice attachment behavior.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateEmailConfig(() => ({
                ...DEFAULT_EMAIL_NOTIFICATIONS_CONFIG,
              }))
            }
            className="text-[11px] text-slate-600 hover:text-slate-900 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reset Defaults</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-700 font-bold mb-1">
              Sender Display Name
            </label>
            <input
              type="text"
              value={emailConfig.senderName}
              onChange={(e) =>
                updateEmailConfig((prev) => ({ ...prev, senderName: e.target.value }))
              }
              placeholder="Rohal Technologies Order Desk"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-amber-500 focus:outline-none text-xs"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-bold mb-1">
              From Email Address
            </label>
            <input
              type="email"
              value={emailConfig.senderEmail}
              onChange={(e) =>
                updateEmailConfig((prev) => ({ ...prev, senderEmail: e.target.value }))
              }
              placeholder="orders@rohal.co.ke"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-amber-500 focus:outline-none text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-bold mb-1">
              Reply-To Support Email
            </label>
            <input
              type="email"
              value={emailConfig.replyToEmail}
              onChange={(e) =>
                updateEmailConfig((prev) => ({ ...prev, replyToEmail: e.target.value }))
              }
              placeholder="info@rohal.co.ke"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-amber-500 focus:outline-none text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-bold mb-1">
              Staff Dispatch BCC Email
            </label>
            <input
              type="email"
              value={emailConfig.bccStaffEmail}
              onChange={(e) =>
                updateEmailConfig((prev) => ({ ...prev, bccStaffEmail: e.target.value }))
              }
              placeholder="dispatch@rohal.co.ke"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-amber-500 focus:outline-none text-xs font-mono"
            />
          </div>
        </div>

        {/* Content & Attachment Toggles */}
        <div className="pt-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={emailConfig.attachPdfInvoice}
              onChange={(e) =>
                updateEmailConfig((prev) => ({ ...prev, attachPdfInvoice: e.target.checked }))
              }
              className="rounded text-amber-500 focus:ring-0 w-4 h-4 mt-0.5"
            />
            <div>
              <div className="font-bold text-slate-900 text-xs">Attach PDF Tax Invoice</div>
              <div className="text-[11px] text-slate-500">
                Include KRA e-TIMS PDF receipt on Confirmed, Packed &amp; Delivered emails
              </div>
            </div>
          </label>

          <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={emailConfig.includeTrackingLink}
              onChange={(e) =>
                updateEmailConfig((prev) => ({ ...prev, includeTrackingLink: e.target.checked }))
              }
              className="rounded text-amber-500 focus:ring-0 w-4 h-4 mt-0.5"
            />
            <div>
              <div className="font-bold text-slate-900 text-xs">Include Live Tracking URL</div>
              <div className="text-[11px] text-slate-500">
                Embed direct 1-click order tracking link and courier waybill milestones
              </div>
            </div>
          </label>

          <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={emailConfig.ccAdminOnAllChanges}
              onChange={(e) =>
                updateEmailConfig((prev) => ({ ...prev, ccAdminOnAllChanges: e.target.checked }))
              }
              className="rounded text-amber-500 focus:ring-0 w-4 h-4 mt-0.5"
            />
            <div>
              <div className="font-bold text-slate-900 text-xs">BCC Staff Dispatch Desk</div>
              <div className="text-[11px] text-slate-500">
                Send audit copy to {emailConfig.bccStaffEmail || 'dispatch@rohal.co.ke'}
              </div>
            </div>
          </label>
        </div>

        <div>
          <label className="block text-slate-700 font-bold mb-1">
            Custom Email Footer &amp; Support Signature
          </label>
          <textarea
            rows={2}
            value={emailConfig.customFooterNote}
            onChange={(e) =>
              updateEmailConfig((prev) => ({ ...prev, customFooterNote: e.target.value }))
            }
            placeholder="Custom footer note appended to all order status notification emails..."
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-amber-500 focus:outline-none text-xs leading-relaxed"
          />
        </div>
      </div>

      {/* Live Email Template Preview & Test Dispatch */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
          <div>
            <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-700" />
              <span>Live Transactional Email Preview &amp; Test Dispatch</span>
            </h4>
            <p className="text-[11px] text-slate-500">
              Inspect the exact customer notification generated when an order transitions to{' '}
              <span className="font-mono font-bold text-slate-800">{previewStatus}</span>.
            </p>
          </div>

          {/* Status Selector Tabs */}
          <div className="flex items-center gap-1 flex-wrap bg-white p-1 rounded-lg border border-slate-200">
            {ORDER_STATUS_EMAIL_STAGES.map((st) => (
              <button
                key={st.status}
                type="button"
                onClick={() => setPreviewStatus(st.status)}
                className={`px-2 py-1 rounded text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  previewStatus === st.status
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st.shortTag}
              </button>
            ))}
          </div>
        </div>

        {/* Live Email Client Envelope Preview */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 py-2.5 bg-slate-100/80 border-b border-slate-200 space-y-1 text-[11px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-slate-500 font-semibold">From:</span>{' '}
                <span className="font-mono text-slate-900">{previewPayload.from}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {emailConfig.enabled && emailConfig.triggers[previewStatus] ? (
                  <span className="text-emerald-700 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Trigger Active</span>
                  </span>
                ) : (
                  <span className="text-amber-700 font-bold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Trigger Muted</span>
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <div>
                <span className="text-slate-500 font-semibold">To:</span>{' '}
                <span className="font-mono text-slate-800">{previewPayload.to}</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold">Reply-To:</span>{' '}
                <span className="font-mono text-slate-800">{previewPayload.replyTo}</span>
              </div>
              {previewPayload.bcc && (
                <div>
                  <span className="text-slate-500 font-semibold">BCC:</span>{' '}
                  <span className="font-mono text-slate-800">{previewPayload.bcc}</span>
                </div>
              )}
            </div>
            <div className="pt-0.5">
              <span className="text-slate-500 font-semibold">Subject:</span>{' '}
              <span className="font-bold text-slate-900">{previewPayload.subject}</span>
            </div>
            {previewPayload.attachedInvoice && (
              <div className="pt-0.5 flex items-center gap-1.5 text-emerald-800 font-mono text-[10px]">
                <FileText className="w-3 h-3" />
                <span>Attached: Rohal_Invoice_{templateBaseOrder.orderNumber}.pdf (KRA e-TIMS Tax Invoice)</span>
              </div>
            )}
          </div>

          <pre className="p-3.5 text-[11px] font-mono text-slate-800 whitespace-pre-wrap leading-relaxed bg-white max-h-52 overflow-y-auto">
            {previewPayload.body}
          </pre>
        </div>

        {/* Send Test Notification Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2 flex-1">
            <label className="text-[11px] font-bold text-slate-700 whitespace-nowrap">
              Test Recipient:
            </label>
            <input
              type="email"
              value={testRecipient}
              onChange={(e) => setTestRecipient(e.target.value)}
              placeholder="Enter staff or customer email..."
              className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-xs font-mono flex-1 max-w-xs focus:border-amber-500 focus:outline-none"
            />
          </div>

          <button
            id="send-test-order-email-btn"
            type="button"
            disabled={isSendingTest}
            onClick={handleSendTestEmail}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            {isSendingTest ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
            ) : (
              <Send className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>
              {isSendingTest
                ? 'Sending via SMTP...'
                : `Send Test "${previewPayload.stageMeta.shortTag}" Email`}
            </span>
          </button>
        </div>

        {testStatusBanner && (
          <div
            className={`p-2.5 rounded-lg flex items-center gap-2 text-xs font-semibold border ${
              testStatusBanner.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }`}
          >
            {testStatusBanner.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{testStatusBanner.text}</span>
          </div>
        )}
      </div>

      {/* Recent Automated Email Dispatch Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-bold text-slate-800 text-xs">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>Automated Order Email Dispatch Log ({dispatchLog.length})</span>
          </div>
          <span className="text-[11px] text-slate-500 font-mono tabular-nums">
            Real-time status change audit trail
          </span>
        </div>

        {dispatchLog.length === 0 ? (
          <div className="p-6 text-center text-slate-500 space-y-1.5">
            <p className="font-bold text-slate-700 text-xs">
              No order status emails dispatched in this session yet.
            </p>
            <p className="text-[11px] text-slate-400">
              Update an order status in the Orders &amp; Deliveries modal or click &ldquo;Send Test Email&rdquo; above to log an entry.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-52">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/80 text-slate-600 font-bold border-b border-slate-200 text-[11px]">
                  <th className="py-2 px-3">Order #</th>
                  <th className="py-2 px-3">Status Trigger</th>
                  <th className="py-2 px-3">Recipient</th>
                  <th className="py-2 px-3">Subject Line</th>
                  <th className="py-2 px-3 text-right">Dispatched At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px] tabular-nums">
                {dispatchLog.slice(0, 10).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">
                      {item.orderNumber}
                    </td>
                    <td className="py-2 px-3 text-emerald-700 font-semibold whitespace-nowrap">
                      {item.statusLabel}
                    </td>
                    <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                      {item.recipientEmail}
                    </td>
                    <td className="py-2 px-3 text-slate-600 font-sans truncate max-w-[260px]">
                      {item.subject}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-500 whitespace-nowrap">
                      {new Date(item.dispatchedAt).toLocaleTimeString('en-KE', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
