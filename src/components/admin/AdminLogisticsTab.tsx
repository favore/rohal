import React, { useState } from 'react';
import {
  Truck,
  MapPin,
  Plus,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  Package,
  DollarSign,
  Info,
  Sliders,
  Sparkles,
  RefreshCw,
  Clock,
  ShieldAlert,
  Building,
  ToggleLeft,
  ToggleRight,
  Edit2,
  Check,
} from 'lucide-react';
import { CustomPickupStation, DeliveryMethodOption, Product, ShippingRules, SystemSettings } from '../../types';
import { formatKSh } from '../../utils/formatters';
import { getAvailableCounties } from '../../data/kenyaLocations';
import { calculateDynamicShipping, DEFAULT_SHIPPING_RULES, UrgencyLevel } from '../../utils/shippingCalculator';
import { DEFAULT_DELIVERY_METHODS } from '../../data/defaultConfig';

export { DEFAULT_DELIVERY_METHODS };

interface AdminLogisticsTabProps {
  formData: SystemSettings;
  setFormData: React.Dispatch<React.SetStateAction<SystemSettings>>;
}

export const AdminLogisticsTab: React.FC<AdminLogisticsTabProps> = ({ formData, setFormData }) => {
  const [showAddMethod, setShowAddMethod] = useState(false);
  const [newMethod, setNewMethod] = useState<Partial<DeliveryMethodOption>>({
    name: '',
    description: '',
    baseFee: 300,
    estimatedDays: '1 - 2 Business Days',
    badge: 'Express',
    type: 'doorstep',
    isEnabled: true,
    freeDeliveryEligible: true,
  });

  const [showAddStation, setShowAddStation] = useState(false);
  const [newStation, setNewStation] = useState<Partial<CustomPickupStation>>({
    name: '',
    county: 'Uasin Gishu',
    subcounty: 'Eldoret CBD',
    ward: '',
    agency: 'Rohal Official Hub',
    landmark: '',
    address: '',
    fee: 50,
    operatingHours: 'Mon - Sat: 8:00 AM - 6:30 PM',
    estimatedArrival: '3 - 5 Business Days',
    badge: 'Rohal Hub',
    active: true,
  });

  // Live Rate Calculator state (Weight, Delicate, Urgency, Range [50 - 1500])
  const [calcCounty, setCalcCounty] = useState<string>('Nairobi');
  const [calcWeightKg, setCalcWeightKg] = useState<number>(2.5);
  const [calcIsDelicate, setCalcIsDelicate] = useState<boolean>(true);
  const [calcUrgency, setCalcUrgency] = useState<UrgencyLevel>('standard');
  const [calcSubtotal] = useState<number>(35000);
  const [calcSecurity] = useState<'standard' | 'high_security'>('standard');
  const [calcDeliveryType, setCalcDeliveryType] = useState<'pickup_station' | 'doorstep_courier'>('doorstep_courier');
  const [methodError, setMethodError] = useState<string | null>(null);
  const [stationError, setStationError] = useState<string | null>(null);
  const [pendingDeleteMethodId, setPendingDeleteMethodId] = useState<string | null>(null);
  const [pendingDeleteStationId, setPendingDeleteStationId] = useState<string | null>(null);

  // Delivery methods list using configured or default methods
  const deliveryMethods: DeliveryMethodOption[] =
    formData.deliveryMethods && formData.deliveryMethods.length > 0
      ? formData.deliveryMethods
      : DEFAULT_DELIVERY_METHODS;

  const handleUpdateDeliveryMethod = (id: string, patch: Partial<DeliveryMethodOption>) => {
    setFormData((prev) => {
      const current = prev.deliveryMethods && prev.deliveryMethods.length > 0 ? prev.deliveryMethods : DEFAULT_DELIVERY_METHODS;
      return {
        ...prev,
        deliveryMethods: current.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      };
    });
  };

  const handleAddDeliveryMethod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMethod.name) {
      setMethodError('Please provide a name for the delivery method.');
      setTimeout(() => setMethodError(null), 4000);
      return;
    }
    setMethodError(null);
    const created: DeliveryMethodOption = {
      id: `delivery-${Date.now()}`,
      name: newMethod.name.trim(),
      description: newMethod.description?.trim() || 'Direct logistics delivery to your selected destination.',
      baseFee: Number(newMethod.baseFee) || 0,
      estimatedDays: newMethod.estimatedDays?.trim() || '1 - 2 Business Days',
      badge: newMethod.badge?.trim() || undefined,
      type: (newMethod.type as any) || 'doorstep',
      isEnabled: true,
      freeDeliveryEligible: newMethod.freeDeliveryEligible !== false,
    };

    setFormData((prev) => {
      const current = prev.deliveryMethods && prev.deliveryMethods.length > 0 ? prev.deliveryMethods : DEFAULT_DELIVERY_METHODS;
      return {
        ...prev,
        deliveryMethods: [...current, created],
      };
    });

    setNewMethod({
      name: '',
      description: '',
      baseFee: 300,
      estimatedDays: '1 - 2 Business Days',
      badge: 'Express',
      type: 'doorstep',
      isEnabled: true,
      freeDeliveryEligible: true,
    });
    setShowAddMethod(false);
  };

  const handleDeleteDeliveryMethod = (id: string) => {
    setFormData((prev) => {
      const current = prev.deliveryMethods && prev.deliveryMethods.length > 0 ? prev.deliveryMethods : DEFAULT_DELIVERY_METHODS;
      return {
        ...prev,
        deliveryMethods: current.filter((m) => m.id !== id),
      };
    });
    setPendingDeleteMethodId(null);
  };

  // Active shippingRules
  const currentRules: ShippingRules = formData.shippingRules || DEFAULT_SHIPPING_RULES;
  const customStations: CustomPickupStation[] = formData.customPickupStations || [];

  const updateRules = (patch: Partial<ShippingRules>) => {
    setFormData((prev) => ({
      ...prev,
      shippingRules: {
        ...(prev.shippingRules || DEFAULT_SHIPPING_RULES),
        ...patch,
      },
    }));
  };

  const handleAddStation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStation.name || !newStation.county || !newStation.subcounty) {
      setStationError('Please fill in Station Name, County, and Subcounty/Town.');
      setTimeout(() => setStationError(null), 4000);
      return;
    }
    setStationError(null);

    const createdStation: CustomPickupStation = {
      id: `station-${Date.now()}`,
      name: newStation.name.trim(),
      county: newStation.county.trim(),
      subcounty: newStation.subcounty.trim(),
      ward: newStation.ward?.trim() || undefined,
      agency: newStation.agency || 'Rohal Official Hub',
      landmark: newStation.landmark?.trim() || 'Central Business District',
      address: newStation.address?.trim() || `${newStation.subcounty}, ${newStation.county}`,
      fee: Number(newStation.fee ?? 50),
      operatingHours: newStation.operatingHours?.trim() || 'Mon - Sat: 8:00 AM - 6:00 PM',
      estimatedArrival: newStation.estimatedArrival?.trim() || '3 - 5 Business Days',
      badge: newStation.badge?.trim() || undefined,
      active: true,
      createdAt: new Date().toISOString(),
    };

    setFormData((prev) => ({
      ...prev,
      customPickupStations: [...(prev.customPickupStations || []), createdStation],
    }));

    // Reset form
    setNewStation({
      name: '',
      county: 'Uasin Gishu',
      subcounty: 'Eldoret CBD',
      ward: '',
      agency: 'Rohal Official Hub',
      landmark: '',
      address: '',
      fee: 50,
      operatingHours: 'Mon - Sat: 8:00 AM - 6:30 PM',
      estimatedArrival: '3 - 5 Business Days',
      badge: 'Rohal Hub',
      active: true,
    });
    setShowAddStation(false);
  };

  const handleDeleteStation = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      customPickupStations: (prev.customPickupStations || []).filter((s) => s.id !== id),
    }));
    setPendingDeleteStationId(null);
  };

  const handleToggleStationActive = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      customPickupStations: (prev.customPickupStations || []).map((s) =>
        s.id === id ? { ...s, active: s.active === false ? true : false } : s
      ),
    }));
  };

  // Run shipping rate calculation (strictly based on Weight, Delicate, Urgency, Range [50 - 1500])
  const calcItem: Product = {
    id: 'rate-calc-item',
    name: calcIsDelicate ? 'Touchscreen Display / Fragile Laptop Unit' : 'Standard Hardware Component',
    price: calcSubtotal,
    weightKg: calcWeightKg,
    isDelicate: calcIsDelicate,
    category: calcIsDelicate ? 'Laptops & Computers' : 'Accessories',
  } as any;

  const calcResult = calculateDynamicShipping({
    cartItems: [{ product: calcItem, quantity: 1 }],
    county: calcCounty,
    deliveryType: calcDeliveryType,
    urgencyLevel: calcUrgency,
    securityLevel: calcSecurity,
    rules: currentRules,
  });

  const allAvailableCounties = getAvailableCounties(customStations);

  return (
    <div className="space-y-6">
      {/* SECTION 0: DELIVERY METHODS & PRICING CONFIGURATION (ACTIVE AT CHECKOUT) */}
      <div className="bg-white border-2 border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#0052cc]" />
                <span>Delivery Methods &amp; Pricing Configuration</span>
              </h3>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                Live at Checkout ({deliveryMethods.filter((m) => m.isEnabled !== false).length} Active)
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Admin can add, customize pricing, toggle, or remove shipping and delivery options. Changes recalculate instantly in customer checkout final total.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddMethod(!showAddMethod)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAddMethod ? 'Close Form' : 'Add Delivery Method'}</span>
          </button>
        </div>

        {methodError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 px-3 py-2 rounded-lg text-xs font-semibold">
            {methodError}
          </div>
        )}

        {/* ADD DELIVERY METHOD FORM */}
        {showAddMethod && (
          <form onSubmit={handleAddDeliveryMethod} className="bg-emerald-50/60 border-2 border-emerald-400 rounded-xl p-4 space-y-3 shadow-xs animate-in fade-in">
            <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
              <h4 className="font-black text-slate-900 text-xs flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Create New Custom Delivery Method</span>
              </h4>
              <span className="text-[11px] text-emerald-700 font-semibold">Instantly added to checkout options</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Method Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mombasa Coastal Express Rider"
                  value={newMethod.name}
                  onChange={(e) => setNewMethod({ ...newMethod, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Type / Category</label>
                <select
                  value={newMethod.type}
                  onChange={(e) => setNewMethod({ ...newMethod, type: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white focus:border-emerald-600 focus:outline-none font-semibold"
                >
                  <option value="doorstep">Doorstep Courier (Home / Office)</option>
                  <option value="pickup_station">Pickup Station / Courier Locker</option>
                  <option value="store_pickup">Store In-Person Pickup (Free)</option>
                  <option value="express">Express Priority Dispatch</option>
                  <option value="custom">Regional Shuttle / Cargo Service</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Delivery Fee (KSh) *</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-xs font-bold text-gray-400">KSh</span>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="350"
                    value={newMethod.baseFee}
                    onChange={(e) => setNewMethod({ ...newMethod, baseFee: Number(e.target.value) })}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded text-xs bg-white font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Estimated Transit Time</label>
                <input
                  type="text"
                  placeholder="e.g. 1 - 2 Business Days, Same Day"
                  value={newMethod.estimatedDays}
                  onChange={(e) => setNewMethod({ ...newMethod, estimatedDays: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Highlight Badge Label (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Fastest, Popular, Economical"
                  value={newMethod.badge}
                  onChange={(e) => setNewMethod({ ...newMethod, badge: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-5">
                <input
                  type="checkbox"
                  id="newMethodFreeDelivery"
                  checked={newMethod.freeDeliveryEligible !== false}
                  onChange={(e) => setNewMethod({ ...newMethod, freeDeliveryEligible: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                />
                <label htmlFor="newMethodFreeDelivery" className="text-xs font-bold text-slate-800 cursor-pointer">
                  Eligible for Free Delivery threshold
                </label>
              </div>
            </div>

            <div>
              <label className="block text-gray-700 font-bold text-xs mb-1">Description / Customer Note</label>
              <input
                type="text"
                placeholder="e.g. Courier rider delivers straight to your residential or office building."
                value={newMethod.description}
                onChange={(e) => setNewMethod({ ...newMethod, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-emerald-200">
              <button
                type="button"
                onClick={() => setShowAddMethod(false)}
                className="px-3 py-1.5 border border-gray-300 text-gray-700 text-xs font-semibold rounded hover:bg-gray-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save Delivery Method</span>
              </button>
            </div>
          </form>
        )}

        {/* DELIVERY METHODS LIST & PRICING EDITING CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {deliveryMethods.map((method) => {
            const isEnabled = method.isEnabled !== false;
            return (
              <div
                key={method.id}
                className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                  isEnabled
                    ? 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    : 'bg-gray-100/60 border-gray-200 opacity-60'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-white border border-gray-200 text-[#0052cc] shadow-2xs">
                        <Truck className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-xs text-slate-900 flex items-center gap-1.5">
                          <span>{method.name}</span>
                          {method.badge && (
                            <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-1.5 py-0.2 rounded">
                              {method.badge}
                            </span>
                          )}
                        </h4>
                        <span className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-gray-400" />
                          <span>{method.estimatedDays}</span>
                          <span className="text-gray-300">•</span>
                          <span className="capitalize text-slate-600 font-medium">Type: {method.type.replace('_', ' ')}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleUpdateDeliveryMethod(method.id, { isEnabled: !isEnabled })}
                        className={`p-1 rounded text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                          isEnabled
                            ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                            : 'text-gray-500 bg-gray-200 hover:bg-gray-300'
                        }`}
                        title={isEnabled ? 'Click to disable' : 'Click to enable'}
                      >
                        {isEnabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                        <span className="text-[10px]">{isEnabled ? 'Active' : 'Disabled'}</span>
                      </button>

                      {method.id.startsWith('delivery-') && (
                        pendingDeleteMethodId === method.id ? (
                          <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded px-1.5 py-0.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteDeliveryMethod(method.id)}
                              className="bg-rose-600 hover:bg-rose-700 text-white px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteMethodId(null)}
                              className="bg-white hover:bg-gray-100 text-slate-700 border border-gray-300 px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteMethodId(method.id)}
                            className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                            title="Delete custom delivery method"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 line-clamp-2 my-2 bg-white/70 p-2 rounded border border-gray-100">
                    {method.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-200/80 mt-1">
                  <div className="flex items-center gap-1 text-[11px] text-gray-500">
                    <span>Free on KSh 50k+:</span>
                    <strong className={method.freeDeliveryEligible !== false ? 'text-emerald-700' : 'text-gray-400'}>
                      {method.freeDeliveryEligible !== false ? 'Yes' : 'No'}
                    </strong>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-700">Fee (KSh):</span>
                    <input
                      type="number"
                      min="0"
                      value={method.baseFee}
                      onChange={(e) => handleUpdateDeliveryMethod(method.id, { baseFee: Number(e.target.value) })}
                      className="w-20 px-2 py-1 text-xs font-black text-slate-900 bg-white border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none text-right font-mono"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {/* SECTION 1: CUSTOM PICKUP & SHIPPING PLACES */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-3">
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#0052cc]" />
              <span>Admin-Configured Pickup &amp; Shipping Places</span>
              <span className="bg-amber-100 text-amber-900 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
                {customStations.length} custom places
              </span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Add custom pickup lockers, agent counters (Rohal Lockers, Partner Agents, or Regional Drop Points).
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddStation(!showAddStation)}
            className="bg-[#0052cc] hover:bg-amber-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAddStation ? 'Close Form' : 'Add Pickup Station'}</span>
          </button>
        </div>

        {stationError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 px-3 py-2 rounded-lg text-xs font-semibold">
            {stationError}
          </div>
        )}

        {/* ADD STATION FORM MODAL / COLLAPSIBLE */}
        {showAddStation && (
          <form onSubmit={handleAddStation} className="bg-white border-2 border-amber-400/60 rounded-xl p-4 space-y-3.5 shadow-sm animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="font-black text-slate-900 text-xs flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Configure New Pickup Location / Station</span>
              </h4>
              <span className="text-[11px] text-gray-400">Instantly available in customer checkout</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Station / Locker Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kitale Rohal Collection Station"
                  value={newStation.name}
                  onChange={(e) => setNewStation({ ...newStation, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">County *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Trans Nzoia, Uasin Gishu, Bungoma"
                  value={newStation.county}
                  onChange={(e) => setNewStation({ ...newStation, county: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Subcounty / Town *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kitale CBD, Webuye Town"
                  value={newStation.subcounty}
                  onChange={(e) => setNewStation({ ...newStation, subcounty: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Ward (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Hospital Ward, Central"
                  value={newStation.ward}
                  onChange={(e) => setNewStation({ ...newStation, ward: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Operating Agency</label>
                <select
                  value={newStation.agency}
                  onChange={(e) => setNewStation({ ...newStation, agency: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none bg-white"
                >
                  <option value="Rohal Official Hub">Rohal Official Hub (Default)</option>
                  <option value="Rohal Store">Rohal Flagship Store (Tarita Centre Eldoret)</option>
                  <option value="Rohal County Locker Station">Rohal County Locker Station</option>
                  <option value="Rohal Partner Agent Drop Point">Rohal Partner Agent Drop Point</option>
                  <option value="Registered Courier Partner">Registered Courier Partner (Admin Registered)</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Pickup Fee (KSh) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={newStation.fee}
                  onChange={(e) => setNewStation({ ...newStation, fee: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Prominent Landmark</label>
                <input
                  type="text"
                  placeholder="e.g. Opposite Post Office, Next to Equity Bank"
                  value={newStation.landmark}
                  onChange={(e) => setNewStation({ ...newStation, landmark: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Physical Street Address</label>
                <input
                  type="text"
                  placeholder="e.g. Kenyatta Street, Ground Floor Room 12"
                  value={newStation.address}
                  onChange={(e) => setNewStation({ ...newStation, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Operating Hours</label>
                <input
                  type="text"
                  placeholder="Mon - Sat: 8:00 AM - 6:30 PM"
                  value={newStation.operatingHours}
                  onChange={(e) => setNewStation({ ...newStation, operatingHours: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Estimated Arrival</label>
                <input
                  type="text"
                  placeholder="Next Day Morning (10:00 AM)"
                  value={newStation.estimatedArrival}
                  onChange={(e) => setNewStation({ ...newStation, estimatedArrival: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold text-xs mb-1">Badge Tag</label>
                <input
                  type="text"
                  placeholder="e.g. Fast Collection, Free Pickup"
                  value={newStation.badge}
                  onChange={(e) => setNewStation({ ...newStation, badge: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setShowAddStation(false)}
                className="px-3 py-1.5 border border-gray-300 rounded text-xs text-gray-600 hover:bg-gray-100 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#0052cc] hover:bg-amber-600 text-white rounded text-xs font-extrabold shadow cursor-pointer"
              >
                Save &amp; Activate Pickup Station
              </button>
            </div>
          </form>
        )}

        {/* LIST OF CUSTOM PICKUP STATIONS */}
        {customStations.length === 0 ? (
          <div className="bg-white border border-dashed border-gray-300 rounded-xl p-6 text-center text-gray-500">
            <Building className="w-8 h-8 mx-auto text-gray-300 mb-2" />
            <p className="font-bold text-xs text-gray-700">No Custom Pickup Stations Added Yet</p>
            <p className="text-[11px] text-gray-500 mt-0.5">
              The system is currently using the 500+ built-in agency pickup stations across all 47 counties. Click "Add Pickup Station" above to create dedicated partner hubs!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
            {customStations.map((station) => (
              <div
                key={station.id}
                className={`p-3 rounded-xl border transition-all ${
                  station.active !== false
                    ? 'bg-white border-gray-200 shadow-xs'
                    : 'bg-gray-100 border-gray-300 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-slate-900 text-xs">{station.name}</span>
                      {station.badge && (
                        <span className="bg-amber-100 text-amber-900 text-[9px] font-bold px-1.5 py-0.2 rounded">
                          {station.badge}
                        </span>
                      )}
                      <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.2 rounded">
                        {station.agency}
                      </span>
                    </div>

                    <p className="text-[11px] text-gray-600 mt-1">
                      <strong>Location:</strong> {station.subcounty}, {station.county}
                      {station.ward ? ` (${station.ward})` : ''}
                    </p>
                    <p className="text-[10px] text-gray-500">{station.address}</p>

                    <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-400">
                      <span>{station.operatingHours}</span>
                      <span>•</span>
                      <span className="text-emerald-700 font-semibold">{station.estimatedArrival}</span>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0 space-y-1">
                    <span className="font-black text-xs text-slate-900 block">
                      {formatKSh(station.fee)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleStationActive(station.id)}
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded cursor-pointer ${
                          station.active !== false
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-200 text-gray-600'
                        }`}
                        title="Toggle Active"
                      >
                        {station.active !== false ? 'Active' : 'Disabled'}
                      </button>
                      {pendingDeleteStationId === station.id ? (
                        <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded px-1.5 py-0.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteStation(station.id)}
                            className="bg-rose-600 hover:bg-rose-700 text-white px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteStationId(null)}
                            className="bg-white hover:bg-gray-100 text-slate-700 border border-gray-300 px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteStationId(station.id)}
                          className="text-rose-600 hover:text-rose-800 p-1 hover:bg-rose-50 rounded cursor-pointer"
                          title="Delete Station"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 2: DYNAMIC SHIPPING ENGINE CALCULATION RULES */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="border-b border-gray-200 pb-3 flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#0052cc]" />
              <span>Dynamic Shipping Calculation Engine (Weight, Delicate, Urgency &amp; Range)</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Live calculation engine enforced across checkout. Strictly no free shipping; all orders range from KSh 50 to KSh 1,500. Pickup stations take up to 3 - 5 days but are as cheap as 50 bob just like Jumia checkout.
            </p>
          </div>
          <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
            Mandate: No Free Shipping (50 – 1500 KSh | From 50 Bob)
          </span>
        </div>

        {/* 0. BASE FARES & PICKUP STATION ALLOWANCE */}
        <div className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 border-b pb-1.5">
            <Building className="w-3.5 h-3.5 text-emerald-600" />
            <span>0. Base Pickup &amp; Near Picking Point Fares (50 Bob Economy Floor)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-700 font-bold text-[11px] mb-1">
                Near Picking Point / Station Base Fee (KSh)
              </label>
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-400 font-bold">KSh</span>
                <input
                  type="number"
                  min={50}
                  max={500}
                  value={currentRules.nearPickupStationBaseFee ?? 50}
                  onChange={(e) => updateRules({ nearPickupStationBaseFee: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-xs font-bold font-mono"
                />
              </div>
              <span className="text-[10px] text-gray-400">Jumia-style economy collection rate (50 bob, takes 3 - 5 business days)</span>
            </div>

            <div>
              <label className="block text-gray-700 font-bold text-[11px] mb-1">
                Local Eldoret Hub Base Fee (KSh)
              </label>
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-400 font-bold">KSh</span>
                <input
                  type="number"
                  min={50}
                  max={500}
                  value={currentRules.localBaseFee ?? 50}
                  onChange={(e) => updateRules({ localBaseFee: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-xs font-bold font-mono"
                />
              </div>
              <span className="text-[10px] text-gray-400">In-person collection handling fee at Tarita Centre Eldoret branch</span>
            </div>
          </div>
        </div>

        {/* 1. WEIGHT CALCULATION TIER */}
        <div className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 border-b pb-1.5">
            <Package className="w-3.5 h-3.5 text-sky-600" />
            <span>1. Cart Weight Calculation (Kilograms)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-700 font-bold text-[11px] mb-1">
                Base Weight Allowance (kg included in base)
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  value={currentRules.baseWeightAllowanceKg ?? 1.0}
                  onChange={(e) => updateRules({ baseWeightAllowanceKg: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-xs font-bold font-mono"
                />
                <span className="text-xs text-gray-500 font-bold">kg</span>
              </div>
              <span className="text-[10px] text-gray-400">First 1.0 kg covered under route base fare</span>
            </div>

            <div>
              <label className="block text-gray-700 font-bold text-[11px] mb-1">
                Excess Weight Rate (KSh per kg)
              </label>
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-400 font-bold">KSh</span>
                <input
                  type="number"
                  min={10}
                  max={200}
                  value={currentRules.perKgRate ?? 45}
                  onChange={(e) => updateRules({ perKgRate: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-xs font-bold font-mono"
                />
                <span className="text-xs text-gray-500 font-bold">/kg</span>
              </div>
              <span className="text-[10px] text-gray-400">Applies to heavy towers, monitors, laserjets &amp; bulk hardware</span>
            </div>
          </div>
        </div>

        {/* 2. DELICATE & FRAGILE ELECTRONICS */}
        <div className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 border-b pb-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
            <span>2. Delicate &amp; Fragile Hardware Protection Fee</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-700 font-bold text-[11px] mb-1">
                Delicate Handling Fee (Base Protection)
              </label>
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-400 font-bold">KSh</span>
                <input
                  type="number"
                  min={0}
                  value={currentRules.delicateHandlingFee ?? 120}
                  onChange={(e) => updateRules({ delicateHandlingFee: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-xs font-bold font-mono"
                />
              </div>
              <span className="text-[10px] text-gray-400">
                Applied to laptops, LED screens, glass touch POS, smartphones &amp; optical scanners
              </span>
            </div>

            <div className="bg-amber-50/60 p-2.5 rounded-lg border border-amber-200 text-[11px] text-amber-900">
              <strong className="block font-bold mb-0.5">Delicate Category Detection:</strong>
              Covers cushioned foam wrapping, fragile warning tags, and courier anti-shock handling for all screen and sensor hardware.
            </div>
          </div>
        </div>

        {/* 3. URGENCY SPEED DISPATCH */}
        <div className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 border-b pb-1.5">
            <Clock className="w-3.5 h-3.5 text-sky-600" />
            <span>3. Urgency &amp; Dispatch Speed Tiers</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-gray-700 font-bold text-[11px] mb-1">
                Standard Economy (2-3 Days / 3-5 Days for Stations)
              </label>
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-400 font-bold">KSh</span>
                <input
                  type="number"
                  min={0}
                  value={currentRules.standardUrgencyFee ?? 0}
                  onChange={(e) => updateRules({ standardUrgencyFee: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-xs font-bold font-mono"
                />
              </div>
              <span className="text-[10px] text-gray-400">Regular parcel courier schedule</span>
            </div>

            <div>
              <label className="block text-gray-700 font-bold text-[11px] mb-1">
                Next-Day Express (Within 24h)
              </label>
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-400 font-bold">+KSh</span>
                <input
                  type="number"
                  min={0}
                  value={currentRules.expressUrgencyFee ?? 200}
                  onChange={(e) => updateRules({ expressUrgencyFee: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-xs font-bold font-mono"
                />
              </div>
              <span className="text-[10px] text-gray-400">Overnight express dispatch</span>
            </div>

            <div>
              <label className="block text-gray-700 font-bold text-[11px] mb-1">
                Priority Rush (Same-Day / Under 12h)
              </label>
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-400 font-bold">+KSh</span>
                <input
                  type="number"
                  min={0}
                  value={currentRules.priorityUrgencyFee ?? 420}
                  onChange={(e) => updateRules({ priorityUrgencyFee: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-xs font-bold font-mono"
                />
              </div>
              <span className="text-[10px] text-gray-400">Immediate rider / express shuttle</span>
            </div>
          </div>
        </div>

        {/* 4. ENFORCED RANGE BOUNDARIES [50 TO 1500] & STRICT POLICY */}
        <div className="bg-slate-900 text-white p-3.5 rounded-xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-extrabold text-xs text-amber-400 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              <span>4. Strict Bound Limits (Range: KSh 50 to KSh 1,500)</span>
            </span>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800">
              Clamped in Engine
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-900">
            <div className="bg-white p-2.5 rounded-lg border border-slate-700">
              <label className="block text-slate-800 font-black text-[11px] mb-1">
                Strict Minimum Fee Floor (KSh)
              </label>
              <input
                type="number"
                min={50}
                max={1500}
                value={currentRules.minFee ?? 50}
                onChange={(e) => updateRules({ minFee: Math.max(50, Number(e.target.value)) })}
                className="w-full px-2 py-1 border border-gray-300 rounded text-xs font-black font-mono"
              />
              <span className="text-[10px] text-gray-500 block mt-1">
                Strict floor: as cheap as 50 bob (KSh 50) near picking points and pickup stations (takes 3 - 5 days).
              </span>
            </div>

            <div className="bg-white p-2.5 rounded-lg border border-slate-700">
              <label className="block text-slate-800 font-black text-[11px] mb-1">
                Strict Maximum Fee Cap (KSh)
              </label>
              <input
                type="number"
                min={50}
                max={1500}
                value={currentRules.maxFee ?? 1500}
                onChange={(e) => updateRules({ maxFee: Math.min(1500, Number(e.target.value)) })}
                className="w-full px-2 py-1 border border-gray-300 rounded text-xs font-black font-mono"
              />
              <span className="text-[10px] text-gray-500 block mt-1">
                Strict ceiling: even heaviest fragile priority cargo is capped at KSh 1,500.
              </span>
            </div>
          </div>

          <div className="text-[11px] text-amber-200/90 bg-amber-950/40 p-2.5 rounded-lg border border-amber-800/60 leading-relaxed">
            <strong>Mandatory Policy Notice:</strong> Free shipping is completely eliminated. All previous free delivery waivers (including KSh 50,000 threshold waivers) are suppressed. Every single order is calculated by Weight, Delicate nature, and Urgency, and strictly clamped between <strong>KSh 50</strong> and <strong>KSh 1,500</strong>. Pickup station economy transit takes up to 3 - 5 days but is as cheap as 50 bob just like Jumia checkout.
          </div>
        </div>
      </div>

      {/* SECTION 3: INTERACTIVE SHIPPING FEE CALCULATOR */}
      <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-5 space-y-3.5 border border-slate-800">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-[#0052cc] text-slate-950 flex items-center justify-center font-black">
              ⚡
            </div>
            <div>
              <h4 className="font-extrabold text-xs text-white">Live Shipping Rate Calculator</h4>
              <p className="text-[10px] text-gray-400">
                Calculate live delivery fees based on Weight, Delicate handling, and Urgency (clamped 50 – 1500)
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono bg-slate-800 text-amber-400 px-2 py-0.5 rounded border border-amber-400/30">
            Strict [50 - 1500] Active (50 Bob Pickup Station)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-slate-900">
          <div>
            <label className="block text-gray-400 text-[10px] font-bold mb-1">County Destination</label>
            <select
              value={calcCounty}
              onChange={(e) => setCalcCounty(e.target.value)}
              className="w-full px-2 py-1.5 rounded bg-white text-xs font-bold"
            >
              {allAvailableCounties.slice(0, 20).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-gray-400 text-[10px] font-bold mb-1">Cart Weight (kg)</label>
            <input
              type="number"
              step="0.5"
              min="0.2"
              max="50"
              value={calcWeightKg}
              onChange={(e) => setCalcWeightKg(Math.max(0.1, Number(e.target.value)))}
              className="w-full px-2 py-1.5 rounded bg-white text-xs font-black font-mono"
            />
          </div>

          <div>
            <label className="block text-gray-400 text-[10px] font-bold mb-1">Delicate / Fragile?</label>
            <select
              value={calcIsDelicate ? 'yes' : 'no'}
              onChange={(e) => setCalcIsDelicate(e.target.value === 'yes')}
              className="w-full px-2 py-1.5 rounded bg-white text-xs font-bold"
            >
              <option value="yes">Yes (Screens/Laptops/Optics)</option>
              <option value="no">No (Non-Fragile / Cables)</option>
            </select>
          </div>

          <div>
            <label className="block text-gray-400 text-[10px] font-bold mb-1">Urgency Dispatch</label>
            <select
              value={calcUrgency}
              onChange={(e) => setCalcUrgency(e.target.value as UrgencyLevel)}
              className="w-full px-2 py-1.5 rounded bg-white text-xs font-bold"
            >
              <option value="standard">Standard (2 - 3 Days)</option>
              <option value="express">Next-Day Express (+KSh 200)</option>
              <option value="priority">Priority Same-Day (+KSh 420)</option>
            </select>
          </div>

          <div>
            <label className="block text-gray-400 text-[10px] font-bold mb-1">Delivery Channel</label>
            <select
              value={calcDeliveryType}
              onChange={(e) => setCalcDeliveryType(e.target.value as any)}
              className="w-full px-2 py-1.5 rounded bg-white text-xs font-bold"
            >
              <option value="doorstep_courier">Doorstep Courier Rider</option>
              <option value="pickup_station">Pickup Station / Locker</option>
            </select>
          </div>
        </div>

        {/* CALCULATOR OUTPUT BREAKDOWN CARD */}
        <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 text-xs space-y-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-gray-300 text-[11px]">
            <div>
              <span className="text-gray-400 block text-[10px]">Route Base ({calcResult.distanceZoneLabel}):</span>
              <strong className="text-white font-mono">{formatKSh(calcResult.baseFee)}</strong>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px]">Weight Fee ({calcResult.totalWeightKg} kg):</span>
              <strong className="text-white font-mono">+{formatKSh(calcResult.weightFee)}</strong>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px]">Delicate Handling:</span>
              <strong className={calcResult.isDelicate ? 'text-amber-400 font-mono' : 'text-gray-400 font-mono'}>
                {calcResult.delicateFee > 0 ? `+${formatKSh(calcResult.delicateFee)}` : 'KSh 0'}
              </strong>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px]">Urgency Surcharge:</span>
              <strong className={calcResult.urgencyFee > 0 ? 'text-sky-400 font-mono' : 'text-gray-400 font-mono'}>
                {calcResult.urgencyFee > 0 ? `+${formatKSh(calcResult.urgencyFee)}` : 'KSh 0'}
              </strong>
            </div>
          </div>

          {calcResult.isNearPickingPoint && (
            <div className="bg-emerald-950/70 border border-emerald-700/80 rounded p-2 text-[10px] text-emerald-300 flex items-center justify-between">
              <span className="font-semibold flex items-center gap-1">
                <span>📍 Near Picking Point Rate Applied:</span>
                <strong className="text-white font-mono">50 Bob Flat Floor</strong>
              </span>
              <span className="text-emerald-400 font-mono">Transit: {calcResult.estimatedTransitDays || '3 - 5 Business Days'}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-800 flex-wrap gap-2">
            <span className="text-amber-400 text-[11px] font-semibold flex items-center gap-1">
              <span>Policy Range Enforced:</span>
              <span className="font-mono bg-amber-950/80 px-2 py-0.5 rounded border border-amber-800/80">
                KSh {calcResult.minFee} to KSh {calcResult.maxFee} (No Free Shipping)
              </span>
            </span>
            <div className="text-right">
              <span className="text-gray-400 text-[11px] mr-2">Final Clamped Fee:</span>
              <span className="text-[#0052cc] font-black text-base font-mono">
                {formatKSh(calcResult.totalDeliveryFee)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
