import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Search,
} from 'lucide-react';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';

export interface Column<T> {
  key: string;
  header: string;
  sortable?: boolean;
  render?: (row: T) => React.ReactNode;
  width?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  searchPlaceholder?: string;
  onSearchChange?: (term: string) => void;
  bulkActions?: React.ReactNode | ((selectedIds: string[]) => React.ReactNode);
  loading?: boolean;
  emptyMessage?: string;
  pageSize?: number;
  className?: string;
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  keyExtractor,
  searchPlaceholder,
  onSearchChange,
  bulkActions,
  loading = false,
  emptyMessage,
  pageSize = 15,
  className,
}: DataTableProps<T>) {
  const { at } = useAdminLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[]>(
    columns.map((c) => c.key),
  );
  const [isColMenuOpen, setIsColMenuOpen] = useState(false);

  // Client-side search if onSearchChange is not passed
  const filteredData = useMemo(() => {
    if (onSearchChange || !searchTerm.trim()) return data;
    const term = searchTerm.toLowerCase();
    return data.filter((row) =>
      Object.values(row).some((val) =>
        String(val ?? '').toLowerCase().includes(term),
      ),
    );
  }, [data, searchTerm, onSearchChange]);

  // Client-side sort
  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;
    return [...filteredData].sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      if (valA === valB) return 0;
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      return sortOrder === 'asc' ? 1 : -1;
    });
  }, [filteredData, sortKey, sortOrder]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const paginatedData = useMemo(() => {
    const from = (currentPage - 1) * pageSize;
    return sortedData.slice(from, from + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      if (sortOrder === 'asc') setSortOrder('desc');
      else {
        setSortKey(null);
        setSortOrder('asc');
      }
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(paginatedData.map(keyExtractor));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const isAllSelected =
    paginatedData.length > 0 &&
    paginatedData.every((row) => selectedIds.includes(keyExtractor(row)));

  const visibleColumns = columns.filter((col) =>
    visibleColumnKeys.includes(col.key),
  );

  return (
    <div className={cn('space-y-3.5', className)}>
      {/* Top Toolbar: Search, Column visibility, Bulk actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
              onSearchChange?.(e.target.value);
            }}
            placeholder={searchPlaceholder ?? at('common.search')}
            className="h-10 w-full rounded-[10px] border border-[#CBD5E1] bg-white pl-9 pr-3 text-xs text-[#0F1A2C] placeholder:text-[#64748B] focus:border-[#F47125] focus:outline-none focus:ring-2 focus:ring-[#F47125]/20 dark:border-[#2D4063] dark:bg-[#0E1729] dark:text-slate-100 dark:placeholder:text-[#94A3B8]"
          />
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#475569] dark:text-[#B8C5D8]" />
        </div>

        <div className="flex items-center gap-2">
          {/* Column Visibility Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsColMenuOpen((prev) => !prev)}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F1A2C] hover:bg-[#F1F5F9] dark:border-[#2D4063] dark:bg-[#131E33] dark:text-slate-100 dark:hover:bg-[#1A2844] cursor-pointer transition-colors"
            >
              <Eye className="h-3.5 w-3.5 text-[#475569] dark:text-[#B8C5D8]" />
              <span>{at('common.columns')}</span>
            </button>

            {isColMenuOpen && (
              <div className="absolute right-0 top-full z-30 mt-1 w-48 rounded-[12px] border border-[#CBD5E1] bg-white p-2 shadow-card space-y-1 dark:border-[#2D4063] dark:bg-[#131E33]">
                {columns.map((c) => {
                  const isChecked = visibleColumnKeys.includes(c.key);
                  return (
                    <label
                      key={c.key}
                      className="flex items-center gap-2 px-2 py-1.5 text-xs text-[#0F1A2C] hover:bg-[#F1F5F9] dark:text-slate-100 dark:hover:bg-[#1A2844] rounded-lg cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setVisibleColumnKeys([...visibleColumnKeys, c.key]);
                          } else if (visibleColumnKeys.length > 1) {
                            setVisibleColumnKeys(
                              visibleColumnKeys.filter((k) => k !== c.key),
                            );
                          }
                        }}
                        className="h-3.5 w-3.5 text-[#F47125] rounded border-[#CBD5E1] dark:border-[#2D4063]"
                      />
                      <span>{c.header}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bulk action strip if rows are selected */}
      {selectedIds.length > 0 && bulkActions && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] bg-[#F1F5F9] border border-[#CBD5E1] p-2.5 px-3.5 text-xs dark:bg-[#1A2844] dark:border-[#2D4063]">
          <span className="font-semibold text-[#0F1A2C] dark:text-slate-100">
            {at('common.selectedItems', { count: selectedIds.length })}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {typeof bulkActions === 'function'
              ? bulkActions(selectedIds)
              : bulkActions}
          </div>
        </div>
      )}

      {/* Main Table Container */}
      <div className="admin-scrollbar overflow-x-auto rounded-[12px] border border-[#CBD5E1] bg-white shadow-soft dark:border-[#2D4063] dark:bg-[#131E33]">
        <table className="w-full text-left text-xs text-[#0F1A2C] dark:text-slate-100">
          <thead className="border-b border-[#CBD5E1] bg-[#F1F5F9] text-[11px] font-bold uppercase tracking-wider text-[#334155] dark:border-[#2D4063] dark:bg-[#0E1729] dark:text-[#B8C5D8]">
            <tr>
              <th className="w-10 px-3.5 py-3 text-center">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={handleSelectAll}
                  aria-label="Select all"
                  className="h-3.5 w-3.5 rounded border-[#CBD5E1] text-[#F47125] focus:ring-[#F47125] cursor-pointer dark:border-[#2D4063]"
                />
              </th>
              {visibleColumns.map((col) => (
                <th
                  key={col.key}
                  style={{ width: col.width }}
                  onClick={() => col.sortable && handleSort(col.key)}
                  className={cn(
                    'px-3.5 py-3 whitespace-nowrap',
                    col.sortable && 'cursor-pointer select-none hover:text-[#0F1A2C] dark:hover:text-white',
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{col.header}</span>
                    {col.sortable && (
                      <span className="text-[#475569] dark:text-[#B8C5D8]">
                        {sortKey === col.key ? (
                          sortOrder === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-[#C2410C] dark:text-[#FF9458]" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-[#C2410C] dark:text-[#FF9458]" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3" />
                        )}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#23334F]">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td colSpan={visibleColumns.length + 1} className="p-4">
                    <div className="h-4 bg-[#E5E9F0] dark:bg-[#1E2E4A] rounded w-full" />
                  </td>
                </tr>
              ))
            ) : paginatedData.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleColumns.length + 1}
                  className="p-10 text-center text-xs font-medium text-[#475569] dark:text-[#B8C5D8]"
                >
                  {emptyMessage ?? at('common.noRecords')}
                </td>
              </tr>
            ) : (
              paginatedData.map((row) => {
                const id = keyExtractor(row);
                const isSelected = selectedIds.includes(id);
                return (
                  <tr
                    key={id}
                    className={cn(
                      'transition-colors hover:bg-[#F5F7FA] dark:hover:bg-[#182640]',
                      isSelected && 'bg-[#F47125]/5 dark:bg-[#F47125]/10',
                    )}
                  >
                    <td className="w-10 px-3.5 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleSelectRow(id)}
                        aria-label={`Select row ${id}`}
                        className="h-3.5 w-3.5 rounded border-[#17263E]/20 text-[#F47125] focus:ring-[#F47125] cursor-pointer dark:border-[#23334F]"
                      />
                    </td>
                    {visibleColumns.map((col) => (
                      <td key={col.key} className="px-3.5 py-3 whitespace-nowrap">
                        {col.render ? col.render(row) : String(row[col.key] ?? '')}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {!loading && sortedData.length > pageSize && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B6577] dark:text-slate-400 pt-1">
          <span>
            {at('common.showingEntries', {
              from: (currentPage - 1) * pageSize + 1,
              to: Math.min(currentPage * pageSize, sortedData.length),
              total: sortedData.length,
            })}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#17263E]/15 bg-white text-[#0F1A2C] hover:bg-[#F5F7FA] dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-200 dark:hover:bg-[#182640] disabled:opacity-40 cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="font-semibold text-[#0F1A2C] dark:text-slate-200 px-2 tabular-nums">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#17263E]/15 bg-white text-[#0F1A2C] hover:bg-[#F5F7FA] dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-200 dark:hover:bg-[#182640] disabled:opacity-40 cursor-pointer transition-colors"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
