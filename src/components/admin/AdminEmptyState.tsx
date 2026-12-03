import React from 'react';
import { cn } from '../../lib/utils';

export interface AdminEmptyStateAction {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
}

export interface AdminEmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode | AdminEmptyStateAction;
  secondaryAction?: React.ReactNode | AdminEmptyStateAction;
  className?: string;
}

function isActionObject(val: unknown): val is AdminEmptyStateAction {
  return (
    typeof val === 'object' &&
    val !== null &&
    !React.isValidElement(val) &&
    'label' in val &&
    'onClick' in val
  );
}

export const AdminEmptyState: React.FC<AdminEmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className,
}) => {
  const renderAction = (item: React.ReactNode | AdminEmptyStateAction, variant: 'primary' | 'secondary') => {
    if (!item) return null;
    if (!isActionObject(item)) return item;
    return (
      <button
        type="button"
        onClick={item.onClick}
        className={cn(
          'inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-colors cursor-pointer',
          variant === 'primary'
            ? 'bg-[#F47125] text-white hover:bg-[#D95F18] shadow-xs'
            : 'border border-[#CBD5E1] bg-white text-[#0F1A2C] hover:bg-slate-50 dark:border-[#2D4063] dark:bg-[#131E33] dark:text-slate-100 dark:hover:bg-[#1A2844]',
        )}
      >
        {item.icon}
        <span>{item.label}</span>
      </button>
    );
  };

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#CBD5E1] bg-white px-6 py-10 text-center dark:border-[#2D4063] dark:bg-[#131E33]',
        className,
      )}
    >
      <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1F5F9] text-[#475569] dark:bg-[#1A2844] dark:text-[#B8C5D8]">
        {icon}
      </div>
      <h3 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-xs leading-relaxed text-[#475569] dark:text-[#B8C5D8]">
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {renderAction(action, 'primary')}
          {renderAction(secondaryAction, 'secondary')}
        </div>
      )}
    </div>
  );
};
