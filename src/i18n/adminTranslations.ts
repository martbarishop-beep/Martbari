export type AdminLang = 'en' | 'bn';

export interface AdminDictionary {
  [key: string]: {
    en: string;
    bn: string;
  };
}

export const ADMIN_TRANSLATIONS: AdminDictionary = {
  // Language & Common
  'lang.en': { en: 'EN', bn: 'EN' },
  'lang.bn': { en: 'বাংলা', bn: 'বাংলা' },
  'lang.switch': { en: 'Switch Admin Language', bn: 'অ্যাডমিন ভাষা পরিবর্তন করুন' },
  'common.loading': { en: 'Loading...', bn: 'লোড হচ্ছে...' },
  'common.save': { en: 'Save', bn: 'সংরক্ষণ করুন' },
  'common.saving': { en: 'Saving...', bn: 'সংরক্ষণ হচ্ছে...' },
  'common.cancel': { en: 'Cancel', bn: 'বাতিল' },
  'common.confirm': { en: 'Confirm', bn: 'নিশ্চিত করুন' },
  'common.delete': { en: 'Delete', bn: 'মুছুন' },
  'common.edit': { en: 'Edit', bn: 'সম্পাদনা' },
  'common.add': { en: 'Add', bn: 'যোগ করুন' },
  'common.create': { en: 'Create', bn: 'তৈরি করুন' },
  'common.update': { en: 'Update', bn: 'আপডেট করুন' },
  'common.search': { en: 'Search...', bn: 'খুঁজুন...' },
  'common.refresh': { en: 'Refresh', bn: 'রিফ্রেশ' },
  'common.exportCsv': { en: 'Export CSV', bn: 'CSV ডাউনলোড' },
  'common.importCsv': { en: 'Import CSV', bn: 'CSV আপলোড' },
  'common.actions': { en: 'Actions', bn: 'অ্যাকশন' },
  'common.status': { en: 'Status', bn: 'স্ট্যাটাস' },
  'common.active': { en: 'Active', bn: 'সক্রিয়' },
  'common.inactive': { en: 'Inactive', bn: 'নিষ্ক্রিয়' },
  'common.yes': { en: 'Yes', bn: 'হ্যাঁ' },
  'common.no': { en: 'No', bn: 'না' },
  'common.all': { en: 'All', bn: 'সব' },
  'common.details': { en: 'Details', bn: 'বিস্তারিত' },
  'common.back': { en: 'Back', bn: 'ফিরে যান' },
  'common.columns': { en: 'Columns', bn: 'কলাম' },
  'common.noRecords': { en: 'No records found.', bn: 'কোনো তথ্য পাওয়া যায়নি।' },
  'common.showingEntries': {
    en: 'Showing {{from}} - {{to}} of {{total}} entries',
    bn: 'মোট {{total}}টির মধ্যে {{from}} - {{to}}টি দেখাচ্ছে',
  },
  'common.selectedItems': {
    en: '{{count}} item(s) selected',
    bn: '{{count}}টি আইটেম নির্বাচিত',
  },
  'common.confirmProceed': {
    en: 'Are you sure you want to proceed?',
    bn: 'আপনি কি নিশ্চিতভাবে এটি করতে চান?',
  },
  'common.verifying': {
    en: 'Verifying staff credentials...',
    bn: 'স্টাফ পরিচয় যাচাই করা হচ্ছে...',
  },
  'common.translating': {
    en: 'Translating...',
    bn: 'অনুবাদ হচ্ছে...',
  },

  // Login Page
  'brand.nameFirst': { en: 'Mart', bn: 'মার্ট' },
  'brand.nameSecond': { en: 'Bari', bn: 'বাড়ি' },
  'login.adminSuffix': { en: 'Admin', bn: 'অ্যাডমিন' },
  'login.title': { en: 'MartBari Admin', bn: 'মার্টবাড়ি অ্যাডমিন' },
  'login.subtitle': {
    en: 'Internal Operations Portal (EN / বাংলা)',
    bn: 'অভ্যন্তরীণ পরিচালনা পোর্টাল (EN / বাংলা)',
  },
  'login.emailLabel': { en: 'Email Address', bn: 'ইমেইল ঠিকানা' },
  'login.passwordLabel': { en: 'Password', bn: 'পাসওয়ার্ড' },
  'login.forgotPassword': { en: 'Forgot Password?', bn: 'পাসওয়ার্ড ভুলে গেছেন?' },
  'login.signIn': { en: 'Sign In to Workspace', bn: 'অ্যাডমিন প্যানেলে প্রবেশ করুন' },
  'login.locked': { en: 'Locked ({{secs}}s)', bn: 'লক করা ({{secs}} সেকেন্ড)' },
  'login.staffNotice': {
    en: 'No public sign-up. Staff access is provisioned by administrators via the Supabase Auth dashboard.',
    bn: 'পাবলিক সাইন-আপ নেই। শুধুমাত্র অ্যাডমিন কর্তৃক অনুমোদিত স্টাফ অ্যাকাউন্ট দিয়ে লগইন করা যাবে।',
  },
  'login.resetTitle': { en: 'Reset Password', bn: 'পাসওয়ার্ড রিসেট করুন' },
  'login.resetDesc': {
    en: 'Enter your registered staff email address to receive password instructions.',
    bn: 'পাসওয়ার্ড রিসেট লিংক পেতে আপনার নিবন্ধিত স্টাফ ইমেইল লিখুন।',
  },
  'login.staffEmail': { en: 'Staff Email', bn: 'স্টাফ ইমেইল' },
  'login.sendReset': { en: 'Send Reset Link', bn: 'রিসেট লিংক পাঠান' },
  'login.cancelReturn': { en: 'Cancel and Return to Sign In', bn: 'বাতিল করে লগইনে ফিরুন' },
  'login.resetSentTitle': { en: 'Password Reset Email Sent', bn: 'রিসেট ইমেইল পাঠানো হয়েছে' },
  'login.resetSentDesc': {
    en: 'We sent a password reset link to {{email}}. Please check your inbox.',
    bn: 'আমরা {{email}} ঠিকানায় একটি পাসওয়ার্ড রিসেট লিংক পাঠিয়েছি। অনুগ্রহ করে ইনবক্স দেখুন।',
  },
  'login.backToSignIn': { en: 'Back to Sign In', bn: 'লগইন পেজে ফিরুন' },

  // Sidebar & Navigation
  'sidebar.adminBadge': { en: 'Admin', bn: 'অ্যাডমিন' },
  'nav.dashboard': { en: 'Dashboard', bn: 'ড্যাশবোর্ড' },
  'nav.orders': { en: 'Orders', bn: 'অর্ডারসমূহ' },
  'nav.supplierOrders': { en: 'Supplier Orders', bn: 'সাপ্লায়ার অর্ডার' },
  'nav.payments': { en: 'Settlements & Payments', bn: 'কুরিয়ার ও সাপ্লায়ার হিসাব' },
  'nav.expenses': { en: 'Expenses', bn: 'খরচ ব্যবস্থাপনা' },
  'nav.customers': { en: 'Customers', bn: 'কাস্টমার' },
  'nav.products': { en: 'Products', bn: 'পণ্যসমূহ' },
  'nav.categories': { en: 'Categories', bn: 'ক্যাটাগরি' },
  'nav.brands': { en: 'Brands', bn: 'ব্র্যান্ড' },
  'nav.suppliers': { en: 'Suppliers', bn: 'সাপ্লায়ার' },
  'nav.couriers': { en: 'Couriers', bn: 'কুরিয়ার সার্ভিস' },
  'nav.inventory': { en: 'Inventory', bn: 'ইনভেন্টরি ও স্টক' },
  'nav.coupons': { en: 'Coupons', bn: 'কুপন কোড' },
  'nav.reviews': { en: 'Reviews', bn: 'গ্রাহক রিভিউ' },
  'nav.banners': { en: 'Banners', bn: 'হিরো ব্যানার' },
  'nav.campaigns': { en: 'Campaigns', bn: 'ক্যাম্পেইন' },
  'nav.pages': { en: 'Pages', bn: 'তথ্য পেজ' },
  'nav.reports': { en: 'Financial Reports & P&L', bn: 'আর্থিক রিপোর্ট ও লাভ-ক্ষতি' },
  'nav.settings': { en: 'Settings', bn: 'স্টোর সেটিংস' },
  'nav.staff': { en: 'Staff Management', bn: 'স্টাফ পরিচালনা' },
  'nav.activity': { en: 'Activity Logs', bn: 'অ্যাক্টিভিটি লগ' },
  'nav.backup': { en: 'Backup & Export', bn: 'ব্যাকআপ ও এক্সপোর্ট' },
  'nav.demoData': { en: 'Demo & Test Data', bn: 'ডেমো ও টেস্ট ডেটা' },
  'nav.viewStorefront': { en: 'View Live Storefront', bn: 'লাইভ স্টোর দেখুন' },
  'nav.signOut': { en: 'Sign Out', bn: 'সাইন আউট' },

  // Header
  'header.searchPlaceholder': {
    en: 'Search orders (#MB...), customers (01...), or products (SKU)...',
    bn: 'অর্ডার (#MB...), কাস্টমার (01...), বা পণ্য (SKU) খুঁজুন...',
  },
  'header.searching': { en: 'Searching...', bn: 'খোঁজা হচ্ছে...' },
  'header.noSearchMatch': {
    en: 'No orders or products found matching "{{query}}".',
    bn: '"{{query}}" এর সাথে কোনো অর্ডার বা পণ্য মেলেনি।',
  },
  'header.notifications': { en: 'System Notifications', bn: 'সিস্টেম নোটিফিকেশন' },
  'header.actionable': { en: '{{count}} actionable', bn: '{{count}}টি করণীয়' },
  'header.pendingOrders': { en: 'Pending Orders', bn: 'অপেক্ষমাণ অর্ডার' },
  'header.lowStockItems': { en: 'Low Stock Items', bn: 'কম স্টক পণ্য' },
  'header.noPhone': { en: 'No phone', bn: 'ফোন নম্বর নেই' },
  'header.viewStore': { en: 'View Storefront', bn: 'স্টোরফ্রন্ট দেখুন' },
  'header.storefrontShort': { en: 'Storefront', bn: 'স্টোরফ্রন্ট' },
  'header.profileMenu': { en: 'Profile menu', bn: 'প্রোফাইল মেনু' },

  // Status Badges
  'status.pending': { en: 'Pending', bn: 'পেন্ডিং' },
  'status.confirmed': { en: 'Confirmed', bn: 'কনফার্মড' },
  'status.placed_with_supplier': { en: 'Placed with Supplier', bn: 'সাপ্লায়ারে দেওয়া হয়েছে' },
  'status.ordered_from_supplier': { en: 'Placed with Supplier', bn: 'সাপ্লায়ারে অর্ডারকৃত' },
  'status.shipped': { en: 'Shipped (Courier)', bn: 'কুরিয়ারে পাঠানো হয়েছে' },
  'status.delivered': { en: 'Delivered', bn: 'ডেলিভারি সম্পন্ন' },
  'status.courier_paid': { en: 'Courier Settled', bn: 'কুরিয়ার টাকা দিয়েছে' },
  'status.supplier_paid': { en: 'Supplier Paid', bn: 'সাপ্লায়ার পরিশোধিত' },
  'status.cancelled': { en: 'Cancelled', bn: 'বাতিল' },
  'status.rejected': { en: 'Rejected', bn: 'রিজেক্টেড' },
  'status.returned': { en: 'Returned', bn: 'রিটার্নড' },
  'status.unpaid': { en: 'Unpaid', bn: 'অপরিশোধিত' },
  'status.paid': { en: 'Paid', bn: 'পরিশোধিত' },
  'status.refunded': { en: 'Refunded', bn: 'রিফান্ডকৃত' },
  'status.not_ordered': { en: 'Not Ordered', bn: 'অর্ডার হয়নি' },
  'status.ordered': { en: 'Ordered', bn: 'অর্ডারকৃত' },
  'status.received': { en: 'Received', bn: 'গৃহীত' },
  'status.failed': { en: 'Failed', bn: 'ব্যর্থ' },
  'status.voided': { en: 'Voided', bn: 'বাতিলকৃত (Void)' },

  // Dashboard
  'dashboard.title': { en: 'Store Dashboard', bn: 'স্টোর ড্যাশবোর্ড' },
  'dashboard.subtitle': {
    en: 'Real-time overview of MartBari dropshipping sales and order metrics.',
    bn: 'মার্টবাড়ির বিক্রয়, অর্ডার এবং লাভ-ক্ষতির তাৎক্ষণিক পরিসংখ্যান।',
  },
  'dashboard.loading': { en: 'Loading store analytics...', bn: 'স্টোর অ্যানালিটিক্স লোড হচ্ছে...' },
  'dashboard.range.today': { en: 'Today', bn: 'আজ' },
  'dashboard.range.7d': { en: '7 Days', bn: '৭ দিন' },
  'dashboard.range.30d': { en: '30 Days', bn: '৩০ দিন' },
  'dashboard.range.all': { en: 'All Time', bn: 'সর্বমোট' },
  'dashboard.kpi.revenue': { en: 'Total Revenue', bn: 'মোট বিক্রয়' },
  'dashboard.kpi.avgOrder': { en: 'Avg. Order', bn: 'গড় অর্ডার' },
  'dashboard.kpi.orders': { en: 'Total Orders', bn: 'মোট অর্ডার' },
  'dashboard.kpi.pendingConfirm': { en: '{{count}} pending confirmation', bn: '{{count}}টি কনফার্মেশনের অপেক্ষায়' },
  'dashboard.kpi.profit': { en: 'Realized Net Profit', bn: 'নিট লাভ' },
  'dashboard.kpi.profitNote': {
    en: 'From completed deliveries (selling - cost)',
    bn: 'ডেলিভারি সম্পন্ন অর্ডার থেকে (বিক্রয় - কেনা মূল্য)',
  },
  'dashboard.kpi.customers': { en: 'Customers & Return', bn: 'কাস্টমার ও রিটার্ন' },
  'dashboard.kpi.cancelRate': { en: '{{rate}}% Cancel/Return', bn: '{{rate}}% বাতিল/রিটার্ন' },
  'dashboard.kpi.newCustomersNote': {
    en: 'New customers registered in period',
    bn: 'নির্বাচিত সময়ে নতুন কাস্টমার',
  },
  'dashboard.chart.salesTitle': { en: 'Sales Performance', bn: 'বিক্রয়ের ধারা' },
  'dashboard.chart.salesSub': { en: 'Daily revenue trajectory', bn: 'দৈনিক আয়ের গ্রাফ' },
  'dashboard.chart.noSales': {
    en: 'No sales recorded in this period',
    bn: 'এই সময়ে কোনো বিক্রয় রেকর্ড হয়নি',
  },
  'dashboard.chart.statusTitle': { en: 'Order Statuses', bn: 'অর্ডার স্ট্যাটাস' },
  'dashboard.chart.statusSub': { en: 'Fulfillment breakdown', bn: 'অর্ডার প্রসেসিং অনুপাত' },
  'dashboard.chart.noOrders': { en: 'No orders yet', bn: 'এখনো কোনো অর্ডার নেই' },
  'dashboard.recentOrders': { en: 'Recent Orders', bn: 'সাম্প্রতিক অর্ডার' },
  'dashboard.recentOrdersSub': { en: 'Latest customer purchases', bn: 'সর্বশেষ গ্রাহক অর্ডারসমূহ' },
  'dashboard.viewAllOrders': { en: 'View all orders', bn: 'সব অর্ডার দেখুন' },
  'dashboard.col.order': { en: 'Order', bn: 'অর্ডার' },
  'dashboard.col.customer': { en: 'Customer', bn: 'কাস্টমার' },
  'dashboard.col.district': { en: 'District', bn: 'জেলা' },
  'dashboard.col.total': { en: 'Total', bn: 'মোট' },
  'dashboard.col.status': { en: 'Status', bn: 'অবস্থা' },
  'dashboard.col.action': { en: 'Action', bn: 'অ্যাকশন' },
  'dashboard.lowStock': { en: 'Low Stock Alert', bn: 'লো স্টক সতর্কতা' },
  'dashboard.lowStockSub': { en: 'Requires supplier restock', bn: 'দ্রুত স্টক বাড়ানো প্রয়োজন' },
  'dashboard.healthyStock': {
    en: 'All product stock levels are healthy!',
    bn: 'সব পণ্যের স্টক পর্যাপ্ত রয়েছে!',
  },
  'dashboard.leftCount': { en: '{{count}} left', bn: '{{count}}টি বাকি' },

  // Common Extras & Uploader
  'common.close': { en: 'Close', bn: 'বন্ধ করুন' },
  'common.clear': { en: 'Clear', bn: 'মুছুন' },
  'common.apply': { en: 'Apply', bn: 'প্রয়োগ করুন' },
  'common.updating': { en: 'Updating...', bn: 'আপডেট হচ্ছে...' },
  'common.deleting': { en: 'Deleting...', bn: 'মুছে ফেলা হচ্ছে...' },
  'common.optional': { en: 'optional', bn: 'ঐচ্ছিক' },
  'common.manage': { en: 'Manage', bn: 'পরিচালনা' },
  'common.view': { en: 'View', bn: 'দেখুন' },
  'common.printSelected': { en: 'Print Selected', bn: 'নির্বাচিত প্রিন্ট করুন' },
  'common.activate': { en: 'Activate', bn: 'সক্রিয় করুন' },
  'common.deactivate': { en: 'Deactivate', bn: 'নিষ্ক্রিয় করুন' },
  'common.exportSelected': { en: 'Export Selected', bn: 'নির্বাচিত এক্সপোর্ট' },
  'common.disabled': { en: 'Disabled', bn: 'নিষ্ক্রিয়' },
  'uploader.compressing': { en: 'Compressing to WebP & Uploading...', bn: 'WebP-তে কম্প্রেস ও আপলোড হচ্ছে...' },
  'uploader.clickOrDrag': {
    en: 'Drag & drop or click to upload images',
    bn: 'ড্র্যাগ-অ্যান্ড-ড্রপ বা ক্লিক করে ছবি আপলোড করুন',
  },
  'uploader.helper': { en: 'PNG, JPG, WebP up to 5MB. Client-compressed to WebP (max 1200px width).', bn: 'PNG, JPG, WebP সর্বোচ্চ ৫MB। আপলোডের আগে অটোমেটিক WebP (সর্বোচ্চ ১২০০px) হবে।' },
  'uploader.main': { en: 'Main', bn: 'মূল ছবি' },

  // Orders Page & Detail & Create
  'orders.title': { en: 'Orders', bn: 'অর্ডার পরিচালনা' },
  'orders.subtitle': {
    en: 'Fulfill dropshipping orders, assign couriers, and track deliveries.',
    bn: 'ড্রপশিপিং অর্ডার প্রসেস, কুরিয়ার নির্ধারণ ও ডেলিভারি ট্র্যাক করুন।',
  },
  'orders.createManual': { en: 'Create Manual Order', bn: 'নতুন অর্ডার তৈরি' },
  'orders.tab.all': { en: 'All Orders', bn: 'সকল অর্ডার' },
  'orders.tab.needsSupplier': { en: 'Needs Supplier Order', bn: 'সাপ্লায়ার অর্ডার বাকি' },
  'orders.searchPlaceholder': {
    en: 'Search by order #, customer name, phone...',
    bn: 'অর্ডার #, কাস্টমারের নাম বা ফোন দিয়ে খুঁজুন...',
  },
  'orders.allPaymentStatuses': { en: 'All Payment Statuses', bn: 'সব পেমেন্ট স্ট্যাটাস' },
  'orders.allDistricts': { en: 'All Districts', bn: 'সকল জেলা' },
  'orders.allPaymentMethods': { en: 'All Payment Methods', bn: 'সব পেমেন্ট মাধ্যম' },
  'orders.cod': { en: 'Cash on Delivery (COD)', bn: 'ক্যাশ অন ডেলিভারি (COD)' },
  'orders.selectedCount': { en: '{{count}} order(s) selected', bn: '{{count}}টি অর্ডার নির্বাচিত' },
  'orders.changeStatusTo': { en: 'Change Status To...', bn: 'স্ট্যাটাস পরিবর্তন করুন...' },
  'orders.noneFound': { en: 'No orders found', bn: 'কোনো অর্ডার পাওয়া যায়নি' },
  'orders.noneFoundSub': {
    en: 'There are no orders matching your current filter selection.',
    bn: 'বর্তমান ফিল্টারের সাথে কোনো অর্ডার মেলেনি।',
  },
  'orders.col.order': { en: 'Order', bn: 'অর্ডার' },
  'orders.col.customer': { en: 'Customer', bn: 'কাস্টমার' },
  'orders.col.location': { en: 'Location', bn: 'ঠিকানা' },
  'orders.col.total': { en: 'Total (৳)', bn: 'মোট (৳)' },
  'orders.col.payment': { en: 'Payment', bn: 'পেমেন্ট' },
  'orders.col.fulfillment': { en: 'Fulfillment Status', bn: 'ডেলিভারি অবস্থা' },
  'orders.col.action': { en: 'Action', bn: 'অ্যাকশন' },

  // Order Detail Page
  'orderDetail.orderLabel': { en: 'Order #{{num}}', bn: 'অর্ডার #{{num}}' },
  'orderDetail.placedOn': { en: 'Placed on {{date}}', bn: 'অর্ডার তারিখ: {{date}}' },
  'orderDetail.source': { en: 'Source', bn: 'উৎস' },
  'orderDetail.printInvoice': { en: 'Print Invoice', bn: 'ইনভয়েস প্রিন্ট' },
  'orderDetail.updateStatusTitle': { en: 'Update Order Status', bn: 'অর্ডার স্ট্যাটাস আপডেট' },
  'orderDetail.current': { en: 'Current:', bn: 'বর্তমান:' },
  'orderDetail.step1': { en: '1. Confirm Order', bn: '১. অর্ডার কনফার্ম' },
  'orderDetail.step2': { en: '2. Ordered From Supplier', bn: '২. সাপ্লায়ারে অর্ডারকৃত' },
  'orderDetail.step3': { en: '3. Handed to Courier', bn: '৩. কুরিয়ারে পাঠানো' },
  'orderDetail.step4': { en: '4. Delivered to Customer', bn: '৪. ডেলিভারি সম্পন্ন' },
  'orderDetail.cancelOrder': { en: 'Cancel Order', bn: 'অর্ডার বাতিল' },
  'orderDetail.returnOrder': { en: 'Return Order', bn: 'রিটার্ন' },
  'orderDetail.auditPlaceholder': {
    en: 'Optional audit note (e.g. Called customer at 2pm, confirmed Dhaka address)...',
    bn: 'ঐচ্ছিক নোট লিখুন (যেমন: কাস্টমারকে কল করে ঠিকানা যাচাই করা হয়েছে)...',
  },
  'orderDetail.orderedItems': { en: 'Ordered Items ({{count}})', bn: 'অর্ডারকৃত পণ্য ({{count}}টি)' },
  'orderDetail.netProfit': { en: 'Net Profit:', bn: 'নিট লাভ:' },
  'orderDetail.col.item': { en: 'Item Details', bn: 'পণ্যের বিবরণ' },
  'orderDetail.col.price': { en: 'Price (৳)', bn: 'মূল্য (৳)' },
  'orderDetail.col.cost': { en: 'Cost (৳)', bn: 'কেনা দাম (৳)' },
  'orderDetail.col.qty': { en: 'Qty', bn: 'পরিমাণ' },
  'orderDetail.col.total': { en: 'Total (৳)', bn: 'মোট (৳)' },
  'orderDetail.col.profit': { en: 'Profit (৳)', bn: 'লাভ (৳)' },
  'orderDetail.subtotal': { en: 'Items Subtotal:', bn: 'পণ্যের মূল্য:' },
  'orderDetail.deliveryCharge': { en: 'Delivery Charge:', bn: 'ডেলিভারি চার্জ:' },
  'orderDetail.discount': { en: 'Discount ({{code}}):', bn: 'ডিসকাউন্ট ({{code}}):' },
  'orderDetail.totalAmount': { en: 'Total Amount:', bn: 'সর্বমোট বিল:' },
  'orderDetail.dropshipTitle': { en: 'Dropshipping Order Automation', bn: 'ড্রপশিপিং সাপ্লায়ার অটোমেশন' },
  'orderDetail.markSupplierOrdered': { en: 'Mark as Ordered from Supplier', bn: 'সাপ্লায়ারে অর্ডারকৃত চিহ্নিত করুন' },
  'orderDetail.dropshipDesc': {
    en: 'One-click format for your dropshipping supplier. Copies customer address, SKU, and COD amount directly into your clipboard ready to send on WhatsApp or WeChat.',
    bn: 'এক ক্লিকেই সাপ্লায়ারের জন্য কাস্টমারের ঠিকানা, SKU ও COD অ্যামাউন্টসহ WhatsApp মেসেজ কপি করুন।',
  },
  'orderDetail.copySupplierMsg': { en: 'Copy Full WhatsApp Message for Supplier', bn: 'সাপ্লায়ারের জন্য WhatsApp মেসেজ কপি করুন' },
  'orderDetail.smsTitle': { en: 'Customer Notification Shortcuts (SMS / WhatsApp)', bn: 'কাস্টমার মেসেজ শর্টকাট (SMS / WhatsApp)' },
  'orderDetail.copyConfirmSms': { en: 'Copy Confirmation SMS (BN)', bn: 'কনফার্মেশন SMS কপি (বাংলা)' },
  'orderDetail.copyShippedSms': { en: 'Copy Shipped SMS (BN)', bn: 'কুরিয়ার SMS কপি (বাংলা)' },
  'orderDetail.timelineTitle': { en: 'Order Timeline & Audit Trail', bn: 'অর্ডার টাইমলাইন ও ইতিহাস' },
  'orderDetail.customerProfile': { en: 'Customer Profile', bn: 'কাস্টমার প্রোফাইল' },
  'orderDetail.blockedBadge': { en: 'BLOCKED', bn: 'ব্লককৃত' },
  'orderDetail.callCustomer': { en: 'Call Customer', bn: 'কল করুন' },
  'orderDetail.deliveryAddress': { en: 'Delivery Address', bn: 'ডেলিভারি ঠিকানা' },
  'orderDetail.districtLabel': { en: 'District:', bn: 'জেলা:' },
  'orderDetail.lifetimeOrders': { en: 'Lifetime Orders:', bn: 'মোট অর্ডার:' },
  'orderDetail.spentLabel': { en: 'Spent:', bn: 'মোট খরচ:' },
  'orderDetail.blockPhone': { en: 'Block this customer phone', bn: 'এই ফোন নম্বরটি ব্লক করুন' },
  'orderDetail.courierTitle': { en: 'Courier & Delivery', bn: 'কুরিয়ার ও ডেলিভারি' },
  'orderDetail.courierService': { en: 'Courier Service', bn: 'কুরিয়ার সার্ভিস' },
  'orderDetail.selectCourier': { en: 'Select courier', bn: 'কুরিয়ার নির্বাচন করুন' },
  'orderDetail.trackingCode': { en: 'Tracking Code / Consignment ID', bn: 'ট্র্যাকিং কোড / কনসাইনমেন্ট আইডি' },
  'orderDetail.liveTracking': { en: 'Live Courier Tracking Link', bn: 'লাইভ কুরিয়ার ট্র্যাকিং লিংক' },
  'orderDetail.paymentTitle': { en: 'Payment Status', bn: 'পেমেন্ট স্ট্যাটাস' },
  'orderDetail.senderNumber': { en: 'Sender Number (bKash/Nagad)', bn: 'প্রেরকের নম্বর (বিকাশ/নগদ)' },
  'orderDetail.trxId': { en: 'Transaction ID (TrxID)', bn: 'ট্রানজেকশন আইডি (TrxID)' },
  'orderDetail.staffNoteTitle': { en: 'Internal Staff Note', bn: 'স্টাফ অভ্যন্তরীণ নোট' },
  'orderDetail.staffNotePlaceholder': { en: 'Private note only visible to admin staff...', bn: 'শুধু অ্যাডমিন ও স্টাফদের জন্য নোট...' },
  'orderDetail.blockModalTitle': { en: 'Block Customer Phone Number', bn: 'কাস্টমারের নম্বর ব্লক করুন' },
  'orderDetail.blockReasonPlaceholder': { en: 'Reason for blocking (e.g. Refused delivery 3 times)...', bn: 'ব্লক করার কারণ লিখুন...' },
  'orderDetail.confirmBlock': { en: 'Confirm Block', bn: 'ব্লক নিশ্চিত করুন' },

  // Order Create Page
  'orderCreate.title': { en: 'Create Manual Order', bn: 'ম্যানুয়াল অর্ডার তৈরি করুন' },
  'orderCreate.subtitle': {
    en: 'Enter customer orders from Facebook Page messages, WhatsApp, or phone calls.',
    bn: 'ফেসবুক মেসেজ, হোয়াটসঅ্যাপ বা ফোন কলের মাধ্যমে পাওয়া অর্ডার যোগ করুন।',
  },
  'orderCreate.submit': { en: 'Confirm & Create Order', bn: 'অর্ডার তৈরি করুন' },
  'orderCreate.creating': { en: 'Creating...', bn: 'তৈরি হচ্ছে...' },
  'orderCreate.customerInfo': { en: 'Customer Information', bn: 'কাস্টমার তথ্য' },
  'orderCreate.blockWarning': { en: 'Customer is in Blocklist!', bn: 'এই কাস্টমার ব্লকলিস্টে আছেন!' },
  'orderCreate.phoneLabel': { en: 'Phone Number *', bn: 'মোবাইল নম্বর *' },
  'orderCreate.autoDetect': { en: '(auto-detects repeat customer)', bn: '(পুরনো কাস্টমার স্বয়ংক্রিয়ভাবে খুঁজবে)' },
  'orderCreate.fullName': { en: 'Customer Full Name *', bn: 'কাস্টমারের পূর্ণ নাম *' },
  'orderCreate.district': { en: 'District *', bn: 'জেলা *' },
  'orderCreate.fullAddress': { en: 'Full Delivery Address *', bn: 'সম্পূর্ণ ডেলিভারি ঠিকানা *' },
  'orderCreate.selectProducts': { en: 'Select Products', bn: 'পণ্য নির্বাচন করুন' },
  'orderCreate.product': { en: 'Product', bn: 'পণ্য' },
  'orderCreate.chooseProduct': { en: 'Select a product...', bn: 'একটি পণ্য নির্বাচন করুন...' },
  'orderCreate.variant': { en: 'Variant', bn: 'ভ্যারিয়েন্ট' },
  'orderCreate.qty': { en: 'Qty', bn: 'পরিমাণ' },
  'orderCreate.noItemsAdded': { en: 'No items added to order yet.', bn: 'এখনো কোনো পণ্য যোগ করা হয়নি।' },
  'orderCreate.sourcePayment': { en: 'Order Source & Payment', bn: 'অর্ডার উৎস ও পেমেন্ট' },
  'orderCreate.orderSource': { en: 'Order Source', bn: 'অর্ডার মাধ্যম' },
  'orderCreate.paymentMethod': { en: 'Payment Method', bn: 'পেমেন্ট মাধ্যম' },
  'orderCreate.pricingSummary': { en: 'Order Pricing Summary', bn: 'অর্ডার মূল্যের হিসাব' },
  'orderCreate.discountAmount': { en: 'Discount Amount:', bn: 'ডিসকাউন্ট:' },
  'orderCreate.grandTotal': { en: 'Grand Total:', bn: 'সর্বমোট বিল:' },

  // Products Page
  'products.title': { en: 'Products', bn: 'পণ্য তালিকা' },
  'products.subtitle': {
    en: 'Manage dropshipping inventory, prices, costs, and product status.',
    bn: 'পণ্যের মূল্য, কেনা দাম, স্টক এবং সক্রিয়তা পরিচালনা করুন।',
  },
  'products.addProduct': { en: 'Add Product', bn: 'নতুন পণ্য যোগ' },
  'products.searchPlaceholder': {
    en: 'Search by name EN/BN, SKU, barcode...',
    bn: 'নাম (বাংলা/ইংরেজি), SKU বা বারকোড দিয়ে খুঁজুন...',
  },
  'products.allCategories': { en: 'All Categories', bn: 'সকল ক্যাটাগরি' },
  'products.allBrands': { en: 'All Brands', bn: 'সকল ব্র্যান্ড' },
  'products.allStock': { en: 'All Stock Statuses', bn: 'সব স্টক অবস্থা' },
  'products.inStock': { en: 'In Stock (>0)', bn: 'স্টকে আছে (>০)' },
  'products.lowStock': { en: 'Low Stock (≤ threshold)', bn: 'লো স্টক (≤ সীমা)' },
  'products.outOfStock': { en: 'Out of Stock (0)', bn: 'স্টক শেষ (০)' },
  'products.showingOf': { en: 'Showing {{shown}} of {{total}} products', bn: 'মোট {{total}}টি পণ্যের মধ্যে {{shown}}টি দেখাচ্ছে' },
  'products.selectedCount': { en: '{{count}} product(s) selected', bn: '{{count}}টি পণ্য নির্বাচিত' },
  'products.noneFound': { en: 'No products found', bn: 'কোনো পণ্য পাওয়া যায়নি' },
  'products.noneFoundSub': {
    en: 'Try adjusting your search criteria or add a new product.',
    bn: 'সার্চ বা ফিল্টার পরিবর্তন করুন অথবা নতুন পণ্য যোগ করুন।',
  },
  'products.col.product': { en: 'Product', bn: 'পণ্য' },
  'products.col.sku': { en: 'SKU', bn: 'SKU' },
  'products.col.catBrand': { en: 'Category / Brand', bn: 'ক্যাটাগরি / ব্র্যান্ড' },
  'products.col.price': { en: 'Price (৳)', bn: 'মূল্য (৳)' },
  'products.col.cost': { en: 'Cost (৳)', bn: 'কেনা দাম (৳)' },
  'products.col.margin': { en: 'Margin', bn: 'মার্জিন' },
  'products.col.stock': { en: 'Stock', bn: 'স্টক' },
  'products.col.supplier': { en: 'Supplier', bn: 'সাপ্লায়ার' },
  'products.featuredBadge': { en: 'Featured', bn: 'ফিচার্ড' },
  'products.saleLabel': { en: 'sale', bn: 'অফার' },
  'products.deleteTitle': { en: 'Delete Product?', bn: 'পণ্যটি মুছবেন?' },
  'products.importTitle': { en: 'Import Products via CSV', bn: 'CSV থেকে পণ্য আপলোড' },
  'products.downloadTemplate': { en: 'Download Sample CSV Template', bn: 'নমুনা CSV টেমপ্লেট ডাউনলোড' },
  'products.startImport': { en: 'Start Import', bn: 'ইমপোর্ট শুরু করুন' },
  'products.importing': { en: 'Importing...', bn: 'ইমপোর্ট হচ্ছে...' },

  // Product Form Page
  'productForm.editTitle': { en: 'Edit Product: {{name}}', bn: 'পণ্য সম্পাদনা: {{name}}' },
  'productForm.newTitle': { en: 'Add New Product', bn: 'নতুন পণ্য যোগ করুন' },
  'productForm.subtitle': {
    en: 'Fill in dropshipping product details, pricing, inventory, and bilingual copy.',
    bn: 'পণ্যের বাংলা ও ইংরেজি তথ্য, দাম, স্টক ও সাপ্লায়ার বিবরণ পূরণ করুন।',
  },
  'productForm.saveProduct': { en: 'Save Product', bn: 'পণ্য সংরক্ষণ করুন' },
  'productForm.sec1': { en: '1. Basic Information', bn: '১. মূল তথ্য' },
  'productForm.sec2': { en: '2. Pricing & Profit Margin', bn: '২. মূল্য ও লাভের হিসাব' },
  'productForm.sec3': { en: '3. Image Gallery', bn: '৩. পণ্যের ছবিসমূহ' },
  'productForm.sec4': { en: '4. Variants', bn: '৪. ভ্যারিয়েন্ট (রঙ/সাইজ)' },
  'productForm.sec5': { en: '5. Specifications Table', bn: '৫. স্পেসিফিকেশন তালিকা' },
  'productForm.visibility': { en: 'Visibility & Badges', bn: 'প্রদর্শন ও ব্যাজ' },
  'productForm.activeInStore': { en: 'Active in Store', bn: 'স্টোরে সক্রিয় রাখুন' },
  'productForm.featuredHome': { en: 'Featured on Homepage', bn: 'হোমপেজে ফিচার্ড দেখান' },
  'productForm.markNew': { en: 'Mark as New Arrival', bn: 'নতুন কালেকশন হিসেবে চিহ্নিত করুন' },
  'productForm.catBrand': { en: 'Category & Brand', bn: 'ক্যাটাগরি ও ব্র্যান্ড' },
  'productForm.invTracking': { en: 'Inventory & Tracking', bn: 'ইনভেন্টরি ও SKU' },
  'productForm.dropshipSupplier': { en: 'Dropshipping Supplier', bn: 'ড্রপশিপিং সাপ্লায়ার' },
  'productForm.warrantySeo': { en: 'Warranty & SEO', bn: 'ওয়ারেন্টি ও SEO' },
  'productForm.fullDesc': { en: 'Full Description', bn: 'সম্পূর্ণ বিবরণ' },
  'productForm.regularPrice': { en: 'Regular Selling Price (৳) *', bn: 'নিয়মিত বিক্রয় মূল্য (৳) *' },
  'productForm.salePrice': { en: 'Sale Price (৳)', bn: 'অফার মূল্য (৳)' },
  'productForm.costPrice': { en: 'Supplier Cost Price (৳) *', bn: 'সাপ্লায়ার কেনা মূল্য (৳) *' },
  'productForm.grossProfit': { en: 'Gross Profit per Item:', bn: 'প্রতি পণ্যে লাভ:' },
  'productForm.grossMargin': { en: 'Gross Margin:', bn: 'লাভের হার:' },
  'productForm.belowCostWarn': { en: 'Warning: Selling price is below cost!', bn: 'সতর্কতা: বিক্রয় মূল্য কেনা দামের চেয়ে কম!' },
  'productForm.flashStarts': { en: 'Flash Sale Starts At', bn: 'ফ্ল্যাশ সেল শুরু' },
  'productForm.flashEnds': { en: 'Flash Sale Ends At', bn: 'ফ্ল্যাশ সেল শেষ' },
  'productForm.addVariant': { en: 'Add Variant', bn: 'ভ্যারিয়েন্ট যোগ' },
  'productForm.addRow': { en: 'Add Row', bn: 'সারি যোগ করুন' },
  'productForm.selectCategory': { en: 'Select a category', bn: 'ক্যাটাগরি নির্বাচন করুন' },
  'productForm.selectBrand': { en: 'Select a brand', bn: 'ব্র্যান্ড নির্বাচন করুন' },
  'productForm.selectSupplier': { en: 'Select supplier', bn: 'সাপ্লায়ার নির্বাচন করুন' },
  'productForm.availableStock': { en: 'Available Stock', bn: 'বর্তমান স্টক' },
  'productForm.lowThreshold': { en: 'Low Threshold', bn: 'সতর্কতা সীমা' },
  'productForm.deliveryDays': { en: 'Estimated Delivery Days', bn: 'সম্ভাব্য ডেলিভারি দিন' },

  // Categories / Brands / Suppliers
  'categories.title': { en: 'Categories', bn: 'ক্যাটাগরি পরিচালনা' },
  'categories.subtitle': {
    en: 'Organize catalog into parent and child categories with bilingual names.',
    bn: 'স্টোরের মূল ক্যাটাগরি এবং সাব-ক্যাটাগরি বাংলা ও ইংরেজিতে সাজান।',
  },
  'categories.add': { en: 'Add Category', bn: 'নতুন ক্যাটাগরি' },
  'categories.edit': { en: 'Edit Category', bn: 'ক্যাটাগরি সম্পাদনা' },
  'categories.addNew': { en: 'Add New Category', bn: 'নতুন ক্যাটাগরি যোগ' },
  'categories.save': { en: 'Save Category', bn: 'ক্যাটাগরি সংরক্ষণ' },
  'categories.noneFound': { en: 'No categories found.', bn: 'কোনো ক্যাটাগরি পাওয়া যায়নি।' },
  'categories.productCount': { en: '{{count}} products', bn: '{{count}}টি পণ্য' },
  'categories.parentLabel': { en: 'Parent Category', bn: 'মূল ক্যাটাগরি' },
  'categories.topLevel': { en: 'None (Top-Level Category)', bn: 'কোনোটি না (মূল ক্যাটাগরি)' },
  'categories.sortOrder': { en: 'Sort Order', bn: 'সাজানোর ক্রম' },
  'categories.deleteTitle': { en: 'Delete Category?', bn: 'ক্যাটাগরি মুছবেন?' },

  'brands.title': { en: 'Brands', bn: 'ব্র্যান্ড তালিকা' },
  'brands.subtitle': { en: 'Manage product manufacturers and brands.', bn: 'পণ্যের ব্র্যান্ড ও লোগো পরিচালনা করুন।' },
  'brands.add': { en: 'Add Brand', bn: 'নতুন ব্র্যান্ড' },
  'brands.edit': { en: 'Edit Brand', bn: 'ব্র্যান্ড সম্পাদনা' },
  'brands.save': { en: 'Save Brand', bn: 'ব্র্যান্ড সংরক্ষণ' },
  'brands.noneFound': { en: 'No brands found.', bn: 'কোনো ব্র্যান্ড পাওয়া যায়নি।' },
  'brands.nameLabel': { en: 'Brand Name *', bn: 'ব্র্যান্ডের নাম *' },
  'brands.logoLabel': { en: 'Brand Logo', bn: 'ব্র্যান্ড লোগো' },
  'brands.deleteTitle': { en: 'Delete Brand?', bn: 'ব্র্যান্ড মুছবেন?' },

  'suppliers.title': { en: 'Dropshipping Suppliers', bn: 'ড্রপশিপিং সাপ্লায়ার' },
  'suppliers.subtitle': {
    en: 'Manage third-party wholesalers, contact channels, and product links.',
    bn: 'পাইকারি সাপ্লায়ার, ফোন, হোয়াটসঅ্যাপ ও ঠিকানা পরিচালনা করুন।',
  },
  'suppliers.add': { en: 'Add Supplier', bn: 'নতুন সাপ্লায়ার' },
  'suppliers.edit': { en: 'Edit Supplier', bn: 'সাপ্লায়ার সম্পাদনা' },
  'suppliers.save': { en: 'Save Supplier', bn: 'সাপ্লায়ার সংরক্ষণ' },
  'suppliers.noneFound': { en: 'No suppliers configured yet.', bn: 'এখনো কোনো সাপ্লায়ার যোগ করা হয়নি।' },
  'suppliers.linkedCount': { en: '{{count}} linked products', bn: '{{count}}টি সংযুক্ত পণ্য' },
  'suppliers.call': { en: 'Call', bn: 'কল' },
  'suppliers.nameLabel': { en: 'Supplier / Company Name *', bn: 'সাপ্লায়ার / প্রতিষ্ঠানের নাম *' },
  'suppliers.phone': { en: 'Phone', bn: 'ফোন' },
  'suppliers.email': { en: 'Email', bn: 'ইমেইল' },
  'suppliers.website': { en: 'Website / Catalog URL', bn: 'ওয়েবসাইট / ক্যাটালগ লিংক' },
  'suppliers.address': { en: 'Address', bn: 'ঠিকানা' },
  'suppliers.notes': { en: 'Private Notes (Terms, Bank Info)', bn: 'গোপন নোট (শর্তাবলী, ব্যাংক তথ্য)' },
  'suppliers.deleteTitle': { en: 'Delete Supplier?', bn: 'সাপ্লায়ার মুছবেন?' },

  // Inventory
  'inventory.title': { en: 'Inventory & Stock Control', bn: 'ইনভেন্টরি ও স্টক নিয়ন্ত্রণ' },
  'inventory.subtitle': {
    en: 'Monitor warehouse stock health, valuations, and supplier re-orders.',
    bn: 'পণ্যের স্টক অবস্থা, মোট স্টক মূল্য এবং সাপ্লায়ার রিস্টক পর্যবেক্ষণ করুন।',
  },
  'inventory.exportRestock': { en: 'Export Supplier Restock Sheet', bn: 'সাপ্লায়ার রিস্টক শিট এক্সপোর্ট' },
  'inventory.totalUnits': { en: 'Total In-Stock Units', bn: 'মোট মজুত পণ্য' },
  'inventory.acrossActive': { en: 'Across all active products', bn: 'সকল পণ্যের মোট ইউনিট' },
  'inventory.valuation': { en: 'Inventory Valuation (Cost)', bn: 'মোট স্টক মূল্য (কেনা দাম)' },
  'inventory.capitalTied': { en: 'Total capital tied up in stock', bn: 'স্টকে বিনিয়োগকৃত মোট অর্থ' },
  'inventory.lowAlerts': { en: 'Low Stock Alerts', bn: 'লো স্টক সতর্কতা' },
  'inventory.underThreshold': { en: 'Under restock threshold', bn: 'সতর্কতা সীমার নিচে' },
  'inventory.outOfStock': { en: 'Out of Stock', bn: 'স্টক শূন্য' },
  'inventory.immediateAction': { en: 'Immediate supplier action needed', bn: 'জরুরি স্টক সংগ্রহ প্রয়োজন' },
  'inventory.searchPlaceholder': { en: 'Search by product name or SKU...', bn: 'পণ্যের নাম বা SKU দিয়ে খুঁজুন...' },
  'inventory.filterLow': { en: 'Low Stock Alerts Only', bn: 'শুধুমাত্র লো স্টক' },
  'inventory.filterOut': { en: 'Out of Stock Only', bn: 'শুধুমাত্র স্টক শেষ' },
  'inventory.filterAll': { en: 'All Products', bn: 'সকল পণ্য' },
  'inventory.noneFound': { en: 'No inventory items matching this filter.', bn: 'এই ফিল্টারে কোনো পণ্য নেই।' },
  'inventory.col.productSku': { en: 'Product & SKU', bn: 'পণ্য ও SKU' },
  'inventory.col.selling': { en: 'Selling (৳)', bn: 'বিক্রয় মূল্য (৳)' },
  'inventory.col.threshold': { en: 'Threshold', bn: 'সীমা' },
  'inventory.col.quickActions': { en: 'Quick Restock Actions', bn: 'দ্রুত স্টক যোগ' },
  'inventory.units': { en: '{{count}} units', bn: '{{count}}টি' },

  // Customers & Detail
  'customers.title': { en: 'Customers', bn: 'কাস্টমার তালিকা' },
  'customers.subtitle': {
    en: 'View customer order histories, spend metrics, and manage blocklists.',
    bn: 'কাস্টমারের অর্ডার ইতিহাস, মোট খরচ এবং ব্লকলিস্ট পরিচালনা করুন।',
  },
  'customers.total': { en: 'Total Customers', bn: 'মোট কাস্টমার' },
  'customers.repeat': { en: 'Repeat Buyers (>1 order)', bn: 'নিয়মিত ক্রেতা (>১ অর্ডার)' },
  'customers.blocked': { en: 'Blocked Phone Numbers', bn: 'ব্লককৃত নম্বর' },
  'customers.searchPlaceholder': { en: 'Search by name, phone, district...', bn: 'নাম, ফোন বা জেলা দিয়ে খুঁজুন...' },
  'customers.filterAll': { en: 'All Customers', bn: 'সকল কাস্টমার' },
  'customers.filterActive': { en: 'Active Only', bn: 'সক্রিয় কাস্টমার' },
  'customers.filterBlocked': { en: 'Blocked Only', bn: 'ব্লককৃত কাস্টমার' },
  'customers.noneFound': { en: 'No customers found.', bn: 'কোনো কাস্টমার পাওয়া যায়নি।' },
  'customers.repeatTag': { en: 'Repeat', bn: 'নিয়মিত' },
  'customers.blockedStatus': { en: 'Blocked', bn: 'ব্লককৃত' },
  'customers.profileLink': { en: 'Profile', bn: 'প্রোফাইল' },
  'customers.col.orders': { en: 'Orders', bn: 'অর্ডার' },
  'customers.col.spent': { en: 'Total Spent', bn: 'মোট খরচ' },
  'customerDetail.unblock': { en: 'Unblock Customer', bn: 'আনব্লক করুন' },
  'customerDetail.block': { en: 'Block Customer', bn: 'কাস্টমার ব্লক করুন' },
  'customerDetail.orderHistory': { en: 'Order History ({{count}} orders)', bn: 'অর্ডার ইতিহাস ({{count}}টি অর্ডার)' },
  'customerDetail.noOrders': { en: 'No orders recorded for this customer yet.', bn: 'এই কাস্টমারের এখনো কোনো অর্ডার নেই।' },
  'customerDetail.details': { en: 'Customer Details', bn: 'কাস্টমার বিবরণ' },
  'customerDetail.defaultAddress': { en: 'Default Address:', bn: 'স্থায়ী ঠিকানা:' },
  'customerDetail.blockReason': { en: 'Block Reason:', bn: 'ব্লকের কারণ:' },
  'customerDetail.staffNotes': { en: 'Staff Notes', bn: 'স্টাফ নোট' },

  // Coupons
  'coupons.title': { en: 'Coupons & Discounts', bn: 'কুপন ও ডিসকাউন্ট' },
  'coupons.subtitle': {
    en: 'Create promotional discount codes (Percentage % or Flat ৳).',
    bn: 'শতাংশ (%) বা নির্দিষ্ট পরিমাণ (৳) ছাড়ের কুপন কোড তৈরি করুন।',
  },
  'coupons.add': { en: 'Add Coupon', bn: 'নতুন কুপন' },
  'coupons.create': { en: 'Create Coupon', bn: 'কুপন তৈরি করুন' },
  'coupons.edit': { en: 'Edit Coupon', bn: 'কুপন সম্পাদনা' },
  'coupons.save': { en: 'Save Coupon', bn: 'কুপন সংরক্ষণ' },
  'coupons.noneFound': { en: 'No coupons created yet.', bn: 'এখনো কোনো কুপন তৈরি হয়নি।' },
  'coupons.col.code': { en: 'Code', bn: 'কুপন কোড' },
  'coupons.col.discount': { en: 'Discount', bn: 'ডিসকাউন্ট' },
  'coupons.col.minOrder': { en: 'Min Order', bn: 'সর্বনিম্ন অর্ডার' },
  'coupons.col.maxCap': { en: 'Max Cap', bn: 'সর্বোচ্চ ছাড়' },
  'coupons.col.used': { en: 'Times Used', bn: 'ব্যবহার' },
  'coupons.col.validity': { en: 'Validity', bn: 'মেয়াদ' },
  'coupons.noCap': { en: 'No cap', bn: 'সীমাহীন' },
  'coupons.noExpiry': { en: 'No Expiry', bn: 'মেয়াদহীন' },
  'coupons.until': { en: 'Until {{date}}', bn: '{{date}} পর্যন্ত' },
  'coupons.deleteTitle': { en: 'Delete Coupon?', bn: 'কুপন মুছবেন?' },

  // Reviews
  'reviews.title': { en: 'Product Reviews', bn: 'পণ্যের রিভিউ' },
  'reviews.subtitle': {
    en: 'Moderate customer testimonials, ratings, and feedback before showing on the store.',
    bn: 'স্টোরে দেখানোর আগে কাস্টমারদের রিভিউ ও রেটিং অনুমোদন বা বাতিল করুন।',
  },
  'reviews.tab.pending': { en: 'Pending Approval', bn: 'অপেক্ষমাণ' },
  'reviews.tab.approved': { en: 'Approved', bn: 'অনুমোদিত' },
  'reviews.tab.all': { en: 'All Reviews', bn: 'সকল রিভিউ' },
  'reviews.noneFound': { en: 'No reviews matching this filter.', bn: 'এই ফিল্টারে কোনো রিভিউ নেই।' },
  'reviews.approve': { en: 'Approve', bn: 'অনুমোদন' },
  'reviews.unapprove': { en: 'Unapprove', bn: 'লুকান' },
  'reviews.deleteTitle': { en: 'Delete Review?', bn: 'রিভিউটি মুছবেন?' },

  // Banners
  'banners.title': { en: 'Storefront Banners', bn: 'হোমপেজ ব্যানার' },
  'banners.subtitle': {
    en: 'Upload and arrange hero slider banners for the homepage.',
    bn: 'হোমপেজ স্লাইডশোর ব্যানার ছবি, শিরোনাম ও লিংক সাজান।',
  },
  'banners.add': { en: 'Add Banner', bn: 'নতুন ব্যানার' },
  'banners.edit': { en: 'Edit Banner', bn: 'ব্যানার সম্পাদনা' },
  'banners.save': { en: 'Save Banner', bn: 'ব্যানার সংরক্ষণ' },
  'banners.noneFound': { en: 'No banners uploaded yet.', bn: 'এখনো কোনো ব্যানার আপলোড করা হয়নি।' },
  'banners.untitled': { en: 'Untitled Banner', bn: 'শিরোনামহীন ব্যানার' },
  'banners.displayOnHome': { en: 'Display on Homepage', bn: 'হোমপেজে প্রদর্শন করুন' },
  'banners.deleteTitle': { en: 'Delete Banner?', bn: 'ব্যানার মুছবেন?' },

  // Pages
  'pages.title': { en: 'Policy & Info Pages', bn: 'তথ্য ও নীতিমালা পেজ' },
  'pages.subtitle': {
    en: 'Edit store legal policies and about pages in both Bangla and English.',
    bn: 'স্টোরের সম্পর্কে, রিটার্ন, প্রাইভেসি ও শর্তাবলী পেজ বাংলা এবং ইংরেজিতে সম্পাদনা করুন।',
  },
  'pages.publish': { en: 'Publish Changes', bn: 'পরিবর্তন প্রকাশ করুন' },
  'pages.pageTitle': { en: 'Page Title', bn: 'পৃষ্ঠার শিরোনাম' },
  'pages.pageBody': { en: 'Page Content Body', bn: 'পৃষ্ঠার মূল বিবরণ' },
  'pages.tab.about': { en: 'About Us', bn: 'আমাদের সম্পর্কে' },
  'pages.tab.returnPolicy': { en: 'Return & Refund Policy', bn: 'রিটার্ন ও রিফান্ড নীতিমালা' },
  'pages.tab.privacyPolicy': { en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' },
  'pages.tab.terms': { en: 'Terms & Conditions', bn: 'শর্তাবলী' },

  // Reports
  'reports.title': { en: 'Reports & Financial Analytics', bn: 'রিপোর্ট ও আর্থিক বিশ্লেষণ' },
  'reports.subtitle': {
    en: 'Accounting summary, gross revenues, COGS, and district insights.',
    bn: 'মোট বিক্রয়, ডেলিভারিকৃত আয়, কেনা খরচ এবং জেলা ভিত্তিক অর্ডার রিপোর্ট।',
  },
  'reports.range.thisMonth': { en: 'This Month', bn: 'এই মাস' },
  'reports.grossOrders': { en: 'Total Gross Orders', bn: 'মোট অর্ডার মূল্য' },
  'reports.acrossOrders': { en: 'Across all {{count}} orders placed', bn: 'মোট {{count}}টি অর্ডারের হিসাব' },
  'reports.deliveredRevenue': { en: 'Delivered Net Revenue', bn: 'ডেলিভারি সম্পন্ন আয়' },
  'reports.realizedCash': { en: 'Realized cash from deliveries', bn: 'ডেলিভারি থেকে প্রাপ্ত অর্থ' },
  'reports.cogs': { en: 'Cost of Goods (COGS)', bn: 'পণ্যের কেনা খরচ (COGS)' },
  'reports.wholesaleCost': { en: 'Supplier wholesale purchase cost', bn: 'সাপ্লায়ার পাইকারি ক্রয়মূল্য' },
  'reports.topProducts': { en: 'Top Performing Products by Revenue', bn: 'বিক্রয়ের শীর্ষে থাকা পণ্যসমূহ' },
  'reports.ordersByDistrict': { en: 'Orders by District', bn: 'জেলা অনুযায়ী অর্ডার' },
  'reports.noData': { en: 'No data available', bn: 'কোনো তথ্য নেই' },

  // Settings
  'settings.title': { en: 'Store Settings', bn: 'স্টোর সেটিংস' },
  'settings.subtitle': {
    en: 'Configure branding, delivery fees, bKash numbers, and marketing pixels.',
    bn: 'স্টোরের লোগো, ডেলিভারি চার্জ, বিকাশ/নগদ নম্বর এবং পিক্সেল সেটআপ করুন।',
  },
  'settings.fbCatalogCsv': { en: 'Facebook Catalog CSV', bn: 'ফেসবুক ক্যাটালগ CSV' },
  'settings.saveAll': { en: 'Save All Settings', bn: 'সব সেটিংস সংরক্ষণ' },
  'settings.tab.general': { en: 'Store & Branding', bn: 'স্টোর ও ব্র্যান্ডিং' },
  'settings.tab.shipping': { en: 'Delivery Charges', bn: 'ডেলিভারি চার্জ' },
  'settings.tab.payment': { en: 'bKash & Payments', bn: 'বিকাশ ও পেমেন্ট' },
  'settings.tab.social': { en: 'Social & Marketing', bn: 'সোশ্যাল ও মার্কেটিং' },
  'settings.tab.analytics': { en: 'Pixels & Maintenance', bn: 'পিক্সেল ও মেইনটেন্যান্স' },
  'settings.maintenanceEnable': { en: 'Enable Maintenance Mode', bn: 'মেইনটেন্যান্স মোড চালু করুন' },
  'settings.maintenanceDesc': {
    en: 'When active, public visitors will see a maintenance notice screen while admin staff can still log into the /admin portal.',
    bn: 'চালু থাকলে ভিজিটররা রক্ষণাবেক্ষণ বার্তা দেখবেন, তবে স্টাফরা /admin প্যানেলে লগইন করতে পারবেন।',
  },

  // Staff
  'staff.title': { en: 'Staff & Role Management', bn: 'স্টাফ ও রোল পরিচালনা' },
  'staff.subtitle': {
    en: 'Control employee roles and admin portal permissions.',
    bn: 'কর্মীদের রোল (অ্যাডমিন, ম্যানেজার, স্টাফ) ও অ্যাক্সেস নিয়ন্ত্রণ করুন।',
  },
  'staff.you': { en: 'You', bn: 'আপনি' },
  'staff.role.admin': { en: 'Admin (Superuser)', bn: 'অ্যাডমিন (সর্বোচ্চ ক্ষমতা)' },
  'staff.role.manager': { en: 'Manager', bn: 'ম্যানেজার' },
  'staff.role.staff': { en: 'Support Staff', bn: 'সাপোর্ট স্টাফ' },
  'staff.onboardTitle': { en: 'How to onboard new staff:', bn: 'নতুন স্টাফ যোগ করার নিয়ম:' },
  'staff.col.user': { en: 'User', bn: 'ব্যবহারকারী' },
  'staff.col.contact': { en: 'Phone / Contact', bn: 'ফোন / যোগাযোগ' },
  'staff.col.role': { en: 'Assigned Role', bn: 'নির্ধারিত রোল' },
  'staff.col.status': { en: 'Account Status', bn: 'অ্যাকাউন্ট অবস্থা' },

  // Activity
  'activity.title': { en: 'Activity Audit Trail', bn: 'অ্যাক্টিভিটি অডিট লগ' },
  'activity.subtitle': {
    en: 'Immutable chronological log of all administrator actions and updates.',
    bn: 'স্টাফ লগইন এবং স্টোরের সকল পরিবর্তনের ধারাবাহিক অডিট রেকর্ড।',
  },
  'activity.searchPlaceholder': { en: 'Search by action or entity name...', bn: 'অ্যাকশন বা মডিউল দিয়ে খুঁজুন...' },
  'activity.allEntities': { en: 'All Entities', bn: 'সকল মডিউল' },
  'activity.col.timestamp': { en: 'Timestamp', bn: 'সময়' },
  'activity.col.action': { en: 'Action', bn: 'অ্যাকশন' },
  'activity.col.entity': { en: 'Entity', bn: 'মডিউল' },
  'activity.col.target': { en: 'Target ID', bn: 'আইডি' },
  'activity.viewJson': { en: 'View JSON', bn: 'JSON দেখুন' },

  // Backup
  'backup.title': { en: 'Data Export & Backup Center', bn: 'ডেটা এক্সপোর্ট ও ব্যাকআপ' },
  'backup.subtitle': {
    en: 'One-click downloads of store tables in Excel-compatible CSV (RFC-4180 BOM) and complete JSON snapshots.',
    bn: 'এক ক্লিকে এক্সেল-উপযোগী CSV এবং সম্পূর্ণ ডেটাবেস JSON ব্যাকআপ ডাউনলোড করুন।',
  },
  'backup.fullJsonTitle': { en: 'Complete Database Snapshot (JSON)', bn: 'সম্পূর্ণ ডেটাবেস ব্যাকআপ (JSON)' },
  'backup.fullJsonDesc': {
    en: 'Exports products, categories, orders, customers, and suppliers into a unified JSON file.',
    bn: 'পণ্য, ক্যাটাগরি, অর্ডার, কাস্টমার ও সাপ্লায়ার ডেটা একটি JSON ফাইলে ডাউনলোড করুন।',
  },
  'backup.exportJsonBtn': { en: 'Export Full JSON Backup', bn: 'সম্পূর্ণ JSON ডাউনলোড' },
  'backup.exporting': { en: 'Exporting...', bn: 'এক্সপোর্ট হচ্ছে...' },
  'backup.downloadCsv': { en: 'Download CSV', bn: 'CSV ডাউনলোড' },

  'settings.demoModeTitle': { en: 'Demo Data & Catalog Visibility', bn: 'ডেমো ডেটা ও স্টোর প্রদর্শন নিয়ন্ত্রণ' },
  'settings.demoModeDesc': {
    en: 'Toggle demo products ON/OFF on the live storefront or remove all demo data to start adding real products.',
    bn: 'স্টোরফ্রন্টে ডেমো পণ্য চালু/বন্ধ করুন অথবা সব ডেমো ডেটা মুছে আপনার আসল পণ্য যোগ শুরু করুন।',
  },
  'settings.manageDemoBtn': { en: 'Open Demo Data Manager', bn: 'ডেমো ডেটা ম্যানেজার খুলুন' },

  // Demo Data Manager
  'demoData.title': { en: 'Demo & Test Data', bn: 'ডেমো ও টেস্ট ডেটা' },
  'demoData.subtitle': {
    en: 'Turn storefront demo data ON or OFF with one click, view demo vs. real counts, or permanently delete all demo data safely.',
    bn: 'এক ক্লিকে স্টোরফ্রন্টে ডেমো ডাটা চালু বা বন্ধ করুন, ডেমো বনাম আসল ডেটার হিসাব দেখুন, অথবা নিরাপদে সব ডেমো ডাটা স্থায়ীভাবে মুছে ফেলুন।',
  },
  'demoData.toggleTitle': { en: 'Show Demo Data on Storefront', bn: 'স্টোরফ্রন্টে ডেমো ডাটা দেখান' },
  'demoData.statusOn': { en: 'ON', bn: 'চালু (ON)' },
  'demoData.statusOff': { en: 'OFF', bn: 'বন্ধ (OFF)' },
  'demoData.toggleOnDesc': {
    en: 'Demo products, categories, banners, and campaign sections are currently visible on the storefront alongside your real store data.',
    bn: 'স্টোরফ্রন্টে বর্তমানে আপনার আসল ডেটার পাশাপাশি ডেমো পণ্য, ক্যাটাগরি, ব্যানার ও ক্যাম্পেইন সেকশন দেখাচ্ছে।',
  },
  'demoData.toggleOffDesc': {
    en: 'Demo content is hidden from visitors. Only your real products and clean layout placeholders are shown.',
    bn: 'ভিজিটরদের কাছে ডেমো কন্টেন্ট লুকানো আছে। শুধুমাত্র আপনার আসল ডেটা ও নির্ধারিত ফাঁকা প্লেসহোল্ডার দেখাচ্ছে।',
  },
  'demoData.toggleSuccessOn': { en: 'Demo data is now ON on the storefront.', bn: 'স্টোরফ্রন্টে ডেমো ডাটা চালু করা হয়েছে।' },
  'demoData.toggleSuccessOff': { en: 'Demo data is now OFF on the storefront.', bn: 'স্টোরফ্রন্টে ডেমো ডাটা বন্ধ করা হয়েছে।' },
  'demoData.toggleError': {
    en: 'Failed to update demo visibility setting. Reverted to previous state.',
    bn: 'ডেমো ডাটা স্ট্যাটাস পরিবর্তন করা যায়নি। আগের অবস্থায় ফিরিয়ে আনা হয়েছে।',
  },
  'demoData.adminOnlyToggle': {
    en: 'Only the primary Admin account can change demo data visibility or purge demo records.',
    bn: 'শুধুমাত্র মূল অ্যাডমিন অ্যাকাউন্ট থেকে ডেমো ডাটা চালু/বন্ধ বা স্থায়ীভাবে মুছে ফেলা যাবে।',
  },
  'demoData.schemaSetupNotice': {
    en: 'Database setup is pending — demo data isolation columns are not active in the database yet.',
    bn: 'ডেটাবেস সেটআপ অসম্পূর্ণ — ডেমো ডাটা আলাদা রাখার কলামগুলো এখনো ডেটাবেসে যুক্ত হয়নি।',
  },
  'demoData.purgedBannerTitle': {
    en: 'Demo data has been deleted',
    bn: 'ডেমো ডাটা মুছে ফেলা হয়েছে',
  },
  'demoData.purgedBannerDesc': {
    en: 'All demo catalog items have been permanently removed from your database. Demo data is turned OFF and cannot be re-enabled. Your real data remains intact.',
    bn: 'ডেটাবেস থেকে সব ডেমো ডাটা স্থায়ীভাবে মুছে ফেলা হয়েছে এবং ডেমো প্রদর্শন বন্ধ আছে। আপনার আসল ডেটা সম্পূর্ণ নিরাপদ ও অক্ষত রয়েছে।',
  },
  'demoData.dangerZoneTitle': { en: 'Danger Zone', bn: 'বিপজ্জনক এলাকা' },
  'demoData.dangerZoneDesc': {
    en: 'Permanently removes only demo-flagged (is_demo = true) records including demo categories, brands, suppliers, products, gallery images, coupons, reviews, and banners. Real store data and any demo records referenced by real orders or products will never be deleted. Once deleted, demo data cannot be restored.',
    bn: 'এই বাটনে ক্লিক করলে ডেটাবেস থেকে শুধুমাত্র ডেমো চিহ্নিত (is_demo = true) ক্যাটাগরি, ব্র্যান্ড, সাপ্লায়ার, পণ্য, গ্যালারি ছবি, কুপন, রিভিউ ও ব্যানার স্থায়ীভাবে মুছে যাবে। আপনার আসল কোনো ডেটা বা আসল অর্ডার/পণ্যের সাথে যুক্ত কোনো রেকর্ড মুছবে না। একবার মুছলে আর ফিরিয়ে আনা যাবে না।',
  },
  'demoData.deletePermanentBtn': {
    en: 'Permanently Delete All Demo Data',
    bn: 'সব ডেমো ডাটা স্থায়ীভাবে মুছুন',
  },
  'demoData.removing': { en: 'Deleting Demo Data...', bn: 'ডেমো ডাটা মুছে ফেলা হচ্ছে...' },
  'demoData.removeConfirmTitle': {
    en: 'Permanently Delete All Demo Data?',
    bn: 'সব ডেমো ডাটা স্থায়ীভাবে মুছে ফেলবেন?',
  },
  'demoData.removeConfirmDesc': {
    en: 'This action is permanent and cannot be undone. Only records marked with is_demo = true shown below will be deleted. Your real data will NOT be deleted.',
    bn: 'এই কাজটি স্থায়ী এবং আর ফিরিয়ে আনা যাবে না। নিচে দেখানো শুধুমাত্র ডেমো (is_demo = true) রেকর্ডগুলো মুছে যাবে — আপনার আসল কোনো ডেটা মুছবে না।',
  },
  'demoData.removeConfirmBtn': { en: 'Delete', bn: 'মুছুন' },
  'demoData.removeSuccess': { en: 'Demo data has been deleted', bn: 'ডেমো ডাটা মুছে ফেলা হয়েছে' },
  'demoData.noDemoRecordsLeft': {
    en: 'No demo-flagged records left in the database.',
    bn: 'ডেটাবেসে আর কোনো ডেমো ডাটা অবশিষ্ট নেই।',
  },
  'demoData.addRealProductBtn': { en: 'Add Real Product', bn: 'আসল পণ্য যোগ করুন' },
  'demoData.demoItemsBadge': { en: '{{count}} demo', bn: '{{count}} টি ডেমো' },
  'demoData.realItemsBadge': { en: '{{count}} real', bn: '{{count}} টি আসল' },
  'demoData.galleryImagesLabel': { en: 'Gallery Images', bn: 'গ্যালারি ছবি' },
  'demoData.suppliersLabel': { en: 'Suppliers', bn: 'সাপ্লায়ার' },
  'demoData.couponsLabel': { en: 'Coupons', bn: 'কুপন' },
  'demoData.reviewsLabel': { en: 'Reviews', bn: 'রিভিউ' },
  'demoData.successTitle': { en: 'Updated Successfully', bn: 'সফলভাবে আপডেট হয়েছে' },

  // User-Friendly Admin UX Enhancements
  'header.searchShortcut': { en: 'Press / to search', bn: '/ চাপুন খুঁজতে' },
  'header.noAlerts': { en: 'Everything looks good! No pending alerts.', bn: 'সব কিছু ঠিক আছে! কোনো সতর্কতা নেই।' },
  'dashboard.quickActions': { en: 'Quick Actions', bn: 'দ্রুত শর্টকাট' },
  'dashboard.quickAddProduct': { en: '+ Add Product', bn: '+ নতুন পণ্য যোগ' },
  'dashboard.quickPendingOrders': { en: 'Pending Orders', bn: 'অপেক্ষমাণ অর্ডার' },
  'dashboard.quickBanners': { en: 'Hero Banners', bn: 'হিরো ব্যানার' },
  'dashboard.quickCoupons': { en: 'Coupons', bn: 'কুপন কোড' },
  'dashboard.quickDemoControl': { en: 'Demo Data ON/OFF', bn: 'ডেমো ডেটা নিয়ন্ত্রণ' },
  'dashboard.chart.salesUnit': { en: 'Revenue', bn: 'বিক্রয়' },
  'products.clearFilters': { en: 'Reset Filters', bn: 'ফিল্টার রিসেট' },
  'banners.recommendedSize': {
    en: 'Recommended: 1600×500px or 1920×600px (16:5 Slim Cover)',
    bn: 'প্রস্তাবিত সাইজ: ১৬০০×৫০০px বা ১৯২০×৬০০px (১৬:৫ স্লিম কভার ব্যানার)',
  },
  'banners.toggleSuccess': { en: 'Banner visibility updated', bn: 'ব্যানার প্রদর্শন আপডেট হয়েছে' },
  'banners.customBadge': { en: 'Custom', bn: 'নিজস্ব' },
  'banners.demoBadge': { en: 'Demo', bn: 'ডেমো' },
  'banners.livePreview': { en: 'Slim Slideshow Live Preview', bn: 'স্লিম স্লাইডশো লাইভ প্রিভিউ' },
  'banners.orPasteUrl': { en: 'Or paste banner image URL directly', bn: 'অথবা সরাসরি ছবির URL পেস্ট করুন' },
  'banners.modeLabel': { en: 'Display Style', bn: 'ব্যানার প্রদর্শনের ধরন' },
  'banners.modeImageOnly': {
    en: 'Clean Cover Image Only (Recommended when text is in image)',
    bn: 'শুধু কভার ছবি (ছবিতে টেক্সট/ডিজাইন থাকলে সেরা)',
  },
  'banners.modeCompact': {
    en: 'Compact (Price & Button Only)',
    bn: 'কম্প্যাক্ট (শুধু দাম ও বাটন)',
  },
  'banners.modeWithOverlay': {
    en: 'Cover Image + Text & Button Overlay',
    bn: 'কভার ছবি + টেক্সট ও বাটন ওভারলে',
  },
  'banners.linkProduct': { en: 'Link Product (Optional)', bn: 'পণ্য লিংক করুন (ঐচ্ছিক)' },
  'banners.noProductLinked': { en: 'No specific product linked', bn: 'কোনো নির্দিষ্ট পণ্য লিংক নেই' },
  'banners.coverOnlyLabel': { en: 'Clean Cover Slide', bn: 'ক্লিন কভার স্লাইড' },
  'banners.orderUpdated': { en: 'Slide order updated', bn: 'স্লাইডের ক্রম আপডেট হয়েছে' },
  'banners.customPriorityHint': {
    en: 'Your uploaded custom banners are displayed cleanly in the slim homepage slideshow.',
    bn: 'আপনার আপলোড করা কাস্টম ব্যানারগুলো হোমপেজের স্লিম স্লাইডশোতে প্রদর্শিত হবে।',
  },

  // Dropshipping Orders Workflow, Couriers, Settlements, Supplier Payments & Expenses
  'orders.dateFrom': { en: 'From Date', bn: 'শুরু তারিখ' },
  'orders.dateTo': { en: 'To Date', bn: 'শেষ তারিখ' },
  'orders.allSuppliers': { en: 'All Suppliers', bn: 'সকল সাপ্লায়ার' },
  'orders.allSources': { en: 'All Sources', bn: 'সকল মাধ্যম' },
  'orders.nextStep': { en: 'Next Step', bn: 'পরবর্তী ধাপ' },
  'orders.testOnly': { en: 'Hide Test Orders', bn: 'টেস্ট অর্ডার লুকান' },
  'orders.testBadge': { en: 'TEST', bn: 'টেস্ট' },
  'orders.advancePayment': { en: 'Advance Paid', bn: 'অগ্রিম পেমেন্ট' },
  'orders.source.manual': { en: 'Manual Entry', bn: 'ম্যানুয়াল এন্ট্রি' },
  'orders.source.messenger': { en: 'Messenger', bn: 'মেসেঞ্জার' },

  'orderDetail.step2New': { en: '2. Place with Supplier', bn: '২. সাপ্লায়ারে দিন' },
  'orderDetail.step5': { en: '5. Courier Settled', bn: '৫. কুরিয়ার পেইড' },
  'orderDetail.step6': { en: '6. Supplier Paid', bn: '৬. সাপ্লায়ার পেইড' },
  'orderDetail.profitCardTitle': { en: 'Order Accounting & Net Profit', bn: 'অর্ডার হিসাব ও নিট লাভ' },
  'orderDetail.courierChargeCost': { en: 'Actual Courier Charge (৳)', bn: 'আসল কুরিয়ার চার্জ (৳)' },
  'orderDetail.codFeeCost': { en: 'COD Fee (৳)', bn: 'COD ফি (৳)' },
  'orderDetail.returnAdj': { en: 'Return Loss / Adjustment (৳)', bn: 'রিটার্ন ক্ষতি / সমন্বয় (৳)' },
  'orderDetail.codToCollect': { en: 'COD Amount (৳)', bn: 'COD সংগ্রহযোগ্য (৳)' },
  'orderDetail.supplierPurchaseCost': { en: 'Supplier Cost (৳)', bn: 'সাপ্লায়ার ক্রয়মূল্য (৳)' },
  'orderDetail.changedBy': { en: 'By', bn: 'পরিবর্তনকারী' },

  'couriers.title': { en: 'Courier Services', bn: 'কুরিয়ার সার্ভিসসমূহ' },
  'couriers.subtitle': {
    en: 'Configure courier partners, default Dhaka/Outside charges, COD fee %, and tracking URL templates.',
    bn: 'কুরিয়ার পার্টনার, ঢাকা/বাইরের ডিফল্ট চার্জ, COD ফি % এবং ট্র্যাকিং লিংক টেমপ্লেট পরিচালনা করুন।',
  },
  'couriers.add': { en: 'Add Courier', bn: 'নতুন কুরিয়ার' },
  'couriers.edit': { en: 'Edit Courier', bn: 'কুরিয়ার সম্পাদনা' },
  'couriers.save': { en: 'Save Courier', bn: 'কুরিয়ার সংরক্ষণ' },
  'couriers.nameLabel': { en: 'Courier Name *', bn: 'কুরিয়ারের নাম *' },
  'couriers.dhakaCharge': { en: 'Dhaka Charge (৳)', bn: 'ঢাকা চার্জ (৳)' },
  'couriers.outsideCharge': { en: 'Outside Dhaka (৳)', bn: 'ঢাকার বাইরে (৳)' },
  'couriers.codPercent': { en: 'COD Fee (%)', bn: 'COD ফি (%)' },
  'couriers.trackingTemplate': { en: 'Tracking URL Template', bn: 'ট্র্যাকিং URL টেমপ্লেট' },
  'couriers.noneFound': { en: 'No couriers configured yet.', bn: 'এখনো কোনো কুরিয়ার যোগ করা হয়নি।' },

  'supplierOrders.title': { en: 'Supplier Order Placement', bn: 'সাপ্লায়ার অর্ডার ব্যবস্থাপনা' },
  'supplierOrders.subtitle': {
    en: 'Select confirmed orders, group by supplier, copy wholesale order lists, and mark as placed with supplier.',
    bn: 'কনফার্ম হওয়া অর্ডারগুলো সাপ্লায়ার অনুযায়ী গ্রুপ করে ক্রয়মূল্য যাচাই করুন এবং একসাথে সাপ্লায়ারে অর্ডার প্লেস করুন।',
  },
  'supplierOrders.tabPending': { en: 'Confirmed (Ready to Place)', bn: 'সাপ্লায়ারে পাঠানো বাকি' },
  'supplierOrders.tabPlaced': { en: 'Placed Ledger', bn: 'সাপ্লায়ারে দেওয়া তালিকা' },
  'supplierOrders.placeBatch': { en: 'Place Order with Supplier', bn: 'সাপ্লায়ারে অর্ডার প্লেস করুন' },
  'supplierOrders.copyBatch': { en: 'Copy Order List', bn: 'তালিকা কপি করুন' },
  'supplierOrders.voidBtn': { en: 'Void Entry', bn: 'বাতিল (Void)' },

  'payments.title': { en: 'Courier Settlements & Supplier Payments', bn: 'কুরিয়ার সেটেলমেন্ট ও সাপ্লায়ার পেমেন্ট' },
  'payments.subtitle': {
    en: 'Create courier COD payout vouchers and record full or partial payments to suppliers.',
    bn: 'কুরিয়ার থেকে প্রাপ্ত COD টাকার ভাউচার তৈরি করুন এবং সাপ্লায়ারের বকেয়া (আংশিক বা সম্পূর্ণ) পরিশোধ করুন।',
  },
  'payments.tabCourier': { en: 'Courier Settlement', bn: 'কুরিয়ার সেটেলমেন্ট' },
  'payments.tabSupplier': { en: 'Supplier Payment', bn: 'সাপ্লায়ার পেমেন্ট' },
  'payments.tabLedger': { en: 'Order Payment Overview', bn: 'অর্ডার পেমেন্ট তালিকা' },
  'payments.courierReceivable': { en: 'Receivable from Couriers', bn: 'কুরিয়ারের কাছে পাওনা' },
  'payments.supplierPayable': { en: 'Payable to Suppliers', bn: 'সাপ্লায়ারের কাছে দেনা' },
  'payments.netCashBalance': { en: 'Net Cash Position', bn: 'হাতে থাকা নিট ক্যাশ' },

  'expenses.title': { en: 'Business Expenses', bn: 'খরচ ব্যবস্থাপনা (Expenses)' },
  'expenses.subtitle': {
    en: 'Track ad spend, packaging, courier adjustments, and office bills for accurate P&L.',
    bn: 'সঠিক লাভ-ক্ষতির হিসাবের জন্য বিজ্ঞাপন, প্যাকেজিং, কুরিয়ার সমন্বয় ও অফিস খরচ লিখুন।',
  },
  'expenses.add': { en: 'Add Expense', bn: 'নতুন খরচ যোগ করুন' },
  'expenses.cat.ads': { en: 'Advertising / Boost', bn: 'বিজ্ঞাপন (Ads)' },
  'expenses.cat.packaging': { en: 'Packaging & Poly', bn: 'প্যাকেজিং' },
  'expenses.cat.courier_adjustment': { en: 'Courier Adjustment', bn: 'কুরিয়ার সমন্বয়' },
  'expenses.cat.office_internet': { en: 'Office & Internet', bn: 'অফিস ও ইন্টারনেট' },
  'expenses.cat.other': { en: 'Other Expense', bn: 'অন্যান্য' },

  'demoData.testPurgeTitle': { en: 'Remove Test / Dummy Entries (is_test)', bn: 'টেস্ট ডেটা (is_test) পরিষ্কার করুন' },
  'demoData.testPurgeDesc': {
    en: 'Safely delete all orders, settlements, supplier payments, expenses, and records marked as is_test = true without touching real accounting data.',
    bn: 'আসল ব্যবসার কোনো হিসাব নষ্ট না করে শুধুমাত্র টেস্ট/ডামি (is_test = true) হিসেবে তৈরি অর্ডার, পেমেন্ট ও খরচ এক ক্লিকে মুছে ফেলুন।',
  },
  'demoData.testPurgeBtn': { en: 'Delete All Test Records', bn: 'সব টেস্ট ডেটা মুছুন' },

  // Theme & Layout Controls
  'theme.darkMode': { en: 'Dark Mode', bn: 'ডার্ক মোড' },
  'theme.lightMode': { en: 'Light Mode', bn: 'লাইট মোড' },
  'theme.switchToDark': { en: 'Switch to Dark Mode', bn: 'ডার্ক মোড চালু করুন' },
  'theme.switchToLight': { en: 'Switch to Light Mode', bn: 'লাইট মোড চালু করুন' },
  'sidebar.collapse': { en: 'Collapse Sidebar', bn: 'মেনু সংকুচিত করুন' },
  'sidebar.expand': { en: 'Expand Sidebar', bn: 'মেনু প্রসারিত করুন' },
  'sidebar.openMenu': { en: 'Open Navigation Menu', bn: 'নেভিগেশন মেনু খুলুন' },
  'sidebar.closeMenu': { en: 'Close Navigation Menu', bn: 'নেভিগেশন মেনু বন্ধ করুন' },
  'common.viewMore': { en: 'View more', bn: 'আরও দেখুন' },
  'header.openSearch': { en: 'Search', bn: 'খুঁজুন' },
  'header.closeSearch': { en: 'Close search', bn: 'সার্চ বন্ধ করুন' },
  'header.account': { en: 'Account', bn: 'অ্যাকাউন্ট' },

  // Multi-Image Drag & Drop Uploader
  'uploader.dropHere': { en: 'Drop images here to upload', bn: 'আপলোড করতে ছবিগুলো এখানে ছাড়ুন' },
  'uploader.uploadingCount': {
    en: 'Uploading {{done}}/{{total}} images...',
    bn: '{{total}}টির মধ্যে {{done}}টি ছবি আপলোড হচ্ছে...',
  },
  'uploader.stageCompressing': { en: 'Compressing WebP', bn: 'WebP কম্প্রেস হচ্ছে' },
  'uploader.stageUploading': { en: 'Uploading', bn: 'আপলোড হচ্ছে' },
  'uploader.failedLabel': { en: 'Upload failed', bn: 'আপলোড ব্যর্থ' },
  'uploader.retry': { en: 'Retry', bn: 'আবার চেষ্টা' },
  'uploader.dismiss': { en: 'Dismiss', bn: 'বাদ দিন' },
  'uploader.makeMain': { en: 'Set as Main', bn: 'প্রধান ছবি করুন' },
  'uploader.moveEarlier': { en: 'Move up / left', bn: 'আগে নিন' },
  'uploader.moveLater': { en: 'Move down / right', bn: 'পরে নিন' },
  'uploader.removeImage': { en: 'Remove image', bn: 'ছবি মুছুন' },
  'uploader.countLabel': { en: '{{count}} image(s)', bn: '{{count}}টি ছবি' },
  'uploader.maxLimitReached': {
    en: 'Maximum {{max}} images allowed.',
    bn: 'সর্বোচ্চ {{max}}টি ছবি আপলোড করা যাবে।',
  },
  'uploader.dragReorderHint': {
    en: 'Drag thumbnails or use arrows to reorder. First image is the main display photo.',
    bn: 'ক্রম বদলাতে ছবি টেনে আনুন বা তীর বাটন ব্যবহার করুন। প্রথম ছবিটি প্রধান ছবি হিসেবে দেখাবে।',
  },

  // Factory Reset (Delete All Demo & Test Data)
  'demoData.factoryResetTitle': {
    en: 'Delete All Test & Demo Data (Factory Reset)',
    bn: 'সব টেস্ট ও ডেমো ডেটা মুছুন (ফ্যাক্টরি রিসেট)',
  },
  'demoData.factoryResetDesc': {
    en: 'Clean slate for real business launch. Select which store tables to clear (products, categories, brands, suppliers, coupons, reviews, banners, orders, customers, and accounting entries). Admin accounts, store settings, and policy pages are strictly protected and never deleted.',
    bn: 'আসল তথ্য ইনপুট দেওয়ার জন্য ওয়েবসাইট সম্পূর্ণ পরিষ্কার করুন। কোন কোন টেবিলের ডেটা মুছবেন তা চেকবক্স দিয়ে বেছে নিন। অ্যাডমিন অ্যাকাউন্ট, স্টোর সেটিংস (লোগো, ফোন, ডেলিভারি চার্জ, পেমেন্ট নম্বর) ও তথ্য পেজগুলো কখনোই মুছবে না।',
  },
  'demoData.factoryResetBtn': {
    en: 'Delete All Test & Demo Data (Factory Reset)',
    bn: 'সব টেস্ট ও ডেমো ডেটা মুছুন (ফ্যাক্টরি রিসেট)',
  },
  'demoData.factoryResetModalTitle': {
    en: 'Factory Reset — Confirm Data Deletion',
    bn: 'ফ্যাক্টরি রিসেট — ডেটা মুছে ফেলা নিশ্চিত করুন',
  },
  'demoData.factoryResetWarning': {
    en: 'Warning: Deleted records are permanently removed and cannot be recovered. We strongly recommend downloading a JSON or CSV backup before proceeding.',
    bn: 'সতর্কতা: মুছে ফেলা ডেটা স্থায়ীভাবে হারিয়ে যাবে এবং আর ফিরিয়ে আনা যাবে না। ডিলিট করার আগে নিচ থেকে JSON বা CSV ব্যাকআপ ডাউনলোড করে নিন।',
  },
  'demoData.protectedNotice': {
    en: 'Always Protected (Never Deleted): Admin & Staff Accounts, Store Settings (Logo, Phone, Delivery Charges, bKash/Nagad, Pixels), Policy Pages & Database Schema.',
    bn: 'সর্বদা সুরক্ষিত (কখনোই মুছবে না): অ্যাডমিন ও স্টাফ অ্যাকাউন্ট, স্টোর সেটিংস (লোগো, ফোন, ডেলিভারি চার্জ, বিকাশ/নগদ, পিক্সেল), নীতিমালা পেজ এবং ডেটাবেস কাঠামো।',
  },
  'demoData.selectTablesTitle': {
    en: 'Select Data to Delete (Uncheck anything you want to keep)',
    bn: 'যেসব ডেটা মুছবেন তা নির্বাচন করুন (যেটি রাখতে চান সেটি আনচেক করুন)',
  },
  'demoData.selectAll': { en: 'Select All', bn: 'সব নির্বাচন' },
  'demoData.deselectAll': { en: 'Deselect All', bn: 'সব বাদ দিন' },
  'demoData.backupBeforeDelete': {
    en: 'Download Backup Before Deleting',
    bn: 'ডিলিটের আগে ব্যাকআপ ডাউনলোড করুন',
  },
  'demoData.downloadBackupJson': { en: 'Download Backup (JSON)', bn: 'ব্যাকআপ ডাউনলোড (JSON)' },
  'demoData.downloadBackupCsv': { en: 'Download Backup (CSV)', bn: 'ব্যাকআপ ডাউনলোড (CSV)' },
  'demoData.downloadingBackup': { en: 'Preparing backup...', bn: 'ব্যাকআপ তৈরি হচ্ছে...' },
  'demoData.backupSuccess': { en: 'Backup downloaded successfully.', bn: 'ব্যাকআপ সফলভাবে ডাউনলোড হয়েছে।' },
  'demoData.typeDeleteLabel': {
    en: 'Type DELETE below to unlock permanent deletion:',
    bn: 'স্থায়ীভাবে মুছে ফেলা নিশ্চিত করতে নিচে DELETE লিখুন:',
  },
  'demoData.typeDeletePlaceholder': { en: 'Type DELETE', bn: 'এখানে DELETE লিখুন' },
  'demoData.confirmFactoryResetBtn': {
    en: 'Confirm Permanent Factory Reset',
    bn: 'স্থায়ীভাবে সব নির্বাচিত ডেটা মুছুন',
  },
  'demoData.resetting': { en: 'Resetting store data...', bn: 'ডেটা পরিষ্কার করা হচ্ছে...' },
  'demoData.factoryResetSuccessTitle': {
    en: 'Factory Reset Completed',
    bn: 'ফ্যাক্টরি রিসেট সম্পন্ন হয়েছে',
  },
  'demoData.factoryResetOrdersLabel': { en: 'Orders & Order Items', bn: 'অর্ডার ও অর্ডার আইটেম' },
  'demoData.factoryResetCustomersLabel': { en: 'Customers', bn: 'কাস্টমার' },
  'demoData.factoryResetSupOrdersLabel': { en: 'Supplier Orders', bn: 'সাপ্লায়ার অর্ডার' },
  'demoData.factoryResetSettlementsLabel': { en: 'Courier Settlements', bn: 'কুরিয়ার সেটেলমেন্ট' },
  'demoData.factoryResetSupPayLabel': { en: 'Supplier Payments', bn: 'সাপ্লায়ার পেমেন্ট' },
  'demoData.factoryResetExpensesLabel': { en: 'Business Expenses', bn: 'ব্যবসায়িক খরচ' },
  'demoData.factoryResetProductsLabel': {
    en: 'Products, Variants & Gallery Images',
    bn: 'পণ্য, ভ্যারিয়েন্ট ও গ্যালারি ছবি',
  },
  'demoData.noTargetSelected': {
    en: 'Please select at least one table to delete.',
    bn: 'মুছে ফেলার জন্য অন্তত একটি ডেটা টেবিল নির্বাচন করুন।',
  },

  // Product SKU Auto/Manual & Variant Multi-Images
  'productForm.skuModeAuto': { en: 'Auto', bn: 'অটো (Auto)' },
  'productForm.skuModeManual': { en: 'Manual', bn: 'ম্যানুয়াল' },
  'productForm.generateNewSku': { en: 'Generate New Code', bn: 'নতুন কোড তৈরি করুন' },
  'productForm.skuAutoHint': {
    en: 'Auto-generates unique SKU from Category/Brand prefix + sequential number (editable).',
    bn: 'ক্যাটাগরি ও ব্র্যান্ড অনুযায়ী অটো ইউনিক SKU তৈরি হয় (প্রয়োজনে এডিট করতে পারবেন)।',
  },
  'productForm.skuManualHint': {
    en: 'Manual mode: enter any custom unique SKU code.',
    bn: 'ম্যানুয়াল মোড: আপনার পছন্দমতো ইউনিক SKU কোড লিখুন।',
  },
  'productForm.skuDuplicateTitle': { en: 'Duplicate SKU Detected', bn: 'ডুপ্লিকেট SKU পাওয়া গেছে' },
  'productForm.skuDuplicateDesc': {
    en: 'The SKU "{{sku}}" is already in use by another product or variant. Please choose a unique SKU.',
    bn: '"{{sku}}" কোডটি ইতোমধ্যেই অন্য পণ্য বা ভ্যারিয়েন্টে ব্যবহৃত হয়েছে। অনুগ্রহ করে ভিন্ন SKU দিন।',
  },
  'productForm.variantSkuDuplicateDesc': {
    en: 'Variant SKU "{{sku}}" is duplicated in this form or already exists in the database.',
    bn: 'ভ্যারিয়েন্ট SKU "{{sku}}" ফর্মে ডুপ্লিকেট হয়েছে অথবা ডেটাবেসে আগে থেকেই রয়েছে।',
  },
  'productForm.variantImagesLabel': {
    en: 'Variant Gallery Images (up to 15)',
    bn: 'ভ্যারিয়েন্টের ছবিসমূহ (সর্বোচ্চ ১৫টি)',
  },
  'productForm.productImagesHint': {
    en: 'Upload 10-12+ product photos via drag & drop or file picker. Reorder or set main image anytime.',
    bn: 'ড্র্যাগ-অ্যান্ড-ড্রপ বা ক্লিক করে ১০-১২টির বেশি ছবি আপলোড করুন। প্রধান ছবি পরিবর্তন বা ক্রম সাজান।',
  },

  // Void-Aware Factory Reset, Show Voided / Archived & Read-Only Badges
  'demoData.actionBadgeDelete': { en: 'Delete', bn: 'ডিলিট হবে' },
  'demoData.actionBadgeVoid': {
    en: 'Voided, not deleted (excluded from totals)',
    bn: 'ডিলিট নয়, ভয়েড করা হবে (হিসাবে ধরা হবে না)',
  },
  'demoData.actionBadgeArchive': {
    en: 'Delete unused / Archive linked',
    bn: 'অব্যবহৃত ডিলিট / যুক্ত থাকলে আর্কাইভ',
  },
  'demoData.voidNoticeBanner': {
    en: 'Financial ledger records (Supplier Orders, Courier Settlements, Supplier Payments, Expenses & Financial Orders) are protected by audit immutability. Factory Reset marks them Void (excluded from all totals, reports & default lists) instead of deleting.',
    bn: 'আর্থিক লেজার রেকর্ডগুলো (সাপ্লায়ার অর্ডার, কুরিয়ার সেটেলমেন্ট, সাপ্লায়ার পেমেন্ট, খরচ ও আর্থিক অর্ডার) ডেটাবেসের অডিট সুরক্ষা দ্বারা সুরক্ষিত। ফ্যাক্টরি রিসেট এগুলো ডিলিট না করে ভয়েড (is_void = true) করবে — ফলে কোনো হিসাব, রিপোর্ট বা ডিফল্ট তালিকায় ধরা হবে না।',
  },
  'demoData.previewDeleteCount': { en: 'Delete: {{count}}', bn: 'ডিলিট: {{count}}' },
  'demoData.previewVoidCount': { en: 'Void: {{count}}', bn: 'ভয়েড: {{count}}' },
  'demoData.previewArchiveCount': { en: 'Archive: {{count}}', bn: 'আর্কাইভ: {{count}}' },
  'demoData.factoryResetErrorTitle': { en: 'Factory Reset Failed', bn: 'ফ্যাক্টরি রিসেট ব্যর্থ হয়েছে' },
  'demoData.factoryResetSqlUpdateRequired': {
    en: 'Database update required: please run the latest Factory Reset migration script in Supabase SQL Editor first so financial records can be voided and linked items archived safely.',
    bn: 'ডেটাবেস আপডেট প্রয়োজন: আর্থিক রেকর্ড ভয়েড এবং যুক্ত পণ্য/সাপ্লায়ার আর্কাইভ করতে অনুগ্রহ করে আগে Supabase SQL Editor-এ নতুন ফ্যাক্টরি রিসেট মাইগ্রেশন স্ক্রিপ্টটি রান করুন।',
  },
  'demoData.factoryResetPermissionError': {
    en: 'Only the primary Super Admin account is permitted to run a Factory Reset.',
    bn: 'শুধুমাত্র মূল সুপার অ্যাডমিন অ্যাকাউন্ট থেকে ফ্যাক্টরি রিসেট করা যাবে।',
  },
  'demoData.factoryResetGenericError': {
    en: 'Unable to complete Factory Reset right now. Please try again after verifying your database setup.',
    bn: 'এই মুহূর্তে ফ্যাক্টরি রিসেট সম্পন্ন করা যায়নি। ডেটাবেস সেটআপ যাচাই করে আবার চেষ্টা করুন।',
  },
  'common.showVoided': { en: 'Show Voided', bn: 'ভয়েড দেখান' },
  'common.showArchived': { en: 'Show Archived', bn: 'আর্কাইভ দেখান' },
  'common.voidedBadge': { en: 'VOIDED', bn: 'ভয়েডকৃত' },
  'common.archivedBadge': { en: 'ARCHIVED', bn: 'আর্কাইভ' },
  'common.readOnly': { en: 'Read-only', bn: 'শুধুমাত্র দেখার জন্য' },
  'orderDetail.voidedBannerTitle': {
    en: 'Voided Order — Read-Only Record',
    bn: 'ভয়েডকৃত অর্ডার — শুধুমাত্র দেখার জন্য',
  },
  'orderDetail.voidedBannerDesc': {
    en: 'This order was voided to preserve accounting audit history and is excluded from all totals, receivables, and reports. Edits are disabled.',
    bn: 'হিসাবের অডিট সুরক্ষার জন্য এই অর্ডারটি ভয়েড করা হয়েছে এবং সব হিসাব, বকেয়া ও রিপোর্ট থেকে বাদ দেওয়া হয়েছে। এখানে কোনো পরিবর্তন করা যাবে না।',
  },
  'demoData.migrationMissingTitle': {
    en: 'Database Update Required Before Running Factory Reset',
    bn: 'ফ্যাক্টরি রিসেট চালানোর আগে ডেটাবেস আপডেট প্রয়োজন',
  },
  'demoData.migrationMissingDesc': {
    en: 'The void-safe Factory Reset system is not installed in your Supabase database yet. Financial ledger records are protected from deletion, so please run the Factory Reset SQL migration script once in your database first.',
    bn: 'আপনার Supabase ডেটাবেসে এখনো ফ্যাক্টরি রিসেট সিস্টেমটি যুক্ত হয়নি। আর্থিক হিসাবের সুরক্ষার জন্য সরাসরি ডিলিট বন্ধ আছে — তাই আগে Supabase SQL Editor-এ একবার ফ্যাক্টরি রিসেট মাইগ্রেশন স্ক্রিপ্টটি রান করতে হবে।',
  },
  'demoData.howToFixBtn': {
    en: 'How to Fix This',
    bn: 'কীভাবে ঠিক করব',
  },
  'demoData.hideFixBtn': {
    en: 'Hide Instructions',
    bn: 'নির্দেশনা লুকান',
  },
  'demoData.howToFixStep1': {
    en: '1. First download a safety backup from the Backup & Export page (or Supabase Dashboard → Database → Backups).',
    bn: '১. নিরাপত্তার জন্য আগে অ্যাডমিন প্যানেলের "ব্যাকআপ ও এক্সপোর্ট" পেজ (অথবা Supabase Dashboard → Database → Backups) থেকে একটি ব্যাকআপ নিয়ে নিন।',
  },
  'demoData.howToFixStep2': {
    en: '2. Open your Supabase project dashboard and go to SQL Editor → New query.',
    bn: '২. আপনার Supabase প্রজেক্ট ড্যাশবোর্ডে গিয়ে বাম পাশের মেনু থেকে SQL Editor → New query খুলুন।',
  },
  'demoData.howToFixStep3': {
    en: '3. Paste the complete Factory Reset Migration SQL script provided for your project and click Run (Ctrl + Enter).',
    bn: '৩. প্রজেক্টের জন্য দেওয়া সম্পূর্ণ ফ্যাক্টরি রিসেট মাইগ্রেশন SQL স্ক্রিপ্টটি পেস্ট করে Run বাটনে চাপুন।',
  },
  'demoData.howToFixStep4': {
    en: '4. Once it completes successfully, refresh this page — this notice will disappear and Factory Reset will run smoothly.',
    bn: '৪. সফলভাবে রান হওয়ার পর এই পেজটি রিলোড দিন — তখন এই বার্তাটি আর দেখাবে না এবং ফ্যাক্টরি রিসেট কোনো এরর ছাড়াই কাজ করবে।',
  },

  // Common Form Guidance & Helpers
  'guide.requiredTag': { en: 'Required', bn: 'আবশ্যক' },
  'guide.optionalTag': { en: 'Optional', bn: 'ঐচ্ছিক' },
  'guide.infoPrefix': { en: 'Field Help', bn: 'বিস্তারিত সহায়তা' },
  'guide.showGuide': { en: 'Show Quick Guide', bn: 'দ্রুত গাইড দেখুন' },
  'guide.hideGuide': { en: 'Got it, Hide', bn: 'বুঝেছি / লুকান' },
  'guide.selectedDateLabel': { en: 'Formatted (DD/MM/YYYY)', bn: 'নির্বাচিত তারিখ (দিন/মাস/সাল)' },
  'guide.bilingualWriteBn': {
    en: 'Enter Bangla text here — shown to visitors browsing in Bangla.',
    bn: 'এখানে বাংলায় লিখুন — বাংলা ভাষায় স্টোর দেখা কাস্টমাররা এটি দেখবেন।',
  },
  'guide.bilingualWriteEn': {
    en: 'Enter English text here — shown to visitors browsing in English.',
    bn: 'এখানে ইংরেজিতে লিখুন — ইংরেজি ভাষায় স্টোর দেখা কাস্টমাররা এটি দেখবেন।',
  },
  'guide.tabCueBn': { en: 'Active Tab: বাংলা', bn: 'সক্রিয় ট্যাব: বাংলা লিখুন' },
  'guide.tabCueEn': { en: 'Active Tab: English', bn: 'সক্রিয় ট্যাব: English লিখুন' },
  'guide.bilingualPlaceholderBn': { en: 'Write in Bangla...', bn: 'বাংলায় লিখুন...' },
  'guide.bilingualPlaceholderEn': { en: 'Write in English...', bn: 'ইংরেজিতে লিখুন...' },
  'guide.otherLangFilledEn': { en: 'English tab is filled', bn: 'ইংরেজি (EN) ট্যাব পূরণ করা আছে ✓' },
  'guide.otherLangPendingEn': { en: 'Tip: Switch to English (EN) tab to fill English version', bn: 'টিপস: English (EN) ট্যাবে ক্লিক করে ইংরেজি নামও দিন' },
  'guide.otherLangFilledBn': { en: 'Bangla tab is filled', bn: 'বাংলা (BN) ট্যাব পূরণ করা আছে ✓' },
  'guide.otherLangPendingBn': { en: 'Tip: Switch to বাংলা (BN) tab to fill Bangla version', bn: 'টিপস: বাংলা (BN) ট্যাবে ক্লিক করে বাংলা নামও দিন' },

  // Product Form Guidance, Hints & Tips
  'productForm.guideTitle': { en: 'Quick Guide: Add a Product in 5 Simple Steps', bn: 'দ্রুত গাইড: ৫টি সহজ ধাপে পণ্য যোগ করুন' },
  'productForm.guideSubtitle': {
    en: 'Follow this order so your dropshipping profit, stock alerts, and product page look complete.',
    bn: 'এই ক্রম অনুসরণ করলে পণ্যের ছবি, লাভের হিসাব, স্টক ও অর্ডার ট্র্যাকিং সঠিকভাবে কাজ করবে।',
  },
  'productForm.guideStep1': { en: 'Add clear product photos', bn: 'ছবি দিন (প্রথম ছবি মূল ছবি হবে)' },
  'productForm.guideStep2': { en: 'Enter title & pick category', bn: 'নাম ও ক্যাটাগরি নির্বাচন করুন' },
  'productForm.guideStep3': { en: 'Set supplier cost & selling price', bn: 'কেনা দাম ও বিক্রয় মূল্য লিখুন' },
  'productForm.guideStep4': { en: 'Check stock & SKU code', bn: 'স্টক সংখ্যা ও SKU যাচাই করুন' },
  'productForm.guideStep5': { en: 'Click Save Product at top', bn: 'উপরের "পণ্য সংরক্ষণ করুন" চাপুন' },

  'productForm.titleLabel': { en: 'Product Title', bn: 'পণ্যের নাম' },
  'productForm.titleHint': {
    en: 'Clear, customer-friendly product name in Bangla and English.',
    bn: 'কাস্টমার স্টোরে যে নামে পণ্যটি দেখবে তা বাংলা ও ইংরেজিতে লিখুন।',
  },
  'productForm.titleTip': {
    en: 'Include brand, model, or key feature (e.g. "SoundWave Pods Pro ANC Earbuds"). Write in either Bengali or English. The other language is translated automatically when you save. You can review or edit it from "View/Edit translation".',
    bn: 'নামের সাথে মডেল বা মূল বৈশিষ্ট্য রাখলে কাস্টমার সহজে খুঁজে পায়। উদাহরণ: "সাউন্ডওয়েভ পডস প্রো ইয়ারবাডস"। আপনি বাংলা বা ইংরেজি, যেকোনো একটি ভাষায় লিখুন। সেভ করলে অন্য ভাষায় স্বয়ংক্রিয় অনুবাদ হয়ে যাবে। চাইলে "অনুবাদ দেখুন/এডিট করুন" থেকে অনুবাদ ঠিক করতে পারবেন।',
  },
  'productForm.slugLabel': { en: 'Product Page URL (Slug)', bn: 'পণ্যের ওয়েব লিংক (URL Slug)' },
  'productForm.slugHint': {
    en: 'Auto-created from English title; lowercase letters and hyphens only.',
    bn: 'ইংরেজি নাম থেকে অটো তৈরি হয়; শুধু ছোট হাতের ইংরেজি অক্ষর ও হাইফেন ব্যবহার করুন।',
  },
  'productForm.shortDescLabel': { en: 'Short Highlight Summary', bn: 'সংক্ষিপ্ত আকর্ষণীয় বিবরণ' },
  'productForm.shortDescHint': {
    en: '1–2 lines summarizing why customers should buy this item.',
    bn: 'পণ্যের মূল ২-১টি সুবিধা লিখুন যা পণ্য কার্ডের নিচে দেখাবে।',
  },
  'productForm.fullDescHint': {
    en: 'Detailed features, box contents, usage instructions & sizing. Write in either Bengali or English.',
    bn: 'বিস্তারিত বৈশিষ্ট্য, বক্সে কী কী থাকছে ও ব্যবহারবিধি লিখুন।',
  },
  'productForm.priceHint': {
    en: 'Standard selling price shown to customers (without discount).',
    bn: 'ডিসকাউন্ট ছাড়া কাস্টমারকে যে নিয়মিত দামে বিক্রি করবেন তা লিখুন (যেমন: 1490)।',
  },
  'productForm.priceTip': {
    en: 'Set a selling price that covers your Supplier Cost + Packaging/Ad margin. Example: Cost 920 -> Selling 1490.',
    bn: 'বিক্রয় মূল্য এমনভাবে দিন যাতে সাপ্লায়ার কেনা দাম ও বিজ্ঞাপন খরচ বাদে আপনার ভালো লাভ থাকে। যেমন: কেনা ৯২০ টাকা হলে বিক্রয় ১৪৯০ টাকা।',
  },
  'productForm.salePriceHint': {
    en: 'Discounted offer price if on sale; leave empty if no discount.',
    bn: 'ছাড়ে বিক্রি করতে চাইলে অফার মূল্য লিখুন; ছাড় না থাকলে খালি রাখুন।',
  },
  'productForm.salePriceTip': {
    en: 'When filled, the regular price appears crossed out and customers pay this Offer Price.',
    bn: 'এখানে কম দাম দিলে রেগুলার দামটি কাটা দেখাবে এবং কাস্টমার এই অফার দামে অর্ডার করতে পারবে।',
  },
  'productForm.costPriceHint': {
    en: 'Exact wholesale price you pay the dropshipping supplier (only visible to admin).',
    bn: 'সাপ্লায়ারকে পণ্যটির জন্য যা দেবেন (শুধু অ্যাডমিন প্যানেলে লাভের হিসাবের জন্য)।',
  },
  'productForm.costPriceTip': {
    en: 'Cost Price = what you pay the supplier, Selling Price = what customer pays you. Net profit is calculated automatically from these two.',
    bn: 'কেনা দাম = সাপ্লায়ারকে যা দেবেন, বিক্রয় মূল্য = কাস্টমারকে যা নেবেন, লাভ স্বয়ংক্রিয় হিসাব হবে।',
  },
  'productForm.flashStartHint': {
    en: 'Optional start date & time when the offer price becomes active.',
    bn: 'নির্দিষ্ট সময় থেকে অফার চালু করতে চাইলে তারিখ ও সময় দিন (নাহলে খালি রাখুন)।',
  },
  'productForm.flashEndHint': {
    en: 'Optional deadline when the flash sale countdown stops.',
    bn: 'অফার কবে শেষ হবে তা দিন; স্টোরে কাউন্টডাউন টাইমার দেখাবে।',
  },
  'productForm.imagesTip': {
    en: '• Upload any image — the system automatically converts and compresses it to WebP so your website stays fast and uses less storage.\n• Drag thumbnails or use the arrow buttons to reorder.\n• The first image appears as the main product photo.\n• You can upload 10–12 or more images at once.',
    bn: '• যেকোনো ছবি আপলোড করুন, সিস্টেম স্বয়ংক্রিয়ভাবে WebP-তে ছোট করে সেভ করবে, ফলে ওয়েবসাইট দ্রুত থাকে ও স্টোরেজ কম লাগে।\n• ক্রম বদলাতে ছবি টেনে আনুন বা তীর বাটন ব্যবহার করুন।\n• প্রথম ছবিটি প্রধান ছবি হিসেবে দেখাবে।\n• একসাথে ১০–১২টি বা বেশি ছবি আপলোড করা যায়।',
  },
  'productForm.variantsHint': {
    en: 'Add Color, Size, Storage, or Pack Unit options (e.g. Black / XL / 500ml) if this product has choices.',
    bn: 'পণ্যে রঙ, সাইজ বা ওজন/ইউনিট অপশন থাকলে (যেমন: কালো, সাদা, XL, ৫০০ গ্রাম) ভ্যারিয়েন্ট যোগ করুন।',
  },
  'productForm.specsHint': {
    en: 'Structured rows like Battery: 40h, Material: Cotton, Weight: 250g.',
    bn: 'পণ্যের টেকনিক্যাল তথ্য যেমন ব্যাটারি: ৪০ ঘণ্টা, ওজন: ২৫০ গ্রাম, উপাদান: কটন যোগ করুন।',
  },
  'productForm.visibilityHint': {
    en: 'Control whether customers can currently see and order this product.',
    bn: 'পণ্যটি স্টোরে দৃশ্যমান থাকবে কিনা এবং হোমপেজ সেকশনে দেখাবে কিনা ঠিক করুন।',
  },
  'productForm.categoryHint': {
    en: 'Helps shoppers filter products and auto-builds your SKU prefix.',
    bn: 'সঠিক ক্যাটাগরি বাছাই করলে কাস্টমার সহজে পণ্য পাবে এবং SKU কোড অটো তৈরি হবে।',
  },
  'productForm.brandHint': {
    en: 'Optional brand/manufacturer name for filtering and trust.',
    bn: 'ব্র্যান্ড জানা থাকলে বাছাই করুন; ব্র্যান্ডবিহীন পণ্যের জন্য খালি রাখতে পারেন।',
  },
  'productForm.skuLabel': { en: 'Product SKU Code', bn: 'পণ্যের SKU কোড' },
  'productForm.skuTip': {
    en: 'Unique code identifying this item in orders, inventory, and supplier lists. Auto mode generates one cleanly, or switch to Manual.',
    bn: 'প্রতিটি পণ্যের ইউনিক কোড। অর্ডার ও সাপ্লায়ার তালিকা মিলাতে এটি লাগে। Auto রাখলে ক্যাটাগরি-ব্র্যান্ড অনুযায়ী অটো তৈরি হয়, অথবা Manual বেছে নিয়ে নিজের কোড লিখুন।',
  },
  'productForm.barcodeHint': {
    en: 'Manufacturer barcode or QR number if printed on packaging.',
    bn: 'প্যাকেটের গায়ে বারকোড নম্বর থাকলে লিখুন, নাহলে খালি রাখুন।',
  },
  'productForm.stockHint': {
    en: 'Available quantity for sale (or supplier ready-stock limit).',
    bn: 'বর্তমানে কত পিস অর্ডার নেওয়া যাবে তা লিখুন (যেমন: 10)।',
  },
  'productForm.thresholdHint': {
    en: 'Warn on Dashboard when stock drops to or below this number.',
    bn: 'স্টক এই সংখ্যার নিচে নামলে ড্যাশবোর্ডে "লো স্টক সতর্কতা" দেখাবে।',
  },
  'productForm.supplierHint': {
    en: 'Choose the wholesaler who fulfills this product.',
    bn: 'এই পণ্যটি কোন পাইকার/সাপ্লায়ার সরবরাহ করে তা বাছাই করুন।',
  },
  'productForm.supplierSkuHint': {
    en: 'Supplier’s own product code so they recognize it quickly.',
    bn: 'সাপ্লায়ারের নিজের পণ্যের কোড/মডেল থাকলে লিখুন যাতে অর্ডার দিতে সুবিধা হয়।',
  },
  'productForm.supplierUrlHint': {
    en: 'Direct link to supplier catalog, Daraz/1688, or Facebook/WhatsApp item.',
    bn: 'সাপ্লায়ারের ক্যাটালগ বা প্রোডাক্ট পেজের লিংক (ভবিষ্যতে দ্রুত খুঁজে পেতে)।',
  },
  'productForm.deliveryDaysHint': {
    en: 'Typical total days needed to deliver to customer.',
    bn: 'সাপ্লায়ার থেকে প্রসেস করে কাস্টমারের হাতে পৌঁছাতে সাধারণত কত দিন লাগে (যেমন: ৩)।',
  },
  'productForm.warrantyHint': {
    en: 'Mention replacement/service warranty if offered.',
    bn: '৭ দিনের রিপ্লেসমেন্ট বা ব্র্যান্ড ওয়ারেন্টি থাকলে বাংলা ও ইংরেজিতে লিখুন।',
  },
  'productForm.seoTitleHint': {
    en: 'Optional title shown on Google search results (defaults to product title).',
    bn: 'গুগলে সার্চ করলে যে শিরোনাম দেখাবে (খালি রাখলে পণ্যের নামই ব্যবহৃত হবে)।',
  },
  'productForm.seoDescHint': {
    en: 'Short 150-character summary for Google search snippets.',
    bn: 'গুগল সার্চ রেজাল্টে নামের নিচে যে ছোট বিবরণ দেখাবে।',
  },
  'productForm.errNameRequired': {
    en: 'Please enter the Product Title.',
    bn: 'অনুগ্রহ করে পণ্যের নাম লিখুন।',
  },
  'productForm.errPriceRequired': {
    en: 'Please enter a Regular Selling Price greater than 0.',
    bn: 'নিয়মিত বিক্রয় মূল্য অবশ্যই ০ টাকার বেশি হতে হবে।',
  },
  'productForm.errSkuRequired': {
    en: 'Please enter or generate a unique SKU code.',
    bn: 'পণ্যের একটি ইউনিক SKU কোড দিন অথবা অটো তৈরি করুন।',
  },

  // Order Detail Lifecycle Tracker, Next Action & Supplier Copy Tools
  'orderDetail.trackerTitle': { en: 'Order Progress Tracker', bn: 'অর্ডার অগ্রগতি ধাপসমূহ' },
  'orderDetail.trackerStepPending': { en: 'New Order', bn: 'নতুন অর্ডার' },
  'orderDetail.trackerStepConfirmed': { en: 'Confirmed', bn: 'কনফার্ম' },
  'orderDetail.trackerStepSupplier': { en: 'Sent to Supplier', bn: 'সাপ্লায়ারকে দেওয়া' },
  'orderDetail.trackerStepShipped': { en: 'Shipped', bn: 'কুরিয়ারে পাঠানো' },
  'orderDetail.trackerStepDelivered': { en: 'Delivered', bn: 'ডেলিভারি সম্পন্ন' },
  'orderDetail.trackerStepCourierPaid': { en: 'Courier Settled', bn: 'কুরিয়ার টাকা প্রাপ্তি' },
  'orderDetail.trackerStepSupplierPaid': { en: 'Supplier Paid', bn: 'সাপ্লায়ার পরিশোধ' },
  'orderDetail.trackerTerminalCancelled': { en: 'Cancelled', bn: 'অর্ডার বাতিল' },
  'orderDetail.trackerTerminalRejected': { en: 'Rejected', bn: 'রিজেক্টেড' },
  'orderDetail.trackerTerminalReturned': { en: 'Returned', bn: 'রিটার্ন হয়েছে' },

  'orderDetail.nextActionTitle': { en: 'What To Do Now', bn: 'এখন কী করবেন' },
  'orderDetail.actionPending': {
    en: 'Call the customer to verify name, phone, and full address, then click "1. Confirm Order".',
    bn: 'কাস্টমারকে কল করে নাম, মোবাইল নম্বর ও সম্পূর্ণ ঠিকানা যাচাই করুন, তারপর "১. অর্ডার কনফার্ম" বাটনে চাপুন।',
  },
  'orderDetail.actionConfirmed': {
    en: 'Copy the supplier order message below and send it to your supplier, then mark "2. Place with Supplier" (or process in Supplier Orders).',
    bn: 'নিচের "সাপ্লায়ারকে পাঠানোর তথ্য কপি করুন" বাটনে চেপে সাপ্লায়ারকে অর্ডার পাঠান এবং "২. সাপ্লায়ারে দিন" চিহ্নিত করুন।',
  },
  'orderDetail.actionPlacedSupplier': {
    en: 'Once the supplier hands the parcel to the courier, enter the Courier & Tracking Code on the right and click "3. Handed to Courier".',
    bn: 'সাপ্লায়ার কুরিয়ারে পার্সেল দিলে ডান পাশের বক্সে কুরিয়ার ও ট্র্যাকিং কোড বসিয়ে "৩. কুরিয়ারে পাঠানো" চাপুন।',
  },
  'orderDetail.actionShipped': {
    en: 'Monitor courier delivery using the tracking link. When the customer receives the parcel, click "4. Delivered to Customer".',
    bn: 'ট্র্যাকিং লিংক দিয়ে ডেলিভারি পর্যবেক্ষণ করুন। কাস্টমার পার্সেল বুঝে পেলে "৪. ডেলিভারি সম্পন্ন" চাপুন।',
  },
  'orderDetail.actionDelivered': {
    en: 'Parcel delivered! Record the Cash-on-Delivery payout from the courier in Settlements & Payments or mark "5. Courier Settled".',
    bn: 'ডেলিভারি সম্পন্ন হয়েছে! কুরিয়ার থেকে COD টাকা হাতে পেলে কুরিয়ার সেটেলমেন্টে যুক্ত করুন বা "৫. কুরিয়ার পেইড" চাপুন।',
  },
  'orderDetail.actionCourierPaid': {
    en: 'Courier payment received! Now settle the wholesale product cost with your supplier and mark "6. Supplier Paid".',
    bn: 'কুরিয়ার থেকে টাকা পাওয়া গেছে! এখন সাপ্লায়ারকে তার কেনা দাম পরিশোধ করে "৬. সাপ্লায়ার পেইড" চিহ্নিত করুন।',
  },
  'orderDetail.actionSupplierPaid': {
    en: 'All steps completed — customer delivery, courier COD collection, and supplier settlement are closed.',
    bn: 'সব ধাপ সম্পূর্ণ হয়েছে — ডেলিভারি, কুরিয়ার টাকা প্রাপ্তি ও সাপ্লায়ার পরিশোধ সব হিসাব সম্পন্ন।',
  },
  'orderDetail.actionCancelled': {
    en: 'This order was cancelled or rejected. No further shipping or supplier payment is required.',
    bn: 'এই অর্ডারটি বাতিল বা রিজেক্ট করা হয়েছে। এখানে আর কোনো ডেলিভারি বা সাপ্লায়ার পেমেন্টের প্রয়োজন নেই।',
  },
  'orderDetail.actionReturned': {
    en: 'This parcel was returned by courier. Record any courier return/delivery charge loss in Order Accounting below.',
    bn: 'পার্সেলটি রিটার্ন এসেছে। রিটার্ন/কুরিয়ার ক্ষতির পরিমাণ নিচের "অর্ডার হিসাব ও নিট লাভ" কার্ডে আপডেট করুন।',
  },

  'orderDetail.highlightCustomerTitle': { en: 'Customer & Delivery Summary', bn: 'কাস্টমার ও ডেলিভারি সারসংক্ষেপ' },
  'orderDetail.highlightFinanceTitle': { en: 'Order Value & Dropship Profit', bn: 'বিল, কেনা খরচ ও নিট লাভ' },
  'orderDetail.copyPhoneBtn': { en: 'Copy Phone', bn: 'নম্বর কপি' },
  'orderDetail.phoneCopiedToast': { en: 'Phone number copied', bn: 'ফোন নম্বর কপি হয়েছে' },
  'orderDetail.copyForSupplierBtn': {
    en: 'Copy Info to Send Supplier',
    bn: 'সাপ্লায়ারকে পাঠানোর তথ্য কপি করুন',
  },
  'orderDetail.supplierInfoCopiedToast': {
    en: 'Formatted order & customer details copied for supplier WhatsApp/message!',
    bn: 'কাস্টমারের নাম, নম্বর, ঠিকানা ও পণ্যের তালিকা সাপ্লায়ারের জন্য কপি হয়েছে!',
  },

  // Supplier Orders Page Guidance & Empty States
  'supOrders.guideTitle': {
    en: 'How Dropshipping Supplier Ordering Works (6 Steps)',
    bn: 'সাপ্লায়ারকে অর্ডার পাঠানোর ৬টি সহজ ধাপ',
  },
  'supOrders.guideSubtitle': {
    en: 'Confirmed customer orders are automatically grouped by supplier so you can order in batches.',
    bn: 'কাস্টমার কনফার্ম করা অর্ডারগুলো অটো সাপ্লায়ার অনুযায়ী গ্রুপ হয়ে এখানে আসে।',
  },
  'supOrders.guideStep1': { en: 'Pick confirmed orders below', bn: 'কোন কাস্টমার অর্ডার থেকে নেবেন বাছুন' },
  'supOrders.guideStep2': { en: 'Check orders grouped by supplier', bn: 'সাপ্লায়ার অনুযায়ী গ্রুপ দেখুন' },
  'supOrders.guideStep3': { en: 'Verify product names & quantities', bn: 'পণ্য ও পরিমাণ মিলিয়ে নিন' },
  'supOrders.guideStep4': { en: 'Verify or edit wholesale cost (৳)', bn: 'সাপ্লায়ারের কেনা দাম (৳) যাচাই/লিখুন' },
  'supOrders.guideStep5': { en: 'Copy message or send on WhatsApp', bn: 'ঠিকানা ও মেসেজ কপি করে সাপ্লায়ারে দিন' },
  'supOrders.guideStep6': { en: 'Click Place Order with Supplier', bn: 'শেষে "সাপ্লায়ারে অর্ডার প্লেস করুন" চাপুন' },
  'supOrders.refTip': {
    en: 'Optional supplier invoice/memo/chat number so you can match this order later when paying the supplier.',
    bn: 'সাপ্লায়ার কোনো ইনভয়েস বা মেমো নম্বর দিলে এখানে লিখুন (পরে পেমেন্ট মেলাতে সুবিধা হবে)। না থাকলে খালি রাখুন।',
  },
  'supOrders.costTip': {
    en: 'Total wholesale purchase cost you will pay the supplier for this order. Pre-filled from product cost, editable if supplier price changed.',
    bn: 'এই অর্ডারের জন্য সাপ্লায়ারকে মোট কত টাকা কেনা দাম দিতে হবে। পণ্যের কেনা দাম থেকে অটো এসেছে, বদলালে এডিট করুন।',
  },
  'supOrders.emptyReadyTitle': {
    en: 'No confirmed orders waiting for supplier',
    bn: 'সাপ্লায়ারে পাঠানোর মতো কোনো কনফার্মড অর্ডার নেই',
  },
  'supOrders.emptyReadyDesc': {
    en: 'Go to Orders and approve/confirm pending customer orders — they will automatically appear here grouped by supplier.',
    bn: 'অর্ডার পেজ থেকে কাস্টমার অর্ডার "কনফার্ম" করলে এখানে সাপ্লায়ার অনুযায়ী গ্রুপ হয়ে চলে আসবে।',
  },
  'supOrders.emptyReadyCta': { en: 'Review Pending Orders', bn: 'পেন্ডিং অর্ডার দেখুন' },
  'supOrders.emptyLedgerTitle': {
    en: 'No placed supplier orders yet',
    bn: 'এখনো কোনো সাপ্লায়ার অর্ডার প্লেস করা হয়নি',
  },
  'supOrders.emptyLedgerDesc': {
    en: 'Once you place orders from the Ready tab, all supplier payables and invoice references will be tracked here.',
    bn: 'প্রথম ট্যাব থেকে সাপ্লায়ারে অর্ডার প্লেস করলে এখানে সব অর্ডার ও বকেয়া হিসাব দেখা যাবে।',
  },

  // Orders List Page Empty & Date Guidance
  'orders.emptyTitle': { en: 'No matching orders found', bn: 'কোনো অর্ডার পাওয়া যায়নি' },
  'orders.emptyDesc': {
    en: 'No orders match your current search or date filters. Try clearing filters or create a manual phone/Facebook order.',
    bn: 'বর্তমান সার্চ বা তারিখ ফিল্টারে কোনো অর্ডার নেই। ফিল্টার বদলান অথবা ফোন/ফেসবুকের ম্যানুয়াল অর্ডার যোগ করুন।',
  },

  // Reports Empty Guidance
  'reports.emptyTitle': { en: 'No financial report data yet', bn: 'এখনো রিপোর্ট দেখানোর মতো ডেটা নেই' },
  'reports.emptyDesc': {
    en: 'Reports and charts will populate automatically once orders are delivered or settled in the selected date range.',
    bn: 'নির্বাচিত সময়ের মধ্যে অর্ডার ডেলিভারি বা সেটেল হলে এখানে স্বয়ংক্রিয়ভাবে চার্ট ও লাভ-ক্ষতির হিসাব দেখাবে।',
  },

  // Batch A: Categories, Brands, Suppliers & Couriers Guidance
  'categories.nameLabel': { en: 'Category Name', bn: 'ক্যাটাগরির নাম' },
  'categories.nameHint': {
    en: 'Shown in navigation menus and product filters.',
    bn: 'স্টোরের মেনু ও ফিল্টারে কাস্টমাররা যে নামে ক্যাটাগরি দেখবে।',
  },
  'categories.slugHint': {
    en: 'Auto-created from English name for the category URL (lowercase & hyphens).',
    bn: 'ইংরেজি নাম থেকে অটো তৈরি হয়; ওয়েবসাইটের ক্যাটাগরি লিংকে ব্যবহৃত হয়।',
  },
  'categories.parentHint': {
    en: 'Leave empty for a main category, or pick a parent to make this a subcategory.',
    bn: 'মূল ক্যাটাগরি হলে খালি রাখুন; সাব-ক্যাটাগরি বানাতে মূল ক্যাটাগরি বাছাই করুন।',
  },
  'categories.parentTip': {
    en: 'Example: Create "Electronics" first as Top-Level, then create "Smart Watches" with Parent = Electronics.',
    bn: 'উদাহরণ: আগে "ইলেকট্রনিক্স" মূল ক্যাটাগরি বানান, তারপর "স্মার্ট ওয়াচ" বানানোর সময় মূল ক্যাটাগরি হিসেবে "ইলেকট্রনিক্স" বাছাই করুন।',
  },
  'categories.imageLabel': { en: 'Category Icon / Photo', bn: 'ক্যাটাগরি ছবি / আইকন' },
  'categories.imageHint': {
    en: 'Square photo shown on homepage category circles.',
    bn: 'হোমপেজের ক্যাটাগরি কার্ডে যে ছবি দেখাবে।',
  },
  'categories.sortHint': {
    en: 'Lower numbers (0, 1, 2) appear first in menus.',
    bn: 'কম সংখ্যা (যেমন: 0, 1, 2) মেনুতে সবার আগে দেখাবে।',
  },
  'categories.sortTip': {
    en: 'Use numbers like 1, 2, 3 to control the exact display order on your homepage.',
    bn: 'হোমপেজে কোন ক্যাটাগরি আগে বা পরে থাকবে তা ক্রম সংখ্যা (যেমন: ১, ২, ৩) দিয়ে ঠিক করুন।',
  },
  'categories.emptyDesc': {
    en: 'Create categories like Electronics, Fashion, or Home Gadgets to organize your store.',
    bn: 'ইলেকট্রনিক্স, ফ্যাশন বা গ্যাজেটের মতো ক্যাটাগরি তৈরি করে আপনার পণ্যগুলো গুছিয়ে নিন।',
  },

  'brands.nameOnlyLabel': { en: 'Brand Name', bn: 'ব্র্যান্ডের নাম' },
  'brands.nameHint': {
    en: 'Official brand or manufacturer name (e.g. Baseus, Xiaomi, Anker).',
    bn: 'পণ্যের আসল ব্র্যান্ড বা প্রস্তুতকারকের নাম লিখুন (যেমন: Baseus, Anker, SoundWave)।',
  },
  'brands.slugHint': {
    en: 'URL-friendly lowercase name auto-generated from Brand Name.',
    bn: 'ব্র্যান্ড লিংকের জন্য ছোট অক্ষরের নাম (অটো তৈরি হয়)।',
  },
  'brands.logoHint': {
    en: 'Optional square or transparent brand logo image.',
    bn: 'ব্র্যান্ডের লোগো থাকলে আপলোড করুন (না থাকলে খালি রাখুন)।',
  },
  'brands.emptyDesc': {
    en: 'Add product brands to help customers filter trusted manufacturers and generate clean SKUs.',
    bn: 'ব্র্যান্ড যোগ করলে কাস্টমাররা ব্র্যান্ড অনুযায়ী পণ্য খুঁজতে পারবে এবং SKU কোড সুন্দরভাবে তৈরি হবে।',
  },

  'suppliers.nameOnlyLabel': { en: 'Supplier / Shop Name', bn: 'সাপ্লায়ার / দোকানের নাম' },
  'suppliers.nameHint': {
    en: 'Wholesaler, importer, or market shop name you buy products from.',
    bn: 'যে পাইকারি দোকান বা ইম্পোর্টার থেকে আপনি ড্রপশিপিং পণ্য সংগ্রহ করেন।',
  },
  'suppliers.phoneHint': {
    en: 'Direct 11-digit BD mobile number for quick call.',
    bn: 'সরাসরি কথা বলার জন্য ১১ ডিজিটের মোবাইল নম্বর (যেমন: 01712345678)।',
  },
  'suppliers.whatsappHint': {
    en: 'Used by 1-click WhatsApp batch ordering on Supplier Orders page.',
    bn: 'হোয়াটসঅ্যাপে ১ ক্লিকে অর্ডার পাঠাতে এই নম্বরটি কাজে লাগবে।',
  },
  'suppliers.emailHint': {
    en: 'Optional email if the supplier sends invoices by email.',
    bn: 'সাপ্লায়ারের ইমেইল থাকলে লিখুন, নাহলে খালি রাখুন।',
  },
  'suppliers.websiteHint': {
    en: 'Supplier website, Facebook page, or catalog Google Sheet link.',
    bn: 'সাপ্লায়ারের ওয়েবসাইট, ফেসবুক পেজ বা ক্যাটালগ লিংক।',
  },
  'suppliers.addressHint': {
    en: 'Market name, shop number, or pickup hub location.',
    bn: 'দোকান/মার্কেটের ঠিকানা (যেমন: দোকান ১২, স্টেডিয়াম মার্কেট, ঢাকা)।',
  },
  'suppliers.notesHint': {
    en: 'Private notes: bKash payment number, cutoff time, return rules.',
    bn: 'পেমেন্ট শর্ত, বিকাশ/ব্যাংক নম্বর বা কয়টার আগে অর্ডার দিলে আজ ডেলিভারি হয় তা লিখুন।',
  },
  'suppliers.emptyDesc': {
    en: 'Add your dropshipping wholesalers with WhatsApp numbers so you can batch-order with 1 click.',
    bn: 'আপনার পাইকারি সাপ্লায়ারদের নাম ও হোয়াটসঅ্যাপ নম্বর যোগ করুন — তাহলে ১ ক্লিকেই অর্ডার পাঠানো যাবে।',
  },

  'couriers.nameOnlyLabel': { en: 'Courier Name', bn: 'কুরিয়ারের নাম' },
  'couriers.nameHint': {
    en: 'Delivery partner name (e.g. Steadfast Courier, Pathao, RedX).',
    bn: 'কুরিয়ার সার্ভিসের নাম লিখুন (যেমন: Steadfast Courier, Pathao, RedX)।',
  },
  'couriers.phoneHint': {
    en: 'Merchant support or pickup rider phone number.',
    bn: 'কুরিয়ার মার্চেন্ট সাপোর্ট বা পিকআপ ম্যানের ফোন নম্বর।',
  },
  'couriers.codHint': {
    en: 'Cash collection fee % charged by courier (usually 1%).',
    bn: 'ক্যাশ অন ডেলিভারিতে কুরিয়ার যে % চার্জ কাটে (সাধারণত 1%)।',
  },
  'couriers.codTip': {
    en: 'Most BD couriers charge 1% COD fee on Outside Dhaka (or all) cash collections. Used to auto-calculate courier profit deductions.',
    bn: 'বাংলাদেশের বেশিরভাগ কুরিয়ার মোট COD টাকার উপর ১% ফি কাটে। লাভের সঠিক হিসাব করতে এটি কাজে লাগে।',
  },
  'couriers.dhakaHint': {
    en: 'Standard courier fee inside Dhaka.',
    bn: 'ঢাকার ভেতরে কুরিয়ারকে যে চার্জ দিতে হয় (যেমন: 60 বা 70)।',
  },
  'couriers.outsideHint': {
    en: 'Standard courier fee outside Dhaka.',
    bn: 'ঢাকার বাইরে কুরিয়ারকে যে চার্জ দিতে হয় (যেমন: 120 বা 130)।',
  },
  'couriers.trackingHint': {
    en: 'Keep {tracking_code} where the parcel consignment ID goes.',
    bn: 'লিংকের ভেতর কনসাইনমেন্ট কোডের জায়গায় {tracking_code} রাখুন।',
  },
  'couriers.trackingTip': {
    en: 'Example: https://steadfast.com.bd/t/{tracking_code} — MartBari automatically replaces {tracking_code} with each order tracking ID.',
    bn: 'উদাহরণ: https://steadfast.com.bd/t/{tracking_code} — অর্ডারে ট্র্যাকিং কোড বসালে সিস্টেম অটো লাইভ ট্র্যাকিং লিংক বানিয়ে দেবে।',
  },
  'couriers.emptyDesc': {
    en: 'Configure Steadfast, Pathao, or RedX with default rates and tracking templates.',
    bn: 'Steadfast, Pathao বা RedX কুরিয়ারের চার্জ ও ট্র্যাকিং লিংক যোগ করুন।',
  },

  'coupons.codeHint': {
    en: 'Uppercase code shoppers enter at checkout (no spaces).',
    bn: 'চেকআউটে কাস্টমার যে কোড লিখবে (ফাঁকা বা স্পেস ছাড়া বড় হাতের অক্ষরে)।',
  },
  'coupons.typeLabel': { en: 'Discount Type', bn: 'ডিসকাউন্ট ধরন' },
  'coupons.typeHint': {
    en: 'Percent (%) or fixed Taka (৳) off.',
    bn: 'শতাংশ (%) নাকি নির্দিষ্ট টাকা (৳) ছাড়।',
  },
  'coupons.valueLabel': { en: 'Discount Value', bn: 'ছাড়ের পরিমাণ' },
  'coupons.valueHint': {
    en: 'Enter 10 for 10% off or 100 for ৳100 off.',
    bn: 'যেমন: 10 দিলে ১০% ছাড় বা 100 দিলে ৳১০০ ছাড়।',
  },
  'coupons.minOrderHint': {
    en: 'Minimum order subtotal required to apply coupon.',
    bn: 'কুপনটি ব্যবহার করতে কমপক্ষে কত টাকার অর্ডার লাগবে।',
  },
  'coupons.maxCapHint': {
    en: 'Upper Taka limit for % discounts (leave blank = unlimited).',
    bn: '% ছাড়ে সর্বোচ্চ কত টাকা কমবে (খালি থাকলে সীমাহীন)।',
  },
  'coupons.maxCapTip': {
    en: 'Example: 10% off with a ৳200 max cap means even on a ৳5,000 order, the discount stops at ৳200 instead of ৳500.',
    bn: 'উদাহরণ: ১০% ছাড়ে সর্বোচ্চ সীমা ৳২০০ দিলে, ৫,০০০ টাকার অর্ডারেও ৫০০-এর বদলে সর্বোচ্চ ৳২০০ ছাড় হবে।',
  },
  'coupons.usageLimitLabel': { en: 'Usage Limit', bn: 'সর্বোচ্চ ব্যবহার সীমা' },
  'coupons.usageLimitHint': {
    en: 'Total redemptions allowed (leave blank = unlimited).',
    bn: 'মোট কতবার ব্যবহার করা যাবে (খালি = সীমাহীন)।',
  },
  'coupons.expiryLabel': { en: 'Expiry Date & Time', bn: 'মেয়াদ শেষের সময়' },
  'coupons.expiryHint': {
    en: 'Leave blank if the coupon should never expire.',
    bn: 'খালি রাখলে এই কুপন আজীবন সচল থাকবে।',
  },
  'coupons.activeHint': {
    en: 'Allow shoppers to apply this coupon at checkout right now.',
    bn: 'চেকআউটে কাস্টমার এখনই এই কুপন কোড ব্যবহার করতে পারবে।',
  },
  'coupons.emptyDesc': {
    en: 'Create promo codes like EID10 or WELCOME50 to encourage repeat orders.',
    bn: 'বিক্রি বাড়াতে EID10 বা WELCOME50-এর মতো ডিসকাউন্ট কুপন তৈরি করুন।',
  },

  'banners.imageLabel': { en: 'Banner Image', bn: 'ব্যানার ছবি' },
  'banners.imageHint': {
    en: 'Use a wide 16:5 graphic (recommended 1600×500 px) for sharp display.',
    bn: 'হোমপেজ স্লাইডারের জন্য চওড়া ১৬:৫ ছবি (১৬০০×৫০০ px) ব্যবহার করলে স্পষ্ট দেখাবে।',
  },
  'banners.urlLabel': { en: 'Direct Image URL', bn: 'সরাসরি ছবির URL' },
  'banners.urlHint': {
    en: 'Paste an image URL if you prefer not to upload a file.',
    bn: 'ফাইল আপলোড না করলে সরাসরি ছবির লিংক দিন।',
  },
  'banners.linkProductHint': {
    en: 'Auto-fills the click destination to open this product.',
    bn: 'পণ্য বাছাই করলে ব্যানারে ক্লিক করে সরাসরি ওই পণ্যে যাওয়া যাবে।',
  },
  'banners.linkUrlLabel': { en: 'Click Link URL', bn: 'ক্লিক লিংক URL' },
  'banners.linkUrlHint': {
    en: 'Page path when a shopper taps the banner (e.g. /shop).',
    bn: 'ব্যানারে ক্লিক করলে ক্রেতা কোন পেজে যাবে (যেমন: /shop বা /category/gadgets)।',
  },
  'banners.modeTip': {
    en: 'Select Clean Cover Slide if your banner graphic already includes text. Choose With Text Overlay when uploading a plain photo and adding MartBari text on top.',
    bn: 'ছবির ভেতরে আগে থেকেই লেখা ডিজাইন করা থাকলে "শুধু ছবি" বেছে নিন; আর সাধারণ ছবির উপর শিরোনাম ও বাটন দেখাতে "টেক্সট ওভারলে" ব্যবহার করুন।',
  },
  'banners.sortOrderHint': {
    en: 'Lower numbers appear first in the homepage slider (0 = first).',
    bn: 'ছোট সংখ্যা আগে দেখাবে (০ মানে একদম প্রথম স্লাইড)।',
  },
  'banners.emptyDesc': {
    en: 'Upload promotional cover banners for your homepage slideshow.',
    bn: 'হোমপেজ স্লাইডারের জন্য আপনার অফারের কভার ব্যানার আপলোড করুন।',
  },

  'expenses.catLabel': { en: 'Expense Category', bn: 'খরচের ক্যাটাগরি' },
  'expenses.catHint': {
    en: 'Select which cost bucket this expense belongs to.',
    bn: 'খরচটি কোন খাতের তা নির্বাচন করুন।',
  },
  'expenses.dateLabel': { en: 'Expense Date', bn: 'খরচের তারিখ' },
  'expenses.dateHint': {
    en: 'Date the money was spent (today or earlier).',
    bn: 'যে তারিখে খরচ হয়েছে (আজ বা আগের তারিখ)।',
  },
  'expenses.titleLabel': { en: 'Expense Title', bn: 'খরচের বিবরণ' },
  'expenses.titleHint': {
    en: 'Short label such as campaign name or packaging batch.',
    bn: 'সংক্ষিপ্ত নাম লিখুন (যেমন: Facebook Boost — Smart Watch)।',
  },
  'expenses.amountLabel': { en: 'Amount (৳)', bn: 'পরিমাণ (৳)' },
  'expenses.amountHint': {
    en: 'Deducted automatically from Net Profit in Reports.',
    bn: 'মোট টাকার পরিমাণ — এটি রিপোর্টের নিট লাভ থেকে বাদ যাবে।',
  },
  'expenses.noteLabel': { en: 'Note / Reference', bn: 'নোট / রেফারেন্স' },
  'expenses.noteHint': {
    en: 'Optional receipt number, ad ID, or extra note.',
    bn: 'রসিদ নম্বর, অ্যাড আইডি বা বাড়তি কোনো তথ্য।',
  },
  'expenses.emptyDesc': {
    en: 'Record ad spend, packaging boxes, and courier adjustments so net profit stays accurate.',
    bn: 'ফেসবুক বুস্ট, প্যাকেজিং ও অফিস খরচ যোগ করুন — তাহলে প্রকৃত নিট লাভের হিসাব সঠিক থাকবে।',
  },

  'staff.role.adminDesc': {
    en: 'Full access to every section: settings, financial reports, staff roles, and catalog.',
    bn: 'সব সেকশনে পূর্ণ অধিকার: সেটিংস, লাভ-ক্ষতির হিসাব, স্টাফ ম্যানেজমেন্ট ও পণ্য ক্যাটালগ।',
  },
  'staff.role.managerDesc': {
    en: 'Access to orders, products, inventory, customers, and reports. Cannot change staff roles or reset data.',
    bn: 'অর্ডার, পণ্য, স্টক, কাস্টমার ও রিপোর্ট ব্যবহার করতে পারবেন; স্টাফ রোল বা রিসেট করতে পারবেন না।',
  },
  'staff.role.staffDesc': {
    en: 'Restricted to Orders and Customers only — ideal for call confirmation & support.',
    bn: 'শুধু অর্ডার ও কাস্টমার সেকশন দেখতে পারবেন — কল কনফার্মেশন ও সাপোর্ট কর্মীদের জন্য।',
  },
  'staff.onboardDesc': {
    en: 'Create the user in Supabase Authentication → Users, then set their role in the profiles table to "manager" or "staff" via SQL Editor.',
    bn: 'নতুন স্টাফ যোগ করতে Supabase Authentication → Users থেকে ইউজার তৈরি করে SQL Editor-এ profiles টেবিলে role হিসেবে "manager" বা "staff" সেট করুন।',
  },
  'staff.emptyDesc': {
    en: 'No admin, manager, or support staff accounts found yet.',
    bn: 'এখনো কোনো অ্যাডমিন, ম্যানেজার বা স্টাফ অ্যাকাউন্ট পাওয়া যায়নি।',
  },

  'payments.courierTip': {
    en: 'Pick a courier to filter delivered COD orders, tick the settled parcels, adjust courier/COD fees if the invoice differs, and create a voucher.',
    bn: 'কুরিয়ার বেছে ডেলিভারি হওয়া COD অর্ডারগুলো টিক দিন। কুরিয়ার চার্জ বা COD ফি কম-বেশি হলে মিলিয়ে নিয়ে "ভাউচার তৈরি করুন" চাপুন।',
  },
  'payments.supplierTip': {
    en: 'Select a supplier, enter full or partial payments per order, and choose bKash/Nagad/Bank to record the payout voucher.',
    bn: 'সাপ্লায়ার বাছাই করে প্রতিটি অর্ডারের পাশে Full বা আংশিক টাকা বসান ও বিকাশ/নগদ/ব্যাংক TrxID দিয়ে পেমেন্ট সেভ করুন।',
  },
  'payments.receivableEmpty': {
    en: 'All delivered COD orders are already settled, or no orders are marked Delivered yet.',
    bn: 'ডেলিভারি হওয়া সব COD অর্ডার সেটেল হয়ে গেছে, অথবা এখনো কোনো COD অর্ডার Delivered হয়নি।',
  },
  'payments.supplierEmpty': {
    en: 'No unpaid supplier dues right now. Delivered supplier bills appear here automatically.',
    bn: 'এই মুহূর্তে সাপ্লায়ারের কোনো বকেয়া বিল নেই। অর্ডার ডেলিভারি হলে স্বয়ংক্রিয়ভাবে এখানে দেখাবে।',
  },
  'payments.settlementDateHint': {
    en: 'Date courier transferred money to your account.',
    bn: 'যে তারিখে কুরিয়ার টাকা পাঠিয়েছে (DD/MM/YYYY)।',
  },
  'payments.paidDateHint': {
    en: 'Date you sent payment to the supplier.',
    bn: 'যে তারিখে সাপ্লায়ারকে টাকা পাঠিয়েছেন (DD/MM/YYYY)।',
  },

  'inventory.thresholdTip': {
    en: 'When product stock reaches or drops below this threshold, MartBari highlights it on the Dashboard and in Low Stock Alerts.',
    bn: 'পণ্যের স্টক এই সংখ্যার সমান বা কম হলে ড্যাশবোর্ড ও লো স্টক তালিকায় সতর্কতা দেখানো হবে।',
  },
  'inventory.emptyDesc': {
    en: 'No products match this stock filter, or add your first product to track inventory.',
    bn: 'এই ফিল্টারে কোনো পণ্য পাওয়া যায়নি, অথবা স্টক ট্র্যাক করতে নতুন পণ্য যোগ করুন।',
  },

  'products.emptyDesc': {
    en: 'Add your first dropshipping product or clear active filters to view the catalog.',
    bn: 'আপনার প্রথম পণ্য যোগ করুন অথবা উপরের ফিল্টার রিসেট করে সব পণ্য দেখুন।',
  },

  'orderCreate.phoneHint': {
    en: 'Enter 11-digit BD number (01XXXXXXXXX). Existing customers auto-fill automatically.',
    bn: '১১ সংখ্যার মোবাইল নম্বর দিন (01XXXXXXXXX) — পুরনো কাস্টমারের নাম-ঠিকানা অটো চলে আসবে।',
  },
  'orderCreate.nameHint': {
    en: 'Customer full name for the courier parcel label.',
    bn: 'পার্সেল লেবেলে লেখার জন্য কাস্টমারের পূর্ণ নাম।',
  },
  'orderCreate.districtHint': {
    en: 'Selecting Dhaka sets ৳60 delivery; outside Dhaka auto-sets ৳120 (editable on the right).',
    bn: 'ঢাকা নিলে ডেলিভারি চার্জ অটো ৳৬০ এবং ঢাকার বাইরে ৳১২০ হবে (ডানপাশ থেকে বদলানো যাবে)।',
  },
  'orderCreate.emailHint': {
    en: 'Optional email if the buyer wants order updates by email.',
    bn: 'কাস্টমার ইমেইল আপডেট চাইলে লিখুন, নাহলে খালি রাখুন।',
  },
  'orderCreate.addressHint': {
    en: 'House, road, area, and landmark so the delivery rider can call and find easily.',
    bn: 'বাড়ি, রোড, এলাকা ও পরিচিত জায়গার নাম দিন যাতে রাইডার সহজে খুঁজে পায়।',
  },
  'orderCreate.sourceTip': {
    en: 'Record whether this order came via Messenger, WhatsApp, Phone call, or Website so sales reports stay accurate.',
    bn: 'অর্ডারটি Messenger, WhatsApp নাকি ফোনে এসেছে তা নির্বাচন করুন — এতে রিপোর্টে কোন মাধ্যম থেকে বেশি বিক্রি হচ্ছে তা বোঝা যাবে।',
  },
  'orderCreate.courierTip': {
    en: 'Optional: pick a courier now to auto-apply their Dhaka/Outside rate, or assign later from Order Details.',
    bn: 'চাইলে এখনই কুরিয়ার নির্বাচন করতে পারেন, অথবা অর্ডার তৈরির পর অর্ডার ডিটেইলস পেজ থেকেও সেট করতে পারবেন।',
  },
  'orderCreate.noteHint': {
    en: 'Internal note for team or packaging team (not printed for customer).',
    bn: 'টিম বা প্যাকেজিংয়ের জন্য ভেতরের নোট (কাস্টমার দেখবে না)।',
  },

  'customers.emptyDesc': {
    en: 'Customers appear here automatically after placing orders or being added manually.',
    bn: 'নতুন অর্ডার এলে বা ম্যানুয়ালি অর্ডার তৈরি করলে কাস্টমারদের তথ্য স্বয়ংক্রিয়ভাবে এখানে যুক্ত হবে।',
  },
  'customerDetail.ordersEmptyDesc': {
    en: 'This customer has no visible orders yet (check "Show Voided" if testing orders were voided).',
    bn: 'এই কাস্টমারের কোনো দৃশ্যমান অর্ডার নেই।',
  },
  'customerDetail.notesHint': {
    en: 'Private staff note (delivery preference, past return history). Never visible to the customer.',
    bn: 'টিমের জন্য গোপন নোট (যেমন: বিকেলে ডেলিভারি চান বা রিটার্ন হিস্ট্রি) — কাস্টমার দেখবেন না।',
  },

  'reviews.emptyDesc': {
    en: 'Customer product reviews waiting for moderation or already approved will show here.',
    bn: 'কাস্টমারদের দেওয়া পণ্যের রিভিউ ও রেটিং অনুমোদনের জন্য এখানে দেখাবে।',
  },

  'pages.titleHint': {
    en: 'Shown as the page heading and in the storefront footer link.',
    bn: 'ওয়েবসাইটের ফুটার মেনু ও পেজের শীর্ষে এই শিরোনামটি দেখাবে।',
  },
  'pages.bodyHint': {
    en: 'Write complete policy details using formatting tools below.',
    bn: 'নিচে ফরম্যাটিং টুল ব্যবহার করে নীতিমালার পূর্ণ বিবরণ লিখুন।',
  },
  'pages.bodyTip': {
    en: 'Storefront visitors automatically see Bangla text on /bn/* pages and English text on /en/* pages.',
    bn: 'ভিজিটর বাংলা সাইটে বাংলা লেখা এবং ইংরেজি সাইটে ইংরেজি লেখা দেখতে পাবেন।',
  },

  'settings.tab.suppliers': { en: 'Supplier Orders', bn: 'সাপ্লায়ার অর্ডার' },
  'settings.storeNameLabel': { en: 'Store Name', bn: 'স্টোরের নাম' },
  'settings.storeNameHint': {
    en: 'Displayed in storefront header, page titles, and printed customer invoices.',
    bn: 'ওয়েবসাইটের হেডার, ব্রাউজার টাইটেল ও কাস্টমার ইনভয়েসে এই নাম দেখাবে।',
  },
  'settings.logoLabel': { en: 'Store Logo', bn: 'স্টোরের লোগো' },
  'settings.logoHint': {
    en: 'Transparent PNG or SVG works best for header & invoice branding.',
    bn: 'স্বচ্ছ ব্যাকগ্রাউন্ডের PNG লোগো ব্যবহার করলে হেডার ও ইনভয়েসে সুন্দর দেখায়।',
  },
  'settings.faviconLabel': { en: 'Favicon', bn: 'ফ্যাভিকন (ট্যাব আইকন)' },
  'settings.faviconHint': {
    en: 'Square icon (32×32 or 64×64 px) shown in browser tabs.',
    bn: 'ব্রাউজার ট্যাবে দেখানোর জন্য বর্গাকার ছোট আইকন।',
  },
  'settings.contactPhoneLabel': { en: 'Contact Phone', bn: 'যোগাযোগের ফোন নম্বর' },
  'settings.contactPhoneHint': {
    en: 'Main helpline printed on invoices & contact header.',
    bn: 'ইনভয়েস ও কাস্টমার হেল্পলাইনে এই নম্বর দেখাবে।',
  },
  'settings.whatsappLabel': { en: 'WhatsApp Hotline', bn: 'হোয়াটসঅ্যাপ হটলাইন' },
  'settings.whatsappHint': {
    en: 'Used for floating WhatsApp order/chat button.',
    bn: 'কাস্টমার সরাসরি হোয়াটসঅ্যাপে চ্যাট করলে এই নম্বরে আসবে।',
  },
  'settings.supportEmailLabel': { en: 'Support Email', bn: 'সাপোর্ট ইমেইল' },
  'settings.supportEmailHint': {
    en: 'Public customer support email address.',
    bn: 'কাস্টমার সাপোর্টের ইমেইল (যেমন: support@martbari.com)।',
  },
  'settings.addressLabel': { en: 'Physical Office / Warehouse Address', bn: 'অফিস / গুদামের ঠিকানা' },
  'settings.addressHint': {
    en: 'Shown in website footer, Contact page, and printed receipts.',
    bn: 'ওয়েবসাইটের ফুটার ও ইনভয়েসে আপনার স্টোরের ঠিকানা হিসেবে দেখাবে।',
  },
  'settings.numberStyleLabel': { en: 'Number style in Bangla mode', bn: 'বাংলা মোডে সংখ্যার ধরন' },
  'settings.numberStyleHint': {
    en: 'Choose whether prices and counts use Bangla (১২৩) or English (123) numerals when viewing in Bangla.',
    bn: 'বাংলা ভাষায় মূল্য ও সংখ্যা কীভাবে দেখাবে তা নির্বাচন করুন।',
  },
  'settings.numberStyleTip': {
    en: 'This only changes how numbers are displayed to visitors in Bangla mode — English mode always uses 0-9.',
    bn: 'এটি শুধু ভিজিটর ও অ্যাডমিনের বাংলা মোডে সংখ্যার রূপ বদলায়; ডেটাবেসে আসল সংখ্যা অপরিবর্তিত থাকে।',
  },
  'settings.numberStyleBn': { en: 'Bangla digits (০১২৩)', bn: 'বাংলা সংখ্যা (০১২৩)' },
  'settings.numberStyleEn': { en: 'English digits (0123)', bn: 'ইংরেজি সংখ্যা (0123)' },
  'settings.insideDhakaLabel': { en: 'Inside Dhaka (৳)', bn: 'ঢাকার ভেতরে ডেলিভারি চার্জ (৳)' },
  'settings.insideDhakaHint': {
    en: 'Default checkout shipping fee for Dhaka orders (typically ৳60).',
    bn: 'ঢাকা সিটির অর্ডারে কাস্টমারের জন্য ডেলিভারি ফি (সাধারণত ৳৬০)।',
  },
  'settings.outsideDhakaLabel': { en: 'Outside Dhaka (৳)', bn: 'ঢাকার বাইরে ডেলিভারি চার্জ (৳)' },
  'settings.outsideDhakaHint': {
    en: 'Default checkout shipping fee for all other districts (typically ৳120).',
    bn: 'ঢাকার বাইরের সব জেলার ডেলিভারি ফি (সাধারণত ৳১২০)।',
  },
  'settings.freeDeliveryLabel': { en: 'Free Delivery Minimum Order (৳)', bn: 'ফ্রি ডেলিভারির ন্যূনতম অর্ডার (৳)' },
  'settings.freeDeliveryHint': {
    en: 'Subtotal threshold for automatic free shipping (leave empty to disable).',
    bn: 'কত টাকার বেশি অর্ডারে ফ্রি ডেলিভারি পাবেন (বন্ধ রাখতে খালি রাখুন)।',
  },
  'settings.freeDeliveryTip': {
    en: 'Example: entering 2000 makes delivery ৳0 automatically at checkout when cart subtotal reaches ৳2,000.',
    bn: 'উদাহরণ: 2000 লিখলে ২,০০০ টাকা বা তার বেশি অর্ডারে চেকআউটে অটো ডেলিভারি চার্জ ৳০ হয়ে যাবে।',
  },
  'settings.freeDeliveryPlaceholder': { en: 'Leave empty for none', bn: 'ফ্রি ডেলিভারি না থাকলে খালি রাখুন' },
  'settings.bkashLabel': { en: 'bKash Personal / Merchant Number', bn: 'বিকাশ পার্সোনাল / মার্চেন্ট নম্বর' },
  'settings.bkashHint': {
    en: 'Shown at checkout when buyers select bKash advance/full payment.',
    bn: 'চেকআউটে কাস্টমার বিকাশ বেছে নিলে এই নম্বরে টাকা পাঠাবে।',
  },
  'settings.nagadLabel': { en: 'Nagad Personal / Merchant Number', bn: 'নগদ পার্সোনাল / মার্চেন্ট নম্বর' },
  'settings.nagadHint': {
    en: 'Shown at checkout when buyers select Nagad payment.',
    bn: 'চেকআউটে কাস্টমার নগদ বেছে নিলে এই নম্বরে টাকা পাঠাবে।',
  },
  'settings.paymentNoteLabel': { en: 'Payment Instructions Note', bn: 'পেমেন্ট নির্দেশনা নোট' },
  'settings.paymentNoteHint': {
    en: 'Step-by-step instruction displayed beside bKash/Nagad numbers at checkout.',
    bn: 'চেকআউটে বিকাশ/নগদ নম্বরের নিচে কাস্টমার যে নির্দেশনা দেখবে।',
  },
  'settings.fbUrlLabel': { en: 'Facebook Page URL', bn: 'ফেসবুক পেজ লিংক' },
  'settings.fbUrlHint': {
    en: 'Full link to your store Facebook page.',
    bn: 'আপনার স্টোরের ফেসবুক পেজের সম্পূর্ণ লিংক।',
  },
  'settings.instaUrlLabel': { en: 'Instagram URL', bn: 'ইনস্টাগ্রাম লিংক' },
  'settings.instaUrlHint': {
    en: 'Link shown in footer social icons.',
    bn: 'ফুটার আইকনে দেখানোর জন্য ইনস্টাগ্রাম লিংক।',
  },
  'settings.tiktokUrlLabel': { en: 'TikTok Profile', bn: 'টিকটক প্রোফাইল' },
  'settings.tiktokUrlHint': {
    en: 'Short product video showcase profile URL.',
    bn: 'আপনার শপের টিকটক প্রোফাইল লিংক।',
  },
  'settings.youtubeUrlLabel': { en: 'YouTube Channel', bn: 'ইউটিউব চ্যানেল' },
  'settings.youtubeUrlHint': {
    en: 'Product unboxing & review channel URL.',
    bn: 'পণ্যের ভিডিও রিভিউ চ্যানেলের লিংক।',
  },
  'settings.pixelLabel': { en: 'Facebook Pixel ID', bn: 'ফেসবুক পিক্সেল আইডি' },
  'settings.pixelHint': {
    en: 'Numeric Meta Pixel ID for Facebook/Instagram ad tracking.',
    bn: 'ফেসবুক ও ইনস্টাগ্রাম অ্যাড ট্র্যাকিংয়ের জন্য ১৫-১৬ সংখ্যার পিক্সেল আইডি।',
  },
  'settings.pixelTip': {
    en: 'Fires PageView, AddToCart, InitiateCheckout, and Purchase events automatically for Meta Ads optimization.',
    bn: 'এটি বসালে ভিজিটর প্রোডাক্ট দেখলে, কার্টে নিলে বা অর্ডার করলে ফেসবুক অ্যাডস ম্যানেজার অটোমেটিক ডাটা পাবে।',
  },
  'settings.gaLabel': { en: 'Google Analytics 4 Measurement ID', bn: 'গুগল অ্যানালিটিক্স (GA4) আইডি' },
  'settings.gaHint': {
    en: 'Starts with G- (e.g. G-XXXXXXXXXX) for visitor & traffic analytics.',
    bn: 'ভিজিটর পরিসংখ্যানের জন্য G- দিয়ে শুরু হওয়া আইডি লিখুন।',
  },
  'settings.announcementLabel': { en: 'Storefront Header Announcement Bar', bn: 'ওয়েবসাইটের টপ ঘোষণা বার (Announcement Bar)' },
  'settings.announcementHint': {
    en: 'Short banner message shown at the very top of the website (leave blank to hide).',
    bn: 'স্টোরের একদম উপরে যে অফারের লেখা দেখাতে চান (বন্ধ রাখতে খালি রাখুন)।',
  },
  'settings.supplierTitle': {
    en: 'Supplier Order WhatsApp / SMS Templates',
    bn: 'সাপ্লায়ার অর্ডার হোয়াটসঅ্যাপ / মেসেজ টেমপ্লেট',
  },
  'settings.supplierDesc': {
    en: 'Configure the default message format when forwarding dropshipping orders to suppliers. Available placeholders: {order_number}, {product}, {qty}, {name}, {phone}, {address}.',
    bn: 'সাপ্লায়ারকে হোয়াটসঅ্যাপে অর্ডার পাঠানোর ডিফল্ট ফরম্যাট সেট করুন। ব্যবহারযোগ্য কোড: {order_number}, {product}, {qty}, {name}, {phone}, {address}।',
  },
  'settings.supplierTemplateLabel': { en: 'Supplier Message Template', bn: 'সাপ্লায়ার মেসেজ টেমপ্লেট' },
  'settings.supplierTemplateHint': {
    en: 'Keep variables inside curly braces like {order_number} so they auto-fill per order.',
    bn: 'অর্ডারের তথ্য অটো বসানোর জন্য {order_number} বা {product}-এর মতো কোডগুলো ঠিক রাখুন।',
  },
  'settings.supplierTemplateTip': {
    en: 'Used when clicking Copy / WhatsApp in Supplier Orders or Order Details to forward parcel dispatch instructions.',
    bn: 'অর্ডার ডিটেইলস বা সাপ্লায়ার অর্ডার থেকে "সাপ্লায়ারকে পাঠানোর তথ্য কপি" চাপলে এই টেমপ্লেট ব্যবহার হবে।',
  },

  'activity.emptyDesc': {
    en: 'Staff actions such as creating products, updating orders, or changing settings are logged here.',
    bn: 'স্টাফ লগইন, পণ্য যোগ বা অর্ডার পরিবর্তনের প্রতিটি কাজের লগ এখানে স্বয়ংক্রিয়ভাবে জমা হয়।',
  },

  'backup.tip': {
    en: 'Download a full JSON backup before clearing demo/test data or making bulk updates so you can restore anytime.',
    bn: 'বড় কোনো পরিবর্তন বা ডেটা রিসেট করার আগে একটি সম্পূর্ণ JSON ব্যাকআপ নামিয়ে সংরক্ষণ করে রাখা নিরাপদ।',
  },

  // Auto-Translate & Extra Guide
  'guide.whatToWrite': { en: 'What to enter:', bn: 'কী লিখবেন:' },
  'guide.exampleLabel': { en: 'Example', bn: 'উদাহরণ' },
  'guide.autoTranslateBtn': { en: 'Auto Translate', bn: 'স্বয়ংক্রিয় অনুবাদ' },
  'guide.viewEditTranslation': { en: 'View/Edit Translation', bn: 'অনুবাদ দেখুন/এডিট করুন' },
  'guide.translationSuccess': { en: 'Auto-translation successful!', bn: 'স্বয়ংক্রিয় অনুবাদ সফল হয়েছে।' },
  'guide.translationError': {
    en: 'Translation failed. You can edit it manually via View/Edit Translation.',
    bn: 'অনুবাদ করা যায়নি, পরে "অনুবাদ দেখুন/এডিট করুন" থেকে ঠিক করতে পারবেন।',
  },

  'productForm.videoTitle': { en: 'Product Video (YouTube Link)', bn: 'পণ্যের ভিডিও (YouTube লিংক)' },
  'productForm.videoTip': {
    en: 'Paste a YouTube product review, demo, or unboxing link (watch?v=, youtu.be/, shorts/, embed/). Customers will see a play thumbnail at the end of the product gallery.',
    bn: 'পণ্যের ভিডিও রিভিউ, ডেমো বা আনবক্সিংয়ের ইউটিউব লিংক দিন (watch?v=, youtu.be/, shorts/, embed সাপোর্ট করে)। কাস্টমাররা ছবির গ্যালারির শেষে প্লে আইকনসহ ভিডিওটি দেখতে পাবেন।',
  },
  'productForm.videoExample': {
    en: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ or https://youtu.be/dQw4w9WgXcQ',
    bn: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ অথবা https://youtu.be/dQw4w9WgXcQ',
  },
  'productForm.videoFieldLabel': { en: 'YouTube Video URL', bn: 'ইউটিউব ভিডিও URL' },
  'productForm.videoFieldHint': { en: 'Paste any YouTube watch, shorts, or embed URL (e.g. https://youtu.be/...)', bn: 'যেকোনো ইউটিউব লিংক (watch, shorts, embed বা youtu.be) দিন।' },
  'productForm.videoError': {
    en: 'Invalid YouTube URL. Supported: youtube.com/watch?v=, youtu.be/, youtube.com/shorts/, or embed/',
    bn: 'সঠিক YouTube লিংক দিন (youtube.com/watch?v=, youtu.be/, shorts অথবা embed)।',
  },
  'productForm.videoPreviewReady': { en: 'YouTube video preview verified', bn: 'ইউটিউব ভিডিও প্রিভিউ সফল' },
  'productForm.videoMigrationNotice': {
    en: 'Product saved, but the video link was not saved yet. Please run the video_url SQL migration in Supabase.',
    bn: 'পণ্যটি সেভ হয়েছে, তবে Supabase-এ video_url মাইগ্রেশন SQL না চালানো পর্যন্ত ভিডিও লিংক সংরক্ষিত হয়নি।',
  },
  'uploader.webpGuidance': {
    en: 'Upload any image. It is automatically converted to WebP, keeping your website fast and saving storage.',
    bn: 'যেকোনো ছবি আপলোড করুন। সিস্টেম স্বয়ংক্রিয়ভাবে WebP ফরম্যাটে ছোট করে সেভ করবে, ফলে ওয়েবসাইট দ্রুত থাকবে ও স্টোরেজ কম লাগবে।',
  },
  'uploader.sizeBadge': {
    en: 'Before {{orig}} → Now {{comp}}',
    bn: 'আগে {{orig}} → এখন {{comp}}',
  },

  // Special Campaigns Management
  'campaigns.title': { en: 'Special Campaigns', bn: 'বিশেষ ক্যাম্পেইন' },
  'campaigns.subtitle': {
    en: 'Manage the homepage "Special Campaign" promo card, schedule dates, and featured campaign products.',
    bn: 'হোমপেজের "বিশেষ ক্যাম্পেইন" কার্ডের ছবি, লেখা, সময়সীমা ও বিশেষ পণ্য পরিচালনা করুন।',
  },
  'campaigns.addNew': { en: 'New Campaign', bn: 'নতুন ক্যাম্পেইন' },
  'campaigns.addFirst': { en: 'Add First Campaign', bn: 'প্রথম ক্যাম্পেইন যোগ করুন' },
  'campaigns.editTitle': { en: 'Edit Campaign', bn: 'ক্যাম্পেইন এডিট করুন' },
  'campaigns.createTitle': { en: 'Create New Campaign', bn: 'নতুন ক্যাম্পেইন তৈরি করুন' },
  'campaigns.noneTitle': { en: 'No campaigns created yet', bn: 'এখনো কোনো ক্যাম্পেইন যোগ করা হয়নি' },
  'campaigns.noneDesc': {
    en: 'Create a special campaign to replace the homepage placeholder with your promo banner, offer details, and featured products.',
    bn: 'হোমপেজের "বিশেষ ক্যাম্পেইন" প্লেসহোল্ডার সরিয়ে আপনার অফারের ছবি, শিরোনাম ও বাছাইকৃত পণ্য দেখাতে প্রথম ক্যাম্পেইন যোগ করুন।',
  },
  'campaigns.migrationTitle': {
    en: 'Database setup needed for Campaigns',
    bn: 'ক্যাম্পেইন ব্যবহারের জন্য ডেটাবেস সেটআপ প্রয়োজন',
  },
  'campaigns.migrationDesc': {
    en: 'The campaigns tables are not created in your Supabase database yet. Once the one-time setup SQL is executed in Supabase SQL Editor, the "New Campaign" button will activate automatically. Your storefront remains unaffected.',
    bn: 'Supabase-এ এখনো campaigns টেবিল তৈরি হয়নি। Supabase SQL Editor-এ একবার সেটআপ SQL রান করলেই এই নোটিশ চলে যাবে এবং "নতুন ক্যাম্পেইন" বাটন চালু হয়ে যাবে।',
  },
  'campaigns.howToFixBtn': {
    en: 'How to fix',
    bn: 'কীভাবে ঠিক করব',
  },
  'campaigns.howToFixHide': {
    en: 'Hide guide',
    bn: 'নির্দেশিকা লুকান',
  },
  'campaigns.refreshCheckBtn': {
    en: 'Check again',
    bn: 'পুনরায় যাচাই করুন',
  },
  'campaigns.howToFixStep1': {
    en: 'Open your Supabase project Dashboard and click "SQL Editor" from the left sidebar.',
    bn: 'Supabase ড্যাশবোর্ড খুলে বাম পাশের মেনু থেকে "SQL Editor"-এ ক্লিক করুন।',
  },
  'campaigns.howToFixStep2': {
    en: 'Click "+ New query", paste the full Campaigns SQL script, and click "Run".',
    bn: '"+ New query"-তে ক্লিক করে সম্পূর্ণ ক্যাম্পেইন SQL কোডটি পেস্ট করুন এবং "Run" বাটনে ক্লিক করুন।',
  },
  'campaigns.howToFixStep3': {
    en: 'Wait until you see "Success. No rows returned" in the bottom result panel.',
    bn: 'নিচে "Success. No rows returned" বার্তা না আসা পর্যন্ত কয়েক সেকেন্ড অপেক্ষা করুন।',
  },
  'campaigns.howToFixStep4': {
    en: 'Return to this page and click "Check again" or refresh the browser.',
    bn: 'এরপর এই পেজে ফিরে "পুনরায় যাচাই করুন" বাটনে ক্লিক করুন অথবা পেজটি রিফ্রেশ করুন।',
  },
  'campaigns.priorityHint': {
    en: 'The top active campaign (within valid start/end dates) is displayed in the homepage "Special Campaign" section. Drag or use arrows to reorder.',
    bn: 'সক্রিয় ও মেয়াদের ভেতর থাকা প্রথম ক্যাম্পেইনটি হোমপেজের "বিশেষ ক্যাম্পেইন" সেকশনে দেখানো হয়। ক্রম বদলাতে ড্র্যাগ করুন বা তীর চিহ্ন ব্যবহার করুন।',
  },
  'campaigns.statusActive': { en: 'Active', bn: 'সক্রিয়' },
  'campaigns.statusInactive': { en: 'Inactive', bn: 'নিষ্ক্রিয়' },
  'campaigns.statusScheduled': { en: 'Scheduled', bn: 'আসন্ন (নির্ধারিত)' },
  'campaigns.statusExpired': { en: 'Expired', bn: 'মেয়াদোত্তীর্ণ' },
  'campaigns.alwaysActive': { en: 'No expiry (Always valid)', bn: 'কোনো মেয়াদ নেই (সর্বদা সচল)' },
  'campaigns.startsFrom': { en: 'From {{date}}', bn: 'শুরু: {{date}}' },
  'campaigns.endsOn': { en: 'Until {{date}}', bn: 'শেষ: {{date}}' },
  'campaigns.linkedProductsCount': { en: '{{count}} products', bn: '{{count}}টি পণ্য' },
  'campaigns.noProductsLinked': { en: 'No products linked', bn: 'কোনো পণ্য যুক্ত নেই' },
  'campaigns.moveUp': { en: 'Move up', bn: 'উপরে নিন' },
  'campaigns.moveDown': { en: 'Move down', bn: 'নিচে নিন' },
  'campaigns.editBtn': { en: 'Edit', bn: 'এডিট' },
  'campaigns.deleteBtn': { en: 'Delete', bn: 'ডিলিট' },
  'campaigns.deleteTitle': { en: 'Delete this campaign?', bn: 'ক্যাম্পেইনটি ডিলিট করবেন?' },
  'campaigns.deleteMsg': {
    en: 'This will remove the campaign and unlink its products. Storefront products will not be deleted.',
    bn: 'এটি ক্যাম্পেইনটি এবং এর সাথে যুক্ত পণ্যের তালিকা মুছে ফেলবে। মূল প্রোডাক্ট ডিলিট হবে না।',
  },
  'campaigns.saveBtn': { en: 'Save Campaign', bn: 'ক্যাম্পেইন সেভ করুন' },
  'campaigns.updateBtn': { en: 'Update Campaign', bn: 'ক্যাম্পেইন আপডেট করুন' },

  // Form Fields & Tooltips
  'campaigns.labelField': { en: 'Small Label / Tag', bn: 'ছোট লেবেল / ট্যাগ' },
  'campaigns.labelTip': {
    en: 'Short eyebrow tag shown just above the campaign headline on the homepage.',
    bn: 'হোমপেজ কার্ডে শিরোনামের ঠিক উপরে ছোট হাইলাইট ট্যাগ হিসেবে দেখাবে।',
  },
  'campaigns.labelExample': { en: 'Special Campaign or Eid Mega Offer', bn: 'বিশেষ ক্যাম্পেইন অথবা ঈদ মেগা অফার' },
  'campaigns.titleField': { en: 'Campaign Title', bn: 'ক্যাম্পেইন শিরোনাম' },
  'campaigns.titleTip': {
    en: 'Main headline displayed prominently on the homepage campaign card.',
    bn: 'হোমপেজের বিশেষ ক্যাম্পেইন কার্ডে বড় শিরোনাম হিসেবে দেখাবে।',
  },
  'campaigns.titleWhatToWrite': {
    en: 'Write a clear, catchy headline summarizing your offer.',
    bn: 'ক্রেতার দৃষ্টি আকর্ষণ করে এমন সংক্ষিপ্ত ও স্পষ্ট অফার শিরোনাম লিখুন।',
  },
  'campaigns.titleExample': {
    en: 'Unlock Free Nationwide Delivery or Up to 35% Off Gadgets',
    bn: 'সারা দেশে ফ্রি ডেলিভারি উপভোগ করুন অথবা শীতকালীন গ্যাজেট মেলা',
  },
  'campaigns.descField': { en: 'Description', bn: 'বিবরণ' },
  'campaigns.descTip': {
    en: 'Short supporting details below the title explaining terms or offer benefits.',
    bn: 'শিরোনামের নিচে অফারের সুবিধা বা শর্ত সংক্ষেপে লিখুন।',
  },
  'campaigns.descExample': {
    en: 'Order ৳3,000 or more and enjoy free express delivery nationwide.',
    bn: '৳৩,০০০ বা তার বেশি অর্ডারে ঢাকার ভেতরে ২৪-৪৮ ঘণ্টা ও সারা দেশে ডেলিভারি ফ্রি।',
  },
  'campaigns.imageField': { en: 'Campaign Photo / Banner', bn: 'ক্যাম্পেইনের ছবি / ব্যানার' },
  'campaigns.imageTip': {
    en: 'Recommended landscape 16:10 photo (approx. 1040×650 px). Images are automatically converted to fast WebP format.',
    bn: 'লম্বাটে-চওড়া ১৬:১০ অনুপাতের ছবি (যেমন: ১০৪০×৬৫০ px) দিলে কার্ডে নিখুঁত দেখাবে। যেকোনো ছবি আপলোড করলে অটো WebP হয়ে যাবে।',
  },
  'campaigns.imageDirectUrl': { en: 'Or Direct Image URL', bn: 'অথবা সরাসরি ছবির লিংক (URL)' },
  'campaigns.imageDirectUrlHint': {
    en: 'Optional: paste an https:// image link instead of uploading a file.',
    bn: 'ফাইল আপলোড না করলে সরাসরি https:// ছবির লিংক বসাতে পারেন।',
  },
  'campaigns.buttonTextField': { en: 'Button Text', bn: 'বাটনের লেখা' },
  'campaigns.buttonTextTip': {
    en: 'Call-to-action label shown on the orange button inside the campaign card.',
    bn: 'ক্যাম্পেইন কার্ডের কমলা বাটনে যে লেখাটি দেখাবে (খালি রাখলে ডিফল্ট "অফারগুলো দেখুন" দেখাবে)।',
  },
  'campaigns.buttonTextExample': { en: 'Shop Deals Now', bn: 'অফারগুলো দেখুন' },
  'campaigns.buttonLinkField': { en: 'Button Destination Link', bn: 'বাটনের লিংক (গন্তব্য)' },
  'campaigns.buttonLinkTip': {
    en: 'Enter an internal page path (like /shop?on_sale=true or /category/earbuds) or full https:// link. Leave blank to auto-open linked products (or /shop?on_sale=true).',
    bn: 'ভেতরের পেজের পাথ (/shop?on_sale=true বা /category/earbuds) অথবা সম্পূর্ণ https:// লিংক দিন। খালি রাখলে যুক্ত পণ্যগুলোর পেজ (অথবা /shop?on_sale=true) খুলবে।',
  },
  'campaigns.buttonLinkExample': { en: '/shop?on_sale=true', bn: '/shop?on_sale=true বা /product/slug' },
  'campaigns.activeToggle': { en: 'Active on Storefront', bn: 'স্টোরফ্রন্টে সক্রিয় রাখুন' },
  'campaigns.activeTip': {
    en: 'Turn off to pause this campaign without deleting it.',
    bn: 'বন্ধ করলে ক্যাম্পেইনটি ডিলিট না হয়েই ওয়েবসাইটে দেখা যাওয়া বন্ধ থাকবে।',
  },
  'campaigns.startsAtField': { en: 'Start Date & Time', bn: 'শুরুর তারিখ ও সময়' },
  'campaigns.startsAtTip': {
    en: 'Optional: schedule when this campaign becomes visible automatically (DD/MM/YYYY).',
    bn: 'ঐচ্ছিক: কবে থেকে ক্যাম্পেইনটি স্বয়ংক্রিয়ভাবে চালু হবে (দিন/মাস/সাল ফরম্যাটে)। খালি রাখলে সাথে সাথে শুরু হবে।',
  },
  'campaigns.endsAtField': { en: 'End Date & Time', bn: 'শেষ হওয়ার তারিখ ও সময়' },
  'campaigns.endsAtTip': {
    en: 'Optional: campaign hides automatically after this date & time (DD/MM/YYYY).',
    bn: 'ঐচ্ছিক: এই তারিখ ও সময় পার হলে ক্যাম্পেইনটি ওয়েবসাইট থেকে স্বয়ংক্রিয়ভাবে বন্ধ হয়ে যাবে। খালি রাখলে মেয়াদ থাকবে না।',
  },
  'campaigns.timeOptional': { en: 'Time (optional)', bn: 'সময় (ঐচ্ছিক)' },
  'campaigns.productsField': { en: 'Campaign Products', bn: 'ক্যাম্পেইনের পণ্য বাছাই করুন' },
  'campaigns.productsTip': {
    en: 'Select products to feature with this campaign. They appear beneath the promo card on Home and in the campaign collection page. Reorder anytime.',
    bn: 'এই ক্যাম্পেইনের সাথে যে পণ্যগুলো দেখাতে চান সেগুলো সার্চ করে বাছাই করুন। হোমপেজে কার্ডের নিচে ও ক্যাম্পেইন লিংকে এই পণ্যগুলো দেখাবে।',
  },
  'campaigns.productsSearchPlaceholder': {
    en: 'Search products by name or SKU...',
    bn: 'পণ্যের নাম বা SKU লিখে খুঁজুন...',
  },
  'campaigns.selectedProductsLabel': { en: 'Selected Products Order', bn: 'বাছাইকৃত পণ্যের তালিকা ও ক্রম' },
  'campaigns.noProductsSelected': {
    en: 'No products selected yet. Pick products from the catalog below.',
    bn: 'এখনো কোনো পণ্য বাছাই করা হয়নি। নিচের তালিকা থেকে পণ্য যোগ করুন।',
  },
  'campaigns.addProduct': { en: 'Add', bn: 'যোগ করুন' },
  'campaigns.addedProduct': { en: 'Added', bn: 'যুক্ত আছে' },
  'campaigns.removeProduct': { en: 'Remove product', bn: 'বাদ দিন' },
  'campaigns.allProductsLabel': { en: 'Available Products', bn: 'উপলব্ধ পণ্য সমূহ' },

  // Validation & Toasts
  'campaigns.errTitleRequired': {
    en: 'Campaign title is required.',
    bn: 'ক্যাম্পেইনের শিরোনাম লেখা আবশ্যক।',
  },
  'campaigns.errInvalidLink': {
    en: 'Enter a valid path starting with "/" (e.g. /shop?on_sale=true) or full https:// URL.',
    bn: 'সঠিক লিংক দিন: "/" দিয়ে শুরু হওয়া পাথ (যেমন /shop?on_sale=true) অথবা সঠিক https:// URL।',
  },
  'campaigns.errInvalidImageUrl': {
    en: 'Enter a valid image URL starting with https:// or /.',
    bn: 'সঠিক ছবির URL দিন (https:// অথবা / দিয়ে শুরু হতে হবে)।',
  },
  'campaigns.errEndBeforeStart': {
    en: 'End date & time must be after the start date & time.',
    bn: 'শেষ হওয়ার তারিখ ও সময় অবশ্যই শুরুর তারিখ ও সময়ের পর হতে হবে।',
  },
  'campaigns.toastCreated': { en: 'Campaign created successfully', bn: 'নতুন ক্যাম্পেইন সফলভাবে তৈরি হয়েছে' },
  'campaigns.toastUpdated': { en: 'Campaign updated successfully', bn: 'ক্যাম্পেইন সফলভাবে আপডেট হয়েছে' },
  'campaigns.toastDeleted': { en: 'Campaign deleted', bn: 'ক্যাম্পেইন ডিলিট করা হয়েছে' },
  'campaigns.toastToggled': { en: 'Campaign status updated', bn: 'ক্যাম্পেইন স্ট্যাটাস আপডেট হয়েছে' },
  'campaigns.toastReordered': { en: 'Campaign order updated', bn: 'ক্যাম্পেইনের ক্রম আপডেট হয়েছে' },
};


