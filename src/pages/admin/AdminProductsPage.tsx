import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Download,
  Upload,
  Search,
  Filter,
  MoreVertical,
  Edit2,
  Copy,
  Trash2,
  Check,
  X,
  ExternalLink,
  Package,
  FileSpreadsheet,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { exportToCsv } from '../../lib/exportCsv';
import { logActivity } from '../../lib/auth';
import { insertOrUpdateWithOptionalIsDemo } from '../../lib/demoIsolation';
import { resolvePublicImageUrl } from '../../lib/imageUrls';
import { isNonNegativeNumber } from '../../lib/validation';
import { ProductImage } from '../../components/ProductImage';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useToast } from '../../context/ToastContext';
import { AdminEmptyState } from '../../components/admin/AdminEmptyState';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { clearHomeCache } from '../HomePage';
import { Product, Category, Brand, Supplier } from '../../types/database';

export const AdminProductsPage: React.FC = () => {
  const { user } = useAdminAuth();
  const { at, tAdminField, formatAdminPrice } = useAdminLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [productImages, setProductImages] = useState<Record<string, string>>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [showArchived, setShowArchived] = useState(false);

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Inline Editing
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editSalePrice, setEditSalePrice] = useState<number | null>(null);
  const [editStock, setEditStock] = useState<number>(0);
  const [isSavingInline, setIsSavingInline] = useState(false);

  // Delete & Duplicate Modal
  const [deleteProductCandidate, setDeleteProductCandidate] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  // CSV Import Modal
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResults, setImportResults] = useState<{ success: number; errors: string[] } | null>(null);

  // Fetch all catalog data
  const fetchData = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [pRes, cRes, bRes, sRes, imgRes] = await Promise.all([
        supabase.from('products').select('*').order('created_at', { ascending: false }),
        supabase.from('categories').select('*').order('name_en'),
        supabase.from('brands').select('*').order('name'),
        supabase.from('suppliers').select('*').order('name'),
        supabase.from('product_images').select('product_id, image_url').order('sort_order', { ascending: true }),
      ]);

      if (pRes.error) throw pRes.error;
      setProducts((pRes.data || []) as Product[]);
      setCategories((cRes.data || []) as Category[]);
      setBrands((bRes.data || []) as Brand[]);
      setSuppliers((sRes.data || []) as Supplier[]);

      // Map primary valid public image by product_id
      const imgMap: Record<string, string> = {};
      if (imgRes.data) {
        imgRes.data.forEach((img) => {
          const resolved = resolvePublicImageUrl(img.image_url, 'product-images');
          if (resolved && !imgMap[img.product_id]) {
            imgMap[img.product_id] = resolved;
          }
        });
      }
      setProductImages(imgMap);
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: 'Failed to fetch products',
        description: (err as Error)?.message,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, []);

  // Filter products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!showArchived && p.is_archived) return false;

      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNameEn = p.name_en.toLowerCase().includes(q);
        const matchNameBn = p.name_bn.toLowerCase().includes(q);
        const matchSku = p.sku.toLowerCase().includes(q);
        const matchBarcode = p.barcode ? p.barcode.toLowerCase().includes(q) : false;
        if (!matchNameEn && !matchNameBn && !matchSku && !matchBarcode) return false;
      }

      // Category
      if (categoryFilter && p.category_id !== categoryFilter) return false;

      // Brand
      if (brandFilter && p.brand_id !== brandFilter) return false;

      // Stock
      if (stockFilter === 'out_of_stock' && p.stock > 0) return false;
      if (stockFilter === 'low_stock' && (p.stock > p.low_stock_threshold || p.stock === 0)) return false;
      if (stockFilter === 'in_stock' && p.stock <= 0) return false;

      // Status
      if (statusFilter === 'active' && !p.is_active) return false;
      if (statusFilter === 'inactive' && p.is_active) return false;

      return true;
    });
  }, [products, showArchived, searchQuery, categoryFilter, brandFilter, stockFilter, statusFilter]);

  const activeCatalogTotal = useMemo(
    () => (showArchived ? products.length : products.filter((p) => !p.is_archived).length),
    [products, showArchived],
  );

  // Lookup helpers
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, tAdminField(c, 'name')])),
    [categories, tAdminField]
  );
  const brandMap = useMemo(() => new Map(brands.map((b) => [b.id, b.name])), [brands]);
  const supplierMap = useMemo(() => new Map(suppliers.map((s) => [s.id, s.name])), [suppliers]);

  // Toggle active/inactive
  const handleToggleActive = async (product: Product) => {
    if (!supabase) return;
    const newStatus = !product.is_active;
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_active: newStatus, updated_at: new Date().toISOString() })
        .eq('id', product.id);

      if (error) throw error;
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, is_active: newStatus } : p))
      );
      clearHomeCache();
      showToast({
        type: 'success',
        title: newStatus ? 'Product Activated' : 'Product Deactivated',
        description: product.name_en,
      });
      await logActivity(
        newStatus ? 'ACTIVATE_PRODUCT' : 'DEACTIVATE_PRODUCT',
        'products',
        product.id,
        { name: product.name_en }
      );
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to update status', description: (err as Error)?.message });
    }
  };

  // Toggle featured
  const handleToggleFeatured = async (product: Product) => {
    if (!supabase) return;
    const newFeatured = !product.is_featured;
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_featured: newFeatured, updated_at: new Date().toISOString() })
        .eq('id', product.id);

      if (error) throw error;
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, is_featured: newFeatured } : p))
      );
      clearHomeCache();
      showToast({
        type: 'success',
        title: newFeatured ? 'Marked as Featured' : 'Removed from Featured',
        description: product.name_en,
      });
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to update featured', description: (err as Error)?.message });
    }
  };

  // Start inline edit
  const startInlineEdit = (p: Product) => {
    setEditingRowId(p.id);
    setEditPrice(p.price);
    setEditSalePrice(p.sale_price);
    setEditStock(p.stock);
  };

  // Save inline edit
  const saveInlineEdit = async (productId: string) => {
    if (!supabase) return;
    if (!isNonNegativeNumber(editPrice) || Number(editPrice) <= 0) {
      showToast({ type: 'error', title: 'Regular price must be greater than 0' });
      return;
    }
    if (!isNonNegativeNumber(editStock)) {
      showToast({ type: 'error', title: 'Stock must be 0 or greater' });
      return;
    }
    if (editSalePrice !== null && String(editSalePrice) !== '') {
      if (!isNonNegativeNumber(editSalePrice)) {
        showToast({ type: 'error', title: 'Sale price must be 0 or greater' });
        return;
      }
      if (Number(editSalePrice) > Number(editPrice)) {
        showToast({ type: 'error', title: 'Sale price cannot exceed regular price' });
        return;
      }
    }

    setIsSavingInline(true);
    try {
      const payload = {
        price: Number(editPrice),
        sale_price: editSalePrice !== null && Number(editSalePrice) > 0 ? Number(editSalePrice) : null,
        stock: Number(editStock),
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from('products').update(payload).eq('id', productId);
      if (error) throw error;

      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, ...payload } : p))
      );
      clearHomeCache();
      setEditingRowId(null);
      showToast({ type: 'success', title: 'Product updated successfully' });
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Save failed', description: (err as Error)?.message });
    } finally {
      setIsSavingInline(false);
    }
  };

  // Delete product (Check for existing orders first)
  const handleDeleteProduct = async () => {
    if (!supabase || !deleteProductCandidate) return;
    setIsDeleting(true);
    try {
      // Check if product has order items
      const { data: orderItems, error: oiError } = await supabase
        .from('order_items')
        .select('id')
        .eq('product_id', deleteProductCandidate.id)
        .limit(1);

      if (oiError) throw oiError;

      if (orderItems && orderItems.length > 0) {
        // Safe protection: don't delete historical order records, deactivate instead
        const { error: deactError } = await supabase
          .from('products')
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq('id', deleteProductCandidate.id);

        if (deactError) throw deactError;

        setProducts((prev) =>
          prev.map((p) => (p.id === deleteProductCandidate.id ? { ...p, is_active: false } : p))
        );
        showToast({
          type: 'warning',
          title: 'Product Archived (Deactivated)',
          description:
            'This product has existing customer orders, so it was deactivated instead of permanently deleted to preserve order records.',
        });
      } else {
        // Safe to hard delete product and its images/variants
        const { error: imgErr } = await supabase.from('product_images').delete().eq('product_id', deleteProductCandidate.id);
        if (imgErr) throw imgErr;
        const { error: varErr } = await supabase.from('product_variants').delete().eq('product_id', deleteProductCandidate.id);
        if (varErr) throw varErr;
        const { error: delError } = await supabase
          .from('products')
          .delete()
          .eq('id', deleteProductCandidate.id);

        if (delError) throw delError;

        setProducts((prev) => prev.filter((p) => p.id !== deleteProductCandidate.id));
        showToast({ type: 'success', title: 'Product deleted permanently' });
      }
      clearHomeCache();

      await logActivity(
        'DELETE_PRODUCT',
        'products',
        deleteProductCandidate.id,
        { name: deleteProductCandidate.name_en }
      );
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Delete failed', description: (err as Error)?.message });
    } finally {
      setIsDeleting(false);
      setDeleteProductCandidate(null);
    }
  };

  // Duplicate Product
  const handleDuplicateProduct = async (source: Product) => {
    if (!supabase) return;
    try {
      const newSku = `${source.sku}-COPY-${Math.floor(100 + Math.random() * 900)}`;
      const newSlug = `${source.slug}-copy-${Date.now()}`;

      // Duplicate product row as a draft real product
      const client = supabase;
      const { data: newProd, error: prodError } = await insertOrUpdateWithOptionalIsDemo<Product>(
        (includeIsDemo) =>
          client
            .from('products')
            .insert({
              name_bn: `${source.name_bn} (কপি)`,
              name_en: `${source.name_en} (Copy)`,
              slug: newSlug,
              sku: newSku,
              short_desc_bn: source.short_desc_bn,
              short_desc_en: source.short_desc_en,
              description_bn: source.description_bn,
              description_en: source.description_en,
              specifications: source.specifications || [],
              price: source.price,
              sale_price: source.sale_price,
              cost_price: source.cost_price,
              stock: source.stock,
              low_stock_threshold: source.low_stock_threshold,
              brand_id: source.brand_id,
              category_id: source.category_id,
              supplier_id: source.supplier_id,
              supplier_sku: source.supplier_sku,
              supplier_product_url: source.supplier_product_url,
              supplier_price: source.supplier_price,
              is_active: false, // Start draft/inactive
              is_featured: false,
              is_new: true,
              ...(includeIsDemo ? { is_demo: false } : {}),
            })
            .select()
            .single(),
      );

      if (prodError || !newProd) throw prodError || new Error('Failed to duplicate product');

      // Duplicate images
      const { data: sourceImages } = await supabase
        .from('product_images')
        .select('*')
        .eq('product_id', source.id);

      if (sourceImages && sourceImages.length > 0) {
        const newImages = sourceImages
          .map((img) => {
            const safeUrl = resolvePublicImageUrl(img.image_url, 'product-images');
            if (!safeUrl) return null;
            return {
              product_id: newProd.id,
              image_url: safeUrl,
              alt_bn: img.alt_bn,
              alt_en: img.alt_en,
              sort_order: img.sort_order,
            };
          })
          .filter((row): row is NonNullable<typeof row> => Boolean(row));
        if (newImages.length > 0) {
          await supabase.from('product_images').insert(newImages);
        }
      }

      clearHomeCache();
      showToast({
        type: 'success',
        title: 'Product Duplicated',
        description: `Created draft copy: ${newProd.sku}`,
      });
      void fetchData();
      navigate(`/admin/products/${newProd.id}`);
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Duplicate failed', description: (err as Error)?.message });
    }
  };

  // Bulk actions
  const handleBulkStatusChange = async (active: boolean) => {
    if (!supabase || selectedIds.size === 0) return;
    try {
      const ids = Array.from(selectedIds);
      const { error } = await supabase
        .from('products')
        .update({ is_active: active, updated_at: new Date().toISOString() })
        .in('id', ids);

      if (error) throw error;
      setProducts((prev) =>
        prev.map((p) => (selectedIds.has(p.id) ? { ...p, is_active: active } : p))
      );
      clearHomeCache();
      setSelectedIds(new Set());
      showToast({
        type: 'success',
        title: `Updated ${ids.length} products to ${active ? 'Active' : 'Inactive'}`,
      });
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Bulk update failed', description: (err as Error)?.message });
    }
  };

  // Bulk Export to CSV
  const handleExportCsv = () => {
    const listToExport =
      selectedIds.size > 0
        ? products.filter((p) => selectedIds.has(p.id))
        : filteredProducts;

    const rows = listToExport.map((p) => ({
      ID: p.id,
      SKU: p.sku,
      'Name (EN)': p.name_en,
      'Name (BN)': p.name_bn,
      Category: categoryMap.get(p.category_id || '') || '',
      Brand: brandMap.get(p.brand_id || '') || '',
      'Regular Price': p.price,
      'Sale Price': p.sale_price || '',
      'Cost Price': p.cost_price,
      'Margin %': p.price > 0 ? (((p.price - p.cost_price) / p.price) * 100).toFixed(1) : 0,
      Stock: p.stock,
      Supplier: supplierMap.get(p.supplier_id || '') || '',
      'Supplier SKU': p.supplier_sku || '',
      'Active (Yes/No)': p.is_active ? 'Yes' : 'No',
      'Featured (Yes/No)': p.is_featured ? 'Yes' : 'No',
    }));

    exportToCsv(`martbari-products-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    showToast({ type: 'success', title: `Exported ${rows.length} products to CSV` });
  };

  // CSV Template Download
  const handleDownloadTemplate = () => {
    const templateRows = [
      {
        sku: 'MB-SM-001',
        name_en: 'Smart Band 8 Fitness Tracker',
        name_bn: 'স্মার্ট ব্যান্ড ৮ ফিটনেস ট্র্যাকার',
        price: '2490',
        sale_price: '2190',
        cost_price: '1450',
        stock: '35',
        supplier: 'Dhaka Gadget Wholesale',
        supplier_sku: 'MI-SB8-BLK',
        is_active: 'true',
      },
    ];
    exportToCsv('martbari-product-import-template.csv', templateRows);
  };

  // Parse CSV line respecting quoted commas
  const parseCsvRow = (line: string): string[] => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  // CSV File Import Handler
  const handleProcessCsvImport = async () => {
    if (!importFile || !supabase) return;
    setIsImporting(true);
    setImportResults(null);

    try {
      const rawText = await importFile.text();
      const text = rawText.replace(/^\uFEFF/, '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        throw new Error('CSV file is empty or missing headers');
      }

      const headers = parseCsvRow(lines[0]).map((h) => h.toLowerCase());
      const skuIdx = headers.indexOf('sku');
      const nameEnIdx = headers.indexOf('name_en');
      const nameBnIdx = headers.indexOf('name_bn');
      const priceIdx = headers.indexOf('price') !== -1 ? headers.indexOf('price') : headers.indexOf('selling_price');
      const salePriceIdx = headers.indexOf('sale_price');
      const costPriceIdx = headers.indexOf('cost_price');
      const stockIdx = headers.indexOf('stock');
      const supplierIdx = headers.indexOf('supplier');
      const supplierSkuIdx = headers.indexOf('supplier_sku');
      const activeIdx = headers.indexOf('is_active');

      if (skuIdx === -1 || nameEnIdx === -1 || priceIdx === -1) {
        throw new Error('CSV must contain at least sku, name_en, and price (or selling_price) columns');
      }

      // Build case-insensitive supplier lookup cache
      const supplierIdByLowerName = new Map<string, string>();
      suppliers.forEach((s) => {
        supplierIdByLowerName.set(s.name.trim().toLowerCase(), s.id);
      });

      let successCount = 0;
      const errorList: string[] = [];

      for (let i = 1; i < lines.length; i++) {
        const row = parseCsvRow(lines[i]);
        const sku = row[skuIdx]?.trim();
        const nameEn = row[nameEnIdx]?.trim();
        const nameBn = nameBnIdx !== -1 && row[nameBnIdx] ? row[nameBnIdx].trim() : nameEn;
        const price = parseFloat(row[priceIdx] || '');
        const salePrice = salePriceIdx !== -1 && row[salePriceIdx] ? parseFloat(row[salePriceIdx]) : null;
        const costPrice = costPriceIdx !== -1 && row[costPriceIdx] ? parseFloat(row[costPriceIdx]) : 0;
        const stock = stockIdx !== -1 && row[stockIdx] ? parseInt(row[stockIdx], 10) : 10;
        const supplierName = supplierIdx !== -1 && row[supplierIdx] ? row[supplierIdx].trim() : '';
        const supplierSku = supplierSkuIdx !== -1 && row[supplierSkuIdx] ? row[supplierSkuIdx].trim() : null;
        const isActiveVal =
          activeIdx !== -1 && row[activeIdx]
            ? !['false', '0', 'no'].includes(row[activeIdx].trim().toLowerCase())
            : true;

        if (!sku || !nameEn || !isNonNegativeNumber(price)) {
          errorList.push(`Row ${i + 1}: Missing required fields or invalid price (>= 0)`);
          continue;
        }
        if (salePrice !== null && !isNonNegativeNumber(salePrice)) {
          errorList.push(`Row ${i + 1} (${sku}): Invalid sale_price (>= 0)`);
          continue;
        }
        if (!isNonNegativeNumber(costPrice) || !isNonNegativeNumber(stock)) {
          errorList.push(`Row ${i + 1} (${sku}): cost_price and stock must be >= 0`);
          continue;
        }

        // Resolve or auto-create supplier
        let resolvedSupplierId: string | undefined;
        if (supplierName) {
          const key = supplierName.toLowerCase();
          resolvedSupplierId = supplierIdByLowerName.get(key);
          if (!resolvedSupplierId) {
            const client = supabase;
            const { data: newSup, error: supErr } = await insertOrUpdateWithOptionalIsDemo<{ id: string }>(
              (includeIsDemo) =>
                client
                  .from('suppliers')
                  .insert({
                    name: supplierName,
                    is_active: true,
                    ...(includeIsDemo ? { is_demo: false } : {}),
                  })
                  .select('id')
                  .single(),
            );
            if (!supErr && newSup) {
              resolvedSupplierId = newSup.id;
              supplierIdByLowerName.set(key, newSup.id);
            }
          }
        }

        const slug =
          nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') +
          `-${Date.now().toString().slice(-4)}-${i}`;

        const { data: existing } = await supabase.from('products').select('id').eq('sku', sku).maybeSingle();

        const commonFields: Record<string, unknown> = {
          name_en: nameEn,
          name_bn: nameBn,
          price,
          sale_price: salePrice,
          cost_price: costPrice,
          stock,
          is_active: isActiveVal,
        };
        if (resolvedSupplierId) commonFields.supplier_id = resolvedSupplierId;
        if (supplierSkuIdx !== -1) commonFields.supplier_sku = supplierSku;

        if (existing) {
          const { error: updErr } = await supabase
            .from('products')
            .update({
              ...commonFields,
              updated_at: new Date().toISOString(),
            })
            .eq('id', existing.id);
          if (updErr) errorList.push(`Row ${i + 1} (${sku}): ${updErr.message}`);
          else successCount++;
        } else {
          const client = supabase;
          const { error: insErr } = await insertOrUpdateWithOptionalIsDemo((includeIsDemo) =>
            client.from('products').insert({
              sku,
              slug,
              ...commonFields,
              ...(includeIsDemo ? { is_demo: false } : {}),
            }),
          );
          if (insErr) errorList.push(`Row ${i + 1} (${sku}): ${(insErr as Error).message}`);
          else successCount++;
        }
      }

      setImportResults({ success: successCount, errors: errorList });
      if (successCount > 0) {
        clearHomeCache();
        showToast({
          type: 'success',
          title: 'Import completed',
          description: `Successfully imported ${successCount} products.`,
        });
        void fetchData();
      }
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Import failed', description: (err as Error)?.message });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">{at('products.title')}</h1>
          <p className="text-sm text-[#475569] dark:text-[#B8C5D8]">
            {at('products.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="gap-1.5 min-h-[40px] sm:min-h-0"
          >
            <Download className="h-4 w-4" />
            {at('common.exportCsv')}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsImportModalOpen(true)}
            className="gap-1.5 min-h-[40px] sm:min-h-0"
          >
            <Upload className="h-4 w-4" />
            {at('common.importCsv')}
          </Button>

          <Button
            size="sm"
            onClick={() => navigate('/admin/products/new')}
            className="gap-1.5 min-h-[40px] sm:min-h-0 bg-[#F47125] text-white hover:bg-[#e05e13]"
          >
            <Plus className="h-4 w-4" />
            {at('products.addProduct')}
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Search box */}
          <div className="lg:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-[#B8C5D8]" />
            <Input
              type="text"
              placeholder={at('products.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10 text-xs"
            />
          </div>

          {/* Category filter */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] px-3 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
            >
              <option value="">{at('products.allCategories')}</option>
              {categories
                .filter((c) => !c.is_archived || c.id === categoryFilter)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {tAdminField(c, 'name')}
                  </option>
                ))}
            </select>
          </div>

          {/* Brand filter */}
          <div>
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] px-3 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
            >
              <option value="">{at('products.allBrands')}</option>
              {brands
                .filter((b) => !b.is_archived || b.id === brandFilter)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
            </select>
          </div>

          {/* Stock filter */}
          <div>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
              className="h-10 w-full rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] px-3 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
            >
              <option value="all">{at('products.allStock')}</option>
              <option value="in_stock">{at('products.inStock')}</option>
              <option value="low_stock">{at('products.lowStock')}</option>
              <option value="out_of_stock">{at('products.outOfStock')}</option>
            </select>
          </div>
        </div>

        {/* Second row of pills & counts */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F3F5] dark:border-[#1E2E4A] text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#5B6577] dark:text-slate-400">{at('common.status')}:</span>
            {(
              [
                { id: 'all', label: at('common.all') },
                { id: 'active', label: at('common.active') },
                { id: 'inactive', label: at('common.inactive') },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                onClick={() => setStatusFilter(s.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === s.id
                    ? 'bg-[#17263E] dark:bg-[#F47125] text-white'
                    : 'bg-gray-100 dark:bg-[#0E1729] text-[#5B6577] dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-[#182640]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#5B6577] dark:text-slate-400">
            <label className="flex items-center gap-1.5 font-semibold text-[#5B6577] dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="rounded border-[#E1E4EA] dark:border-[#23334F] text-[#F47125]"
              />
              <span>{at('common.showArchived')}</span>
            </label>
            {(searchQuery || categoryFilter || brandFilter || stockFilter !== 'all' || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('');
                  setBrandFilter('');
                  setStockFilter('all');
                  setStatusFilter('all');
                }}
                className="font-semibold text-[#F47125] dark:text-[#FF8A47] hover:underline cursor-pointer"
              >
                {at('products.clearFilters')}
              </button>
            )}
            <span>{at('products.showingOf', { shown: filteredProducts.length, total: activeCatalogTotal })}</span>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar (When rows selected) */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#17263E] dark:bg-[#1A2945] dark:border dark:border-[#2D4263] px-4 py-2.5 text-xs text-white shadow-md animate-in fade-in">
          <span className="font-semibold">
            {at('products.selectedCount', { count: selectedIds.size })}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => void handleBulkStatusChange(true)}
              className="rounded-lg bg-emerald-600 px-3 py-1 font-semibold hover:bg-emerald-700 cursor-pointer"
            >
              {at('common.activate')}
            </button>
            <button
              onClick={() => void handleBulkStatusChange(false)}
              className="rounded-lg bg-gray-600 px-3 py-1 font-semibold hover:bg-gray-700 cursor-pointer"
            >
              {at('common.deactivate')}
            </button>
            <button
              onClick={handleExportCsv}
              className="rounded-lg bg-white/20 px-3 py-1 font-semibold hover:bg-white/30 cursor-pointer"
            >
              {at('common.exportSelected')}
            </button>
            <button
              onClick={() => setSelectedIds(new Set())}
              className="ml-2 text-white/70 hover:text-white cursor-pointer"
            >
              {at('common.clear')}
            </button>
          </div>
        </div>
      )}

      {/* Products Data Table */}
      <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" className="text-[#F47125]" />
          </div>
        ) : filteredProducts.length === 0 ? (
          <AdminEmptyState
            icon={<Package className="h-6 w-6 text-[#F47125]" />}
            title={at('products.noneFound')}
            description={at('products.emptyDesc')}
            action={{
              label: at('products.addProduct'),
              onClick: () => navigate('/admin/products/new'),
              icon: <Plus className="h-4 w-4" />,
            }}
            secondaryAction={
              searchQuery || categoryFilter || brandFilter || stockFilter !== 'all' || statusFilter !== 'all'
                ? {
                    label: at('products.clearFilters'),
                    onClick: () => {
                      setSearchQuery('');
                      setCategoryFilter('');
                      setBrandFilter('');
                      setStockFilter('all');
                      setStatusFilter('all');
                    },
                  }
                : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto admin-scrollbar">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#CBD5E1] dark:border-[#2D4063] bg-[#F8FAFC] dark:bg-[#0E1729] text-[#475569] dark:text-[#B8C5D8]">
                <tr>
                  <th className="py-3 px-3 w-8">
                    <input
                      type="checkbox"
                      checked={
                        filteredProducts.length > 0 &&
                        filteredProducts.every((p) => selectedIds.has(p.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(new Set(filteredProducts.map((p) => p.id)));
                        } else {
                          setSelectedIds(new Set());
                        }
                      }}
                      className="rounded border-[#E1E4EA]"
                    />
                  </th>
                  <th className="py-3 px-3 font-semibold">{at('products.col.product')}</th>
                  <th className="py-3 px-3 font-semibold">{at('products.col.sku')}</th>
                  <th className="py-3 px-3 font-semibold">{at('products.col.catBrand')}</th>
                  <th className="py-3 px-3 font-semibold">{at('products.col.price')}</th>
                  <th className="py-3 px-3 font-semibold">{at('products.col.cost')}</th>
                  <th className="py-3 px-3 font-semibold">{at('products.col.margin')}</th>
                  <th className="py-3 px-3 font-semibold">{at('products.col.stock')}</th>
                  <th className="py-3 px-3 font-semibold">{at('products.col.supplier')}</th>
                  <th className="py-3 px-3 font-semibold">{at('common.status')}</th>
                  <th className="py-3 px-3 text-right font-semibold">{at('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5] dark:divide-[#1E2E4A]">
                {filteredProducts.map((p) => {
                  const isEditing = editingRowId === p.id;
                  const primaryImg = productImages[p.id];
                  const marginPercent =
                    p.price > 0
                      ? (((p.price - (p.cost_price || 0)) / p.price) * 100).toFixed(0)
                      : '0';

                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-[#F8FAFC] dark:hover:bg-[#182640]/60 transition-colors ${
                        selectedIds.has(p.id) ? 'bg-orange-50/40 dark:bg-[#F47125]/10' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(p.id)}
                          onChange={(e) => {
                            const newSet = new Set(selectedIds);
                            if (e.target.checked) newSet.add(p.id);
                            else newSet.delete(p.id);
                            setSelectedIds(newSet);
                          }}
                          className="rounded border-[#E1E4EA] dark:border-[#23334F]"
                        />
                      </td>

                      {/* Product Thumbnail & Names */}
                      <td className="py-3 px-3 max-w-[220px]">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#E1E4EA] dark:border-[#23334F] bg-gray-50 dark:bg-[#0E1729] flex items-center justify-center">
                            <ProductImage
                              src={primaryImg}
                              alt={p.name_en}
                              aspectClassName="aspect-square"
                              width={96}
                              height={96}
                              categoryKey={p.slug}
                            />
                          </div>
                          <div className="min-w-0">
                            <Link
                              to={`/admin/products/${p.id}`}
                              className="block truncate font-bold text-[#0F1A2C] dark:text-slate-100 hover:text-[#F47125]"
                              title={p.name_en}
                            >
                              {p.name_en}
                            </Link>
                            <p className="truncate text-[11px] text-[#5B6577] dark:text-slate-400" title={p.name_bn}>
                              {p.name_bn}
                            </p>
                            <div className="flex flex-wrap items-center gap-1 mt-0.5">
                              {p.is_archived && (
                                <span className="inline-block rounded-sm bg-slate-200 dark:bg-slate-700 px-1.5 py-0.2 text-[10px] font-bold text-slate-700 dark:text-slate-200">
                                  {at('common.archivedBadge')}
                                </span>
                              )}
                              {p.is_featured && (
                                <span className="inline-block rounded-sm bg-purple-50 dark:bg-purple-500/20 px-1.5 py-0.2 text-[10px] font-semibold text-purple-600 dark:text-purple-300">
                                  Featured
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* SKU */}
                      <td className="py-3 px-3 font-mono text-[11px] font-semibold text-[#0F1A2C] dark:text-slate-200">
                        {p.sku}
                      </td>

                      {/* Category & Brand */}
                      <td className="py-3 px-3">
                        <div className="text-[#0F1A2C] dark:text-slate-200 font-medium">
                          {categoryMap.get(p.category_id || '') || '—'}
                        </div>
                        <div className="text-[11px] text-[#5B6577] dark:text-slate-400">
                          {brandMap.get(p.brand_id || '') || '—'}
                        </div>
                      </td>

                      {/* Selling & Sale Price (Inline editable) */}
                      <td className="py-3 px-3">
                        {isEditing ? (
                          <div className="space-y-1 w-24">
                            <input
                              type="number"
                              value={editPrice}
                              onChange={(e) => setEditPrice(Number(e.target.value))}
                              placeholder="Price"
                              className="w-full rounded border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] px-1.5 py-1 text-xs text-[#0F1A2C] dark:text-slate-100"
                            />
                            <input
                              type="number"
                              value={editSalePrice ?? ''}
                              onChange={(e) =>
                                setEditSalePrice(e.target.value ? Number(e.target.value) : null)
                              }
                              placeholder="Sale (opt)"
                              className="w-full rounded border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] px-1.5 py-1 text-xs text-[#F47125] dark:text-[#FF8A47]"
                            />
                          </div>
                        ) : (
                          <div>
                            <div className="font-bold text-[#0F1A2C] dark:text-slate-100 tabular-nums">
                              ৳{p.price.toLocaleString()}
                            </div>
                            {p.sale_price && (
                              <div className="text-[11px] font-semibold text-[#F47125] dark:text-[#FF8A47] tabular-nums">
                                ৳{p.sale_price.toLocaleString()} sale
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Cost Price */}
                      <td className="py-3 px-3 font-medium text-[#5B6577] dark:text-slate-400 tabular-nums">
                        ৳{(p.cost_price || 0).toLocaleString()}
                      </td>

                      {/* Margin % */}
                      <td className="py-3 px-3">
                        <span
                          className={`font-bold tabular-nums ${
                            Number(marginPercent) >= 25
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : Number(marginPercent) > 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {marginPercent}%
                        </span>
                      </td>

                      {/* Stock (Inline editable) */}
                      <td className="py-3 px-3">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editStock}
                            onChange={(e) => setEditStock(Number(e.target.value))}
                            className="w-16 rounded border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] px-1.5 py-1 text-xs text-[#0F1A2C] dark:text-slate-100"
                          />
                        ) : (
                          <span
                            className={`font-bold px-2 py-0.5 rounded tabular-nums ${
                              p.stock === 0
                                ? 'bg-red-50 dark:bg-red-500/20 text-red-600 dark:text-red-300'
                                : p.stock <= p.low_stock_threshold
                                ? 'bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300'
                                : 'text-[#0F1A2C] dark:text-slate-100'
                            }`}
                          >
                            {p.stock}
                          </span>
                        )}
                      </td>

                      {/* Supplier */}
                      <td className="py-3 px-3 text-[#5B6577] dark:text-slate-400">
                        <div className="max-w-[100px] truncate">
                          {supplierMap.get(p.supplier_id || '') || '—'}
                        </div>
                        {p.supplier_sku && (
                          <div className="text-[10px] text-gray-400 dark:text-slate-500 font-mono">
                            {p.supplier_sku}
                          </div>
                        )}
                      </td>

                      {/* Status Toggle Switches */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => void handleToggleActive(p)}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                              p.is_active ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-slate-600'
                            }`}
                            title={p.is_active ? 'Active on store' : 'Hidden from store'}
                          >
                            <span
                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                                p.is_active ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right">
                        {isEditing ? (
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => void saveInlineEdit(p.id)}
                              disabled={isSavingInline}
                              className="rounded bg-emerald-600 p-1 text-white hover:bg-emerald-700 cursor-pointer"
                              title="Save inline edits"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingRowId(null)}
                              className="rounded bg-gray-200 dark:bg-[#1E2E4A] p-1 text-[#0F1A2C] dark:text-slate-200 hover:bg-gray-300 dark:hover:bg-[#283B5E] cursor-pointer"
                              title="Cancel"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => startInlineEdit(p)}
                              className="rounded p-1 text-[#5B6577] dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-[#182640] hover:text-[#0F1A2C] dark:hover:text-slate-100 cursor-pointer"
                              title="Quick price/stock edit"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => void handleDuplicateProduct(p)}
                              className="rounded p-1 text-[#5B6577] dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-[#182640] hover:text-[#0F1A2C] dark:hover:text-slate-100 cursor-pointer"
                              title="Duplicate as new draft"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <Link
                              to={`/admin/products/${p.id}`}
                              className="rounded p-1 text-[#5B6577] dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-[#182640] hover:text-[#F47125]"
                              title="Full edit"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              onClick={() => setDeleteProductCandidate(p)}
                              className="rounded p-1 text-[#5B6577] dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                              title="Delete or deactivate"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteProductCandidate && (
        <ConfirmDialog
          isOpen={true}
          title={at('products.deleteTitle')}
          message={`"${tAdminField(deleteProductCandidate, 'name')}" (SKU: ${deleteProductCandidate.sku}) — ${at('common.confirmProceed')}`}
          confirmLabel={isDeleting ? at('common.deleting') : at('common.delete')}
          variant="danger"
          onConfirm={() => void handleDeleteProduct()}
          onCancel={() => setDeleteProductCandidate(null)}
        />
      )}

      {/* CSV Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-transparent dark:border-[#23334F] bg-white dark:bg-[#131E33] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E1E4EA] dark:border-[#23334F] pb-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-[#F47125]" />
                <h3 className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">{at('products.importTitle')}</h3>
              </div>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="rounded-lg p-1 text-gray-400 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-[#182640] hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#5B6577] dark:text-slate-300">
              <p>
                Bulk upload products using a comma-separated (.csv) file. Existing products matching
                an exact SKU will be updated; new SKUs will be added.
              </p>
              <div className="rounded-xl border border-blue-100 dark:border-blue-500/30 bg-blue-50/60 dark:bg-blue-950/30 p-3 text-blue-900 dark:text-blue-200">
                <span className="font-bold">Required columns:</span> sku, name_en, price (or selling_price).
                <br />
                <span className="font-bold">Optional:</span> name_bn, sale_price, cost_price, stock, supplier, supplier_sku, is_active.
              </div>
              <div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="font-bold text-[#F47125] dark:text-[#FF8A47] hover:underline cursor-pointer"
                >
                  {at('products.downloadTemplate')}
                </button>
              </div>
            </div>

            <div className="rounded-xl border-2 border-dashed border-[#E1E4EA] dark:border-[#23334F] p-6 text-center">
              <input
                type="file"
                accept=".csv"
                onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-gray-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#17263E] dark:file:bg-[#F47125] file:text-white hover:file:bg-[#233857] cursor-pointer"
              />
            </div>

            {importResults && (
              <div className="rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-[#F8FAFC] dark:bg-[#0E1729] p-3 text-xs space-y-1">
                <div className="font-bold text-emerald-600 dark:text-emerald-400">
                  ✓ Successfully processed: {importResults.success}
                </div>
                {importResults.errors.length > 0 && (
                  <div className="text-red-600 dark:text-red-400 max-h-24 overflow-y-auto admin-scrollbar">
                    {importResults.errors.map((err, i) => (
                      <div key={i}>{err}</div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E1E4EA] dark:border-[#23334F]">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsImportModalOpen(false)}
              >
                {at('common.close')}
              </Button>
              <Button
                size="sm"
                onClick={() => void handleProcessCsvImport()}
                disabled={!importFile || isImporting}
                className="bg-[#F47125] text-white hover:bg-[#e05e13]"
              >
                {isImporting ? at('products.importing') : at('products.startImport')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
