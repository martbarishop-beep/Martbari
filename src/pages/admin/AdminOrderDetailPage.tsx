import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  Calculator,
  Check,
  Compass,
  Copy,
  Edit2,
  ExternalLink,
  MessageCircle,
  Phone,
  Printer,
  Truck,
} from 'lucide-react';
import { CustomerInvoice, buildInvoiceFromAdminOrder } from '../../components/CustomerInvoice';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useToast } from '../../context/ToastContext';
import { logActivity } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { isNonNegativeNumber } from '../../lib/validation';
import type {
  Courier,
  Customer,
  Order,
  OrderItem,
  OrderStatus,
  OrderStatusHistory,
  PaymentStatus,
  Supplier,
} from '../../types/database';

const FALLBACK_COURIERS = [
  'Steadfast Courier',
  'Pathao Courier',
  'RedX',
  'Paperfly',
  'Sundarban Courier',
  'SA Paribahan',
];

export const AdminOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAdminAuth();
  const { showToast } = useToast();
  const { adminLang, at, formatAdminPrice, formatAdminDate } = useAdminLanguage();

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [history, setHistory] = useState<OrderStatusHistory[]>([]);
  const [profileNames, setProfileNames] = useState<Record<string, string>>({});
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [suppliers, setSuppliers] = useState<Record<string, Supplier>>({});
  const [couriers, setCouriers] = useState<Courier[]>([]);

  // Status transition
  const [statusNote, setStatusNote] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Payment edit
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [isSavingPayment, setIsSavingPayment] = useState(false);

  // Courier & charges edit
  const [courierId, setCourierId] = useState<string>('');
  const [courierName, setCourierName] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [courierCharge, setCourierCharge] = useState<string>('0');
  const [codFee, setCodFee] = useState<string>('0');
  const [codAmount, setCodAmount] = useState<string>('0');
  const [returnAdjustment, setReturnAdjustment] = useState<string>('0');
  const [isSavingCourier, setIsSavingCourier] = useState(false);

  // Item inline cost editing
  const [editingCostItemId, setEditingCostItemId] = useState<string | null>(null);
  const [editingCostValue, setEditingCostValue] = useState<string>('0');
  const [savingItemCost, setSavingItemCost] = useState(false);

  // Admin notes
  const [adminNote, setAdminNote] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  // Block customer dialog
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [blockReason, setBlockReason] = useState('');

  // Clean Customer Invoice preview modal
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  const fetchOrderDetails = async () => {
    if (!supabase || !id) return;
    setLoading(true);
    try {
      const [orderRes, itemRes, histRes, suppRes, courRes] = await Promise.all([
        supabase.from('orders').select('*').eq('id', id).single(),
        supabase.from('order_items').select('*').eq('order_id', id),
        supabase
          .from('order_status_history')
          .select('*')
          .eq('order_id', id)
          .order('created_at', { ascending: false }),
        supabase.from('suppliers').select('*'),
        supabase.from('couriers').select('*').eq('is_active', true).order('name'),
      ]);

      if (orderRes.error) throw orderRes.error;
      const ord = orderRes.data as Order;
      setOrder(ord);
      setPaymentStatus(ord.payment_status);
      setSenderNumber(ord.payment_sender_number || '');
      setTrxId(ord.payment_trx_id || '');
      setCourierId(ord.courier_id || '');
      setCourierName(ord.courier_name || '');
      setTrackingCode(ord.tracking_code || '');
      setTrackingUrl(ord.tracking_url || '');
      setCourierCharge(
        String(
          Number(ord.delivery_charge_courier) > 0
            ? ord.delivery_charge_courier
            : (ord.courier_fee ?? 0),
        ),
      );
      setCodFee(String(ord.cod_charge ?? 0));
      setCodAmount(
        String(
          Number(ord.cod_amount) > 0
            ? ord.cod_amount
            : (ord.payment_method === 'cod' ? ord.total : 0),
        ),
      );
      setReturnAdjustment(String(ord.return_adjustment ?? 0));
      setAdminNote(ord.admin_note || '');

      setItems((itemRes.data || []) as OrderItem[]);

      const histList = (histRes.data || []) as OrderStatusHistory[];
      setHistory(histList);

      // Load profile display names for audit trail
      const userIds = Array.from(
        new Set(histList.map((h) => h.changed_by).filter((v): v is string => Boolean(v))),
      );
      if (userIds.length > 0) {
        const { data: profs } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', userIds);
        if (profs) {
          const pMap: Record<string, string> = {};
          for (const p of profs as Array<{ id: string; full_name: string | null }>) {
            pMap[p.id] = p.full_name || 'Staff';
          }
          setProfileNames(pMap);
        }
      }

      if (ord.phone) {
        const { data: custData } = await supabase
          .from('customers')
          .select('*')
          .eq('phone', ord.phone)
          .maybeSingle();
        if (custData) setCustomer(custData as Customer);
      }

      if (suppRes.data) {
        const sMap: Record<string, Supplier> = {};
        suppRes.data.forEach((s) => {
          sMap[s.id] = s as Supplier;
        });
        setSuppliers(sMap);
      }

      if (!courRes.error && courRes.data) {
        setCouriers(courRes.data as Courier[]);
      }
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: adminLang === 'bn' ? 'অর্ডার লোড ব্যর্থ' : 'Failed to load order',
        description: (err as Error)?.message,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchOrderDetails();
  }, [id]);

  // Update Status handler
  const handleUpdateStatus = async (newStatus: OrderStatus) => {
    if (!supabase || !order || order.is_void) return;
    setIsUpdatingStatus(true);
    try {
      const nowIso = new Date().toISOString();
      const payload: Record<string, unknown> = {
        status: newStatus,
        updated_at: nowIso,
      };
      if (newStatus === 'delivered' && !order.delivered_at) {
        payload.delivered_at = nowIso;
      } else if (newStatus === 'courier_paid') {
        payload.courier_paid_at = nowIso;
        payload.payment_status = 'paid';
        payload.courier_settlement_status = 'received';
        payload.payment_received_at = nowIso;
      } else if (newStatus === 'supplier_paid') {
        payload.supplier_paid_at = nowIso;
      }

      const { error: updErr } = await supabase
        .from('orders')
        .update(payload)
        .eq('id', order.id);
      if (updErr) throw updErr;

      if (newStatus === 'placed_with_supplier' || newStatus === 'ordered_from_supplier') {
        await supabase
          .from('order_items')
          .update({ supplier_order_status: 'ordered' })
          .eq('order_id', order.id)
          .eq('supplier_order_status', 'not_ordered');
      }

      await supabase.from('order_status_history').insert({
        order_id: order.id,
        status: newStatus,
        note: statusNote.trim() || `Status changed to ${newStatus}`,
        changed_by: user?.id || null,
      });

      // Restore stock on cancel/reject/return if not test order and not already in terminal negative state
      if (
        !order.is_test &&
        (newStatus === 'cancelled' || newStatus === 'rejected' || newStatus === 'returned') &&
        order.status !== 'cancelled' &&
        order.status !== 'rejected' &&
        order.status !== 'returned'
      ) {
        const prodTrackMap = new Map<string, { stock: number; track_stock: boolean }>();
        const productIds = Array.from(
          new Set(items.map((it) => it.product_id).filter((pid): pid is string => Boolean(pid))),
        );
        if (productIds.length > 0) {
          const { data: prodRows } = await supabase
            .from('products')
            .select('id, stock, track_stock')
            .in('id', productIds);
          if (prodRows) {
            for (const p of prodRows as Array<{ id: string; stock: number; track_stock: boolean }>) {
              prodTrackMap.set(p.id, { stock: Number(p.stock || 0), track_stock: p.track_stock !== false });
            }
          }
        }

        const variantRestore = new Map<string, number>();
        const productRestore = new Map<string, number>();
        for (const item of items) {
          if (!item.product_id) continue;
          const prodInfo = prodTrackMap.get(item.product_id);
          if (!prodInfo || !prodInfo.track_stock) continue;
          if (item.variant_id) {
            variantRestore.set(item.variant_id, (variantRestore.get(item.variant_id) || 0) + item.quantity);
          } else {
            productRestore.set(item.product_id, (productRestore.get(item.product_id) || 0) + item.quantity);
          }
        }

        for (const [variantId, qty] of variantRestore.entries()) {
          const { data: vr } = await supabase
            .from('product_variants')
            .select('stock')
            .eq('id', variantId)
            .maybeSingle();
          if (vr) {
            await supabase
              .from('product_variants')
              .update({ stock: Number(vr.stock || 0) + qty })
              .eq('id', variantId);
          }
        }

        for (const [productId, qty] of productRestore.entries()) {
          const prodInfo = prodTrackMap.get(productId);
          if (prodInfo) {
            await supabase
              .from('products')
              .update({ stock: prodInfo.stock + qty })
              .eq('id', productId);
          }
        }
      }

      setStatusNote('');
      showToast({
        type: 'success',
        title: adminLang === 'bn' ? 'স্ট্যাটাস আপডেট হয়েছে' : 'Order Status Updated',
        description: `${order.order_number} → ${at(`status.${newStatus}`)}`,
      });
      void fetchOrderDetails();

      await logActivity('UPDATE_ORDER_STATUS', 'orders', order.id, {
        from: order.status,
        to: newStatus,
      });
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Update failed', description: (err as Error)?.message });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Save inline supplier cost on an order item
  const handleSaveItemCost = async (item: OrderItem) => {
    if (!supabase || order?.is_void) return;
    if (!isNonNegativeNumber(editingCostValue)) {
      showToast({
        type: 'error',
        title: adminLang === 'bn' ? 'ক্রয়মূল্য ০ বা তার বেশি হতে হবে' : 'Cost must be >= 0',
      });
      return;
    }

    const newCost = Number(editingCostValue);
    setSavingItemCost(true);
    try {
      const { error } = await supabase
        .from('order_items')
        .update({ cost_price: newCost })
        .eq('id', item.id);
      if (error) throw error;

      const updatedItems = items.map((it) =>
        it.id === item.id ? { ...it, cost_price: newCost } : it,
      );
      setItems(updatedItems);
      setEditingCostItemId(null);

      // Sync non-voided supplier_orders amount if exists
      const totalNewCost = updatedItems.reduce(
        (s, it) => s + Number(it.cost_price || 0) * Number(it.quantity || 1),
        0,
      );
      if (item.supplier_id && order) {
        const suppItemsCost = updatedItems
          .filter((it) => it.supplier_id === item.supplier_id)
          .reduce((s, it) => s + Number(it.cost_price || 0) * Number(it.quantity || 1), 0);
        await supabase
          .from('supplier_orders')
          .update({ supplier_amount: suppItemsCost })
          .eq('order_id', order.id)
          .eq('supplier_id', item.supplier_id)
          .eq('is_void', false);
      }

      showToast({
        type: 'success',
        title: adminLang === 'bn' ? 'সাপ্লায়ার ক্রয়মূল্য আপডেট হয়েছে' : 'Supplier cost updated',
        description: adminLang === 'bn' ? `মোট কেনা খরচ: ${formatAdminPrice(totalNewCost)}` : undefined,
      });
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to update cost', description: (err as Error)?.message });
    } finally {
      setSavingItemCost(false);
    }
  };

  const handleSavePayment = async () => {
    if (!supabase || !order || order.is_void) return;
    setIsSavingPayment(true);
    try {
      const payload = {
        payment_status: paymentStatus,
        payment_sender_number: senderNumber.trim() || null,
        payment_trx_id: trxId.trim() || null,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('orders').update(payload).eq('id', order.id);
      if (error) throw error;
      setOrder((prev) => (prev ? { ...prev, ...payload } : null));
      showToast({
        type: 'success',
        title: adminLang === 'bn' ? 'পেমেন্ট তথ্য সংরক্ষিত' : 'Payment details saved',
      });
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Payment save failed', description: (err as Error)?.message });
    } finally {
      setIsSavingPayment(false);
    }
  };

  const handleCourierSelect = (selectedName: string) => {
    setCourierName(selectedName);
    const matched = couriers.find((c) => c.name === selectedName);
    if (matched) {
      setCourierId(matched.id);
      const isDhaka = (order?.district || '').toLowerCase().includes('dhaka') || (order?.district || '').includes('ঢাকা');
      const suggested = isDhaka ? matched.default_charge_dhaka : matched.default_charge_outside;
      if (Number(courierCharge) === 0 && suggested > 0) {
        setCourierCharge(String(suggested));
      }
      if (Number(codFee) === 0 && matched.cod_fee_percent > 0 && Number(codAmount) > 0) {
        setCodFee(String(Math.round((Number(codAmount) * matched.cod_fee_percent) / 100)));
      }
      if (trackingCode.trim() && matched.tracking_url_template) {
        setTrackingUrl(matched.tracking_url_template.replace('{tracking_code}', trackingCode.trim()));
      }
    } else {
      setCourierId('');
    }
  };

  const handleSaveCourier = async () => {
    if (!supabase || !order || order.is_void) return;

    if (
      !isNonNegativeNumber(courierCharge) ||
      !isNonNegativeNumber(codFee) ||
      !isNonNegativeNumber(codAmount) ||
      !isNonNegativeNumber(returnAdjustment)
    ) {
      showToast({
        type: 'error',
        title: adminLang === 'bn' ? 'সঠিক সংখ্যা দিন' : 'Charges cannot be negative',
      });
      return;
    }

    setIsSavingCourier(true);
    try {
      let autoUrl = trackingUrl.trim();
      const matched = couriers.find((c) => c.id === courierId || c.name === courierName);
      if (trackingCode.trim()) {
        if (matched?.tracking_url_template) {
          autoUrl = matched.tracking_url_template.replace('{tracking_code}', trackingCode.trim());
        } else if (!autoUrl) {
          const c = courierName.toLowerCase();
          if (c.includes('steadfast')) {
            autoUrl = `https://steadfast.com.bd/t/${trackingCode.trim()}`;
          } else if (c.includes('pathao')) {
            autoUrl = `https://merchant.pathao.com/tracking?consignment_id=${trackingCode.trim()}`;
          } else if (c.includes('redx')) {
            autoUrl = `https://redx.com.bd/track-global-parcel/?trackingId=${trackingCode.trim()}`;
          }
        }
      }

      const chg = Number(courierCharge);
      const fee = Number(codFee);
      const cod = Number(codAmount);
      const ret = Number(returnAdjustment);

      const payload: Record<string, unknown> = {
        courier_id: matched?.id || courierId || null,
        courier_name: courierName.trim() || null,
        tracking_code: trackingCode.trim() || null,
        tracking_url: autoUrl || null,
        delivery_charge_courier: chg,
        courier_fee: chg,
        cod_charge: fee,
        cod_amount: cod,
        return_adjustment: ret,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from('orders').update(payload).eq('id', order.id);
      if (error) throw error;

      setTrackingUrl(autoUrl);
      setOrder((prev) => (prev ? ({ ...prev, ...payload } as Order) : null));
      showToast({
        type: 'success',
        title: adminLang === 'bn' ? 'কুরিয়ার ও চার্জ সংরক্ষিত হয়েছে' : 'Courier & charges saved',
      });
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Courier save failed', description: (err as Error)?.message });
    } finally {
      setIsSavingCourier(false);
    }
  };

  const handleSaveAdminNote = async () => {
    if (!supabase || !order || order.is_void) return;
    setIsSavingNote(true);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ admin_note: adminNote.trim() || null, updated_at: new Date().toISOString() })
        .eq('id', order.id);
      if (error) throw error;
      showToast({
        type: 'success',
        title: adminLang === 'bn' ? 'নোট সংরক্ষিত হয়েছে' : 'Admin note saved',
      });
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Note save failed', description: (err as Error)?.message });
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleBlockCustomer = async () => {
    if (!supabase || !order || order.is_void) return;
    try {
      if (customer) {
        await supabase
          .from('customers')
          .update({
            is_blocked: true,
            block_reason: blockReason.trim() || 'Blocked by staff',
          })
          .eq('id', customer.id);
      } else {
        await supabase.from('customers').insert({
          name: order.customer_name,
          phone: order.phone,
          district: order.district,
          default_address: order.address,
          is_blocked: true,
          block_reason: blockReason.trim() || 'Blocked by staff',
        });
      }

      showToast({
        type: 'warning',
        title: adminLang === 'bn' ? 'কাস্টমার ব্লক করা হয়েছে' : 'Customer Blocked',
      });
      setIsBlockModalOpen(false);
      void fetchOrderDetails();
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Block failed', description: (err as Error)?.message });
    }
  };

  const copySupplierOrderMessage = async (supplierIdKey: string | null) => {
    if (!order) return;
    const relevantItems = items.filter((it) => (supplierIdKey ? it.supplier_id === supplierIdKey : true));
    const supp = supplierIdKey ? suppliers[supplierIdKey] : null;

    const itemsText = relevantItems
      .map(
        (it, idx) =>
          `${idx + 1}. ${it.product_name} — Qty: ${it.quantity} (Cost: ৳${it.cost_price || 0})`,
      )
      .join('\n');

    const msg = `*NEW DROPSHIP ORDER - MARTBARI*
Order ID: #${order.order_number}

*Items:*
${itemsText}

*Customer Shipping Address:*
Name: ${order.customer_name}
Phone: ${order.phone}
Address: ${order.address}
District: ${order.district}
COD Amount: ৳${order.cod_amount ?? order.total}

Please confirm & share tracking code once dispatched.`;

    await navigator.clipboard.writeText(msg);
    showToast({
      type: 'success',
      title: adminLang === 'bn' ? 'কপি হয়েছে!' : 'Copied to Clipboard!',
      description: `${supp?.name || 'Supplier'}`,
    });
  };

  const handleMarkSupplierOrdered = async () => {
    if (!supabase || !order || order.is_void) return;
    try {
      await supabase
        .from('order_items')
        .update({ supplier_order_status: 'ordered' })
        .eq('order_id', order.id);

      // Group items by supplier to ensure supplier_orders rows exist
      const groupedCost: Record<string, number> = {};
      for (const it of items) {
        const key = it.supplier_id || '__none__';
        groupedCost[key] = (groupedCost[key] || 0) + Number(it.cost_price || 0) * Number(it.quantity || 1);
      }

      for (const [suppKey, amt] of Object.entries(groupedCost)) {
        const suppId = suppKey === '__none__' ? null : suppKey;
        try {
          let existingQ = supabase
            .from('supplier_orders')
            .select('id')
            .eq('order_id', order.id)
            .eq('is_void', false);
          existingQ = suppId ? existingQ.eq('supplier_id', suppId) : existingQ.is('supplier_id', null);
          const { data: existing } = await existingQ;
          if (!existing || existing.length === 0) {
            await supabase.from('supplier_orders').insert({
              supplier_id: suppId,
              order_id: order.id,
              status: 'placed',
              supplier_amount: amt,
              is_test: Boolean(order.is_test),
              created_by: user?.id || null,
            });
          }
        } catch {
          // Ignore if supplier_orders migration isn't run yet
        }
      }

      await handleUpdateStatus('placed_with_supplier');
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to update', description: (err as Error)?.message });
    }
  };

  const copyCustomerPhone = async () => {
    if (!order?.phone) return;
    await navigator.clipboard.writeText(order.phone);
    showToast({
      type: 'success',
      title: at('orderDetail.phoneCopiedToast'),
      description: order.phone,
    });
  };

  const copyCustomerConfirmationMsg = async () => {
    if (!order) return;
    const msg = `আসসালামু আলাইকুম ${order.customer_name}, মার্টবাড়ি (MartBari) থেকে আপনার #${order.order_number} অর্ডারটি সফলভাবে কনফার্ম করা হয়েছে। মোট বিল: ৳${order.total}। দ্রুত ডেলিভারির জন্য আমাদের সাথেই থাকুন।`;
    await navigator.clipboard.writeText(msg);
    showToast({ type: 'success', title: adminLang === 'bn' ? 'কনফার্মেশন মেসেজ কপি হয়েছে' : 'Copied Confirmation SMS' });
  };

  const copyCustomerShippedMsg = async () => {
    if (!order) return;
    const msg = `প্রিয় ${order.customer_name}, আপনার মার্টবাড়ি অর্ডার #${order.order_number} কুরিয়ারে (${order.courier_name || 'কুরিয়ার'}) পাঠানো হয়েছে। ট্র্যাকিং কোড: ${order.tracking_code || 'শীঘ্রই পাবেন'}। ধন্যবাদ!`;
    await navigator.clipboard.writeText(msg);
    showToast({ type: 'success', title: adminLang === 'bn' ? 'কুরিয়ার মেসেজ কপি হয়েছে' : 'Copied Shipped SMS' });
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" className="text-[#F47125]" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4 rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-8 text-center">
        <p className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">
          {adminLang === 'bn' ? 'অর্ডার পাওয়া যায়নি' : 'Order not found'}
        </p>
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F47125] px-4 py-2 text-xs font-bold text-white hover:bg-[#e05e13]"
        >
          <ArrowLeft className="h-4 w-4" />
          {at('common.back')}
        </Link>
      </div>
    );
  }

  // Exact Profit Formula:
  // (itemsRevenue - discount) + customerDeliveryCharge - supplierCost - actualCourierCharge - codFee
  const itemsRevenue =
    items.length > 0
      ? items.reduce((sum, it) => sum + Number(it.selling_price ?? it.unit_price ?? 0) * Number(it.quantity || 1), 0)
      : Number(order.subtotal || 0);
  const discountAmt = Number(order.discount_amount || 0);
  const customerDeliveryCharge =
    Number(order.delivery_charge_charged) > 0
      ? Number(order.delivery_charge_charged)
      : Number(order.delivery_charge || 0);
  const supplierCost = items.reduce(
    (sum, it) => sum + Number(it.cost_price || 0) * Number(it.quantity || 1),
    0,
  );
  const actualCourierCharge = Number(courierCharge || 0);
  const actualCodFee = Number(codFee || 0);
  const returnAdj = Number(returnAdjustment || 0);

  const isNegativeTerminal = order.status === 'cancelled' || order.status === 'rejected';
  const isReturned = order.status === 'returned';
  const netOrderProfit = isNegativeTerminal
    ? 0
    : isReturned
      ? -(actualCourierCharge + actualCodFee + returnAdj)
      : itemsRevenue - discountAmt + customerDeliveryCharge - supplierCost - actualCourierCharge - actualCodFee;

  const isVoided = Boolean(order.is_void);
  const courierOptionsList =
    couriers.length > 0 ? couriers.map((c) => c.name) : FALLBACK_COURIERS;

  const customerInvoiceData = buildInvoiceFromAdminOrder(order, items);

  const lifecycleSteps = [
    { key: 'pending', label: at('orderDetail.trackerStepPending') },
    { key: 'confirmed', label: at('orderDetail.trackerStepConfirmed') },
    { key: 'placed_with_supplier', label: at('orderDetail.trackerStepSupplier') },
    { key: 'shipped', label: at('orderDetail.trackerStepShipped') },
    { key: 'delivered', label: at('orderDetail.trackerStepDelivered') },
    { key: 'courier_paid', label: at('orderDetail.trackerStepCourierPaid') },
    { key: 'supplier_paid', label: at('orderDetail.trackerStepSupplierPaid') },
  ] as const;

  const normalizedTrackerStatus =
    order.status === 'ordered_from_supplier' ? 'placed_with_supplier' : order.status;
  const activeStepIndex = lifecycleSteps.findIndex((s) => s.key === normalizedTrackerStatus);

  const getNextActionText = (status: OrderStatus): string => {
    switch (status) {
      case 'pending':
        return at('orderDetail.actionPending');
      case 'confirmed':
        return at('orderDetail.actionConfirmed');
      case 'placed_with_supplier':
      case 'ordered_from_supplier':
        return at('orderDetail.actionPlacedSupplier');
      case 'shipped':
        return at('orderDetail.actionShipped');
      case 'delivered':
        return at('orderDetail.actionDelivered');
      case 'courier_paid':
        return at('orderDetail.actionCourierPaid');
      case 'supplier_paid':
        return at('orderDetail.actionSupplierPaid');
      case 'returned':
        return at('orderDetail.actionReturned');
      case 'cancelled':
      case 'rejected':
        return at('orderDetail.actionCancelled');
      default:
        return at('orderDetail.actionPending');
    }
  };

  const isTerminalState =
    order.status === 'cancelled' || order.status === 'rejected' || order.status === 'returned';

  return (
    <>
      <div className="space-y-6 pb-16 print:hidden">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/orders"
            className="flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] text-[#475569] dark:text-[#B8C5D8] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2844] transition-colors shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100 font-mono">
                {at('orderDetail.orderLabel', { num: order.order_number })}
              </h1>
              <StatusBadge type="order" status={order.status} />
              <StatusBadge type="payment" status={order.payment_status} />
              {isVoided && (
                <span className="rounded bg-rose-100 dark:bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:text-rose-200">
                  {at('common.voidedBadge')} ({at('common.readOnly')})
                </span>
              )}
              {order.is_test && (
                <span className="rounded bg-amber-100 dark:bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:text-amber-200">
                  {at('orders.testBadge')}
                </span>
              )}
              {order.source === 'ai_chat' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 dark:bg-purple-500/20 border border-purple-200 dark:border-purple-500/30 px-2 py-0.5 text-[10px] font-bold text-purple-800 dark:text-purple-200">
                  AI Chat
                </span>
              )}
            </div>
            <p className="text-xs text-[#475569] dark:text-[#B8C5D8]">
              {at('orderDetail.placedOn', { date: formatAdminDate(order.created_at, true) })} •{' '}
              {at('orderDetail.source')}:{' '}
              <span className="font-semibold uppercase text-[#0F1A2C] dark:text-slate-100">{order.source}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void copySupplierOrderMessage(null)}
            className="gap-1.5 min-h-[44px] sm:min-h-[38px]"
          >
            <Copy className="h-4 w-4" />
            {at('orderDetail.copyForSupplierBtn')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowInvoiceModal(true)}
            className="gap-1.5 min-h-[44px] sm:min-h-[38px]"
          >
            <Printer className="h-4 w-4" />
            {at('orderDetail.printInvoice')}
          </Button>
        </div>
      </div>

      {isVoided && (
        <div className="rounded-2xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/35 p-4 text-xs text-rose-900 dark:text-rose-200 space-y-1">
          <div className="font-bold text-sm flex items-center gap-2">
            <Ban className="h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300" />
            <span>{at('orderDetail.voidedBannerTitle')}</span>
          </div>
          <p>{at('orderDetail.voidedBannerDesc')}</p>
          {order.void_reason && (
            <p className="font-semibold pt-0.5">
              {adminLang === 'bn' ? 'কারণ:' : 'Reason:'} {order.void_reason}
            </p>
          )}
        </div>
      )}

      {/* Horizontal Order Lifecycle Step Tracker */}
      <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
            {at('orderDetail.trackerTitle')}
          </span>
          {isTerminalState && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-900 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
              {order.status === 'cancelled'
                ? at('orderDetail.trackerTerminalCancelled')
                : order.status === 'rejected'
                ? at('orderDetail.trackerTerminalRejected')
                : at('orderDetail.trackerTerminalReturned')}
            </span>
          )}
        </div>

        <div className="admin-scrollbar overflow-x-auto pb-1">
          <ol className="flex min-w-[680px] items-center justify-between gap-2">
            {lifecycleSteps.map((step, idx) => {
              const isCompleted = !isTerminalState && activeStepIndex > idx;
              const isCurrent = !isTerminalState && activeStepIndex === idx;
              return (
                <li
                  key={step.key}
                  className="flex flex-1 items-center gap-2 min-w-0"
                >
                  <div
                    className={`flex flex-1 items-center gap-2 rounded-xl border px-2.5 py-2 transition-colors ${
                      isCurrent
                        ? 'border-[#C2410C] bg-[#FFF4EC] text-[#9A3412] dark:border-[#F47125] dark:bg-[#F47125]/20 dark:text-orange-100 shadow-xs'
                        : isCompleted
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                        : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#475569] dark:border-[#2D4063] dark:bg-[#0E1729] dark:text-[#B8C5D8]'
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                        isCurrent
                          ? 'bg-[#C2410C] text-white dark:bg-[#F47125]'
                          : isCompleted
                          ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                          : 'bg-[#E2E8F0] text-[#334155] dark:bg-[#1A2844] dark:text-[#B8C5D8]'
                      }`}
                    >
                      {isCompleted ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                    </span>
                    <span className="truncate text-[11px] font-bold leading-tight">
                      {step.label}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Highlighted "What To Do Now" Guidance Box */}
        <div
          className={`rounded-xl border p-4 ${
            isTerminalState
              ? 'border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-950/30'
              : 'border-[#F47125]/45 bg-[#FFF8F3] dark:border-[#F47125]/45 dark:bg-[#192338]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div
                className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  isTerminalState
                    ? 'bg-rose-200/70 text-rose-900 dark:bg-rose-500/25 dark:text-rose-200'
                    : 'bg-[#F47125]/15 text-[#C2410C] dark:bg-[#F47125]/25 dark:text-[#FF9458]'
                }`}
              >
                <Compass className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
                  {at('orderDetail.nextActionTitle')}
                </p>
                <p className="mt-0.5 text-sm font-semibold leading-snug text-[#0F1A2C] dark:text-slate-100">
                  {getNextActionText(order.status)}
                </p>
              </div>
            </div>

            {order.status === 'confirmed' && (
              <Button
                type="button"
                size="sm"
                onClick={() => void copySupplierOrderMessage(null)}
                leftIcon={<Copy className="h-3.5 w-3.5" />}
                className="shrink-0"
              >
                {at('orderDetail.copyForSupplierBtn')}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* High-Contrast Customer & Financial Key Info Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#23334F] pb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#B8C5D8]">
              {at('orderDetail.highlightCustomerTitle')}
            </h2>
            <span className="rounded-md bg-[#F1F5F9] dark:bg-[#1A2844] px-2 py-0.5 text-[11px] font-bold text-[#0F1A2C] dark:text-slate-100 uppercase">
              {order.payment_method}
            </span>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-base font-extrabold text-[#0F1A2C] dark:text-white">
                {order.customer_name}
              </p>
              <a
                href={`tel:${order.phone}`}
                className="inline-flex items-center gap-1.5 text-base font-mono font-bold text-[#C2410C] dark:text-[#FF9458] hover:underline"
              >
                <Phone className="h-4 w-4 shrink-0" />
                <span>{order.phone}</span>
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`tel:${order.phone}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-[#F8FAFC] dark:bg-[#0E1729] px-3 py-1.5 text-xs font-bold text-[#0F1A2C] dark:text-slate-100 hover:bg-[#F1F5F9] dark:hover:bg-[#1A2844]"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                {at('orderDetail.callCustomer')}
              </a>
              <button
                type="button"
                onClick={() => void copyCustomerPhone()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-3 py-1.5 text-xs font-bold text-[#0F1A2C] dark:text-slate-100 hover:bg-[#F1F5F9] dark:hover:bg-[#1A2844] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5 text-[#475569] dark:text-[#B8C5D8]" />
                {at('orderDetail.copyPhoneBtn')}
              </button>
            </div>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0E1729] border border-[#E2E8F0] dark:border-[#23334F] p-3 text-sm text-[#0F1A2C] dark:text-slate-100">
            <p className="font-medium leading-snug">{order.address}</p>
            <p className="mt-1 text-xs font-bold text-[#C2410C] dark:text-[#FF9458]">
              {at('orderDetail.districtLabel')} {order.district}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#23334F] pb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#B8C5D8]">
              {at('orderDetail.highlightFinanceTitle')}
            </h2>
            <span className="text-xs font-bold text-[#475569] dark:text-[#B8C5D8] tabular-nums">
              {at('orderDetail.orderedItems', { count: items.length })}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0E1729] border border-[#E2E8F0] dark:border-[#23334F] p-3">
              <span className="block text-[11px] font-semibold text-[#475569] dark:text-[#B8C5D8]">
                {at('orderDetail.totalAmount').replace(':', '')}
              </span>
              <span className="mt-1 block text-lg font-black text-[#0F1A2C] dark:text-white tabular-nums">
                {formatAdminPrice(order.total)}
              </span>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0E1729] border border-[#E2E8F0] dark:border-[#23334F] p-3">
              <span className="block text-[11px] font-semibold text-[#475569] dark:text-[#B8C5D8]">
                {at('orderDetail.supplierPurchaseCost').replace(/\s*\(৳\)$/, '')}
              </span>
              <span className="mt-1 block text-lg font-black text-rose-700 dark:text-rose-300 tabular-nums">
                {formatAdminPrice(supplierCost)}
              </span>
            </div>
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-500/35 p-3">
              <span className="block text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
                {at('orderDetail.netProfit').replace(':', '')}
              </span>
              <span
                className={`mt-1 block text-lg font-black tabular-nums ${
                  netOrderProfit >= 0
                    ? 'text-emerald-800 dark:text-emerald-200'
                    : 'text-rose-800 dark:text-rose-200'
                }`}
              >
                {formatAdminPrice(netOrderProfit)}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs font-semibold text-[#334155] dark:text-[#B8C5D8]">
              {at('orderDetail.codToCollect')}:{' '}
              <strong className="text-sm text-[#0F1A2C] dark:text-white tabular-nums">
                {formatAdminPrice(Number(codAmount || 0))}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => void copySupplierOrderMessage(null)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#17263E] dark:bg-[#F47125] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#1F3252] dark:hover:bg-[#D95F18] cursor-pointer transition-colors"
            >
              <Copy className="h-3.5 w-3.5" />
              {at('orderDetail.copyForSupplierBtn')}
            </button>
          </div>
        </div>
      </div>

      {/* 7-Step Lifecycle Transition Action Bar */}
      <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#334155] dark:text-[#B8C5D8]">
            {at('orderDetail.updateStatusTitle')}
          </span>
          <span className="text-xs text-[#475569] dark:text-[#B8C5D8]">
            {at('orderDetail.current')}{' '}
            <strong className="text-[#0F1A2C] dark:text-slate-100">{at(`status.${order.status}`)}</strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { status: 'confirmed', label: at('orderDetail.step1'), color: 'bg-blue-700 hover:bg-blue-800' },
              { status: 'placed_with_supplier', label: at('orderDetail.step2New'), color: 'bg-purple-700 hover:bg-purple-800' },
              { status: 'shipped', label: at('orderDetail.step3'), color: 'bg-indigo-700 hover:bg-indigo-800' },
              { status: 'delivered', label: at('orderDetail.step4'), color: 'bg-emerald-700 hover:bg-emerald-800' },
              { status: 'courier_paid', label: at('orderDetail.step5'), color: 'bg-teal-700 hover:bg-teal-800' },
              { status: 'supplier_paid', label: at('orderDetail.step6'), color: 'bg-cyan-800 hover:bg-cyan-900' },
              { status: 'rejected', label: at('status.rejected'), color: 'bg-rose-700 hover:bg-rose-800' },
              { status: 'cancelled', label: at('orderDetail.cancelOrder'), color: 'bg-red-700 hover:bg-red-800' },
              { status: 'returned', label: at('orderDetail.returnOrder'), color: 'bg-slate-700 hover:bg-slate-800' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.status}
              type="button"
              disabled={isVoided || isUpdatingStatus || order.status === btn.status}
              onClick={() => void handleUpdateStatus(btn.status)}
              className={`rounded-xl px-3 py-2 text-xs font-bold text-white shadow-xs transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${btn.color}`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="pt-1">
          <input
            type="text"
            disabled={isVoided}
            placeholder={at('orderDetail.auditPlaceholder')}
            value={statusNote}
            onChange={(e) => setStatusNote(e.target.value)}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-3 py-2 text-xs text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none disabled:opacity-50"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Cols */}
        <div className="space-y-6 lg:col-span-2">
          {/* Order Items Table with Inline Cost Edit */}
          <div className="rounded-2xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#131E33] shadow-xs overflow-hidden">
            <div className="border-b border-[#E1E4EA] dark:border-[#23334F] bg-[#F8FAFC] dark:bg-[#0E1729] px-5 py-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100">
                {at('orderDetail.orderedItems', { count: items.length })}
              </h2>
              <div
                className={`text-xs font-bold tabular-nums ${
                  netOrderProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {at('orderDetail.netProfit')} {formatAdminPrice(netOrderProfit)}
              </div>
            </div>

            <div className="overflow-x-auto admin-scrollbar">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E1E4EA] dark:border-[#23334F] bg-[#F8FAFC] dark:bg-[#0E1729] text-[#5B6577] dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">{at('orderDetail.col.item')}</th>
                    <th className="py-2.5 px-4 font-semibold">{at('orderDetail.col.price')}</th>
                    <th className="py-2.5 px-4 font-semibold">{at('orderDetail.col.cost')}</th>
                    <th className="py-2.5 px-4 font-semibold">{at('orderDetail.col.qty')}</th>
                    <th className="py-2.5 px-4 font-semibold">{at('orderDetail.col.total')}</th>
                    <th className="py-2.5 px-4 font-semibold">{at('orderDetail.col.profit')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F5] dark:divide-[#1E2E4A]">
                  {items.map((item) => {
                    const sellUnit = Number(item.selling_price ?? item.unit_price ?? 0);
                    const lineRevenue = sellUnit * item.quantity;
                    const lineCost = Number(item.cost_price || 0) * item.quantity;
                    const lineProfit = lineRevenue - lineCost;

                    return (
                      <tr key={item.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#182640]/60">
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#0F1A2C] dark:text-slate-100">{item.product_name}</div>
                          {item.supplier_id && (
                            <div className="text-[11px] text-[#5B6577] dark:text-slate-400">
                              {at('products.col.supplier')}: {suppliers[item.supplier_id]?.name || '—'}
                            </div>
                          )}
                          <div className="mt-1">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                item.supplier_order_status === 'ordered'
                                  ? 'bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300'
                                  : item.supplier_order_status === 'received'
                                    ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-gray-100 dark:bg-[#182640] text-gray-600 dark:text-slate-300'
                              }`}
                            >
                              {at('products.col.supplier')}: {at(`status.${item.supplier_order_status}`)}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F1A2C] dark:text-slate-200 tabular-nums">
                          {formatAdminPrice(sellUnit)}
                        </td>
                        <td className="py-3 px-4 text-[#5B6577] dark:text-slate-400 tabular-nums">
                          {editingCostItemId === item.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={0}
                                value={editingCostValue}
                                onChange={(e) => setEditingCostValue(e.target.value)}
                                className="w-20 rounded border border-[#F47125] bg-white dark:bg-[#0E1729] px-1.5 py-0.5 text-xs font-mono text-[#0F1A2C] dark:text-slate-100"
                              />
                              <button
                                type="button"
                                disabled={savingItemCost}
                                onClick={() => void handleSaveItemCost(item)}
                                className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                              >
                                ✓
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCostItemId(null)}
                                className="rounded bg-gray-200 dark:bg-[#1E2E4A] px-1.5 py-0.5 text-[10px] font-bold text-gray-700 dark:text-slate-300 cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          ) : isVoided ? (
                            <span>{formatAdminPrice(item.cost_price || 0)}</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCostItemId(item.id);
                                setEditingCostValue(String(item.cost_price || 0));
                              }}
                              className="inline-flex items-center gap-1 hover:text-[#F47125] cursor-pointer"
                              title={adminLang === 'bn' ? 'ক্রয়মূল্য পরিবর্তন করুন' : 'Edit agreed cost price'}
                            >
                              <span>{formatAdminPrice(item.cost_price || 0)}</span>
                              <Edit2 className="h-3 w-3 opacity-60" />
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-4 font-bold text-[#0F1A2C] dark:text-slate-100">{item.quantity}</td>
                        <td className="py-3 px-4 font-bold text-[#0F1A2C] dark:text-slate-100 tabular-nums">
                          {formatAdminPrice(lineRevenue)}
                        </td>
                        <td className="py-3 px-4 font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatAdminPrice(lineProfit)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Accounting & Net Profit Breakdown */}
            <div className="border-t border-[#E1E4EA] dark:border-[#23334F] bg-[#F8FAFC] dark:bg-[#0E1729] p-4 text-xs space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-[#0F1A2C] dark:text-slate-100 pb-1">
                <Calculator className="h-3.5 w-3.5 text-[#F47125]" />
                {at('orderDetail.profitCardTitle')}
              </div>
              <div className="flex justify-between text-[#5B6577] dark:text-slate-400">
                <span>{at('orderDetail.subtotal')}</span>
                <span className="font-semibold text-[#0F1A2C] dark:text-slate-200 tabular-nums">
                  {formatAdminPrice(itemsRevenue)}
                </span>
              </div>
              {discountAmt > 0 && (
                <div className="flex justify-between text-[#F47125] dark:text-[#FF8A47]">
                  <span>{at('orderDetail.discount', { code: order.coupon_code || 'Coupon' })}</span>
                  <span className="font-semibold tabular-nums">-{formatAdminPrice(discountAmt)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5B6577] dark:text-slate-400">
                <span>{at('orderDetail.deliveryCharge')}</span>
                <span className="font-semibold text-[#0F1A2C] dark:text-slate-200 tabular-nums">
                  +{formatAdminPrice(customerDeliveryCharge)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E1E4EA] dark:border-[#23334F] pt-1.5 font-bold text-[#0F1A2C] dark:text-slate-100">
                <span>{at('orderDetail.totalAmount')}</span>
                <span className="text-sm text-[#F47125] dark:text-[#FF8A47] tabular-nums">{formatAdminPrice(order.total)}</span>
              </div>

              <div className="pt-2 space-y-1 border-t border-dashed border-[#CBD5E1] dark:border-[#2D4263]">
                <div className="flex justify-between text-[#5B6577] dark:text-slate-400">
                  <span>(-) {at('orderDetail.supplierPurchaseCost')}</span>
                  <span className="font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                    -{formatAdminPrice(supplierCost)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5B6577] dark:text-slate-400">
                  <span>(-) {at('orderDetail.courierChargeCost')}</span>
                  <span className="font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                    -{formatAdminPrice(actualCourierCharge)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5B6577] dark:text-slate-400">
                  <span>(-) {at('orderDetail.codFeeCost')}</span>
                  <span className="font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                    -{formatAdminPrice(actualCodFee)}
                  </span>
                </div>
                {isReturned && returnAdj > 0 && (
                  <div className="flex justify-between text-[#5B6577] dark:text-slate-400">
                    <span>(-) {at('orderDetail.returnAdj')}</span>
                    <span className="font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                      -{formatAdminPrice(returnAdj)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex justify-between border-t border-[#E1E4EA] dark:border-[#23334F] pt-2 text-sm font-black">
                <span className="text-[#0F1A2C] dark:text-slate-100">{at('orderDetail.netProfit')}</span>
                <span className={netOrderProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400 tabular-nums' : 'text-rose-700 dark:text-rose-400 tabular-nums'}>
                  {formatAdminPrice(netOrderProfit)}
                </span>
              </div>
            </div>
          </div>

          {/* Dropshipping Fulfillment Card */}
          <div className="rounded-2xl border border-purple-200 dark:border-purple-500/30 bg-purple-50/40 dark:bg-purple-950/25 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-200 dark:border-purple-500/25 pb-2">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-purple-700 dark:text-purple-400" />
                <h2 className="text-sm font-bold text-purple-950 dark:text-purple-200 uppercase tracking-wider">
                  {at('orderDetail.dropshipTitle')}
                </h2>
              </div>
              <Button
                type="button"
                size="sm"
                disabled={isVoided}
                onClick={() => void handleMarkSupplierOrdered()}
                className="bg-purple-700 text-white hover:bg-purple-800 disabled:opacity-40"
              >
                {at('orderDetail.markSupplierOrdered')}
              </Button>
            </div>

            <p className="text-xs text-purple-900 dark:text-purple-200/80">{at('orderDetail.dropshipDesc')}</p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copySupplierOrderMessage(null)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-purple-300 dark:border-purple-500/40 bg-white dark:bg-[#131E33] px-3 py-1.5 text-xs font-bold text-purple-900 dark:text-purple-200 shadow-xs hover:bg-purple-50 dark:hover:bg-purple-900/30 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                {at('orderDetail.copySupplierMsg')}
              </button>
            </div>
          </div>

          {/* Customer Message Automation */}
          <div className="rounded-2xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-[#F1F3F5] dark:border-[#1E2E4A] pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
                {at('orderDetail.smsTitle')}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => void copyCustomerConfirmationMsg()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] px-3 py-1.5 font-semibold text-[#0F1A2C] dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-[#182640] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5 text-[#F47125]" />
                {at('orderDetail.copyConfirmSms')}
              </button>

              <button
                type="button"
                onClick={() => void copyCustomerShippedMsg()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] px-3 py-1.5 font-semibold text-[#0F1A2C] dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-[#182640] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                {at('orderDetail.copyShippedSms')}
              </button>
            </div>
          </div>

          {/* Status Timeline & Audit History */}
          <div className="rounded-2xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#F1F3F5] dark:border-[#1E2E4A] pb-2">
              {at('orderDetail.timelineTitle')}
            </h2>

            {(order.delivered_at || order.courier_paid_at || order.supplier_paid_at) && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1729] p-3 text-[11px] border border-[#E1E4EA] dark:border-[#23334F]">
                <div>
                  <span className="text-[#5B6577] dark:text-slate-400 block">
                    {adminLang === 'bn' ? 'ডেলিভারি সময়:' : 'Delivered At:'}
                  </span>
                  <strong className="text-[#0F1A2C] dark:text-slate-100">
                    {order.delivered_at ? formatAdminDate(order.delivered_at, true) : '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-[#5B6577] dark:text-slate-400 block">
                    {adminLang === 'bn' ? 'কুরিয়ার টাকা দিয়েছে:' : 'Courier Settled At:'}
                  </span>
                  <strong className="text-[#0F1A2C] dark:text-slate-100">
                    {order.courier_paid_at ? formatAdminDate(order.courier_paid_at, true) : '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-[#5B6577] dark:text-slate-400 block">
                    {adminLang === 'bn' ? 'সাপ্লায়ার পরিশোধ:' : 'Supplier Paid At:'}
                  </span>
                  <strong className="text-[#0F1A2C] dark:text-slate-100">
                    {order.supplier_paid_at ? formatAdminDate(order.supplier_paid_at, true) : '—'}
                  </strong>
                </div>
              </div>
            )}

            <div className="space-y-3 text-xs">
              {history.map((h, i) => (
                <div key={h.id || i} className="flex items-start gap-3 border-l-2 border-[#F47125] pl-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold uppercase text-[#0F1A2C] dark:text-slate-100">
                        {at(`status.${h.status}`)}
                      </span>
                      <span className="text-[11px] text-[#5B6577] dark:text-slate-400">
                        {formatAdminDate(h.created_at, true)}
                      </span>
                      {h.changed_by && (
                        <span className="rounded bg-gray-100 dark:bg-[#182640] px-1.5 py-0.5 text-[10px] font-semibold text-[#5B6577] dark:text-slate-300">
                          {at('orderDetail.changedBy')}: {profileNames[h.changed_by] || 'Admin'}
                        </span>
                      )}
                    </div>
                    {h.note && <p className="text-[#5B6577] dark:text-slate-400 mt-0.5">{h.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1 Col: Customer, Courier & Accounting, Payment, Notes */}
        <div className="space-y-6">
          {/* Customer Card */}
          <div className="rounded-2xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-[#F1F3F5] dark:border-[#1E2E4A] pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
                {at('orderDetail.customerProfile')}
              </h2>
              {customer?.is_blocked && (
                <span className="rounded-full bg-red-100 dark:bg-red-500/20 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:text-red-300">
                  {at('orderDetail.blockedBadge')}
                </span>
              )}
            </div>

            <div>
              <div className="font-bold text-sm text-[#0F1A2C] dark:text-slate-100">{order.customer_name}</div>
              <div className="text-xs font-mono text-[#5B6577] dark:text-slate-400">{order.phone}</div>
              {order.email && <div className="text-xs text-[#5B6577] dark:text-slate-400">{order.email}</div>}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <a
                href={`tel:${order.phone}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] py-2 text-xs font-bold text-[#0F1A2C] dark:text-slate-100 hover:bg-gray-50 dark:hover:bg-[#182640]"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                {at('orderDetail.callCustomer')}
              </a>
              <a
                href={`https://wa.me/88${order.phone.replace(/^0/, '')}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                WhatsApp
              </a>
            </div>

            <div className="pt-2 border-t border-[#F1F3F5] dark:border-[#1E2E4A] text-xs">
              <div className="font-semibold text-[#0F1A2C] dark:text-slate-200">{at('orderDetail.deliveryAddress')}</div>
              <p className="text-[#5B6577] dark:text-slate-400 mt-0.5">{order.address}</p>
              <div className="mt-1 font-bold text-[#F47125] dark:text-[#FF8A47]">
                {at('orderDetail.districtLabel')} {order.district}
              </div>
            </div>

            {customer && (
              <div className="rounded-xl bg-gray-50 dark:bg-[#0E1729] border border-transparent dark:border-[#23334F] p-2.5 text-xs text-[#5B6577] dark:text-slate-400 flex justify-between">
                <div>
                  {at('orderDetail.lifetimeOrders')}{' '}
                  <strong className="text-[#0F1A2C] dark:text-slate-100">{customer.total_orders}</strong>
                </div>
                <div>
                  {at('orderDetail.spentLabel')}{' '}
                  <strong className="text-[#0F1A2C] dark:text-slate-100 tabular-nums">
                    {formatAdminPrice(customer.total_spent)}
                  </strong>
                </div>
              </div>
            )}

            {!isVoided && !customer?.is_blocked && (
              <button
                type="button"
                onClick={() => setIsBlockModalOpen(true)}
                className="inline-flex items-center gap-1 text-xs text-red-600 dark:text-red-400 hover:underline pt-1 cursor-pointer"
              >
                <Ban className="h-3 w-3" /> {at('orderDetail.blockPhone')}
              </button>
            )}
          </div>

          {/* Courier & Shipping Charges Card */}
          <div className="rounded-2xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-[#F1F3F5] dark:border-[#1E2E4A] pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
                {at('orderDetail.courierTitle')}
              </h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isVoided || isSavingCourier}
                onClick={() => void handleSaveCourier()}
              >
                {isSavingCourier ? at('common.saving') : at('common.save')}
              </Button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F1A2C] dark:text-slate-200 mb-1">
                {at('orderDetail.courierService')}
              </label>
              <select
                value={courierName}
                onChange={(e) => handleCourierSelect(e.target.value)}
                className="w-full rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] px-3 py-2 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
              >
                <option value="">{at('orderDetail.selectCourier')}</option>
                {courierOptionsList.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F1A2C] dark:text-slate-200 mb-1">
                {at('orderDetail.trackingCode')}
              </label>
              <Input
                type="text"
                placeholder="e.g. STF-123456"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                className="font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#0F1A2C] dark:text-slate-200 mb-1">
                  {at('orderDetail.courierChargeCost')}
                </label>
                <Input
                  type="number"
                  min={0}
                  value={courierCharge}
                  onChange={(e) => setCourierCharge(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#0F1A2C] dark:text-slate-200 mb-1">
                  {at('orderDetail.codFeeCost')}
                </label>
                <Input
                  type="number"
                  min={0}
                  value={codFee}
                  onChange={(e) => setCodFee(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#0F1A2C] dark:text-slate-200 mb-1">
                  {at('orderDetail.codToCollect')}
                </label>
                <Input
                  type="number"
                  min={0}
                  value={codAmount}
                  onChange={(e) => setCodAmount(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#0F1A2C] dark:text-slate-200 mb-1">
                  {at('orderDetail.returnAdj')}
                </label>
                <Input
                  type="number"
                  min={0}
                  value={returnAdjustment}
                  onChange={(e) => setReturnAdjustment(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            {trackingUrl && (
              <div>
                <a
                  href={trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#F47125] dark:text-[#FF8A47] hover:underline"
                >
                  <ExternalLink className="h-3 w-3" /> {at('orderDetail.liveTracking')}
                </a>
              </div>
            )}
          </div>

          {/* Payment Details Card */}
          <div className="rounded-2xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-[#F1F3F5] dark:border-[#1E2E4A] pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
                {at('orderDetail.paymentTitle')}
              </h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isVoided || isSavingPayment}
                onClick={() => void handleSavePayment()}
              >
                {isSavingPayment ? at('common.saving') : at('common.save')}
              </Button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F1A2C] dark:text-slate-200 mb-1">
                {at('orderDetail.paymentTitle')}
              </label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="w-full rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] px-3 py-2 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
              >
                <option value="unpaid">{at('status.unpaid')}</option>
                <option value="paid">{at('status.paid')}</option>
                <option value="refunded">{at('status.refunded')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F1A2C] dark:text-slate-200 mb-1">
                {at('orderDetail.senderNumber')}
              </label>
              <Input
                type="text"
                value={senderNumber}
                onChange={(e) => setSenderNumber(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F1A2C] dark:text-slate-200 mb-1">
                {at('orderDetail.trxId')}
              </label>
              <Input
                type="text"
                value={trxId}
                onChange={(e) => setTrxId(e.target.value)}
                placeholder="e.g. 9J28DA10K"
                className="font-mono text-xs uppercase"
              />
            </div>
          </div>

          {/* Internal Staff Notes */}
          <div className="rounded-2xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-[#F1F3F5] dark:border-[#1E2E4A] pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
                {at('orderDetail.staffNoteTitle')}
              </h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isVoided || isSavingNote}
                onClick={() => void handleSaveAdminNote()}
              >
                {isSavingNote ? at('common.saving') : at('common.save')}
              </Button>
            </div>
            <textarea
              rows={3}
              disabled={isVoided}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder={at('orderDetail.staffNotePlaceholder')}
              className="w-full rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] p-2.5 text-xs text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#9CA3AF] dark:placeholder:text-slate-500 focus:border-[#F47125] focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>
      </div>

      {/* Block Customer Modal */}
      {isBlockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl border border-transparent dark:border-[#23334F] bg-white dark:bg-[#131E33] p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-red-600 dark:text-red-400 flex items-center gap-2">
              <Ban className="h-5 w-5" /> {at('orderDetail.blockModalTitle')}
            </h3>
            <p className="text-xs text-[#5B6577] dark:text-slate-400">{order.phone}</p>
            <input
              type="text"
              placeholder={at('orderDetail.blockReasonPlaceholder')}
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              className="w-full rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] p-2 text-xs text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#9CA3AF] dark:placeholder:text-slate-500 focus:border-[#F47125] focus:outline-none"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setIsBlockModalOpen(false)}>
                {at('common.cancel')}
              </Button>
              <Button size="sm" className="bg-red-600 text-white hover:bg-red-700" onClick={() => void handleBlockCustomer()}>
                {at('orderDetail.confirmBlock')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>

      {/* Customer Invoice Preview Modal (prints cleanly on A4 with zero cost/supplier/profit info) */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0F1A2C]/65 p-3 sm:p-6 backdrop-blur-[2px] print:static print:inset-auto print:overflow-visible print:bg-white print:p-0 print:backdrop-blur-none">
          <div className="mx-auto my-2 sm:my-4 max-w-[800px] print:my-0 print:max-w-none">
            <CustomerInvoice
              data={customerInvoiceData}
              lang={adminLang}
              onClose={() => setShowInvoiceModal(false)}
              closeVariant="close"
            />
          </div>
        </div>
      )}

      {/* Fallback print-only customer invoice if user presses Ctrl+P directly on Order Detail */}
      {!showInvoiceModal && (
        <div className="hidden print:block">
          <CustomerInvoice data={customerInvoiceData} lang={adminLang} showActions={false} />
        </div>
      )}
    </>
  );
};
