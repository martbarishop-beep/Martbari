import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Save,
  Store,
  Truck,
  CreditCard,
  Share2,
  BarChart,
  AlertTriangle,
  Download,
  Image as ImageIcon,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { exportToCsv } from '../../lib/exportCsv';
import { sanitizePersistedImageUrl } from '../../lib/imageUrls';
import { logActivity } from '../../lib/auth';
import { isNonNegativeNumber } from '../../lib/validation';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useSettingsContext } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { clearHomeCache } from '../HomePage';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { BilingualField } from '../../components/admin/BilingualField';
import { AdminFieldLabel, AdminFieldWrapper } from '../../components/admin/AdminFieldHint';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { StoreSettings } from '../../types/database';

export const AdminSettingsPage: React.FC = () => {
  const { user } = useAdminAuth();
  const { refreshSettings } = useSettingsContext();
  const { showToast } = useToast();
  const { at } = useAdminLanguage();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'shipping' | 'payment' | 'social' | 'analytics' | 'suppliers'>('general');

  // Supplier Templates
  const [supplierMsgEn, setSupplierMsgEn] = useState('');
  const [supplierMsgBn, setSupplierMsgBn] = useState('');
  const [numberStyle, setNumberStyle] = useState<'bn' | 'en'>('bn');

  // Form Fields
  const [storeNameEn, setStoreNameEn] = useState('MartBari');
  const [storeNameBn, setStoreNameBn] = useState('মার্টবাড়ি');
  const [logoUrl, setLogoUrl] = useState('');
  const [faviconUrl, setFaviconUrl] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [addressEn, setAddressEn] = useState('');
  const [addressBn, setAddressBn] = useState('');

  // Shipping
  const [dhakaCharge, setDhakaCharge] = useState<number>(60);
  const [outsideCharge, setOutsideCharge] = useState<number>(120);
  const [freeDeliveryAbove, setFreeDeliveryAbove] = useState<number | null>(null);

  // Payment
  const [bkashNumber, setBkashNumber] = useState('');
  const [nagadNumber, setNagadNumber] = useState('');
  const [paymentNoteEn, setPaymentNoteEn] = useState('');
  const [paymentNoteBn, setPaymentNoteBn] = useState('');

  // Social
  const [fbUrl, setFbUrl] = useState('');
  const [instaUrl, setInstaUrl] = useState('');
  const [tiktokUrl, setTiktokUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');

  // Marketing & System
  const [pixelId, setPixelId] = useState('');
  const [gaId, setGaId] = useState('');
  const [announcementEn, setAnnouncementEn] = useState('');
  const [announcementBn, setAnnouncementBn] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  const fetchSettings = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        const s = data as StoreSettings;
        setStoreNameEn(s.store_name_en);
        setStoreNameBn(s.store_name_bn);
        setLogoUrl(s.logo_url || '');
        setFaviconUrl(s.favicon_url || '');
        setPhone(s.phone || '');
        setWhatsapp(s.whatsapp || '');
        setEmail(s.email || '');
        setAddressEn(s.address_en || '');
        setAddressBn(s.address_bn || '');
        setDhakaCharge(s.delivery_charge_dhaka);
        setOutsideCharge(s.delivery_charge_outside);
        setFreeDeliveryAbove(s.free_delivery_above);
        setBkashNumber(s.bkash_number || '');
        setNagadNumber(s.nagad_number || '');
        setPaymentNoteEn(s.payment_note_en || '');
        setPaymentNoteBn(s.payment_note_bn || '');
        setFbUrl(s.facebook_url || '');
        setInstaUrl(s.instagram_url || '');
        setTiktokUrl(s.tiktok_url || '');
        setYoutubeUrl(s.youtube_url || '');
        setPixelId(s.facebook_pixel_id || '');
        setGaId(s.google_analytics_id || '');
        setAnnouncementEn(s.announcement_en || '');
        setAnnouncementBn(s.announcement_bn || '');
        setSupplierMsgEn(s.supplier_msg_template_en || '');
        setSupplierMsgBn(s.supplier_msg_template_bn || '');
        setNumberStyle(s.number_style || 'bn');
        setMaintenanceMode(s.maintenance_mode);
      }
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to load settings', description: (err as Error)?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (!storeNameEn.trim() && !storeNameBn.trim()) {
      showToast({ type: 'error', title: 'Store name is required' });
      return;
    }
    if (!isNonNegativeNumber(dhakaCharge) || !isNonNegativeNumber(outsideCharge)) {
      showToast({ type: 'error', title: 'Delivery charges must be 0 or greater' });
      return;
    }
    if (freeDeliveryAbove !== null && String(freeDeliveryAbove) !== '' && !isNonNegativeNumber(freeDeliveryAbove)) {
      showToast({ type: 'error', title: 'Free delivery threshold must be 0 or greater' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        id: 1,
        store_name_en: storeNameEn.trim() || storeNameBn.trim(),
        store_name_bn: storeNameBn.trim() || storeNameEn.trim(),
        logo_url: sanitizePersistedImageUrl(logoUrl, 'site-assets'),
        favicon_url: sanitizePersistedImageUrl(faviconUrl, 'site-assets'),
        phone: phone.trim() || null,
        whatsapp: whatsapp.trim() || null,
        email: email.trim() || null,
        address_en: addressEn.trim() || null,
        address_bn: addressBn.trim() || null,
        delivery_charge_dhaka: Number(dhakaCharge),
        delivery_charge_outside: Number(outsideCharge),
        free_delivery_above:
          freeDeliveryAbove !== null && String(freeDeliveryAbove) !== ''
            ? Number(freeDeliveryAbove)
            : null,
        bkash_number: bkashNumber.trim() || null,
        nagad_number: nagadNumber.trim() || null,
        payment_note_en: paymentNoteEn.trim() || null,
        payment_note_bn: paymentNoteBn.trim() || null,
        facebook_url: fbUrl.trim() || null,
        instagram_url: instaUrl.trim() || null,
        tiktok_url: tiktokUrl.trim() || null,
        youtube_url: youtubeUrl.trim() || null,
        facebook_pixel_id: pixelId.trim() || null,
        google_analytics_id: gaId.trim() || null,
        announcement_en: announcementEn.trim() || null,
        announcement_bn: announcementBn.trim() || null,
        supplier_msg_template_en: supplierMsgEn.trim() || null,
        supplier_msg_template_bn: supplierMsgBn.trim() || null,
        number_style: numberStyle,
        maintenance_mode: maintenanceMode,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from('settings').upsert(payload);
      if (error) throw error;

      await refreshSettings();
      clearHomeCache();
      showToast({ type: 'success', title: 'Store settings saved successfully' });
      await logActivity('UPDATE_SETTINGS', 'settings', '1', {
        maintenance_mode: maintenanceMode,
      });
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Save failed', description: (err as Error)?.message });
    } finally {
      setSaving(false);
    }
  };

  // Facebook Catalog Feed CSV Export
  const handleExportFacebookCatalog = async () => {
    if (!supabase) return;
    try {
      const { data } = await supabase.from('products').select('*').eq('is_active', true);
      if (!data) return;

      const activeProducts = data.filter((p) => !p.is_archived);
      const rows = activeProducts.map((p) => ({
        id: p.sku,
        title: p.name_en,
        description: p.short_desc_en || p.name_en,
        availability: p.stock > 0 ? 'in stock' : 'out of stock',
        condition: 'new',
        price: `${p.sale_price ?? p.price} BDT`,
        link: `${window.location.origin}/en/product/${p.slug}`,
        image_link: logoUrl || `${window.location.origin}/logo.png`,
        brand: 'MartBari',
      }));

      exportToCsv('martbari-facebook-catalog.csv', rows);
      showToast({ type: 'success', title: `Exported Facebook Catalog (${rows.length} items)` });
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Catalog export failed', description: (err as Error)?.message });
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" className="text-[#F47125]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">{at('settings.title')}</h1>
          <p className="text-sm text-[#475569] dark:text-[#B8C5D8]">
            {at('settings.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportFacebookCatalog}
            className="gap-1.5"
          >
            <Download className="h-4 w-4" /> {at('settings.fbCatalogCsv')}
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={saving}
            className="bg-[#F47125] text-white hover:bg-[#e05e13] gap-1.5"
          >
            <Save className="h-4 w-4" />
            {saving ? at('common.saving') : at('settings.saveAll')}
          </Button>
        </div>
      </div>

      {/* Settings Navigation Tabs */}
      <div className="flex gap-2 border-b border-[#CBD5E1] dark:border-[#2D4063] pb-2 overflow-x-auto admin-scrollbar">
        {(
          [
            { id: 'general', label: at('settings.tab.general'), icon: Store },
            { id: 'shipping', label: at('settings.tab.shipping'), icon: Truck },
            { id: 'payment', label: at('settings.tab.payment'), icon: CreditCard },
            { id: 'social', label: at('settings.tab.social'), icon: Share2 },
            { id: 'analytics', label: at('settings.tab.analytics'), icon: BarChart },
            { id: 'suppliers', label: at('settings.tab.suppliers'), icon: Truck },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#17263E] dark:bg-[#F47125] text-white shadow-xs'
                  : 'text-[#475569] dark:text-[#B8C5D8] hover:bg-gray-100 dark:hover:bg-[#182640] hover:text-[#0F1A2C] dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Tab 1: General & Branding */}
        {activeTab === 'general' && (
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-6 shadow-xs space-y-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-[#1E2E4A] pb-2">
              {at('settings.tab.general')}
            </h2>

            <BilingualField
              label={at('settings.storeNameLabel')}
              required
              helperText={at('settings.storeNameHint')}
              valueBn={storeNameBn}
              valueEn={storeNameEn}
              onChangeBn={setStoreNameBn}
              onChangeEn={setStoreNameEn}
              placeholderBn="যেমন: মার্টবাড়ি"
              placeholderEn="e.g. MartBari"
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <AdminFieldLabel
                  label={at('settings.logoLabel')}
                  optional
                  hint={at('settings.logoHint')}
                />
                <ImageUploader
                  bucket="settings"
                  images={logoUrl ? [logoUrl] : []}
                  onChange={(imgs) => setLogoUrl(Array.isArray(imgs) ? imgs[0] || '' : imgs || '')}
                  maxImages={1}
                />
              </div>

              <div>
                <AdminFieldLabel
                  label={at('settings.faviconLabel')}
                  optional
                  hint={at('settings.faviconHint')}
                />
                <ImageUploader
                  bucket="settings"
                  images={faviconUrl ? [faviconUrl] : []}
                  onChange={(imgs) => setFaviconUrl(Array.isArray(imgs) ? imgs[0] || '' : imgs || '')}
                  maxImages={1}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-2">
              <AdminFieldWrapper
                label={at('settings.contactPhoneLabel')}
                optional
                hint={at('settings.contactPhoneHint')}
              >
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="text-xs font-mono"
                />
              </AdminFieldWrapper>
              <AdminFieldWrapper
                label={at('settings.whatsappLabel')}
                optional
                hint={at('settings.whatsappHint')}
              >
                <Input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="text-xs font-mono"
                />
              </AdminFieldWrapper>
              <AdminFieldWrapper
                label={at('settings.supportEmailLabel')}
                optional
                hint={at('settings.supportEmailHint')}
              >
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="support@martbari.com"
                  className="text-xs"
                />
              </AdminFieldWrapper>
            </div>

            <BilingualField
              label={at('settings.addressLabel')}
              optional
              helperText={at('settings.addressHint')}
              isTextarea
              rows={2}
              valueBn={addressBn}
              valueEn={addressEn}
              onChangeBn={setAddressBn}
              onChangeEn={setAddressEn}
              placeholderBn="যেমন: হাউস ১২, রোড ৪, মিরপুর ১০, ঢাকা"
              placeholderEn="e.g. House 12, Road 4, Mirpur 10, Dhaka"
            />

            <AdminFieldWrapper
              label={at('settings.numberStyleLabel')}
              hint={at('settings.numberStyleHint')}
              tip={at('settings.numberStyleTip')}
            >
              <select
                value={numberStyle}
                onChange={(e) => setNumberStyle(e.target.value as 'bn' | 'en')}
                className="h-10 w-full rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-3 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
              >
                <option value="bn">{at('settings.numberStyleBn')}</option>
                <option value="en">{at('settings.numberStyleEn')}</option>
              </select>
            </AdminFieldWrapper>
          </div>
        )}

        {/* Tab 2: Shipping & Delivery Rates */}
        {activeTab === 'shipping' && (
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-[#1E2E4A] pb-2">
              {at('settings.tab.shipping')}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <AdminFieldWrapper
                label={at('settings.insideDhakaLabel')}
                required
                hint={at('settings.insideDhakaHint')}
              >
                <Input
                  type="number"
                  min="0"
                  value={dhakaCharge}
                  onChange={(e) => setDhakaCharge(Number(e.target.value))}
                  required
                  className="font-bold text-sm tabular-nums"
                />
              </AdminFieldWrapper>

              <AdminFieldWrapper
                label={at('settings.outsideDhakaLabel')}
                required
                hint={at('settings.outsideDhakaHint')}
              >
                <Input
                  type="number"
                  min="0"
                  value={outsideCharge}
                  onChange={(e) => setOutsideCharge(Number(e.target.value))}
                  required
                  className="font-bold text-sm tabular-nums"
                />
              </AdminFieldWrapper>

              <AdminFieldWrapper
                label={at('settings.freeDeliveryLabel')}
                optional
                hint={at('settings.freeDeliveryHint')}
                tip={at('settings.freeDeliveryTip')}
              >
                <Input
                  type="number"
                  min="0"
                  value={freeDeliveryAbove ?? ''}
                  onChange={(e) =>
                    setFreeDeliveryAbove(e.target.value ? Number(e.target.value) : null)
                  }
                  placeholder={at('settings.freeDeliveryPlaceholder')}
                  className="text-xs tabular-nums"
                />
              </AdminFieldWrapper>
            </div>
          </div>
        )}

        {/* Tab 3: Payment Configuration */}
        {activeTab === 'payment' && (
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-[#1E2E4A] pb-2">
              {at('settings.tab.payment')}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminFieldWrapper
                label={at('settings.bkashLabel')}
                optional
                hint={at('settings.bkashHint')}
              >
                <Input
                  type="text"
                  value={bkashNumber}
                  onChange={(e) => setBkashNumber(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="font-mono text-xs font-bold"
                />
              </AdminFieldWrapper>

              <AdminFieldWrapper
                label={at('settings.nagadLabel')}
                optional
                hint={at('settings.nagadHint')}
              >
                <Input
                  type="text"
                  value={nagadNumber}
                  onChange={(e) => setNagadNumber(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="font-mono text-xs font-bold"
                />
              </AdminFieldWrapper>
            </div>

            <BilingualField
              label={at('settings.paymentNoteLabel')}
              optional
              helperText={at('settings.paymentNoteHint')}
              isTextarea
              rows={2}
              valueBn={paymentNoteBn}
              valueEn={paymentNoteEn}
              onChangeBn={setPaymentNoteBn}
              onChangeEn={setPaymentNoteEn}
              placeholderBn="যেমন: বিকাশ সেন্ড মানি করে ট্রানজেকশন আইডি দিন"
              placeholderEn="e.g. Send money to the number above and enter your TrxID"
            />
          </div>
        )}

        {/* Tab 4: Social Links */}
        {activeTab === 'social' && (
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-[#1E2E4A] pb-2">
              {at('settings.tab.social')}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminFieldWrapper
                label={at('settings.fbUrlLabel')}
                optional
                hint={at('settings.fbUrlHint')}
              >
                <Input
                  type="url"
                  value={fbUrl}
                  onChange={(e) => setFbUrl(e.target.value)}
                  placeholder="https://facebook.com/martbari.bd"
                  className="text-xs"
                />
              </AdminFieldWrapper>

              <AdminFieldWrapper
                label={at('settings.instaUrlLabel')}
                optional
                hint={at('settings.instaUrlHint')}
              >
                <Input
                  type="url"
                  value={instaUrl}
                  onChange={(e) => setInstaUrl(e.target.value)}
                  placeholder="https://instagram.com/martbari"
                  className="text-xs"
                />
              </AdminFieldWrapper>

              <AdminFieldWrapper
                label={at('settings.tiktokUrlLabel')}
                optional
                hint={at('settings.tiktokUrlHint')}
              >
                <Input
                  type="url"
                  value={tiktokUrl}
                  onChange={(e) => setTiktokUrl(e.target.value)}
                  placeholder="https://tiktok.com/@martbari"
                  className="text-xs"
                />
              </AdminFieldWrapper>

              <AdminFieldWrapper
                label={at('settings.youtubeUrlLabel')}
                optional
                hint={at('settings.youtubeUrlHint')}
              >
                <Input
                  type="url"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://youtube.com/@martbari"
                  className="text-xs"
                />
              </AdminFieldWrapper>
            </div>
          </div>
        )}

        {/* Tab 5: Analytics & Maintenance */}
        {activeTab === 'analytics' && (
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-6 shadow-xs space-y-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-[#1E2E4A] pb-2">
              {at('settings.tab.analytics')}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminFieldWrapper
                label={at('settings.pixelLabel')}
                optional
                hint={at('settings.pixelHint')}
                tip={at('settings.pixelTip')}
              >
                <Input
                  type="text"
                  value={pixelId}
                  onChange={(e) => setPixelId(e.target.value)}
                  placeholder="e.g. 123456789012345"
                  className="font-mono text-xs"
                />
              </AdminFieldWrapper>

              <AdminFieldWrapper
                label={at('settings.gaLabel')}
                optional
                hint={at('settings.gaHint')}
              >
                <Input
                  type="text"
                  value={gaId}
                  onChange={(e) => setGaId(e.target.value)}
                  placeholder="e.g. G-XXXXXXXXXX"
                  className="font-mono text-xs"
                />
              </AdminFieldWrapper>
            </div>

            <BilingualField
              label={at('settings.announcementLabel')}
              optional
              helperText={at('settings.announcementHint')}
              valueBn={announcementBn}
              valueEn={announcementEn}
              onChangeBn={setAnnouncementBn}
              onChangeEn={setAnnouncementEn}
              placeholderBn="সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা!"
              placeholderEn="Free delivery on orders over ৳2,000 this week!"
            />

            <div className="rounded-xl border border-amber-300 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-950/30 p-4 pt-3 mt-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded text-[#F47125]"
                />
                <div>
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-200 block">
                    {at('settings.maintenanceEnable')}
                  </span>
                  <span className="text-xs text-amber-800 dark:text-amber-300/90">
                    {at('settings.maintenanceDesc')}
                  </span>
                </div>
              </label>
            </div>

            <div className="rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-[#F8FAFC] dark:bg-[#0E1729] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#0F1A2C] dark:text-slate-100">{at('settings.demoModeTitle')}</p>
                <p className="mt-0.5 text-xs text-[#475569] dark:text-[#B8C5D8]">{at('settings.demoModeDesc')}</p>
              </div>
              <Link
                to="/admin/demo-data"
                className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] px-3.5 text-xs font-semibold text-[#0F1A2C] dark:text-slate-100 hover:border-[#F47125] dark:hover:border-[#F47125] hover:text-[#C2410C] dark:hover:text-[#FF9458] transition-colors whitespace-nowrap"
              >
                {at('settings.manageDemoBtn')} →
              </Link>
            </div>
          </div>
        )}

        {activeTab === 'suppliers' && (
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-[#1E2E4A] pb-2">
              {at('settings.supplierTitle')}
            </h2>
            <p className="text-xs leading-relaxed text-[#475569] dark:text-[#B8C5D8]">
              {at('settings.supplierDesc')}
            </p>

            <BilingualField
              label={at('settings.supplierTemplateLabel')}
              optional
              helperText={at('settings.supplierTemplateHint')}
              tip={at('settings.supplierTemplateTip')}
              isTextarea
              rows={4}
              valueBn={supplierMsgBn}
              valueEn={supplierMsgEn}
              onChangeBn={setSupplierMsgBn}
              onChangeEn={setSupplierMsgEn}
              placeholderBn="অর্ডার #{order_number}\nপণ্য: {product} × {qty}\nনাম: {name} ({phone})\nঠিকানা: {address}"
              placeholderEn="Order #{order_number}\nProduct: {product} x {qty}\nCustomer: {name} ({phone})\nAddress: {address}"
            />
          </div>
        )}
      </form>
    </div>
  );
};
