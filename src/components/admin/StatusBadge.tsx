import React from 'react';
import {
  Ban,
  Banknote,
  CheckCircle2,
  Clock,
  PackageCheck,
  RotateCcw,
  Send,
  Truck,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { cn } from '../../lib/utils';
import type { OrderStatus, PaymentStatus, SupplierOrderStatus } from '../../types';

interface StatusBadgeProps {
  status: OrderStatus | PaymentStatus | SupplierOrderStatus | string;
  type?: 'order' | 'payment' | 'supplier';
  className?: string;
}

interface StatusStyleConfig {
  bg: string;
  text: string;
  key: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ORDER_STATUS_CLASSES: Record<string, StatusStyleConfig> = {
  pending: {
    bg: 'bg-amber-50 border-amber-300 dark:bg-amber-500/15 dark:border-amber-400/40',
    text: 'text-amber-900 dark:text-amber-200',
    key: 'status.pending',
    icon: Clock,
  },
  confirmed: {
    bg: 'bg-sky-50 border-sky-300 dark:bg-sky-500/15 dark:border-sky-400/40',
    text: 'text-sky-900 dark:text-sky-200',
    key: 'status.confirmed',
    icon: CheckCircle2,
  },
  placed_with_supplier: {
    bg: 'bg-violet-50 border-violet-300 dark:bg-violet-500/15 dark:border-violet-400/40',
    text: 'text-violet-900 dark:text-violet-200',
    key: 'status.placed_with_supplier',
    icon: Send,
  },
  ordered_from_supplier: {
    bg: 'bg-violet-50 border-violet-300 dark:bg-violet-500/15 dark:border-violet-400/40',
    text: 'text-violet-900 dark:text-violet-200',
    key: 'status.ordered_from_supplier',
    icon: Send,
  },
  shipped: {
    bg: 'bg-orange-50 border-orange-300 dark:bg-[#F47125]/20 dark:border-[#F47125]/45',
    text: 'text-[#9A3412] dark:text-orange-200',
    key: 'status.shipped',
    icon: Truck,
  },
  delivered: {
    bg: 'bg-emerald-50 border-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-400/40',
    text: 'text-emerald-900 dark:text-emerald-200',
    key: 'status.delivered',
    icon: PackageCheck,
  },
  courier_paid: {
    bg: 'bg-teal-50 border-teal-300 dark:bg-teal-500/15 dark:border-teal-400/40',
    text: 'text-teal-900 dark:text-teal-200',
    key: 'status.courier_paid',
    icon: Wallet,
  },
  supplier_paid: {
    bg: 'bg-green-50 border-green-300 dark:bg-green-500/15 dark:border-green-400/40',
    text: 'text-green-900 dark:text-green-200',
    key: 'status.supplier_paid',
    icon: Banknote,
  },
  cancelled: {
    bg: 'bg-rose-50 border-rose-300 dark:bg-rose-500/15 dark:border-rose-400/40',
    text: 'text-rose-900 dark:text-rose-200',
    key: 'status.cancelled',
    icon: XCircle,
  },
  rejected: {
    bg: 'bg-rose-50 border-rose-300 dark:bg-rose-500/15 dark:border-rose-400/40',
    text: 'text-rose-900 dark:text-rose-200',
    key: 'status.rejected',
    icon: Ban,
  },
  returned: {
    bg: 'bg-rose-50 border-rose-300 dark:bg-rose-500/15 dark:border-rose-400/40',
    text: 'text-rose-900 dark:text-rose-200',
    key: 'status.returned',
    icon: RotateCcw,
  },
};

const PAYMENT_STATUS_CLASSES: Record<string, StatusStyleConfig> = {
  unpaid: {
    bg: 'bg-rose-50 border-rose-300 dark:bg-rose-500/15 dark:border-rose-400/40',
    text: 'text-rose-900 dark:text-rose-200',
    key: 'status.unpaid',
    icon: Clock,
  },
  paid: {
    bg: 'bg-emerald-50 border-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-400/40',
    text: 'text-emerald-900 dark:text-emerald-200',
    key: 'status.paid',
    icon: CheckCircle2,
  },
  refunded: {
    bg: 'bg-slate-100 border-slate-300 dark:bg-[#1A2844] dark:border-[#3A4F73]',
    text: 'text-slate-800 dark:text-slate-200',
    key: 'status.refunded',
    icon: RotateCcw,
  },
};

const SUPPLIER_STATUS_CLASSES: Record<string, StatusStyleConfig> = {
  not_ordered: {
    bg: 'bg-slate-100 border-slate-300 dark:bg-[#1A2844] dark:border-[#3A4F73]',
    text: 'text-slate-800 dark:text-slate-200',
    key: 'status.not_ordered',
    icon: Clock,
  },
  ordered: {
    bg: 'bg-orange-50 border-orange-300 dark:bg-[#F47125]/20 dark:border-[#F47125]/45',
    text: 'text-[#9A3412] dark:text-orange-200',
    key: 'status.ordered',
    icon: Send,
  },
  placed: {
    bg: 'bg-violet-50 border-violet-300 dark:bg-violet-500/15 dark:border-violet-400/40',
    text: 'text-violet-900 dark:text-violet-200',
    key: 'status.placed_with_supplier',
    icon: Send,
  },
  dispatched: {
    bg: 'bg-orange-50 border-orange-300 dark:bg-[#F47125]/20 dark:border-[#F47125]/45',
    text: 'text-[#9A3412] dark:text-orange-200',
    key: 'status.shipped',
    icon: Truck,
  },
  delivered: {
    bg: 'bg-emerald-50 border-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-400/40',
    text: 'text-emerald-900 dark:text-emerald-200',
    key: 'status.delivered',
    icon: PackageCheck,
  },
  received: {
    bg: 'bg-emerald-50 border-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-400/40',
    text: 'text-emerald-900 dark:text-emerald-200',
    key: 'status.received',
    icon: PackageCheck,
  },
  returned: {
    bg: 'bg-rose-50 border-rose-300 dark:bg-rose-500/15 dark:border-rose-400/40',
    text: 'text-rose-900 dark:text-rose-200',
    key: 'status.returned',
    icon: RotateCcw,
  },
  cancelled: {
    bg: 'bg-rose-50 border-rose-300 dark:bg-rose-500/15 dark:border-rose-400/40',
    text: 'text-rose-900 dark:text-rose-200',
    key: 'status.cancelled',
    icon: XCircle,
  },
  failed: {
    bg: 'bg-rose-50 border-rose-300 dark:bg-rose-500/15 dark:border-rose-400/40',
    text: 'text-rose-900 dark:text-rose-200',
    key: 'status.failed',
    icon: Ban,
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  type = 'order',
  className,
}) => {
  const { at } = useAdminLanguage();

  const map =
    type === 'payment'
      ? PAYMENT_STATUS_CLASSES
      : type === 'supplier'
      ? SUPPLIER_STATUS_CLASSES
      : ORDER_STATUS_CLASSES;

  const conf = map[status];
  const bg = conf?.bg ?? 'bg-slate-100 border-slate-300 dark:bg-[#1A2844] dark:border-[#3A4F73]';
  const text = conf?.text ?? 'text-slate-800 dark:text-slate-200';
  const label = conf ? at(conf.key) : status.replace(/_/g, ' ');
  const Icon = conf?.icon ?? Clock;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-semibold leading-[1.45] whitespace-nowrap',
        bg,
        text,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};
