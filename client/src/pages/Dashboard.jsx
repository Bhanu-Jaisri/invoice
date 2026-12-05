import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Plus, Search, FileText, Trash2, XCircle, Pencil, FileCheck, ShoppingBag, TrendingUp, Calendar, BookOpen, CreditCard, FileUp, Tag, Check, CheckCircle, AlertCircle, Filter, ArrowUpRight, ArrowDownRight, Download, FileSpreadsheet, CheckSquare, Square, Loader2, X, SlidersHorizontal, User, MapPin, RotateCcw, Building2 } from 'lucide-react';
import { extractCityFromAddress, toTitleCase, exportReportToWord, exportReportToExcel, exportMultiReportToWord, exportMultiReportToExcel, exportElementToA4Pdf } from '../utils/cityAndExportUtils';

const toYYYYMMDD = (val) => {
    if (!val) return '';
    if (typeof val === 'string') {
        const cleanStr = val.split('T')[0].trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(cleanStr)) {
            return cleanStr;
        }
        if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(cleanStr)) {
            const parts = cleanStr.split(/[-/]/);
            return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
    }
    const d = new Date(val);
    if (isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

const formatDate = (dateString) => {
    const cleanStr = toYYYYMMDD(dateString);
    if (!cleanStr) return '';
    const parts = cleanStr.split('-');
    if (parts.length === 3) {
        const [yyyy, mm, dd] = parts;
        return `${dd}-${mm}-${yyyy}`;
    }
    return cleanStr;
};

// Formats order number for dashboard display (e.g. "OD/22062026/01" -> "01", "02", "03")
const formatShortOrderNumber = (orderNumber) => {
    if (!orderNumber) return '-';
    const str = String(orderNumber).trim();
    const slashParts = str.split('/');
    if (slashParts.length > 1) {
        const lastPart = slashParts[slashParts.length - 1].trim();
        const num = parseInt(lastPart, 10);
        if (!isNaN(num)) return num < 10 ? `0${num}` : String(num);
        return lastPart;
    }
    const dashParts = str.split(/[-_]/);
    if (dashParts.length > 1) {
        const lastPart = dashParts[dashParts.length - 1].trim();
        const num = parseInt(lastPart, 10);
        if (!isNaN(num)) return num < 10 ? `0${num}` : String(num);
        return lastPart;
    }
    const num = parseInt(str, 10);
    if (!isNaN(num)) return num < 10 ? `0${num}` : String(num);
    return str;
};

const getTodayDateString = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

const formatMonthYear = (ymString) => {
    if (!ymString || typeof ymString !== 'string') return '';
    const cleanStr = ymString.trim().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(cleanStr)) return ymString;
    const [y, m] = cleanStr.split('-');
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const mIdx = parseInt(m, 10) - 1;
    return `${monthNames[mIdx] || m} ${y}`;
};

const TYPE_LABELS = {
    'invoices': 'Sales Invoices',
    'received-invoices': 'Received Invoices (Purchases)',
    'quotations': 'Quotations',
    'orders': 'Order Forms'
};

const TYPE_TITLES = {
    'invoices': 'SALES TAX INVOICES REPORT',
    'received-invoices': 'RECEIVED INVOICES (PURCHASES) REPORT',
    'quotations': 'QUOTATIONS REPORT',
    'orders': 'ORDER FORMS REPORT'
};

const COLUMN_CONFIGS = {
    'invoices': [
        { key: 'invoice_number', label: 'Invoice #', default: true },
        { key: 'invoice_date', label: 'Invoice Date', default: true },
        { key: 'customer_name', label: 'Customer Name', default: true },
        { key: 'city', label: 'City', default: true },
        { key: 'customer_mobile', label: 'Customer Mobile', default: false },
        { key: 'customer_email', label: 'Customer Email', default: false },
        { key: 'gstin', label: 'Customer GSTIN', default: true },
        { key: 'customer_address', label: 'Customer Address', default: false },
        { key: 'subtotal', label: 'Subtotal (₹)', default: false },
        { key: 'cgst_amount', label: 'CGST Amount (₹)', default: true },
        { key: 'sgst_amount', label: 'SGST Amount (₹)', default: true },
        { key: 'igst_amount', label: 'IGST Amount (₹)', default: true },
        { key: 'total_gst', label: 'Total GST (₹)', default: true },
        { key: 'round_off', label: 'Round Off (₹)', default: false },
        { key: 'total_amount', label: 'Total Amount (₹)', default: true },
        { key: 'status', label: 'Status', default: true }
    ],
    'received-invoices': [
        { key: 'invoice_date', label: 'Invoice Date', default: true },
        { key: 'vendor_name', label: 'Vendor / Supplier Name', default: true },
        { key: 'city', label: 'City', default: true },
        { key: 'vendor_gstin', label: 'Vendor GSTIN', default: true },
        { key: 'vendor_email', label: 'Vendor Email', default: false },
        { key: 'vendor_address', label: 'Vendor Address', default: false },
        { key: 'invoice_number', label: 'Invoice / Bill #', default: true },
        { key: 'has_gst', label: 'GST Option', default: true },
        { key: 'gst_rate', label: 'GST Rate (%)', default: false },
        { key: 'cgst_amount', label: 'CGST Amount (₹)', default: true },
        { key: 'sgst_amount', label: 'SGST Amount (₹)', default: true },
        { key: 'gst_amount', label: 'Total GST Claimable (₹)', default: true },
        { key: 'total_amount', label: 'Total Purchase Amount (₹)', default: true },
        { key: 'notes', label: 'Notes / Remarks', default: false }
    ],
    'quotations': [
        { key: 'quotation_number', label: 'Quotation #', default: true },
        { key: 'quotation_date', label: 'Date', default: true },
        { key: 'customer_name', label: 'Customer Name', default: true },
        { key: 'city', label: 'City', default: true },
        { key: 'customer_mobile', label: 'Mobile', default: true },
        { key: 'customer_email', label: 'Email', default: false },
        { key: 'gstin', label: 'GSTIN', default: false },
        { key: 'customer_address', label: 'Address', default: false },
        { key: 'item_type', label: 'Item Type', default: true },
        { key: 'quantity', label: 'Quantity', default: true },
        { key: 'price_per_unit', label: 'Price/Unit', default: true },
        { key: 'total_amount', label: 'Total Amount (₹)', default: true },
        { key: 'approval_status', label: 'Approval Status', default: true }
    ],
    'orders': [
        { key: 'order_number', label: 'Order #', default: true },
        { key: 'bill_number', label: 'Bill #', default: true },
        { key: 'order_date', label: 'Order Date', default: true },
        { key: 'customer_name', label: 'Customer Name', default: true },
        { key: 'city', label: 'City', default: true },
        { key: 'customer_mobile', label: 'Mobile', default: true },
        { key: 'customer_email', label: 'Email', default: false },
        { key: 'gstin', label: 'GSTIN', default: false },
        { key: 'customer_address', label: 'Address', default: false },
        { key: 'item_type', label: 'Item Type', default: true },
        { key: 'size', label: 'Size', default: true },
        { key: 'slip_number', label: 'Slip #', default: true },
        { key: 'quantity', label: 'Quantity', default: true },
        { key: 'price_per_unit', label: 'Price/Unit', default: true },
        { key: 'total_amount', label: 'Total Amount (₹)', default: true },
        { key: 'has_gst', label: 'GST Type', default: true },
        { key: 'approval_status', label: 'Approval Status', default: true },
        { key: 'delivery_status', label: 'Delivery Status', default: true },
        { key: 'payment_status', label: 'Payment Status', default: true },
        { key: 'advance_amount', label: 'Advance Amount (₹)', default: true }
    ]
};

const isOrderPaymentCompleted = (order) => {
    if (!order) return false;
    const s = String(order.payment_status || '').toLowerCase().trim();
    if (s === 'payment completed' || s === 'completed' || s === 'fully paid' || s === 'full payment') return true;
    const total = parseFloat(order.total_amount || 0);
    const paid = parseFloat(order.payment_amount || 0);
    if (total > 0 && paid >= total) return true;
    return false;
};

const getOrderPaymentDisplayStatus = (order) => {
    return isOrderPaymentCompleted(order) ? 'Payment Completed' : 'Payment Pending';
};

const Dashboard = () => {
    const location = useLocation();
    const [invoices, setInvoices] = useState([]);
    const [quotations, setQuotations] = useState([]);
    const [orders, setOrders] = useState([]);
    const [receivedInvoices, setReceivedInvoices] = useState([]);
    const [activeTab, setActiveTab] = useState(() => location.state?.activeTab || 'overview');
    const [loading, setLoading] = useState(true);

    // Order Form search & filters
    const [orderSearch, setOrderSearch] = useState('');
    const [orderPricingFilter, setOrderPricingFilter] = useState('ALL'); // 'ALL' or 'MISSING'
    const [orderStatusFilter, setOrderStatusFilter] = useState('ALL'); // 'ALL', 'ACTIVE', 'PENDING', 'DELIVERED', 'PAY_PENDING', 'PAY_COMPLETED', 'MISSING'
    const [orderCategoryFilter, setOrderCategoryFilter] = useState('ALL'); // 'ALL', 'Daily Calendar', 'Monthly Calendar', 'Dairy', 'Other'

    // Shared helpers for extracting items & matching Item Type / Category across orders & quotations
    const getItemTypeLabel = (it) => {
        if (!it) return '';
        return String(it.item_type || it.item_category || it.custom_item_type || '').trim();
    };

    const getDocumentItems = (doc) => {
        if (!doc) return [];
        if (Array.isArray(doc.items) && doc.items.length > 0) {
            return doc.items;
        }
        if (doc.item_type || doc.quantity || doc.price_per_unit || doc.size || doc.slip_number) {
            return [{
                item_type: doc.item_type,
                size: doc.size,
                slip_number: doc.slip_number,
                quantity: doc.quantity,
                unit: doc.unit,
                price_per_unit: doc.price_per_unit,
                amount: doc.total_amount
            }];
        }
        return [];
    };

    const getDocumentItemTypesList = (doc) => {
        return getDocumentItems(doc).map(getItemTypeLabel).filter(Boolean);
    };

    const getDocumentItemTypesText = (doc) => {
        const list = getDocumentItemTypesList(doc);
        if (list.length > 0) return list.join(', ');
        return doc?.item_type || '';
    };

    const doesSingleItemTypeMatch = (val, catFilter) => {
        if (!catFilter || catFilter === 'ALL' || !String(catFilter).trim()) return true;
        const norm = String(catFilter).toLowerCase().trim();
        if (!val) return norm === 'others' || norm === 'other';
        const v = String(val).toLowerCase().trim();
        if (norm === 'daily calendar' || norm === 'daily') {
            return v.includes('daily');
        }
        if (norm === 'monthly calendar' || norm === 'monthly') {
            return v.includes('monthly');
        }
        if (norm === 'dairy' || norm === 'diary') {
            return v.includes('dairy') || v.includes('diary');
        }
        if (norm === 'others' || norm === 'other') {
            return !v.includes('daily') && !v.includes('monthly') && !v.includes('dairy') && !v.includes('diary');
        }
        return v.includes(norm);
    };

    // Helper to test if an order/quotation has a given category or item type
    const doesOrderMatchCategory = (order, catFilter) => {
        if (!catFilter || catFilter === 'ALL' || !String(catFilter).trim()) return true;
        const docItems = getDocumentItems(order);
        if (docItems.length > 0) {
            return docItems.some(it => doesSingleItemTypeMatch(getItemTypeLabel(it), catFilter));
        }
        return doesSingleItemTypeMatch(order?.item_type, catFilter);
    };

    // Delivery modal state
    const [deliveryModal, setDeliveryModal] = useState(null); // { order } | null
    const [deliveredQty, setDeliveredQty] = useState('');

    // Order Payment & Bill Number modal state
    const [orderPaymentModal, setOrderPaymentModal] = useState(null); // order object
    const [paymentModalStatus, setPaymentModalStatus] = useState('Payment Pending'); // 'Payment Pending' | 'Payment Completed'
    const [paymentModalBillNo, setPaymentModalBillNo] = useState('');
    const [paymentModalAmount, setPaymentModalAmount] = useState('');
    const [savingOrderPayment, setSavingOrderPayment] = useState(false);

    // Dedicated Bill Number Quick Modal
    const [orderBillModal, setOrderBillModal] = useState(null);
    const [orderBillInput, setOrderBillInput] = useState('');
    const [savingBillNumber, setSavingBillNumber] = useState(false);

    // Year & Month Filter state for GST Settlement
    const currentYear = new Date().getFullYear();
    const [selectedYear, setSelectedYear] = useState(String(currentYear));
    const [selectedMonth, setSelectedMonth] = useState('ALL');

    // Custom Column Export State (supports single or multi-type selection into a single file)
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [selectedReportTypes, setSelectedReportTypes] = useState(['invoices']); // e.g. ['invoices', 'received-invoices', 'orders']
    const [activeColumnConfigType, setActiveColumnConfigType] = useState('invoices');
    const [selectedColumnsByType, setSelectedColumnsByType] = useState({
        'invoices': (COLUMN_CONFIGS['invoices'] || []).filter(c => c.default).map(c => c.key),
        'received-invoices': (COLUMN_CONFIGS['received-invoices'] || []).filter(c => c.default).map(c => c.key),
        'quotations': (COLUMN_CONFIGS['quotations'] || []).filter(c => c.default).map(c => c.key),
        'orders': (COLUMN_CONFIGS['orders'] || []).filter(c => c.default).map(c => c.key)
    });
    const [generatingPdf, setGeneratingPdf] = useState(false);
    const [exportCustomerFilter, setExportCustomerFilter] = useState('');
    const [exportCityFilter, setExportCityFilter] = useState('');
    const [exportAddressFilter, setExportAddressFilter] = useState('');
    const [exportItemTypeFilter, setExportItemTypeFilter] = useState(''); // '' = all, or 'Daily Calendar', 'Monthly Calendar', 'Dairy', 'Other', or custom text
    const [exportItemSplitMode, setExportItemSplitMode] = useState('per_item'); // 'per_item' (1 row per item) | 'combined' (1 row per order)
    // Date & Month filter state for Custom Column Export
    const [exportDateFilterMode, setExportDateFilterMode] = useState('all'); // 'all', 'month', 'date', 'range'
    const [exportMonthFilter, setExportMonthFilter] = useState(''); // 'YYYY-MM'
    const [exportSingleDateFilter, setExportSingleDateFilter] = useState(''); // 'YYYY-MM-DD'
    const [exportStartDateFilter, setExportStartDateFilter] = useState(''); // 'YYYY-MM-DD'
    const [exportEndDateFilter, setExportEndDateFilter] = useState(''); // 'YYYY-MM-DD'

    const openExportModal = (type = 'invoices') => {
        const rType = type === 'overview' ? 'invoices' : type;
        setSelectedReportTypes([rType]);
        setActiveColumnConfigType(rType);
        setExportCustomerFilter('');
        setExportCityFilter('');
        setExportAddressFilter('');
        setExportItemTypeFilter(rType === 'orders' && orderCategoryFilter !== 'ALL' ? orderCategoryFilter : '');
        setExportItemSplitMode('per_item');
        setExportDateFilterMode('all');
        setExportMonthFilter('');
        setExportSingleDateFilter('');
        setExportStartDateFilter('');
        setExportEndDateFilter('');
        setIsExportModalOpen(true);
    };

    const toggleReportType = (type) => {
        setSelectedReportTypes(prev => {
            if (prev.includes(type)) {
                if (prev.length === 1) return prev; // Keep at least one type selected
                const next = prev.filter(t => t !== type);
                if (activeColumnConfigType === type) {
                    setActiveColumnConfigType(next[0]);
                }
                return next;
            } else {
                setActiveColumnConfigType(type);
                return [...prev, type];
            }
        });
    };

    const toggleColumnForType = (type, key) => {
        setSelectedColumnsByType(prev => {
            const current = prev[type] || [];
            const updated = current.includes(key) ? current.filter(k => k !== key) : [...current, key];
            return { ...prev, [type]: updated };
        });
    };

    const selectAllColumnsForType = (type) => {
        const configs = COLUMN_CONFIGS[type] || [];
        setSelectedColumnsByType(prev => ({
            ...prev,
            [type]: configs.map(c => c.key)
        }));
    };

    const deselectAllColumnsForType = (type) => {
        setSelectedColumnsByType(prev => ({
            ...prev,
            [type]: []
        }));
    };

    const getCellValue = (item, key, type) => {
        switch (key) {
            case 'invoice_number': return item.invoice_number || item.bill_number || '-';
            case 'bill_number': return item.bill_number || '-';
            case 'quotation_number': return item.quotation_number || '-';
            case 'order_number': return formatShortOrderNumber(item.order_number);
            case 'invoice_date':
            case 'quotation_date':
            case 'order_date': return item.invoice_date || item.quotation_date || item.order_date ? formatDate(item.invoice_date || item.quotation_date || item.order_date) : '-';
            case 'customer_name': return item.customer_name || '-';
            case 'vendor_name': return item.vendor_name || '-';
            case 'city': return getItemCity(item, type) || '-';
            case 'customer_mobile': return item.customer_mobile || item.mobile || '-';
            case 'customer_email': return item.customer_email || item.email || '-';
            case 'vendor_email': return item.vendor_email || '-';
            case 'gstin': return item.gstin || '-';
            case 'vendor_gstin': return item.vendor_gstin || '-';
            case 'customer_address': return item.customer_address || '-';
            case 'vendor_address': return item.vendor_address || '-';
            case 'subtotal': return parseFloat(item.subtotal || 0).toFixed(2);
            case 'cgst_amount': {
                if (type === 'received-invoices') {
                    const gst = item.has_gst ? parseFloat(item.gst_amount || 0) : 0;
                    return (gst / 2).toFixed(2);
                }
                return parseFloat(item.cgst_amount || 0).toFixed(2);
            }
            case 'sgst_amount': {
                if (type === 'received-invoices') {
                    const gst = item.has_gst ? parseFloat(item.gst_amount || 0) : 0;
                    return (gst - parseFloat((gst / 2).toFixed(2))).toFixed(2);
                }
                return parseFloat(item.sgst_amount || 0).toFixed(2);
            }
            case 'igst_amount': return parseFloat(item.igst_amount || 0).toFixed(2);
            case 'total_gst':
            case 'gst_amount': {
                if (type === 'received-invoices') {
                    return item.has_gst ? parseFloat(item.gst_amount || 0).toFixed(2) : '0.00';
                }
                const cgst = parseFloat(item.cgst_amount || 0);
                const sgst = parseFloat(item.sgst_amount || 0);
                const igst = parseFloat(item.igst_amount || 0);
                return (cgst + sgst + igst).toFixed(2);
            }
            case 'has_gst': return item.has_gst ? 'With GST' : 'Without GST';
            case 'gst_rate': return item.has_gst ? `${item.gst_rate || 0}%` : '0%';
            case 'round_off': return parseFloat(item.round_off || 0).toFixed(2);
            case 'total_amount': return parseFloat(item.total_amount || 0).toFixed(2);
            case 'status': return item.status || 'Active';
            case 'item_type': {
                if (type === 'orders' || type === 'quotations') {
                    const docItems = getDocumentItems(item);
                    if (docItems.length > 0) {
                        const labels = docItems.map(it => getItemTypeLabel(it) || '-');
                        return labels.join(', ');
                    }
                }
                return item.item_type || '-';
            }
            case 'size': {
                if (type === 'orders' || type === 'quotations') {
                    const docItems = getDocumentItems(item);
                    if (docItems.length > 1) {
                        const hasAny = docItems.some(it => it.size && String(it.size).trim() !== '');
                        return hasAny ? docItems.map(it => (it.size && String(it.size).trim()) || '-').join(', ') : '-';
                    }
                    if (docItems.length === 1) return docItems[0].size || item.size || '-';
                }
                return item.size || '-';
            }
            case 'slip_number': {
                if (type === 'orders' || type === 'quotations') {
                    const docItems = getDocumentItems(item);
                    if (docItems.length > 1) {
                        const hasAny = docItems.some(it => it.slip_number && String(it.slip_number).trim() !== '');
                        return hasAny ? docItems.map(it => (it.slip_number && String(it.slip_number).trim()) || '-').join(', ') : '-';
                    }
                    if (docItems.length === 1) return docItems[0].slip_number || item.slip_number || '-';
                }
                return item.slip_number || '-';
            }
            case 'quantity': {
                if (type === 'orders' || type === 'quotations') {
                    const docItems = getDocumentItems(item);
                    if (docItems.length > 1) {
                        const qtys = docItems.map(it => parseFloat(it.quantity || 0) || 0);
                        const totalQty = qtys.reduce((sum, q) => sum + q, 0);
                        return `${qtys.join(', ')} (Total: ${totalQty})`;
                    }
                    if (docItems.length === 1) {
                        const q = docItems[0].quantity ?? item.quantity;
                        return q !== undefined && q !== null && q !== '' ? q.toString() : '-';
                    }
                }
                return item.quantity !== undefined && item.quantity !== null ? item.quantity.toString() : '-';
            }
            case 'unit': {
                if (type === 'orders' || type === 'quotations') {
                    const docItems = getDocumentItems(item);
                    if (docItems.length > 1) {
                        return docItems.map(it => it.unit || '1').join(', ');
                    }
                    if (docItems.length === 1) return docItems[0].unit || item.unit || '1';
                }
                return item.unit || '1';
            }
            case 'price_per_unit': {
                if (type === 'orders' || type === 'quotations') {
                    const docItems = getDocumentItems(item);
                    if (docItems.length > 1) {
                        const hasAny = docItems.some(it => it.price_per_unit !== undefined && it.price_per_unit !== null && it.price_per_unit !== '' && parseFloat(it.price_per_unit) > 0);
                        return hasAny
                            ? docItems.map(it => (it.price_per_unit !== undefined && it.price_per_unit !== null && it.price_per_unit !== '' ? parseFloat(it.price_per_unit).toFixed(2) : '-')).join(', ')
                            : '-';
                    }
                    if (docItems.length === 1) {
                        const p = docItems[0].price_per_unit ?? item.price_per_unit;
                        return p ? parseFloat(p).toFixed(2) : '-';
                    }
                }
                return item.price_per_unit ? parseFloat(item.price_per_unit).toFixed(2) : '-';
            }
            case 'approval_status': return item.approval_status || 'Pending';
            case 'delivery_status': return item.delivery_status || 'Not Delivered';
            case 'payment_status': {
                if (type === 'orders') return getOrderPaymentDisplayStatus(item);
                return item.payment_status || 'Not Received';
            }
            case 'advance_amount': {
                if (item._isSubItemRow) return '';
                return item.advance_amount ? parseFloat(item.advance_amount).toFixed(2) : '0.00';
            }
            case 'notes': return item.notes || '-';
            default: return item[key] ? String(item[key]) : '-';
        }
    };

    const getItemPartyName = (item, type) => {
        if (!item) return '';
        if (type === 'received-invoices') return item.vendor_name || '';
        return item.customer_name || '';
    };

    const getItemAddress = (item, type) => {
        if (!item) return '';
        if (type === 'received-invoices') return item.vendor_address || '';
        return item.customer_address || item.billing_address || '';
    };

    const getItemCity = (item, type) => {
        if (!item) return '';
        if (item.city) return toTitleCase(item.city);
        const addr = getItemAddress(item, type);
        return extractCityFromAddress(addr);
    };

    const getItemDate = (item, type) => {
        if (!item) return '';
        const raw = item.invoice_date || item.quotation_date || item.order_date || item.created_at;
        return toYYYYMMDD(raw);
    };

    const getRawExportItems = (type) => {
        if (type === 'invoices') return invoices;
        if (type === 'received-invoices') return receivedInvoices;
        if (type === 'quotations') return quotations;
        if (type === 'orders') return orders;
        return [];
    };

    const getTargetExportItems = (type) => {
        const raw = getRawExportItems(type);
        const custFilter = exportCustomerFilter.trim().toLowerCase();
        const cityFilter = exportCityFilter.trim().toLowerCase();
        const itemFilter = exportItemTypeFilter.trim();

        return raw.filter(item => {
            // Item Type / Category Filter (applies to Orders and Quotations)
            if (itemFilter && (type === 'orders' || type === 'quotations')) {
                if (!doesOrderMatchCategory(item, itemFilter)) return false;
            }
            // Party / Customer Filter
            if (custFilter) {
                const pName = getItemPartyName(item, type).toLowerCase();
                if (!pName.includes(custFilter)) return false;
            }
            // City / Address Filter
            if (cityFilter) {
                const cName = getItemCity(item, type).toLowerCase();
                const addr = getItemAddress(item, type).toLowerCase();
                if (!cName.includes(cityFilter) && !addr.includes(cityFilter)) return false;
            }
            // Date & Month Filters
            if (exportDateFilterMode === 'month' && exportMonthFilter) {
                const itemDate = getItemDate(item, type);
                if (!itemDate || !itemDate.startsWith(exportMonthFilter)) return false;
            } else if (exportDateFilterMode === 'date' && exportSingleDateFilter) {
                const itemDate = getItemDate(item, type);
                if (!itemDate || itemDate !== exportSingleDateFilter) return false;
            } else if (exportDateFilterMode === 'range') {
                const itemDate = getItemDate(item, type);
                if (exportStartDateFilter && (!itemDate || itemDate < exportStartDateFilter)) return false;
                if (exportEndDateFilter && (!itemDate || itemDate > exportEndDateFilter)) return false;
            }
            return true;
        });
    };

    const getExportRowRecords = (type) => {
        const targetDocs = getTargetExportItems(type);
        if (exportItemSplitMode !== 'per_item' || (type !== 'orders' && type !== 'quotations')) {
            return targetDocs;
        }
        const itemFilter = exportItemTypeFilter.trim();
        const expanded = [];
        targetDocs.forEach(doc => {
            const docItems = getDocumentItems(doc);
            const matchingItems = itemFilter
                ? docItems.filter(it => doesSingleItemTypeMatch(getItemTypeLabel(it), itemFilter))
                : docItems;
            if (matchingItems.length === 0) {
                expanded.push(doc);
                return;
            }
            matchingItems.forEach((it, itemIdx) => {
                const qty = parseFloat(it.quantity || 0) || 0;
                const rate = parseFloat(it.price_per_unit || 0) || 0;
                const itemAmt = (it.amount !== undefined && it.amount !== null && it.amount !== '')
                    ? it.amount
                    : (qty * rate || (docItems.length === 1 ? doc.total_amount : 0));
                expanded.push({
                    ...doc,
                    _isSubItemRow: itemIdx > 0,
                    item_type: getItemTypeLabel(it) || '-',
                    size: it.size || '-',
                    slip_number: it.slip_number || '-',
                    quantity: it.quantity,
                    unit: it.unit || '1',
                    price_per_unit: it.price_per_unit,
                    total_amount: itemAmt,
                    items: [it]
                });
            });
        });
        return expanded;
    };

    const buildExportFilterNotes = (htmlBold = false) => {
        const fmt = (label, val) => htmlBold ? `${label}: <strong>${val}</strong>` : `${label}: ${val}`;
        const notes = [];
        if (exportDateFilterMode === 'month' && exportMonthFilter) {
            notes.push(fmt('Month', formatMonthYear(exportMonthFilter)));
        } else if (exportDateFilterMode === 'date' && exportSingleDateFilter) {
            notes.push(fmt('Date', formatDate(exportSingleDateFilter)));
        } else if (exportDateFilterMode === 'range') {
            if (exportStartDateFilter && exportEndDateFilter) {
                notes.push(fmt('Period', `${formatDate(exportStartDateFilter)} to ${formatDate(exportEndDateFilter)}`));
            } else if (exportStartDateFilter) {
                notes.push(fmt('From Date', formatDate(exportStartDateFilter)));
            } else if (exportEndDateFilter) {
                notes.push(fmt('To Date', formatDate(exportEndDateFilter)));
            }
        }
        if (exportItemTypeFilter.trim()) {
            notes.push(fmt('Item Type', exportItemTypeFilter.trim()));
        }
        if (exportCityFilter.trim()) {
            notes.push(fmt('City', toTitleCase(exportCityFilter.trim())));
        }
        if (exportCustomerFilter.trim()) {
            notes.push(fmt('Party', exportCustomerFilter.trim()));
        }
        if (exportItemSplitMode === 'per_item' && (selectedReportTypes.includes('orders') || selectedReportTypes.includes('quotations'))) {
            notes.push(fmt('View', 'Item-wise (1 row per item)'));
        }
        return notes;
    };

    const getConsolidatedExportFileName = (extension = '') => {
        let typePart = 'Custom_Report';
        if (selectedReportTypes.length === 1) {
            typePart = `${selectedReportTypes[0].toUpperCase()}_Report`;
        } else if (selectedReportTypes.length === 4) {
            typePart = 'Consolidated_All_Documents_Report';
        } else {
            typePart = `Combined_${selectedReportTypes.map(t => t.replace('-invoices', '_inv')).join('_')}_Report`;
        }

        let filterTag = '';
        if (exportDateFilterMode === 'month' && exportMonthFilter) {
            const formattedMonth = formatMonthYear(exportMonthFilter).replace(/[^a-zA-Z0-9_-]/g, '_');
            filterTag += `_Month_${formattedMonth}`;
        } else if (exportDateFilterMode === 'date' && exportSingleDateFilter) {
            filterTag += `_Date_${exportSingleDateFilter}`;
        } else if (exportDateFilterMode === 'range') {
            if (exportStartDateFilter && exportEndDateFilter) {
                filterTag += `_${exportStartDateFilter}_to_${exportEndDateFilter}`;
            } else if (exportStartDateFilter) {
                filterTag += `_From_${exportStartDateFilter}`;
            } else if (exportEndDateFilter) {
                filterTag += `_To_${exportEndDateFilter}`;
            }
        }
        if (exportItemTypeFilter.trim()) {
            const cleanItemType = exportItemTypeFilter.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 20);
            filterTag += `_Item_${cleanItemType}`;
        }
        if (exportCityFilter.trim()) {
            const cleanCity = toTitleCase(exportCityFilter.trim()).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 20);
            filterTag += `_City_${cleanCity}`;
        }
        if (exportCustomerFilter.trim()) {
            const cleanCust = exportCustomerFilter.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 20);
            filterTag += `_${cleanCust}`;
        }
        const base = `${typePart}${filterTag}_${getTodayDateString()}`;
        return extension ? `${base}.${extension}` : base;
    };

    const buildExportSections = () => {
        if (!selectedReportTypes || selectedReportTypes.length === 0) {
            return { error: 'Please select at least one document type to export.' };
        }

        const sections = [];
        for (const type of selectedReportTypes) {
            const config = COLUMN_CONFIGS[type] || [];
            const colKeys = selectedColumnsByType[type] || [];
            const activeCols = config.filter(c => colKeys.includes(c.key));

            if (activeCols.length === 0) {
                return { error: `Please select at least one column for ${TYPE_LABELS[type] || type}.` };
            }

            const targetItems = getExportRowRecords(type);
            const headers = ['S.No', ...activeCols.map(c => c.label)];
            let docSeq = 0;
            const rows = targetItems.map((item) => {
                const sno = item._isSubItemRow ? '' : ++docSeq;
                const rowVals = activeCols.map(c => getCellValue(item, c.key, type));
                return [sno, ...rowVals];
            });

            sections.push({
                typeKey: type,
                title: TYPE_TITLES[type] || `${type.toUpperCase()} REPORT`,
                headers,
                rows,
                activeCols,
                targetItems
            });
        }

        const totalRecords = sections.reduce((sum, s) => sum + s.rows.length, 0);
        if (totalRecords === 0) {
            return { error: 'No records available to export matching the selected filters across selected document types.' };
        }

        return { sections, totalRecords };
    };

    const handleRunExportExcel = () => {
        const { sections, error } = buildExportSections();
        if (error) {
            alert(error);
            return;
        }

        const user = JSON.parse(localStorage.getItem('user')) || {};
        const company = {
            name: user.office_name || 'NRG JAISRI PRINTERS',
            address: user.office_address || '',
            gstin: user.office_gstin || '',
            mobile: user.office_mobile || '',
            email: user.office_email || ''
        };

        const titleText = selectedReportTypes.length === 1
            ? (TYPE_TITLES[selectedReportTypes[0]] || 'CUSTOM REPORT')
            : 'CONSOLIDATED MULTI-DOCUMENT REPORT';

        const filterNotes = buildExportFilterNotes(false);

        exportMultiReportToExcel({
            title: titleText,
            company,
            filterNotes,
            sections,
            filename: getConsolidatedExportFileName()
        });
        setIsExportModalOpen(false);
    };

    const handleRunExportWord = () => {
        const { sections, error } = buildExportSections();
        if (error) {
            alert(error);
            return;
        }

        const user = JSON.parse(localStorage.getItem('user')) || {};
        const company = {
            name: user.office_name || 'NRG JAISRI PRINTERS',
            address: user.office_address || '',
            gstin: user.office_gstin || '',
            mobile: user.office_mobile || '',
            email: user.office_email || ''
        };

        const titleText = selectedReportTypes.length === 1
            ? (TYPE_TITLES[selectedReportTypes[0]] || 'CUSTOM REPORT')
            : 'CONSOLIDATED MULTI-DOCUMENT REPORT';

        const filterNotes = buildExportFilterNotes(true);

        exportMultiReportToWord({
            title: titleText,
            company,
            filterNotes,
            sections,
            filename: getConsolidatedExportFileName()
        });
        setIsExportModalOpen(false);
    };

    const handleRunExportPDF = async () => {
        const { sections, error, totalRecords } = buildExportSections();
        if (error) {
            alert(error);
            return;
        }

        setGeneratingPdf(true);
        let pdfContainer = null;
        try {
            const user = JSON.parse(localStorage.getItem('user')) || {};
            const officeName = user.office_name || 'NRG JAISRI PRINTERS';
            const officeAddress = user.office_address || '';
            const officeGstin = user.office_gstin || '';
            const officeMobile = user.office_mobile || '';

            // Auto landscape detection: if any section has more than 5 headers
            const maxHeaders = sections.reduce((max, s) => Math.max(max, s.headers.length), 0);
            const isLandscape = maxHeaders > 5;

            pdfContainer = document.createElement('div');
            pdfContainer.style.position = 'absolute';
            pdfContainer.style.left = '-9999px';
            pdfContainer.style.top = '-9999px';
            pdfContainer.style.width = isLandscape ? '1120px' : '800px';
            pdfContainer.style.backgroundColor = '#ffffff';
            pdfContainer.style.padding = '24px';
            pdfContainer.style.fontFamily = 'Arial, sans-serif';
            pdfContainer.style.color = '#1f2937';

            const titleText = selectedReportTypes.length === 1
                ? (TYPE_TITLES[selectedReportTypes[0]] || 'CUSTOM REPORT')
                : 'CONSOLIDATED MULTI-DOCUMENT REPORT';

            const filterNotes = buildExportFilterNotes(true);

            const sectionsHtml = sections.map((sec, sIdx) => {
                const tableHeadersHtml = sec.activeCols.map(c => `<th style="padding: 7px 6px; text-align: left; font-size: 8.5px; font-weight: bold; text-transform: uppercase; color: #374151; border-bottom: 2px solid #d1d5db; word-break: break-word;">${c.label}</th>`).join('');

                const tableRowsHtml = sec.rows.map((row) => {
                    const [sno, ...vals] = row;
                    const cellsHtml = vals.map(val => `<td style="padding: 5px 6px; font-size: 8.5px; color: #111827; border-bottom: 1px solid #e5e7eb; word-break: break-word;">${val === '' ? '&nbsp;' : val}</td>`).join('');
                    return `<tr><td style="padding: 5px 6px; font-size: 8.5px; font-weight: bold; color: #4b5563; border-bottom: 1px solid #e5e7eb; text-align: center;">${sno === '' ? '&nbsp;' : sno}</td>${cellsHtml}</tr>`;
                }).join('');

                return `
                    <div style="margin-top: 18px; margin-bottom: 6px; padding: 6px 10px; background-color: #f3f4f6; border-left: 4px solid #0923b5; border-radius: 4px;">
                        <span style="font-size: 11px; font-weight: bold; color: #0923b5; text-transform: uppercase;">${sIdx + 1}. ${sec.title}</span>
                        <span style="font-size: 10px; color: #6b7280; margin-left: 8px;">(${sec.rows.length} records)</span>
                    </div>
                    <table style="width: 100%; border-collapse: collapse; margin-bottom: 14px; table-layout: fixed;">
                        <thead>
                            <tr style="background-color: #f9fafb;">
                                <th style="padding: 7px 6px; text-align: center; width: 36px; font-size: 8.5px; font-weight: bold; color: #374151; border-bottom: 2px solid #d1d5db;">#</th>
                                ${tableHeadersHtml}
                            </tr>
                        </thead>
                        <tbody>
                            ${sec.rows.length === 0 
                                ? `<tr><td colspan="${sec.activeCols.length + 1}" style="padding: 10px; text-align: center; color: #9ca3af; font-size: 8.5px; font-style: italic;">No records matching filters</td></tr>` 
                                : tableRowsHtml}
                        </tbody>
                    </table>
                `;
            }).join('');

            pdfContainer.innerHTML = `
                <div style="border-bottom: 2px solid #0923b5; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-start;">
                    <div>
                        <h1 style="margin: 0; font-size: 18px; font-weight: 800; color: #0923b5;">${officeName}</h1>
                        ${officeAddress ? `<p style="margin: 2px 0 0; font-size: 9.5px; color: #4b5563;">${officeAddress}</p>` : ''}
                        ${officeGstin ? `<p style="margin: 2px 0 0; font-size: 9.5px; color: #4b5563;">GSTIN: <strong>${officeGstin}</strong> | Mobile: ${officeMobile}</p>` : ''}
                    </div>
                    <div style="text-align: right;">
                        <h2 style="margin: 0; font-size: 14px; font-weight: 800; color: #111827;">${titleText}</h2>
                        <p style="margin: 2px 0 0; font-size: 9.5px; color: #6b7280;">Date Generated: <strong>${formatDate(new Date())}</strong></p>
                        <p style="margin: 2px 0 0; font-size: 9.5px; color: #6b7280;">Total Sections: <strong>${sections.length}</strong> | Total Records: <strong>${totalRecords}</strong></p>
                        ${filterNotes.length > 0 ? `<p style="margin: 2px 0 0; font-size: 9px; color: #0923b5;">Filter: ${filterNotes.join(' | ')}</p>` : ''}
                    </div>
                </div>

                ${sectionsHtml}
            `;

            document.body.appendChild(pdfContainer);

            await exportElementToA4Pdf(pdfContainer, `${getConsolidatedExportFileName('pdf')}`, {
                forcedOrientation: isLandscape ? 'landscape' : 'portrait'
            });

            setIsExportModalOpen(false);
        } catch (err) {
            console.error('PDF export error:', err);
            alert('Failed to generate PDF report.');
        } finally {
            if (pdfContainer && pdfContainer.parentNode) {
                pdfContainer.parentNode.removeChild(pdfContainer);
            }
            setGeneratingPdf(false);
        }
    };

    // Sync tab selection from route state redirects
    useEffect(() => {
        if (location.state && location.state.activeTab) {
            setActiveTab(location.state.activeTab);
        }
    }, [location]);

    const fetchInvoices = async () => {
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/invoices`, {
                headers: { 'x-user-id': user ? user.id : '' }
            });
            const data = await res.json();
            if (Array.isArray(data)) {
                const sorted = [...data].sort((a, b) => {
                    const numA = parseInt(String(a.invoice_number || '').replace(/\D/g, ''), 10) || 0;
                    const numB = parseInt(String(b.invoice_number || '').replace(/\D/g, ''), 10) || 0;
                    if (numA !== numB) return numB - numA;
                    return (b.id || 0) - (a.id || 0);
                });
                setInvoices(sorted);
            }
        } catch (err) {
            console.error('Error fetching invoices:', err);
        }
    };

    // Helper to extract sequence number from order/quotation number (e.g. "OD/20102026/05" -> 5, "QT/01" -> 1)
    const extractDocumentSeq = (docNumber) => {
        if (!docNumber) return null;
        const str = String(docNumber).trim();
        const slashParts = str.split('/');
        if (slashParts.length > 1) {
            const lastPart = slashParts[slashParts.length - 1].trim();
            const n = parseInt(lastPart, 10);
            if (!isNaN(n)) return n;
        }
        const trailing = str.match(/\d+$/);
        if (trailing) {
            const n = parseInt(trailing[0], 10);
            if (!isNaN(n)) return n;
        }
        const allDigits = str.replace(/\D/g, '');
        if (allDigits) {
            const n = parseInt(allDigits, 10);
            if (!isNaN(n)) return n;
        }
        return null;
    };

    // Helper to extract date as integer YYYYMMDD
    const extractDocumentDateNum = (doc, numberField, dateField) => {
        if (!doc) return 0;
        const rawDate = doc[dateField];
        if (rawDate) {
            const str = String(rawDate).trim();
            const ymd = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (ymd) return Number(`${ymd[1]}${ymd[2]}${ymd[3]}`);
            const d = new Date(rawDate);
            if (!isNaN(d.getTime())) {
                const y = d.getFullYear();
                const mo = String(d.getMonth() + 1).padStart(2, '0');
                const da = String(d.getDate()).padStart(2, '0');
                return Number(`${y}${mo}${da}`);
            }
        }
        const match = String(doc[numberField] || '').match(/(\d{2})(\d{2})(\d{4})/);
        if (match) {
            const [, dd, mm, yyyy] = match;
            return Number(`${yyyy}${mm}${dd}`);
        }
        return 0;
    };

    // Order-wise descending comparator: highest order sequence / latest order first
    const compareOrdersDesc = (a, b) => {
        if (!a && !b) return 0;
        if (!a) return 1;
        if (!b) return -1;

        const seqA = extractDocumentSeq(a.order_number);
        const seqB = extractDocumentSeq(b.order_number);
        if (seqA !== null && seqB !== null && seqA !== seqB) {
            return seqB - seqA;
        }

        const dateA = extractDocumentDateNum(a, 'order_number', 'order_date');
        const dateB = extractDocumentDateNum(b, 'order_number', 'order_date');
        if (dateB !== dateA) {
            return dateB - dateA;
        }

        const numStrA = String(a.order_number || '').trim();
        const numStrB = String(b.order_number || '').trim();
        if (numStrA !== numStrB) {
            const cmp = numStrB.localeCompare(numStrA, undefined, { numeric: true, sensitivity: 'base' });
            if (cmp !== 0) return cmp;
        }

        return (b.id || 0) - (a.id || 0);
    };

    // Quotation-wise descending comparator: highest quotation sequence / latest quotation first
    const compareQuotationsDesc = (a, b) => {
        if (!a && !b) return 0;
        if (!a) return 1;
        if (!b) return -1;

        const seqA = extractDocumentSeq(a.quotation_number);
        const seqB = extractDocumentSeq(b.quotation_number);
        if (seqA !== null && seqB !== null && seqA !== seqB) {
            return seqB - seqA;
        }

        const dateA = extractDocumentDateNum(a, 'quotation_number', 'quotation_date');
        const dateB = extractDocumentDateNum(b, 'quotation_number', 'quotation_date');
        if (dateB !== dateA) {
            return dateB - dateA;
        }

        const numStrA = String(a.quotation_number || '').trim();
        const numStrB = String(b.quotation_number || '').trim();
        if (numStrA !== numStrB) {
            const cmp = numStrB.localeCompare(numStrA, undefined, { numeric: true, sensitivity: 'base' });
            if (cmp !== 0) return cmp;
        }

        return (b.id || 0) - (a.id || 0);
    };

    const fetchQuotations = async () => {
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/quotations`, {
                headers: { 'x-user-id': user ? user.id : '' }
            });
            const data = await res.json();
            if (Array.isArray(data)) {
                // Always sort in strict quotation-wise DESC order
                const sorted = [...data].sort(compareQuotationsDesc);
                setQuotations(sorted);
            }
        } catch (err) {
            console.error('Error fetching quotations:', err);
        }
    };

    const fetchOrders = async () => {
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/orders`, {
                headers: { 'x-user-id': user ? user.id : '' }
            });
            const data = await res.json();
            if (Array.isArray(data)) {
                // Always sort in strict order-wise DESC order (highest order # sequence first)
                const sorted = [...data].sort(compareOrdersDesc);
                setOrders(sorted);
            }
        } catch (err) {
            console.error('Error fetching orders:', err);
        }
    };

    const fetchReceivedInvoices = async () => {
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/received-invoices`, {
                headers: { 'x-user-id': user ? user.id : '' }
            });
            const data = await res.json();
            if (Array.isArray(data)) {
                setReceivedInvoices(data);
            }
        } catch (err) {
            console.error('Error fetching received invoices:', err);
        }
    };

    const loadData = async () => {
        setLoading(true);
        await Promise.all([fetchInvoices(), fetchQuotations(), fetchOrders(), fetchReceivedInvoices()]);
        setLoading(false);
    };

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        if (location.state?.activeTab) {
            setActiveTab(location.state.activeTab);
        } else if (location.pathname === '/' && !location.state?.activeTab) {
            setActiveTab('overview');
        }
    }, [location.state, location.pathname]);

    const handleDeleteInvoice = async (id, number) => {
        if (!window.confirm(`Are you sure you want to permanently delete invoice #${number}?`)) {
            return;
        }
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/invoices/${id}`, {
                method: 'DELETE',
                headers: { 'x-user-id': user ? user.id : '' }
            });
            if (res.ok) {
                fetchInvoices();
            } else {
                alert('Failed to delete invoice');
            }
        } catch (err) {
            console.error(err);
            alert('Error deleting invoice');
        }
    };

    const handleCancelInvoice = async (id, number) => {
        if (!window.confirm(`Are you sure you want to cancel invoice #${number}?`)) {
            return;
        }
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/invoices/${id}/cancel`, {
                method: 'PATCH',
                headers: { 'x-user-id': user ? user.id : '' }
            });
            if (res.ok) {
                fetchInvoices();
            } else {
                alert('Failed to cancel invoice');
            }
        } catch (err) {
            console.error(err);
            alert('Error cancelling invoice');
        }
    };

    const handleDeleteQuotation = async (id, number) => {
        if (!window.confirm(`Are you sure you want to permanently delete quotation ${number}?`)) {
            return;
        }
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/quotations/${id}`, {
                method: 'DELETE',
                headers: { 'x-user-id': user ? user.id : '' }
            });
            if (res.ok) {
                fetchQuotations();
            } else {
                alert('Failed to delete quotation');
            }
        } catch (err) {
            console.error(err);
            alert('Error deleting quotation');
        }
    };

    const handleCancelQuotation = async (id, number) => {
        if (!window.confirm(`Are you sure you want to cancel quotation #${number}?`)) {
            return;
        }
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/quotations/${id}/cancel`, {
                method: 'PATCH',
                headers: { 'x-user-id': user ? user.id : '' }
            });
            if (res.ok) {
                fetchQuotations();
            } else {
                alert('Failed to cancel quotation');
            }
        } catch (err) {
            console.error(err);
            alert('Error cancelling quotation');
        }
    };

    // --- Delivery status quick-update ---
    const openDeliveryModal = (order) => {
        setDeliveryModal(order);
        // Pre-fill with current delivered qty (calendars_delivered if set, else 0)
        const existing = order.calendars_delivered || order.slips_delivered || 0;
        setDeliveredQty(String(existing));
    };

    const handleSaveDelivery = async () => {
        if (!deliveryModal) return;
        const qty = parseInt(deliveredQty, 10);
        if (isNaN(qty) || qty < 0) {
            alert('Please enter a valid quantity (0 or more).');
            return;
        }
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/orders/${deliveryModal.id}/delivery`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', 'x-user-id': user ? user.id : '' },
                body: JSON.stringify({ delivery_status: 'Delivered', delivered_qty: qty })
            });
            if (res.ok) {
                setDeliveryModal(null);
                setDeliveredQty('');
                fetchOrders();
            } else {
                const err = await res.json();
                alert(err.error || 'Failed to update delivery status');
            }
        } catch (err) {
            console.error(err);
            alert('Error updating delivery status');
        }
    };

    const handleMarkNotDelivered = async (order) => {
        if (!window.confirm(`Mark order ${order.order_number} as Not Delivered?`)) return;
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            await fetch(`${import.meta.env.VITE_API_URL}/api/orders/${order.id}/delivery`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', 'x-user-id': user ? user.id : '' },
                body: JSON.stringify({ delivery_status: 'Not Delivered', delivered_qty: 0 })
            });
            fetchOrders();
        } catch (err) {
            console.error(err);
        }
    };

    // --- Dedicated Bill Number quick-update modal ---
    const openOrderBillModal = (order) => {
        setOrderBillModal(order);
        setOrderBillInput(order.bill_number || '');
    };

    const handleSaveOrderBillNumber = async (overrideValue) => {
        if (!orderBillModal) return;
        setSavingBillNumber(true);
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const valueToSave = overrideValue !== undefined ? overrideValue : orderBillInput;
            const trimmed = valueToSave && String(valueToSave).trim() !== '' ? String(valueToSave).trim() : null;

            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/orders/${orderBillModal.id}/bill-number`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': user ? user.id : ''
                },
                body: JSON.stringify({ bill_number: trimmed })
            });

            if (res.ok) {
                setOrders(prev => prev.map(o => o.id === orderBillModal.id ? { ...o, bill_number: trimmed } : o));
                setOrderBillModal(null);
                setOrderBillInput('');
            } else {
                const data = await res.json();
                alert(data.error || 'Failed to update bill number.');
            }
        } catch (err) {
            console.error('Error updating bill number:', err);
            alert('Failed to update bill number.');
        } finally {
            setSavingBillNumber(false);
        }
    };

    // --- Order Payment quick-update modal ---
    const openOrderPaymentModal = (order) => {
        setOrderPaymentModal(order);
        const completed = isOrderPaymentCompleted(order);
        setPaymentModalStatus(completed ? 'Payment Completed' : 'Payment Pending');
        setPaymentModalBillNo(order.bill_number || '');
        setPaymentModalAmount(order.payment_amount !== null && order.payment_amount !== undefined && parseFloat(order.payment_amount) > 0 ? String(order.payment_amount) : '');
    };

    const handleSaveOrderPayment = async () => {
        if (!orderPaymentModal) return;
        setSavingOrderPayment(true);
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const totalAmount = parseFloat(orderPaymentModal.total_amount || 0);
            let finalAmount = parseFloat(paymentModalAmount || 0);
            if (paymentModalStatus === 'Payment Completed' && (!paymentModalAmount || finalAmount <= 0)) {
                finalAmount = totalAmount;
            }

            const trimmedBill = paymentModalBillNo && paymentModalBillNo.trim() !== '' ? paymentModalBillNo.trim() : null;

            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/orders/${orderPaymentModal.id}/payment`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': user ? user.id : ''
                },
                body: JSON.stringify({
                    payment_status: paymentModalStatus,
                    payment_amount: finalAmount,
                    bill_number: trimmedBill
                })
            });

            if (res.ok) {
                setOrderPaymentModal(null);
                fetchOrders();
            } else {
                const data = await res.json();
                alert(data.error || 'Failed to update payment status.');
            }
        } catch (err) {
            console.error('Error updating order payment:', err);
            alert('Failed to update payment status.');
        } finally {
            setSavingOrderPayment(false);
        }
    };

    const handleDeleteOrder = async (id, number) => {
        if (!window.confirm(`Are you sure you want to permanently delete order ${number}?`)) {
            return;
        }
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/orders/${id}`, {
                method: 'DELETE',
                headers: { 'x-user-id': user ? user.id : '' }
            });
            if (res.ok) {
                fetchOrders();
            } else {
                alert('Failed to delete order');
            }
        } catch (err) {
            console.error(err);
            alert('Error deleting order');
        }
    };

    const handleCancelOrder = async (id, number) => {
        if (!window.confirm(`Are you sure you want to cancel order #${number}?`)) {
            return;
        }
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/orders/${id}/cancel`, {
                method: 'PATCH',
                headers: { 'x-user-id': user ? user.id : '' }
            });
            if (res.ok) {
                fetchOrders();
            } else {
                alert('Failed to cancel order');
            }
        } catch (err) {
            console.error(err);
            alert('Error cancelling order');
        }
    };

    // Calculate Invoices Stats
    const activeInvoices = invoices.filter(inv => inv.status !== 'Cancelled');
    const totalInvoiceRevenue = activeInvoices.reduce((acc, inv) => acc + parseFloat(inv.total_amount || 0), 0);

    // Calculate Quotations Stats
    const activeQuotations = quotations.filter(q => q.status !== 'Cancelled');
    const totalQuotationValue = activeQuotations.reduce((acc, q) => acc + parseFloat(q.total_amount || 0), 0);
    const avgQuotationValue = activeQuotations.length > 0 ? (totalQuotationValue / activeQuotations.length) : 0;

    // Calculate Orders Stats
    const activeOrders = orders.filter(o => o.status !== 'Cancelled');
    const totalOrderValue = activeOrders.reduce((acc, o) => acc + parseFloat(o.total_amount || 0), 0);
    const totalOrderAmountReceived = activeOrders.reduce((acc, order) => {
        let orderPaid = 0;
        if (order.payment_history) {
            try {
                const parsed = typeof order.payment_history === 'string' ? JSON.parse(order.payment_history) : order.payment_history;
                if (Array.isArray(parsed) && parsed.length > 0) {
                    orderPaid = parsed.reduce((sum, h) => sum + (parseFloat(h.amount) || 0), 0);
                }
            } catch (e) { }
        }
        if (orderPaid === 0) {
            const adv = parseFloat(order.advance_amount || 0);
            const sec = parseFloat(order.second_payment_amount || 0);
            orderPaid = (adv + sec > 0) ? (adv + sec) : parseFloat(order.payment_amount || 0);
        }
        return acc + orderPaid;
    }, 0);

    // Helper to inspect if an order lacks rate or quantity
    const getOrderPricingStatus = (order) => {
        const items = Array.isArray(order.items) && order.items.length > 0
            ? order.items
            : [{ quantity: order.quantity, price_per_unit: order.price_per_unit }];

        const lacksQty = items.some(it => it.quantity === null || it.quantity === undefined || it.quantity === '' || parseFloat(it.quantity) <= 0);
        const lacksRate = items.some(it => it.price_per_unit === null || it.price_per_unit === undefined || it.price_per_unit === '' || parseFloat(it.price_per_unit) <= 0);

        if (lacksQty && lacksRate) return { missing: 'BOTH', label: 'No Rate & Qty' };
        if (lacksRate) return { missing: 'RATE', label: 'No Rate' };
        if (lacksQty) return { missing: 'QTY', label: 'No Qty' };
        return null;
    };

    const ordersWithoutRateOrQty = activeOrders.filter(o => getOrderPricingStatus(o) !== null);

    // Missing Order Sequence / Serial Numbers Detection (Only for Order Forms)
    // E.g. If orders exist with sequences [1, 2, 3, 5, 6, 7, 9, 10], missing are [4, 8]
    const { missingOrderSeqs, maxOrderSeq } = (() => {
        if (!Array.isArray(orders) || orders.length === 0) {
            return { missingOrderSeqs: [], maxOrderSeq: 0 };
        }

        const seqs = orders
            .map(o => extractDocumentSeq(o.order_number))
            .filter(seq => seq !== null && !isNaN(seq) && seq > 0);

        if (seqs.length === 0) {
            return { missingOrderSeqs: [], maxOrderSeq: 0 };
        }

        const seqSet = new Set(seqs);
        const maxSeq = Math.max(...seqs);

        // Calculate missing sequences up to maxSeq (capped at 2000 for browser safety)
        const cap = Math.min(maxSeq, 2000);
        const missing = [];
        for (let i = 1; i <= cap; i++) {
            if (!seqSet.has(i)) {
                missing.push(i);
            }
        }

        return {
            missingOrderSeqs: missing,
            maxOrderSeq: maxSeq
        };
    })();

    // Compute Product and Slip statistics from active orders
    let dailyCalendarQty = 0;
    let dailyCalendarValue = 0;
    let dailyCalendarDeliveredQty = 0;

    let monthlyCalendarQty = 0;
    let monthlyCalendarValue = 0;
    let monthlyCalendarDeliveredQty = 0;

    let dairyQty = 0;
    let dairyValue = 0;
    let dairyDeliveredQty = 0;

    const slipsMap = {};

    activeOrders.forEach(order => {
        const orderItems = order.items || [];
        const isDelivered = order.delivery_status === 'Delivered';

        orderItems.forEach(item => {
            const qty = parseFloat(item.quantity) || 0;
            const price = parseFloat(item.price_per_unit) || 0;
            const itemAmt = qty * price;
            const itemType = item.item_type || '';

            if (itemType === 'Daily Calendar') {
                dailyCalendarQty += qty;
                dailyCalendarValue += itemAmt;
                if (isDelivered) {
                    dailyCalendarDeliveredQty += qty;
                }
            } else if (itemType === 'Monthly Calendar') {
                monthlyCalendarQty += qty;
                monthlyCalendarValue += itemAmt;
                if (isDelivered) {
                    monthlyCalendarDeliveredQty += qty;
                }
            } else if (itemType === 'Dairy') {
                dairyQty += qty;
                dairyValue += itemAmt;
                if (isDelivered) {
                    dairyDeliveredQty += qty;
                }
            }

            if (item.slip_number && item.slip_number.trim() !== '') {
                const slip = item.slip_number.trim();
                if (!slipsMap[slip]) {
                    slipsMap[slip] = {
                        qty: 0,
                        deliveredQty: 0,
                        ordersCount: 0,
                        orderIds: new Set(),
                        customers: new Set()
                    };
                }
                slipsMap[slip].qty += qty;
                if (isDelivered) {
                    slipsMap[slip].deliveredQty += qty;
                }
                if (!slipsMap[slip].orderIds.has(order.id)) {
                    slipsMap[slip].orderIds.add(order.id);
                    slipsMap[slip].ordersCount += 1;
                }
                if (order.customer_name) {
                    slipsMap[slip].customers.add(order.customer_name);
                }
            }
        });
    });

    const slipsList = Object.keys(slipsMap).map(slip => ({
        slipNumber: slip,
        qty: slipsMap[slip].qty,
        deliveredQty: slipsMap[slip].deliveredQty,
        ordersCount: slipsMap[slip].ordersCount,
        customers: Array.from(slipsMap[slip].customers).join(', ')
    })).sort((a, b) => b.qty - a.qty);

    // --- GST SETTLEMENT CALCULATIONS ---
    const monthsList = [
        { code: '01', name: 'January' },
        { code: '02', name: 'February' },
        { code: '03', name: 'March' },
        { code: '04', name: 'April' },
        { code: '05', name: 'May' },
        { code: '06', name: 'June' },
        { code: '07', name: 'July' },
        { code: '08', name: 'August' },
        { code: '09', name: 'September' },
        { code: '10', name: 'October' },
        { code: '11', name: 'November' },
        { code: '12', name: 'December' }
    ];

    // Cumulative GST Settlement Helper (carries forward unused prior month purchase ITC)
    const getCumulativeGstSettlement = (targetYear, targetMonthCode, invoicesList, receivedList) => {
        if (!targetYear || targetYear === 'ALL' || !targetMonthCode || targetMonthCode === 'ALL') {
            const sales = invoicesList.filter(inv => {
                if (!inv.invoice_date) return false;
                const cleanDate = toYYYYMMDD(inv.invoice_date);
                if (!cleanDate) return false;
                const [y] = cleanDate.split('-');
                return targetYear === 'ALL' || y === targetYear;
            });

            const purchases = receivedList.filter(inv => {
                if (!inv.invoice_date) return false;
                const cleanDate = toYYYYMMDD(inv.invoice_date);
                if (!cleanDate) return false;
                const [y] = cleanDate.split('-');
                return targetYear === 'ALL' || y === targetYear;
            });

            const salesGst = sales.reduce((sum, inv) => sum + parseFloat(inv.cgst_amount || 0) + parseFloat(inv.sgst_amount || 0) + parseFloat(inv.igst_amount || 0), 0);
            const purchasesGst = purchases.reduce((sum, inv) => sum + (inv.has_gst ? parseFloat(inv.gst_amount || 0) : 0), 0);
            const net = salesGst - purchasesGst;

            return {
                salesInvoices: sales,
                purchaseInvoices: purchases,
                salesGst,
                purchasesGst,
                priorUnusedItc: 0,
                totalAvailableItc: purchasesGst,
                netGstPayable: net
            };
        }

        const targetYm = `${targetYear}-${targetMonthCode}`;

        // 1. Current Month Sales
        const salesInCurrentMonth = invoicesList.filter(inv => {
            if (!inv.invoice_date) return false;
            const cleanDate = toYYYYMMDD(inv.invoice_date);
            if (!cleanDate) return false;
            const [y, m] = cleanDate.split('-');
            return y === targetYear && m === targetMonthCode;
        });

        const salesGstCurrentMonth = salesInCurrentMonth.reduce((sum, inv) => sum + parseFloat(inv.cgst_amount || 0) + parseFloat(inv.sgst_amount || 0) + parseFloat(inv.igst_amount || 0), 0);

        // 2. Current Month Purchases
        const purchasesInCurrentMonth = receivedList.filter(inv => {
            if (!inv.invoice_date) return false;
            const cleanDate = toYYYYMMDD(inv.invoice_date);
            if (!cleanDate) return false;
            const [y, m] = cleanDate.split('-');
            return y === targetYear && m === targetMonthCode;
        });

        const purchaseGstCurrentMonth = purchasesInCurrentMonth.reduce((sum, inv) => {
            if (!inv.has_gst) return sum;
            return sum + parseFloat(inv.gst_amount || 0);
        }, 0);

        // 3. Prior Purchases (all received bills dated BEFORE targetYm)
        const priorPurchases = receivedList.filter(inv => {
            if (!inv.invoice_date) return false;
            const cleanDate = toYYYYMMDD(inv.invoice_date);
            if (!cleanDate) return false;
            const [y, m] = cleanDate.split('-');
            const ym = `${y}-${m}`;
            return ym < targetYm;
        });

        const priorPurchasesGst = priorPurchases.reduce((sum, inv) => {
            if (!inv.has_gst) return sum;
            return sum + parseFloat(inv.gst_amount || 0);
        }, 0);

        // 4. Prior Sales (all invoices dated BEFORE targetYm)
        const priorSales = invoicesList.filter(inv => {
            if (!inv.invoice_date) return false;
            const cleanDate = toYYYYMMDD(inv.invoice_date);
            if (!cleanDate) return false;
            const [y, m] = cleanDate.split('-');
            const ym = `${y}-${m}`;
            return ym < targetYm;
        });

        const priorSalesGst = priorSales.reduce((sum, inv) => sum + parseFloat(inv.cgst_amount || 0) + parseFloat(inv.sgst_amount || 0) + parseFloat(inv.igst_amount || 0), 0);

        // 5. Prior Unused ITC carried forward
        const priorUnusedItc = Math.max(0, priorPurchasesGst - priorSalesGst);

        // 6. Total Available ITC for Target Month = Current Month Purchase ITC + Prior Unused ITC
        const totalAvailableItc = purchaseGstCurrentMonth + priorUnusedItc;

        // 7. Net GST Payable for Target Month
        const netGstPayable = salesGstCurrentMonth - totalAvailableItc;

        return {
            salesInvoices: salesInCurrentMonth,
            purchaseInvoices: purchasesInCurrentMonth,
            priorPurchasesCount: priorPurchases.length,
            salesGst: salesGstCurrentMonth,
            purchasesGst: purchaseGstCurrentMonth,
            priorUnusedItc,
            totalAvailableItc,
            netGstPayable
        };
    };

    // Previous Month GST Settlement (with cumulative carry-forward from July, August, etc.)
    const nowObj = new Date();
    const prevMonthDate = new Date(nowObj.getFullYear(), nowObj.getMonth() - 1, 1);
    const prevMonthYearStr = String(prevMonthDate.getFullYear());
    const prevMonthCodeStr = String(prevMonthDate.getMonth() + 1).padStart(2, '0');
    const prevMonthObj = monthsList.find(m => m.code === prevMonthCodeStr) || { name: '' };
    const prevMonthName = prevMonthObj.name;

    const prevMonthSettlement = getCumulativeGstSettlement(prevMonthYearStr, prevMonthCodeStr, activeInvoices, receivedInvoices);
    const prevMonthSalesInvoices = prevMonthSettlement.salesInvoices;
    const prevMonthPurchaseInvoices = prevMonthSettlement.purchaseInvoices;
    const prevMonthSalesGstCollected = prevMonthSettlement.salesGst;
    const prevMonthPurchasesGstPaid = prevMonthSettlement.purchasesGst;
    const prevMonthPriorUnusedItc = prevMonthSettlement.priorUnusedItc;
    const prevMonthTotalAvailableItc = prevMonthSettlement.totalAvailableItc;
    const prevMonthNetGstPayable = prevMonthSettlement.netGstPayable;

    // Build years dropdown list from data
    const availableYearsSet = new Set([String(currentYear), '2025', '2024']);
    invoices.forEach(inv => {
        if (inv.invoice_date) {
            const cleanDate = toYYYYMMDD(inv.invoice_date);
            if (cleanDate) availableYearsSet.add(cleanDate.split('-')[0]);
        }
    });
    receivedInvoices.forEach(inv => {
        if (inv.invoice_date) {
            const cleanDate = toYYYYMMDD(inv.invoice_date);
            if (cleanDate) availableYearsSet.add(cleanDate.split('-')[0]);
        }
    });
    const availableYears = Array.from(availableYearsSet).sort((a, b) => b - a);

    // Selected Month & Year Cumulative Settlement
    const filteredSettlement = getCumulativeGstSettlement(selectedYear, selectedMonth, activeInvoices, receivedInvoices);
    const filteredSalesInvoices = filteredSettlement.salesInvoices;
    const filteredPurchaseInvoices = filteredSettlement.purchaseInvoices;
    const salesGstCollected = filteredSettlement.salesGst;
    const purchasesGstPaid = filteredSettlement.purchasesGst;
    const priorUnusedItc = filteredSettlement.priorUnusedItc;
    const totalAvailableItc = filteredSettlement.totalAvailableItc;
    const netGstPayable = filteredSettlement.netGstPayable;

    const salesCgstCollected = filteredSalesInvoices.reduce((sum, inv) => sum + parseFloat(inv.cgst_amount || 0), 0);
    const salesSgstCollected = filteredSalesInvoices.reduce((sum, inv) => sum + parseFloat(inv.sgst_amount || 0), 0);
    const salesIgstCollected = filteredSalesInvoices.reduce((sum, inv) => sum + parseFloat(inv.igst_amount || 0), 0);

    const totalCgstCollected = activeInvoices.reduce((sum, inv) => sum + parseFloat(inv.cgst_amount || 0), 0);
    const totalSgstCollected = activeInvoices.reduce((sum, inv) => sum + parseFloat(inv.sgst_amount || 0), 0);
    const totalIgstCollected = activeInvoices.reduce((sum, inv) => sum + parseFloat(inv.igst_amount || 0), 0);
    const totalGstCollected = totalCgstCollected + totalSgstCollected + totalIgstCollected;

    const filteredSalesTotal = filteredSalesInvoices.reduce((sum, inv) => sum + parseFloat(inv.total_amount || 0), 0);
    const filteredPurchasesTotal = filteredPurchaseInvoices.reduce((sum, inv) => sum + parseFloat(inv.total_amount || 0), 0);

    // Monthly Settlement Breakdown Report for Selected Year (including cumulative carry-forward ITC)
    const monthlyGstReport = monthsList.map(mObj => {
        const mCode = mObj.code;
        const targetYear = selectedYear === 'ALL' ? String(currentYear) : selectedYear;
        const mSettlement = getCumulativeGstSettlement(targetYear, mCode, activeInvoices, receivedInvoices);

        return {
            monthName: mObj.name,
            monthCode: mCode,
            salesCount: mSettlement.salesInvoices.length,
            salesGst: mSettlement.salesGst,
            purchasesCount: mSettlement.purchaseInvoices.length,
            purchasesGst: mSettlement.purchasesGst,
            priorUnusedItc: mSettlement.priorUnusedItc,
            totalAvailableItc: mSettlement.totalAvailableItc,
            netGst: mSettlement.netGstPayable
        };
    });

    return (
        <div className="space-y-6">
            {/* Upper Heading Section */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-xl font-bold text-gray-800">
                        {activeTab === 'overview' ? 'Dashboard Overview' :
                            activeTab === 'invoices' ? 'Tax Invoices' :
                                activeTab === 'quotations' ? 'Quotations' :
                                    'Order Forms'}
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                        {activeTab === 'overview' ? 'Business summary, sales metrics & GST settlement' :
                            activeTab === 'invoices' ? 'All tax invoices and billing history' :
                                activeTab === 'quotations' ? 'Customer quotations and rate estimates' :
                                    'Calendar and dairy order forms with printing specifications'}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                    <Link
                        to="/create"
                        className="bg-primary hover:bg-secondary text-white px-4 py-2.5 rounded-xl flex justify-center items-center space-x-1.5 transition-all font-bold shadow-md text-xs"
                        id="top-new-invoice-btn"
                    >
                        <Plus size={16} />
                        <span>New Invoice</span>
                    </Link>
                    <Link
                        to="/create-order"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl flex justify-center items-center space-x-1.5 transition-all font-bold shadow-md text-xs"
                        id="top-new-order-btn"
                    >
                        <Plus size={16} />
                        <span>New Order Form</span>
                    </Link>
                    {activeTab === 'quotations' && (
                        <Link
                            to="/create-quotation"
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl flex justify-center items-center space-x-1.5 transition-all font-bold shadow-md text-xs"
                        >
                            <Plus size={16} />
                            <span>New Quotation</span>
                        </Link>
                    )}
                    <button
                        onClick={() => openExportModal(activeTab === 'overview' ? 'invoices' : activeTab)}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-3.5 py-2.5 rounded-xl flex items-center justify-center space-x-1.5 transition-all font-bold text-xs shadow-md cursor-pointer"
                        title="Custom Report & Column Export - Filter by Date, Month, City & Customer, and Download PDF / Excel / Word"
                    >
                        <SlidersHorizontal size={15} />
                        <span>Custom Report & Column Export</span>
                    </button>
                </div>
            </div>

            {/* Overview Stats */}
            {activeTab === 'overview' && (
                <div className="space-y-6 animate-fadeIn">
                    {/* Top Dashboard Quick Action Cards: New Invoice & New Order Form */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Link
                            to="/create"
                            className="bg-white hover:bg-primary/5 p-4 rounded-2xl border border-gray-200/80 hover:border-primary/40 shadow-xs flex items-center justify-between transition-all group"
                        >
                            <div className="flex items-center space-x-3.5">
                                <div className="p-2.5 bg-primary/10 text-primary rounded-xl group-hover:bg-primary group-hover:text-white transition-all">
                                    <Plus size={20} />
                                </div>
                                <div>
                                    <div className="font-bold text-gray-800 text-sm">Create New Tax Invoice</div>
                                    <div className="text-xs text-gray-500">Generate GST-compliant tax invoice</div>
                                </div>
                            </div>
                            <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-xl group-hover:bg-primary group-hover:text-white transition-all">
                                + New Invoice
                            </span>
                        </Link>

                        <Link
                            to="/create-order"
                            className="bg-white hover:bg-emerald-50/50 p-4 rounded-2xl border border-gray-200/80 hover:border-emerald-300 shadow-xs flex items-center justify-between transition-all group"
                        >
                            <div className="flex items-center space-x-3.5">
                                <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-all">
                                    <Plus size={20} />
                                </div>
                                <div>
                                    <div className="font-bold text-gray-800 text-sm">Create New Order Form</div>
                                    <div className="text-xs text-gray-500">Calendar & dairy printing job orders</div>
                                </div>
                            </div>
                            <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1.5 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-all">
                                + New Order Form
                            </span>
                        </Link>
                    </div>

                    {/* ORDERS MISSING RATE & QUANTITY ALERT & SUMMARY CARD */}
                    {ordersWithoutRateOrQty.length > 0 && (
                        <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border-2 border-amber-300 rounded-2xl p-5 shadow-sm space-y-4 animate-fadeIn">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                                <div className="flex items-center space-x-3">
                                    <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-md shrink-0">
                                        <AlertCircle size={24} />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h3 className="text-base font-black text-amber-950">
                                                Orders Missing Rate & Quantity
                                            </h3>
                                            <span className="bg-amber-500 text-white text-xs font-black px-2.5 py-0.5 rounded-full shadow-xs">
                                                {ordersWithoutRateOrQty.length} {ordersWithoutRateOrQty.length === 1 ? 'Order' : 'Orders'}
                                            </span>
                                        </div>
                                        <p className="text-xs text-amber-800 mt-0.5">
                                            These orders were created without mandatory price or quantity. Click on any order to review or update.
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveTab('orders');
                                        setOrderPricingFilter('MISSING');
                                    }}
                                    className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-sm flex items-center space-x-1.5 shrink-0"
                                >
                                    <span>View in Orders Tab</span>
                                    <ArrowUpRight size={14} />
                                </button>
                            </div>

                            {/* Cards for each order without rate and quantity */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {ordersWithoutRateOrQty.map(ord => {
                                    const status = getOrderPricingStatus(ord);
                                    return (
                                        <div
                                            key={ord.id}
                                            className="bg-white/95 backdrop-blur-xs p-3.5 rounded-xl border border-amber-200 hover:border-amber-400 hover:shadow-md transition-all flex flex-col justify-between"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <Link
                                                        to={`/order/${ord.id}`}
                                                        className="font-black text-sm text-primary hover:underline flex items-center gap-1"
                                                        title="View Order Preview"
                                                    >
                                                        <span>{ord.order_number}</span>
                                                        <ArrowUpRight size={13} className="opacity-60" />
                                                    </Link>
                                                    <div className="text-xs font-bold text-gray-800 mt-0.5">
                                                        {ord.customer_name}
                                                    </div>
                                                    <div className="text-[11px] text-gray-500 mt-0.5">
                                                        {formatDate(ord.order_date)} • {getDocumentItemTypesText(ord) || 'Custom'}
                                                    </div>
                                                </div>
                                                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border whitespace-nowrap ${status?.missing === 'BOTH'
                                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                                    }`}>
                                                    ⚠️ {status?.label}
                                                </span>
                                            </div>

                                            <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs">
                                                <span className="text-gray-500 text-[11px]">
                                                    Total: <strong className="text-gray-800 font-bold">₹{parseFloat(ord.total_amount || 0).toFixed(2)}</strong>
                                                </span>
                                                <div className="flex items-center space-x-2">
                                                    <Link
                                                        to={`/edit-order/${ord.id}`}
                                                        className="text-blue-600 hover:text-blue-800 font-bold text-[11px] flex items-center gap-1 hover:underline"
                                                        title="Edit Order to enter Rate and Quantity"
                                                    >
                                                        <Pencil size={11} />
                                                        <span>Edit</span>
                                                    </Link>
                                                    <span className="text-gray-300">•</span>
                                                    <Link
                                                        to={`/order/${ord.id}`}
                                                        className="text-gray-600 hover:text-gray-800 font-bold text-[11px] flex items-center gap-1 hover:underline"
                                                    >
                                                        <FileCheck size={11} />
                                                        <span>Preview</span>
                                                    </Link>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}



                    {/* Key Metrics Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-5 rounded-2xl text-white shadow-lg transform hover:-translate-y-1 transition-all duration-300">
                            <div className="flex justify-between items-center">
                                <span className="text-emerald-100 text-[11px] font-bold uppercase tracking-wider">Invoice Revenue</span>
                                <TrendingUp size={22} className="text-emerald-100" />
                            </div>
                            <div className="text-xl lg:text-2xl font-black mt-2">
                                ₹{totalInvoiceRevenue.toFixed(2)}
                            </div>
                            <div className="text-[11px] text-emerald-100/80 mt-1">Active invoices total</div>
                        </div>

                        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-5 rounded-2xl text-white shadow-lg transform hover:-translate-y-1 transition-all duration-300">
                            <div className="flex justify-between items-center">
                                <span className="text-blue-100 text-[11px] font-bold uppercase tracking-wider">Total Sales GST</span>
                                <Tag size={22} className="text-blue-100" />
                            </div>
                            <div className="text-xl lg:text-2xl font-black mt-1">
                                ₹{totalGstCollected.toFixed(2)}
                            </div>
                            <div className="flex items-center space-x-1 text-[9px] text-blue-100 font-bold mt-2 flex-wrap gap-y-1">
                                <span className="bg-white/20 px-1.5 py-0.5 rounded">CGST: ₹{totalCgstCollected.toFixed(0)}</span>
                                <span className="bg-white/20 px-1.5 py-0.5 rounded">SGST: ₹{totalSgstCollected.toFixed(0)}</span>
                                <span className="bg-white/20 px-1.5 py-0.5 rounded">IGST: ₹{totalIgstCollected.toFixed(0)}</span>
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-amber-500 to-orange-600 p-5 rounded-2xl text-white shadow-lg transform hover:-translate-y-1 transition-all duration-300">
                            <div className="flex justify-between items-center">
                                <span className="text-amber-100 text-[11px] font-bold uppercase tracking-wider">Order Form Value</span>
                                <CreditCard size={22} className="text-amber-100" />
                            </div>
                            <div className="text-xl lg:text-2xl font-black mt-2">
                                ₹{totalOrderValue.toFixed(2)}
                            </div>
                            <div className="text-[11px] text-amber-100/80 mt-1">Active order forms</div>
                        </div>

                        <div className="bg-gradient-to-br from-cyan-500 to-blue-600 p-5 rounded-2xl text-white shadow-lg transform hover:-translate-y-1 transition-all duration-300">
                            <div className="flex justify-between items-center">
                                <span className="text-cyan-100 text-[11px] font-bold uppercase tracking-wider">Amount Received From Orders</span>
                                <CreditCard size={22} className="text-cyan-100" />
                            </div>
                            <div className="text-xl lg:text-2xl font-black mt-2">
                                ₹{totalOrderAmountReceived.toFixed(2)}
                            </div>
                            <div className="text-[11px] text-cyan-100/80 mt-1">Payments taken from orders</div>
                        </div>


                    </div>

                    {/* GST Settlement & ITC Calculation Widget */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 pb-4">
                            <div>
                                <h3 className="text-lg font-bold text-gray-800 flex items-center space-x-2">
                                    <Tag className="text-primary" size={22} />
                                    <span>GST Settlement & ITC Calculator</span>
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Compare GST Collected on Sales (Output Tax) vs Total Available Purchase ITC (including prior unclaimed credit).
                                </p>
                            </div>

                            {/* Year & Month Filters + Quick 'Previous Month' Button */}
                            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                                <button
                                    onClick={() => {
                                        setSelectedYear(prevMonthYearStr);
                                        setSelectedMonth(prevMonthCodeStr);
                                    }}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 border ${selectedYear === prevMonthYearStr && selectedMonth === prevMonthCodeStr
                                        ? 'bg-primary text-white border-primary shadow-xs'
                                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                                        }`}
                                    title="Show GST calculation for previous month"
                                >
                                    <Calendar size={13} />
                                    <span>Previous Month ({prevMonthName})</span>
                                </button>

                                <div className="flex items-center space-x-1.5 bg-gray-50 p-1.5 rounded-xl border border-gray-200">
                                    <Filter size={14} className="text-gray-400 ml-1" />
                                    <select
                                        className="bg-transparent text-xs font-bold text-gray-700 outline-none cursor-pointer pr-1"
                                        value={selectedYear}
                                        onChange={(e) => setSelectedYear(e.target.value)}
                                    >
                                        <option value="ALL">All Years</option>
                                        {availableYears.map(y => (
                                            <option key={y} value={y}>Year {y}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex items-center space-x-1.5 bg-gray-50 p-1.5 rounded-xl border border-gray-200">
                                    <select
                                        className="bg-transparent text-xs font-bold text-gray-700 outline-none cursor-pointer pr-1"
                                        value={selectedMonth}
                                        onChange={(e) => setSelectedMonth(e.target.value)}
                                    >
                                        <option value="ALL">All Months</option>
                                        {monthsList.map(m => (
                                            <option key={m.code} value={m.code}>{m.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* GST Cards Row */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Sales Output GST */}
                            <div className="bg-blue-50/70 p-5 rounded-2xl border border-blue-100 relative flex flex-col justify-between space-y-3">
                                <div>
                                    <div className="flex justify-between items-center text-blue-900">
                                        <span className="text-xs font-bold uppercase tracking-wider">Total Sales GST Collected</span>
                                        <ArrowUpRight size={20} className="text-blue-600" />
                                    </div>
                                    <div className="text-2xl font-black text-blue-900 mt-2">
                                        ₹{salesGstCollected.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                    </div>
                                    <div className="text-[11px] text-blue-700 font-semibold mt-0.5">
                                        Total Output GST (CGST + SGST + IGST)
                                    </div>
                                </div>

                                {/* CGST, SGST & IGST breakdown badges */}
                                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-blue-200/70 text-center">
                                    <div className="bg-white/90 p-1.5 rounded-xl border border-blue-100 shadow-2xs">
                                        <span className="text-[9px] text-blue-600 font-bold uppercase block">CGST</span>
                                        <span className="font-extrabold text-blue-900 text-xs">₹{salesCgstCollected.toFixed(2)}</span>
                                    </div>
                                    <div className="bg-white/90 p-1.5 rounded-xl border border-blue-100 shadow-2xs">
                                        <span className="text-[9px] text-blue-600 font-bold uppercase block">SGST</span>
                                        <span className="font-extrabold text-blue-900 text-xs">₹{salesSgstCollected.toFixed(2)}</span>
                                    </div>
                                    <div className="bg-white/90 p-1.5 rounded-xl border border-blue-100 shadow-2xs">
                                        <span className="text-[9px] text-indigo-600 font-bold uppercase block">IGST</span>
                                        <span className="font-extrabold text-indigo-900 text-xs">₹{salesIgstCollected.toFixed(2)}</span>
                                    </div>
                                </div>

                                <div className="text-[11px] text-blue-700 font-medium">
                                    From {filteredSalesInvoices.length} sales invoices (Total: ₹{filteredSalesTotal.toLocaleString('en-IN')})
                                </div>
                            </div>

                            {/* Purchases Input GST (ITC) with Carried Forward Breakdown */}
                            <div className="bg-purple-50/60 p-5 rounded-2xl border border-purple-100 relative flex flex-col justify-between space-y-3">
                                <div>
                                    <div className="flex justify-between items-center text-purple-900">
                                        <span className="text-xs font-bold uppercase tracking-wider">Total Available ITC</span>
                                        <ArrowDownRight size={20} className="text-purple-600" />
                                    </div>
                                    <div className="text-2xl font-black text-purple-900 mt-2">
                                        ₹{totalAvailableItc.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                    </div>
                                    <div className="text-[11px] text-purple-700 font-semibold mt-0.5">
                                        Current Month ITC + Prior Unclaimed Carry-Forward
                                    </div>
                                </div>

                                <div className="space-y-1 pt-2 border-t border-purple-200/70 text-xs">
                                    <div className="flex justify-between items-center text-purple-900 font-semibold">
                                        <span>Current Month Bills:</span>
                                        <span className="font-bold">₹{purchasesGstPaid.toFixed(2)}</span>
                                    </div>
                                    {priorUnusedItc > 0 && (
                                        <div className="flex justify-between items-center text-indigo-900 font-bold bg-purple-100/80 px-2 py-1 rounded-lg">
                                            <span>Prior Months ITC (July/Aug):</span>
                                            <span className="text-purple-700">+₹{priorUnusedItc.toFixed(2)}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="text-[11px] text-purple-700 font-medium">
                                    From {filteredPurchaseInvoices.length} received bills (Total Value: ₹{filteredPurchasesTotal.toLocaleString('en-IN')})
                                </div>
                            </div>

                            {/* Net Settlement Result */}
                            <div className={`p-5 rounded-2xl border relative flex flex-col justify-between space-y-3 ${netGstPayable > 0
                                ? 'bg-amber-50/80 border-amber-200 text-amber-900'
                                : netGstPayable < 0
                                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                                    : 'bg-gray-50 border-gray-200 text-gray-800'
                                }`}>
                                <div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs font-bold uppercase tracking-wider">
                                            {netGstPayable > 0 ? 'Net GST Payable to Govt' : 'Net GST Payable: ₹0.00'}
                                        </span>
                                        {netGstPayable > 0 ? (
                                            <AlertCircle size={20} className="text-amber-600" />
                                        ) : (
                                            <CheckCircle size={20} className="text-emerald-600" />
                                        )}
                                    </div>
                                    <div className={`text-2xl font-black mt-2 ${netGstPayable > 0 ? 'text-amber-900' : netGstPayable < 0 ? 'text-emerald-900' : 'text-gray-800'
                                        }`}>
                                        {netGstPayable > 0
                                            ? `₹${netGstPayable.toFixed(2)}`
                                            : `₹0.00 (NO TAX DUE)`}
                                    </div>
                                    <div className="text-[11px] font-semibold mt-1 leading-snug">
                                        {netGstPayable > 0
                                            ? 'Output GST exceeds available ITC. Amount to be paid to Government.'
                                            : netGstPayable < 0
                                                ? `Excess Input Credit (ITC) of ₹${Math.abs(netGstPayable).toFixed(2)} carries forward to next month.`
                                                : 'GST liability is fully set-off.'}
                                    </div>
                                </div>

                                {priorUnusedItc > 0 && (
                                    <div className="text-[10px] bg-white/80 p-2 rounded-xl border border-emerald-200 font-bold text-emerald-800">
                                        ✓ Includes ₹{priorUnusedItc.toFixed(2)} unclaimed ITC brought forward from prior months.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Breakdown and Slips Sections */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Column 1: Order Category Breakdown */}
                        <div className="space-y-6">
                            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Order Breakdown</h3>

                            {/* Daily Calendars */}
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
                                <div className="flex items-center space-x-4">
                                    <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                                        <Calendar size={24} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-bold text-gray-800">Daily Calendars</div>
                                        <div className="text-2xl font-black text-primary mt-0.5">{dailyCalendarQty.toLocaleString()} units</div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-50 text-xs">
                                    <div className="bg-emerald-50 text-emerald-700 px-3 py-2 rounded-xl font-semibold">
                                        <span className="block text-[10px] text-emerald-500 uppercase font-bold">Delivered</span>
                                        {dailyCalendarDeliveredQty.toLocaleString()} units
                                    </div>
                                    <div className="bg-amber-50 text-amber-700 px-3 py-2 rounded-xl font-semibold">
                                        <span className="block text-[10px] text-amber-500 uppercase font-bold">Pending</span>
                                        {(dailyCalendarQty - dailyCalendarDeliveredQty).toLocaleString()} units
                                    </div>
                                </div>
                            </div>

                            {/* Monthly Calendars */}
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
                                <div className="flex items-center space-x-4">
                                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                                        <Calendar size={24} className="rotate-90" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-bold text-gray-800">Monthly Calendars</div>
                                        <div className="text-2xl font-black text-primary mt-0.5">{monthlyCalendarQty.toLocaleString()} units</div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-50 text-xs">
                                    <div className="bg-emerald-50 text-emerald-700 px-3 py-2 rounded-xl font-semibold">
                                        <span className="block text-[10px] text-emerald-500 uppercase font-bold">Delivered</span>
                                        {monthlyCalendarDeliveredQty.toLocaleString()} units
                                    </div>
                                    <div className="bg-amber-50 text-amber-700 px-3 py-2 rounded-xl font-semibold">
                                        <span className="block text-[10px] text-amber-500 uppercase font-bold">Pending</span>
                                        {(monthlyCalendarQty - monthlyCalendarDeliveredQty).toLocaleString()} units
                                    </div>
                                </div>
                            </div>

                            {/* Dairies */}
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
                                <div className="flex items-center space-x-4">
                                    <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                                        <BookOpen size={24} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-bold text-gray-800">Dairies</div>
                                        <div className="text-2xl font-black text-primary mt-0.5">{dairyQty.toLocaleString()} units</div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-50 text-xs">
                                    <div className="bg-emerald-50 text-emerald-700 px-3 py-2 rounded-xl font-semibold">
                                        <span className="block text-[10px] text-emerald-500 uppercase font-bold">Delivered</span>
                                        {dairyDeliveredQty.toLocaleString()} units
                                    </div>
                                    <div className="bg-amber-50 text-amber-700 px-3 py-2 rounded-xl font-semibold">
                                        <span className="block text-[10px] text-amber-500 uppercase font-bold">Pending</span>
                                        {(dairyQty - dairyDeliveredQty).toLocaleString()} units
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Column 2: Slip demands */}
                        <div className="space-y-6">
                            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Slip Requirements</h3>
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                                <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
                                    <table className="w-full text-left">
                                        <thead className="sticky top-0 bg-gray-50 border-b border-gray-100 z-10">
                                            <tr>
                                                <th className="p-4 font-bold text-xs text-gray-400 uppercase">Slip Number</th>
                                                <th className="p-4 font-bold text-xs text-gray-400 uppercase">Total Needed</th>
                                                <th className="p-4 font-bold text-xs text-gray-400 uppercase">Delivered / Pending</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {slipsList.length === 0 ? (
                                                <tr>
                                                    <td colSpan="3" className="p-8 text-center text-gray-400 text-sm">
                                                        No active orders with slip numbers found.
                                                    </td>
                                                </tr>
                                            ) : (
                                                slipsList.map((slip, index) => (
                                                    <tr key={index} className="hover:bg-gray-50/50 transition-colors text-sm">
                                                        <td className="p-4 font-bold text-primary">{slip.slipNumber}</td>
                                                        <td className="p-4 font-bold text-gray-800">
                                                            {slip.qty.toLocaleString()}
                                                        </td>
                                                        <td className="p-4 text-xs font-semibold space-y-1">
                                                            <div className="text-emerald-600 font-bold">Delivered: {slip.deliveredQty.toLocaleString()}</div>
                                                            <div className="text-amber-600 font-bold">Pending: {(slip.qty - slip.deliveredQty).toLocaleString()}</div>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Invoices Stats */}
            {activeTab === 'invoices' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-fadeIn">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Total Revenue (Active)</div>
                        <div className="text-3xl font-black text-gray-805 mt-2">
                            ₹{totalInvoiceRevenue.toFixed(2)}
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Total GST Collected</div>
                        <div className="text-3xl font-black text-indigo-700 mt-2">
                            ₹{totalGstCollected.toFixed(2)}
                        </div>
                        <div className="flex items-center space-x-1.5 text-[10px] text-gray-500 mt-2 font-bold flex-wrap gap-y-1">
                            <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">CGST: ₹{totalCgstCollected.toFixed(2)}</span>
                            <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">SGST: ₹{totalSgstCollected.toFixed(2)}</span>
                            <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">IGST: ₹{totalIgstCollected.toFixed(2)}</span>
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Active Invoices</div>
                        <div className="text-3xl font-black text-gray-805 mt-2">{activeInvoices.length}</div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Cancelled Invoices</div>
                        <div className="text-3xl font-black text-red-600 mt-2">{invoices.length - activeInvoices.length}</div>
                    </div>
                </div>
            )}

            {/* Quotations Stats */}
            {activeTab === 'quotations' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fadeIn">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Total Value (Active)</div>
                        <div className="text-3xl font-black text-gray-805 mt-2">
                            ₹{totalQuotationValue.toFixed(2)}
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Active Quotations</div>
                        <div className="text-3xl font-black text-gray-805 mt-2">{activeQuotations.length}</div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Cancelled Quotations</div>
                        <div className="text-3xl font-black text-red-600 mt-2">{quotations.length - activeQuotations.length}</div>
                    </div>
                </div>
            )}

            {/* Orders Stats */}
            {activeTab === 'orders' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-fadeIn">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Total Order Value (Active)</div>
                        <div className="text-3xl font-black text-gray-805 mt-2">
                            ₹{totalOrderValue.toFixed(2)}
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Active Orders</div>
                        <div className="text-3xl font-black text-gray-805 mt-2">{activeOrders.length}</div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Cancelled Orders</div>
                        <div className="text-3xl font-black text-red-600 mt-2">{orders.length - activeOrders.length}</div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Missing Order Serials</div>
                        <div className={`text-3xl font-black mt-2 ${missingOrderSeqs.length > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                            {missingOrderSeqs.length > 0 ? `${missingOrderSeqs.length} Missing` : '0 Missing'}
                        </div>
                        <div className="text-[11px] text-gray-400 mt-1 font-medium truncate" title={missingOrderSeqs.length > 0 ? `Missing Serials: ${missingOrderSeqs.join(', ')}` : 'All consecutive'}>
                            {missingOrderSeqs.length > 0 
                                ? `Missing: #${missingOrderSeqs.slice(0, 4).join(', #')}${missingOrderSeqs.length > 4 ? ` (+${missingOrderSeqs.length - 4} more)` : ''}` 
                                : `Continuous sequence #1 to #${maxOrderSeq}`}
                        </div>
                    </div>
                </div>
            )}

            {/* List Table */}
            {activeTab !== 'overview' && (
                <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-gray-100">
                    <div className="overflow-x-auto">
                        {activeTab === 'invoices' && (
                            /* Invoices Table */
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-100">
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Invoice #</th>
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Date</th>
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Customer</th>
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Total Amount</th>
                                        <th className="p-4 font-bold text-xs text-purple-700 uppercase">GST Amount</th>
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Status</th>
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {loading ? (
                                        <tr><td colSpan="7" className="p-8 text-center text-gray-400">Loading Invoices...</td></tr>
                                    ) : invoices.map((invoice) => {
                                        const cgst = parseFloat(invoice.cgst_amount || 0);
                                        const sgst = parseFloat(invoice.sgst_amount || 0);
                                        const igst = parseFloat(invoice.igst_amount || 0);
                                        const totalGst = cgst + sgst + igst;

                                        return (
                                            <tr key={invoice.id} className="hover:bg-gray-50/50 transition-colors">
                                                <td className="p-4 font-bold text-primary">#{invoice.invoice_number}</td>
                                                <td className="p-4 text-sm text-gray-600">{formatDate(invoice.invoice_date)}</td>
                                                <td className="p-4 text-sm font-semibold text-gray-800">{invoice.customer_name}</td>
                                                <td className="p-4 text-sm font-bold text-gray-900">₹{parseFloat(invoice.total_amount || 0).toFixed(2)}</td>
                                                <td className="p-4 bg-purple-50/30">
                                                    <div className="text-sm font-black text-purple-800">
                                                        ₹{totalGst.toFixed(2)}
                                                    </div>
                                                    {igst > 0 ? (
                                                        <div className="text-[10px] font-bold text-indigo-700 mt-0.5">
                                                            IGST: ₹{igst.toFixed(2)}
                                                        </div>
                                                    ) : (
                                                        <div className="text-[10px] font-semibold text-gray-500 mt-0.5 space-x-1.5">
                                                            <span>CGST: ₹{cgst.toFixed(2)}</span>
                                                            <span>|</span>
                                                            <span>SGST: ₹{sgst.toFixed(2)}</span>
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="p-4">
                                                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${invoice.status === 'Cancelled' ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-green-50 text-green-700 border border-green-100'}`}>
                                                        {invoice.status || 'Active'}
                                                    </span>
                                                </td>
                                                <td className="p-4">
                                                    <div className="flex items-center space-x-3">
                                                        <Link to={`/invoice/${invoice.id}`} className="text-gray-500 hover:text-primary transition-colors" title="View Preview">
                                                            <FileText size={18} />
                                                        </Link>
                                                        {invoice.status !== 'Cancelled' && (
                                                            <Link to={`/edit/${invoice.id}`} className="text-blue-500 hover:text-blue-700 transition-colors" title="Edit Invoice">
                                                                <Pencil size={18} />
                                                            </Link>
                                                        )}
                                                        {invoice.status !== 'Cancelled' && (
                                                            <button
                                                                onClick={() => handleCancelInvoice(invoice.id, invoice.invoice_number)}
                                                                className="text-orange-500 hover:text-orange-700 transition-colors"
                                                                title="Cancel Invoice"
                                                            >
                                                                <XCircle size={18} />
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => handleDeleteInvoice(invoice.id, invoice.invoice_number)}
                                                            className="text-red-500 hover:text-red-700 transition-colors"
                                                            title="Delete Permanently"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {!loading && invoices.length === 0 && (
                                        <tr>
                                            <td colSpan="7" className="p-12 text-center text-gray-400 text-sm">
                                                No tax invoices found. Create one to get started.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        )}

                        {activeTab === 'quotations' && (
                            /* Quotations Table */
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-100">
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Quotation #</th>
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Date</th>
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Customer</th>
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Item Category</th>
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Amount</th>
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Status</th>
                                        <th className="p-4 font-bold text-xs text-gray-400 uppercase">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {loading ? (
                                        <tr><td colSpan="7" className="p-8 text-center text-gray-400">Loading Quotations...</td></tr>
                                    ) : quotations.map((q) => (
                                        <tr key={q.id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="p-4 font-bold text-primary">{q.quotation_number}</td>
                                            <td className="p-4 text-sm text-gray-600">{formatDate(q.quotation_date)}</td>
                                            <td className="p-4 text-sm font-semibold text-gray-800">{q.customer_name}</td>
                                            <td className="p-4 text-sm text-gray-600">
                                                <div className="flex flex-wrap gap-1">
                                                    {(getDocumentItemTypesList(q).length > 0 ? getDocumentItemTypesList(q) : [q.item_type || '-']).map((t, idx) => (
                                                        <span key={idx} className="bg-blue-50 text-primary font-semibold text-xs px-2.5 py-0.5 rounded-full">
                                                            {t}
                                                        </span>
                                                    ))}
                                                </div>
                                            </td>
                                            <td className="p-4 text-sm font-bold text-gray-900">₹{parseFloat(q.total_amount).toFixed(2)}</td>
                                            <td className="p-4">
                                                <div className="flex flex-col items-start gap-1">
                                                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${q.status === 'Cancelled' ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-green-50 text-green-700 border border-green-100'}`}>
                                                        {q.status || 'Active'}
                                                    </span>
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${q.approval_status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-150' :
                                                        q.approval_status === 'Rejected' ? 'bg-rose-50 text-rose-700 border-rose-150' :
                                                            'bg-amber-50 text-amber-700 border-amber-150'
                                                        }`}>
                                                        {q.approval_status || 'Pending'}
                                                    </span>
                                                    {q.approval_status !== 'Rejected' && q.delivery_status && (
                                                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${q.delivery_status === 'Delivered' ? 'bg-blue-50 text-blue-700 border-blue-150' : 'bg-gray-100 text-gray-500 border-gray-200'
                                                            }`}>
                                                            {q.delivery_status}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                <div className="flex items-center space-x-3">
                                                    <Link to={`/quotation/${q.id}`} className="text-gray-500 hover:text-primary transition-colors" title="View Quotation">
                                                        <FileCheck size={18} />
                                                    </Link>
                                                    {q.status !== 'Cancelled' && (
                                                        <Link to={`/create-order?from_quotation=${q.id}`} className="text-emerald-605 hover:text-emerald-800 transition-colors" title="Convert to Order Form">
                                                            <ShoppingBag size={18} />
                                                        </Link>
                                                    )}
                                                    {q.status !== 'Cancelled' && (
                                                        <Link to={`/edit-quotation/${q.id}`} className="text-blue-500 hover:text-blue-700 transition-colors" title="Edit Quotation">
                                                            <Pencil size={18} />
                                                        </Link>
                                                    )}
                                                    {q.status !== 'Cancelled' && (
                                                        <button
                                                            onClick={() => handleCancelQuotation(q.id, q.quotation_number)}
                                                            className="text-orange-500 hover:text-orange-700 transition-colors"
                                                            title="Cancel Quotation"
                                                        >
                                                            <XCircle size={18} />
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => handleDeleteQuotation(q.id, q.quotation_number)}
                                                        className="text-red-500 hover:text-red-700 transition-colors"
                                                        title="Delete Quotation"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {!loading && quotations.length === 0 && (
                                        <tr>
                                            <td colSpan="7" className="p-12 text-center text-gray-400 text-sm">
                                                No quotations found. Create one to get started.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        )}

                        {activeTab === 'orders' && (() => {
                            const orderSearchLower = orderSearch.trim().toLowerCase();

                            // Filter counts
                            const activeOrdersCount = orders.filter(o => o.status !== 'Cancelled').length;
                            const pendingOrdersCount = orders.filter(o => o.delivery_status !== 'Delivered' && o.status !== 'Cancelled').length;
                            const deliveredOrdersCount = orders.filter(o => o.delivery_status === 'Delivered').length;
                            const payPendingCount = orders.filter(o => !isOrderPaymentCompleted(o) && o.status !== 'Cancelled').length;
                            const payCompletedCount = orders.filter(o => isOrderPaymentCompleted(o)).length;

                            // Category counts
                            const dailyOrdersCount = orders.filter(o => doesOrderMatchCategory(o, 'Daily Calendar')).length;
                            const monthlyOrdersCount = orders.filter(o => doesOrderMatchCategory(o, 'Monthly Calendar')).length;
                            const dairyOrdersCount = orders.filter(o => doesOrderMatchCategory(o, 'Dairy')).length;
                            const otherOrdersCount = orders.filter(o => doesOrderMatchCategory(o, 'Other')).length;

                            const baseOrders = orders.filter(order => {
                                if (orderCategoryFilter !== 'ALL' && !doesOrderMatchCategory(order, orderCategoryFilter)) {
                                    return false;
                                }
                                if (orderStatusFilter === 'ACTIVE') {
                                    if (order.status === 'Cancelled') return false;
                                } else if (orderStatusFilter === 'PENDING') {
                                    if (order.delivery_status === 'Delivered') return false;
                                } else if (orderStatusFilter === 'DELIVERED') {
                                    if (order.delivery_status !== 'Delivered') return false;
                                } else if (orderStatusFilter === 'PAY_PENDING') {
                                    if (isOrderPaymentCompleted(order)) return false;
                                } else if (orderStatusFilter === 'PAY_COMPLETED') {
                                    if (!isOrderPaymentCompleted(order)) return false;
                                } else if (orderStatusFilter === 'MISSING' || orderPricingFilter === 'MISSING') {
                                    if (getOrderPricingStatus(order) === null) return false;
                                }
                                return true;
                            }).slice().sort(compareOrdersDesc);

                            const filteredOrders = orderSearchLower
                                ? baseOrders.filter(order => {
                                    const nameMatch = (order.customer_name || '').toLowerCase().includes(orderSearchLower);
                                    const addressMatch = (order.customer_address || '').toLowerCase().includes(orderSearchLower);
                                    const billMatch = (order.bill_number || '').toLowerCase().includes(orderSearchLower);

                                    // Precise Order # matching (handles last /00 sequence value like "/00", "/01", "01", "1", "#1", etc.)
                                    const orderNum = (order.order_number || '').trim().toLowerCase();
                                    const slashParts = orderNum.split('/');
                                    const lastSeq = slashParts.length > 1 ? slashParts[slashParts.length - 1].trim() : orderNum;
                                    const lastSeqInt = parseInt(lastSeq, 10);

                                    let orderNumMatch = false;

                                    if (orderSearchLower.startsWith('/')) {
                                        // Search starts with slash, e.g. "/00", "/01", "/1"
                                        const afterSlash = orderSearchLower.slice(1).trim();
                                        if (!afterSlash) {
                                            orderNumMatch = true;
                                        } else {
                                            const afterSlashInt = parseInt(afterSlash, 10);
                                            orderNumMatch = lastSeq === afterSlash ||
                                                lastSeq.startsWith(afterSlash) ||
                                                (!isNaN(afterSlashInt) && !isNaN(lastSeqInt) && afterSlashInt === lastSeqInt);
                                        }
                                    } else {
                                        // Clean query from prefix symbols like '#', 'no', 'od'
                                        const cleanDigits = orderSearchLower.replace(/^(od|order|#|\s)+/i, '').trim();
                                        const cleanInt = parseInt(cleanDigits, 10);

                                        if (cleanDigits) {
                                            if (lastSeq === cleanDigits) {
                                                orderNumMatch = true;
                                            } else if (!isNaN(cleanInt) && !isNaN(lastSeqInt) && cleanInt === lastSeqInt) {
                                                orderNumMatch = true;
                                            } else if (cleanDigits.length >= 2 && lastSeq.includes(cleanDigits)) {
                                                orderNumMatch = true;
                                            }
                                        }

                                        // Full order number or prefix match (e.g. typing "OD/2010" or "OD/20102026/01")
                                        if (!orderNumMatch && (orderSearchLower.includes('od') || (orderSearchLower.length >= 4 && orderNum.includes(orderSearchLower)))) {
                                            orderNumMatch = true;
                                        }
                                    }

                                    // item_type is on the order level and also inside items array
                                    const itemTypeMatch = (order.item_type || '').toLowerCase().includes(orderSearchLower);
                                    const itemsMatch = Array.isArray(order.items) && order.items.some(it =>
                                        (it.item_type || '').toLowerCase().includes(orderSearchLower)
                                    );
                                    const gstinMatch = (order.gstin || '').toLowerCase().includes(orderSearchLower);
                                    const isWithGst = order.has_gst !== false && (order.has_gst === true || parseFloat(order.cgst_amount || 0) + parseFloat(order.sgst_amount || 0) + parseFloat(order.igst_amount || 0) > 0);
                                    const gstTagMatch = (isWithGst ? 'with gst' : 'without gst').includes(orderSearchLower);
                                    const gstinTagMatch = (order.gstin && order.gstin.trim() ? 'with gstin' : 'without gstin').includes(orderSearchLower);

                                    return nameMatch || addressMatch || orderNumMatch || billMatch || itemTypeMatch || itemsMatch || gstinMatch || gstTagMatch || gstinTagMatch;
                                })
                                : baseOrders;

                            return (
                                <>
                                    {/* Filter Toggle Tabs & Search Bar */}
                                    <div className="p-4 border-b border-gray-100 bg-gray-50/60 flex flex-col gap-3">
                                        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <button
                                                    type="button"
                                                    onClick={() => { setOrderStatusFilter('ALL'); setOrderPricingFilter('ALL'); }}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${orderStatusFilter === 'ALL' && orderPricingFilter === 'ALL'
                                                        ? 'bg-primary text-white shadow-xs'
                                                        : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                                                        }`}
                                                >
                                                    <span>All Orders</span>
                                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${orderStatusFilter === 'ALL' && orderPricingFilter === 'ALL' ? 'bg-white/20 text-white' : 'bg-gray-150 text-gray-600'}`}>
                                                        {orders.length}
                                                    </span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => { setOrderStatusFilter('ACTIVE'); setOrderPricingFilter('ALL'); }}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${orderStatusFilter === 'ACTIVE'
                                                        ? 'bg-green-600 text-white shadow-xs'
                                                        : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                                                        }`}
                                                >
                                                    <span>Active</span>
                                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${orderStatusFilter === 'ACTIVE' ? 'bg-white/20 text-white' : 'bg-gray-150 text-gray-600'}`}>
                                                        {activeOrdersCount}
                                                    </span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => { setOrderStatusFilter('PENDING'); setOrderPricingFilter('ALL'); }}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${orderStatusFilter === 'PENDING'
                                                        ? 'bg-amber-600 text-white shadow-xs'
                                                        : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                                                        }`}
                                                >
                                                    <span>Pending Delivery</span>
                                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${orderStatusFilter === 'PENDING' ? 'bg-white/20 text-white' : 'bg-gray-150 text-gray-600'}`}>
                                                        {pendingOrdersCount}
                                                    </span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => { setOrderStatusFilter('DELIVERED'); setOrderPricingFilter('ALL'); }}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${orderStatusFilter === 'DELIVERED'
                                                        ? 'bg-blue-600 text-white shadow-xs'
                                                        : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                                                        }`}
                                                >
                                                    <span>✓ Delivered</span>
                                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${orderStatusFilter === 'DELIVERED' ? 'bg-white/20 text-white' : 'bg-gray-150 text-gray-600'}`}>
                                                        {deliveredOrdersCount}
                                                    </span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => { setOrderStatusFilter('PAY_PENDING'); setOrderPricingFilter('ALL'); }}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${orderStatusFilter === 'PAY_PENDING'
                                                        ? 'bg-rose-600 text-white shadow-xs'
                                                        : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                                                        }`}
                                                >
                                                    <span>⏳ Payment Pending</span>
                                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${orderStatusFilter === 'PAY_PENDING' ? 'bg-white/20 text-white' : 'bg-gray-150 text-gray-600'}`}>
                                                        {payPendingCount}
                                                    </span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => { setOrderStatusFilter('PAY_COMPLETED'); setOrderPricingFilter('ALL'); }}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${orderStatusFilter === 'PAY_COMPLETED'
                                                        ? 'bg-emerald-600 text-white shadow-xs'
                                                        : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                                                        }`}
                                                >
                                                    <span>✓ Payment Completed</span>
                                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${orderStatusFilter === 'PAY_COMPLETED' ? 'bg-white/20 text-white' : 'bg-gray-150 text-gray-600'}`}>
                                                        {payCompletedCount}
                                                    </span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => { setOrderStatusFilter('MISSING'); setOrderPricingFilter('MISSING'); }}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${orderStatusFilter === 'MISSING' || orderPricingFilter === 'MISSING'
                                                        ? 'bg-amber-600 text-white shadow-xs'
                                                        : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                                                        }`}
                                                >
                                                    <span>⚠️ Missing Rate/Qty</span>
                                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${orderStatusFilter === 'MISSING' || orderPricingFilter === 'MISSING' ? 'bg-white/20 text-white' : 'bg-amber-200/80 text-amber-900'}`}>
                                                        {ordersWithoutRateOrQty.length}
                                                    </span>
                                                </button>

                                                {missingOrderSeqs.length > 0 && (
                                                    <div className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300 flex items-center gap-1.5">
                                                        <span className="text-amber-700">Missing Serials:</span>
                                                        <span className="font-mono font-black text-amber-900">
                                                            #{missingOrderSeqs.slice(0, 4).join(', #')}{missingOrderSeqs.length > 4 ? ` (+${missingOrderSeqs.length - 4} more)` : ''}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="relative w-full lg:w-72">
                                                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                                <input
                                                    type="text"
                                                    id="order-search-input"
                                                    placeholder="Search order #, bill #, customer…"
                                                    value={orderSearch}
                                                    onChange={e => setOrderSearch(e.target.value)}
                                                    className="w-full pl-9 pr-9 py-1.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                                />
                                                {orderSearch && (
                                                    <button
                                                        onClick={() => setOrderSearch('')}
                                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                                        title="Clear search"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {/* Category Filter Pills (Daily Calendar, Monthly Calendar, Dairy, Others, All) */}
                                        <div className="flex items-center gap-1.5 flex-wrap pt-2.5 border-t border-gray-200/80">
                                            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mr-1 flex items-center gap-1">
                                                <Tag size={12} className="text-gray-400" /> Category:
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setOrderCategoryFilter('ALL')}
                                                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${orderCategoryFilter === 'ALL'
                                                    ? 'bg-primary text-white shadow-xs'
                                                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                                                    }`}
                                            >
                                                <span>All Categories</span>
                                                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${orderCategoryFilter === 'ALL' ? 'bg-white/20 text-white' : 'bg-gray-150 text-gray-600'}`}>
                                                    {orders.length}
                                                </span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setOrderCategoryFilter('Daily Calendar')}
                                                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${orderCategoryFilter === 'Daily Calendar'
                                                    ? 'bg-amber-600 text-white shadow-xs'
                                                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                                                    }`}
                                            >
                                                <span>Daily Calendar</span>
                                                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${orderCategoryFilter === 'Daily Calendar' ? 'bg-white/20 text-white' : 'bg-gray-150 text-gray-600'}`}>
                                                    {dailyOrdersCount}
                                                </span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setOrderCategoryFilter('Monthly Calendar')}
                                                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${orderCategoryFilter === 'Monthly Calendar'
                                                    ? 'bg-cyan-600 text-white shadow-xs'
                                                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                                                    }`}
                                            >
                                                <span>Monthly Calendar</span>
                                                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${orderCategoryFilter === 'Monthly Calendar' ? 'bg-white/20 text-white' : 'bg-gray-150 text-gray-600'}`}>
                                                    {monthlyOrdersCount}
                                                </span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setOrderCategoryFilter('Dairy')}
                                                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${orderCategoryFilter === 'Dairy'
                                                    ? 'bg-emerald-600 text-white shadow-xs'
                                                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                                                    }`}
                                            >
                                                <span>Dairy</span>
                                                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${orderCategoryFilter === 'Dairy' ? 'bg-white/20 text-white' : 'bg-gray-150 text-gray-600'}`}>
                                                    {dairyOrdersCount}
                                                </span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setOrderCategoryFilter('Other')}
                                                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${orderCategoryFilter === 'Other'
                                                    ? 'bg-purple-600 text-white shadow-xs'
                                                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                                                    }`}
                                            >
                                                <span>Others</span>
                                                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${orderCategoryFilter === 'Other' ? 'bg-white/20 text-white' : 'bg-gray-150 text-gray-600'}`}>
                                                    {otherOrdersCount}
                                                </span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Missing Order Numbers Banner (Only inside Order Forms) */}
                                    {missingOrderSeqs.length > 0 ? (
                                        <div className="m-4 p-4 bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border-2 border-amber-300 rounded-2xl shadow-sm space-y-2.5 animate-fadeIn">
                                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="px-2.5 py-1 bg-amber-600 text-white rounded-lg text-xs font-black uppercase tracking-wider shadow-2xs flex items-center gap-1.5">
                                                        <AlertCircle size={14} />
                                                        Missing Order Numbers
                                                    </span>
                                                    <span className="text-xs font-black text-amber-950">
                                                        {missingOrderSeqs.length} {missingOrderSeqs.length === 1 ? 'number' : 'numbers'} missing in sequence (Between #1 and #{maxOrderSeq})
                                                    </span>
                                                </div>
                                                <div className="text-[11px] text-amber-800 font-semibold bg-white/70 px-2.5 py-1 rounded-lg border border-amber-200">
                                                    e.g. 1, 2, 3, 5, 6, 7, 9, 10 → Missing: <strong>4, 8</strong>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1.5 flex-wrap pt-1">
                                                <span className="text-xs font-bold text-amber-900 mr-1">Missing Serials:</span>
                                                {missingOrderSeqs.map(seq => (
                                                    <span
                                                        key={seq}
                                                        className="px-2.5 py-0.5 bg-white border border-amber-300 text-amber-900 rounded-lg text-xs font-black shadow-2xs font-mono"
                                                        title={`Order #${seq} is missing in serials sequence`}
                                                    >
                                                        #{seq}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    ) : orders.length > 0 ? (
                                        <div className="mx-4 my-3 px-4 py-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between text-xs text-emerald-800 animate-fadeIn">
                                            <div className="flex items-center gap-2">
                                                <CheckCircle size={15} className="text-emerald-600" />
                                                <span className="font-semibold">
                                                    Order Serial Numbers: <strong>All consecutive</strong> (No missing order numbers from #1 to #{maxOrderSeq})
                                                </span>
                                            </div>
                                            <span className="text-[11px] text-emerald-600 font-bold bg-white px-2 py-0.5 rounded-md border border-emerald-200">
                                                {orders.length} Orders Verified
                                            </span>
                                        </div>
                                    ) : null}
                                    {orderSearch && (
                                        <div className="px-4 py-2 bg-blue-50/40 text-[11px] text-gray-600 border-b border-blue-100/50">
                                            Showing <span className="font-bold text-primary">{filteredOrders.length}</span> of {baseOrders.length} orders
                                        </div>
                                    )}

                                    {/* Orders Table */}
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="bg-gray-50 border-b border-gray-100">
                                                <th className="p-4 font-bold text-xs text-gray-400 uppercase">Order #</th>
                                                <th className="p-4 font-bold text-xs text-purple-700 uppercase">Bill #</th>
                                                <th className="p-4 font-bold text-xs text-gray-400 uppercase">Date</th>
                                                <th className="p-4 font-bold text-xs text-gray-400 uppercase">Customer</th>
                                                <th className="p-4 font-bold text-xs text-gray-400 uppercase">Total Amount</th>
                                                <th className="p-4 font-bold text-xs text-indigo-700 uppercase">Payment Status</th>
                                                <th className="p-4 font-bold text-xs text-gray-400 uppercase">Status & Delivery</th>
                                                <th className="p-4 font-bold text-xs text-gray-400 uppercase">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {loading ? (
                                                <tr><td colSpan="8" className="p-8 text-center text-gray-400">Loading Orders...</td></tr>
                                            ) : filteredOrders.map((order) => {
                                                const pricingStatus = getOrderPricingStatus(order);
                                                const hasGst = order.has_gst !== false && (order.has_gst === true || parseFloat(order.cgst_amount || 0) + parseFloat(order.sgst_amount || 0) + parseFloat(order.igst_amount || 0) > 0);
                                                return (
                                                    <tr key={order.id} className="hover:bg-gray-50/50 transition-colors">
                                                        <td className="p-4 font-bold text-primary">
                                                            <div className="font-mono text-base font-black text-primary tracking-wide" title={`Full Order #: ${order.order_number}`}>
                                                                {formatShortOrderNumber(order.order_number)}
                                                            </div>
                                                            {pricingStatus && (
                                                                <span className={`inline-block mt-1 text-[9px] font-black px-1.5 py-0.5 rounded border uppercase tracking-wider ${pricingStatus.missing === 'BOTH'
                                                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                                                    }`}>
                                                                    ⚠️ {pricingStatus.label}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="p-4">
                                                            {order.bill_number ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openOrderBillModal(order)}
                                                                    className="font-mono text-xs font-black text-gray-800 bg-gray-100 hover:bg-purple-50 hover:text-purple-700 hover:border-purple-300 px-2.5 py-1 rounded-lg border border-gray-200 transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-2xs group"
                                                                    title="Click to edit Bill #"
                                                                >
                                                                    <span>{order.bill_number}</span>
                                                                    <Pencil size={11} className="text-gray-400 group-hover:text-purple-600 transition-colors" />
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openOrderBillModal(order)}
                                                                    className="text-[11px] font-semibold text-gray-400 hover:text-purple-700 bg-gray-50 hover:bg-purple-50 px-2.5 py-1 rounded-lg border border-dashed border-gray-300 hover:border-purple-300 transition-all cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                                                                    title="Bill number is empty. Click to enter Bill #"
                                                                >
                                                                    <Plus size={12} />
                                                                    <span>Add Bill #</span>
                                                                </button>
                                                            )}
                                                        </td>
                                                        <td className="p-4 text-sm text-gray-600">{formatDate(order.order_date)}</td>
                                                        <td className="p-4 text-sm font-semibold text-gray-800">
                                                            <div>{order.customer_name}</div>
                                                            {order.customer_address && (
                                                                <div className="text-[11px] text-gray-400 mt-0.5 leading-tight">{order.customer_address}</div>
                                                            )}
                                                            <div className="mt-1 flex flex-wrap items-center gap-1">
                                                                {order.gstin && order.gstin.trim() ? (
                                                                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                                                        <span>GSTIN:</span> {order.gstin}
                                                                    </span>
                                                                ) : (
                                                                    <span className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 border border-gray-200 italic">
                                                                        Without GSTIN
                                                                    </span>
                                                                )}
                                                                {getDocumentItemTypesList(order).map((itType, idx) => (
                                                                    <span
                                                                        key={idx}
                                                                        className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200"
                                                                    >
                                                                        {itType}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </td>
                                                        <td className="p-4 text-sm font-bold text-gray-900">
                                                            <div>₹{parseFloat(order.total_amount || 0).toFixed(2)}</div>
                                                            <div className="mt-1">
                                                                {hasGst ? (
                                                                    <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                                        With GST
                                                                    </span>
                                                                ) : (
                                                                    <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                                                                        Without GST
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {pricingStatus && (
                                                                <span className="text-[10px] text-amber-600 font-medium block mt-0.5">Rate/Qty Pending</span>
                                                            )}
                                                        </td>
                                                        <td className="p-4">
                                                            <div className="flex flex-col items-start gap-1">
                                                                {isOrderPaymentCompleted(order) ? (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openOrderPaymentModal(order)}
                                                                        className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
                                                                        title="Payment is completed. Click to update."
                                                                    >
                                                                        <span>✓ Completed</span>
                                                                        <Pencil size={10} className="opacity-60" />
                                                                    </button>
                                                                ) : (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openOrderPaymentModal(order)}
                                                                        className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
                                                                        title="Payment is pending. Click to update."
                                                                    >
                                                                        <span>⏳ Pending</span>
                                                                        <Pencil size={10} className="opacity-60" />
                                                                    </button>
                                                                )}
                                                                {parseFloat(order.payment_amount || 0) > 0 && (
                                                                    <span className="text-[10px] text-gray-500 font-medium">
                                                                        Paid: ₹{parseFloat(order.payment_amount || 0).toFixed(2)}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="p-4">
                                                            <div className="flex flex-col items-start gap-1">
                                                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${order.status === 'Cancelled' ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-green-50 text-green-700 border border-green-100'}`}>
                                                                    {order.status || 'Active'}
                                                                </span>
                                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${order.approval_status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-150' :
                                                                    order.approval_status === 'Rejected' ? 'bg-rose-50 text-rose-700 border-rose-150' :
                                                                        'bg-amber-50 text-amber-700 border-amber-150'
                                                                    }`}>
                                                                    {order.approval_status || 'Pending'}
                                                                </span>
                                                                {order.approval_status !== 'Rejected' && (
                                                                    <button
                                                                        onClick={() =>
                                                                            order.delivery_status === 'Delivered'
                                                                                ? handleMarkNotDelivered(order)
                                                                                : openDeliveryModal(order)
                                                                        }
                                                                        title={order.delivery_status === 'Delivered' ? 'Click to mark as Not Delivered' : 'Click to mark as Delivered'}
                                                                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold border cursor-pointer transition-all hover:opacity-75 ${order.delivery_status === 'Delivered' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200'
                                                                            }`}
                                                                    >
                                                                        {order.delivery_status === 'Delivered'
                                                                            ? `✓ Delivered${(order.calendars_delivered || order.slips_delivered) ? ` (${order.calendars_delivered || order.slips_delivered})` : ''}`
                                                                            : '○ Mark Delivered'
                                                                        }
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="p-4">
                                                            <div className="flex items-center space-x-3">
                                                                <Link to={`/order/${order.id}`} className="text-gray-500 hover:text-primary transition-colors" title="View Order Preview">
                                                                    <FileCheck size={18} />
                                                                </Link>
                                                                {order.status !== 'Cancelled' && (
                                                                    <Link to={`/edit-order/${order.id}`} className="text-blue-500 hover:text-blue-700 transition-colors" title="Edit Order Form">
                                                                        <Pencil size={18} />
                                                                    </Link>
                                                                )}
                                                                {order.status !== 'Cancelled' && (
                                                                    <button
                                                                        onClick={() => handleCancelOrder(order.id, order.order_number)}
                                                                        className="text-orange-500 hover:text-orange-700 transition-colors"
                                                                        title="Cancel Order Form"
                                                                    >
                                                                        <XCircle size={18} />
                                                                    </button>
                                                                )}
                                                                <button
                                                                    onClick={() => handleDeleteOrder(order.id, order.order_number)}
                                                                    className="text-red-500 hover:text-red-700 transition-colors"
                                                                    title="Delete Order Form"
                                                                >
                                                                    <Trash2 size={18} />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                            {!loading && filteredOrders.length === 0 && (
                                                <tr>
                                                    <td colSpan="8" className="p-12 text-center text-gray-400 text-sm">
                                                        {orderSearch ? `No orders match "${orderSearch}".` : 'No order forms found matching the selected filter.'}
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </>
                            );
                        })()}
                    </div>
                </div>
            )}

            {/* Delivery Quantity Modal */}
            {deliveryModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setDeliveryModal(null)}>
                    <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-fadeIn" onClick={e => e.stopPropagation()}>
                        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-5 text-white">
                            <h2 className="text-lg font-bold">Mark as Delivered</h2>
                            <p className="text-emerald-100 text-xs mt-0.5 truncate">Order #{formatShortOrderNumber(deliveryModal.order_number)} — {deliveryModal.customer_name}</p>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5">
                                    Delivered Quantity
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={deliveredQty}
                                    onChange={e => setDeliveredQty(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleSaveDelivery()}
                                    autoFocus
                                    placeholder={`Total ordered: ${deliveryModal.quantity || 0}`}
                                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-lg font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 transition-all"
                                />
                                <p className="text-[11px] text-gray-400 mt-1.5">
                                    Total ordered quantity: <span className="font-bold text-gray-600">{deliveryModal.quantity || 0}</span>
                                </p>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={() => setDeliveryModal(null)}
                                    className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSaveDelivery}
                                    className="flex-1 px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl text-sm font-bold hover:opacity-90 transition-all shadow-sm"
                                >
                                    ✓ Confirm Delivered
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Dedicated Bill Number Quick-Update Modal */}
            {orderBillModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setOrderBillModal(null)}>
                    <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-fadeIn" onClick={e => e.stopPropagation()}>
                        <div className="bg-gradient-to-r from-purple-700 to-indigo-700 p-5 text-white">
                            <div className="flex justify-between items-center">
                                <h2 className="text-base font-bold flex items-center gap-2">
                                    <FileText size={18} />
                                    <span>Update Bill Number</span>
                                </h2>
                                <button onClick={() => setOrderBillModal(null)} className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer">
                                    <X size={18} />
                                </button>
                            </div>
                            <p className="text-purple-100 text-xs mt-1 truncate">
                                Order #{formatShortOrderNumber(orderBillModal.order_number)} — {orderBillModal.customer_name}
                            </p>
                        </div>

                        <div className="p-5 space-y-4 text-xs">
                            <div>
                                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                                    <span>Bill Number</span>
                                    {orderBillModal.bill_number ? (
                                        <span className="text-[10px] text-purple-700 font-bold bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                                            Current: {orderBillModal.bill_number}
                                        </span>
                                    ) : (
                                        <span className="text-[10px] text-gray-400 font-normal italic">Currently Empty</span>
                                    )}
                                </label>
                                <input
                                    type="text"
                                    autoFocus
                                    placeholder="Enter bill # (or leave empty to clear)"
                                    value={orderBillInput}
                                    onChange={e => setOrderBillInput(e.target.value)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleSaveOrderBillNumber();
                                        }
                                    }}
                                    className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-sm font-mono font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                />
                                <p className="text-[11px] text-gray-400 mt-1.5">
                                    Bill number stays empty by default. Enter the bill number once issued, or leave empty to keep/clear.
                                </p>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
                                <div>
                                    {orderBillModal.bill_number && (
                                        <button
                                            type="button"
                                            onClick={() => handleSaveOrderBillNumber('')}
                                            disabled={savingBillNumber}
                                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                                            title="Clear bill number and reset back to empty"
                                        >
                                            Clear to Empty
                                        </button>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setOrderBillModal(null)}
                                        className="px-3 py-1.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSaveOrderBillNumber()}
                                        disabled={savingBillNumber}
                                        className="px-4 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-secondary text-white shadow-md transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                                    >
                                        {savingBillNumber ? (
                                            <>
                                                <Loader2 size={13} className="animate-spin" />
                                                <span>Saving...</span>
                                            </>
                                        ) : (
                                            <span>Save Bill #</span>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Order Payment & Bill Number Modal */}
            {orderPaymentModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setOrderPaymentModal(null)}>
                    <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-fadeIn" onClick={e => e.stopPropagation()}>
                        <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-blue-700 p-5 text-white">
                            <div className="flex justify-between items-center">
                                <h2 className="text-lg font-bold flex items-center gap-2">
                                    <CreditCard size={20} />
                                    <span>Update Payment Status</span>
                                </h2>
                                <button onClick={() => setOrderPaymentModal(null)} className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer">
                                    <X size={18} />
                                </button>
                            </div>
                            <p className="text-purple-100 text-xs mt-1 truncate">
                                Order #{formatShortOrderNumber(orderPaymentModal.order_number)} — {orderPaymentModal.customer_name}
                            </p>
                            <div className="mt-2.5 inline-block bg-white/20 backdrop-blur-xs px-2.5 py-1 rounded-lg text-xs font-bold">
                                Total Order Value: ₹{parseFloat(orderPaymentModal.total_amount || 0).toFixed(2)}
                            </div>
                        </div>

                        <div className="p-6 space-y-4 text-xs">
                            {/* 1. Payment Status Selection */}
                            <div>
                                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                                    1. Payment Status *
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setPaymentModalStatus('Payment Pending')}
                                        className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                                            paymentModalStatus === 'Payment Pending'
                                                ? 'bg-amber-50 border-amber-500 text-amber-900 font-bold shadow-xs'
                                                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                        }`}
                                    >
                                        <span className="text-sm">⏳</span>
                                        <span className="text-xs font-bold mt-1">Payment Pending</span>
                                        <span className="text-[10px] opacity-75 font-normal">Awaiting customer payment</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPaymentModalStatus('Payment Completed');
                                            if (!paymentModalAmount || parseFloat(paymentModalAmount) === 0) {
                                                setPaymentModalAmount(String(parseFloat(orderPaymentModal.total_amount || 0)));
                                            }
                                        }}
                                        className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                                            paymentModalStatus === 'Payment Completed'
                                                ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold shadow-xs'
                                                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                        }`}
                                    >
                                        <span className="text-sm">✓</span>
                                        <span className="text-xs font-bold mt-1">Payment Completed</span>
                                        <span className="text-[10px] opacity-75 font-normal">Fully received & settled</span>
                                    </button>
                                </div>
                            </div>

                            {/* 2. Bill Number */}
                            <div>
                                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                                    <span>2. Bill Number (Optional)</span>
                                    {orderPaymentModal.bill_number && (
                                        <span className="text-[10px] text-gray-400 font-normal">Current: {orderPaymentModal.bill_number}</span>
                                    )}
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. BILL-001 or Tax Invoice #"
                                    value={paymentModalBillNo}
                                    onChange={e => setPaymentModalBillNo(e.target.value)}
                                    className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-sm font-mono font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                />
                                <p className="text-[11px] text-gray-400 mt-1">Associate this order with an official printed bill / invoice number.</p>
                            </div>

                            {/* 3. Received Amount (Optional) */}
                            <div>
                                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                                    3. Amount Received (₹)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder={`Total: ${parseFloat(orderPaymentModal.total_amount || 0).toFixed(2)}`}
                                    value={paymentModalAmount}
                                    onChange={e => setPaymentModalAmount(e.target.value)}
                                    className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-sm font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                />
                            </div>

                            <div className="flex gap-3 pt-3 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={() => setOrderPaymentModal(null)}
                                    className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-50 transition-all cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={savingOrderPayment}
                                    onClick={handleSaveOrderPayment}
                                    className="flex-1 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-xs font-bold hover:opacity-90 transition-all shadow-sm cursor-pointer disabled:opacity-50"
                                >
                                    {savingOrderPayment ? 'Saving...' : '✓ Save Changes'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Custom Column Export Builder Modal */}
            {isExportModalOpen && (() => {
                // Collect combined raw and target items across all selectedReportTypes
                const combinedRawItems = selectedReportTypes.flatMap(type =>
                    getRawExportItems(type).map(item => ({ item, type }))
                );
                const combinedTargetItems = selectedReportTypes.flatMap(type =>
                    getTargetExportItems(type).map(item => ({ item, type }))
                );

                // Deduplicate party names across selected report types
                const partyMap = new Map();
                combinedRawItems.forEach(({ item, type }) => {
                    const raw = getItemPartyName(item, type).trim();
                    if (raw) {
                        const key = raw.toLowerCase();
                        if (!partyMap.has(key)) {
                            partyMap.set(key, toTitleCase(raw));
                        }
                    }
                });
                const uniquePartyNames = Array.from(partyMap.values()).sort((a, b) => a.localeCompare(b));

                // Deduplicate cities across selected report types into uniform Title Case
                const cityMap = new Map();
                combinedRawItems.forEach(({ item, type }) => {
                    const city = getItemCity(item, type);
                    if (city) {
                        const normalized = toTitleCase(city);
                        const key = normalized.toLowerCase();
                        if (!cityMap.has(key)) {
                            cityMap.set(key, normalized);
                        }
                    }
                });
                const uniqueCities = Array.from(cityMap.values()).sort((a, b) => a.localeCompare(b));

                // Extract unique months and counts across selected report types
                const monthCounts = new Map();
                combinedRawItems.forEach(({ item, type }) => {
                    const itemDate = getItemDate(item, type);
                    if (itemDate && itemDate.length >= 7) {
                        const ym = itemDate.slice(0, 7);
                        monthCounts.set(ym, (monthCounts.get(ym) || 0) + 1);
                    }
                });
                const uniqueMonths = Array.from(monthCounts.keys()).sort().reverse();

                // Extract unique dates and counts across selected report types
                const dateCounts = new Map();
                combinedRawItems.forEach(({ item, type }) => {
                    const itemDate = getItemDate(item, type);
                    if (itemDate && itemDate.length === 10) {
                        dateCounts.set(itemDate, (dateCounts.get(itemDate) || 0) + 1);
                    }
                });
                const uniqueDates = Array.from(dateCounts.keys()).sort().reverse();

                // Extract unique item types across selected orders / quotations
                const hasItemTypeCapableDocs = selectedReportTypes.includes('orders') || selectedReportTypes.includes('quotations');
                const itemTypeMap = new Map();
                combinedRawItems.forEach(({ item, type }) => {
                    if (type === 'orders' || type === 'quotations') {
                        getDocumentItemTypesList(item).forEach(label => {
                            const key = label.toLowerCase();
                            if (!itemTypeMap.has(key)) {
                                itemTypeMap.set(key, label);
                            }
                        });
                    }
                });
                const uniqueItemTypes = Array.from(itemTypeMap.values()).sort((a, b) => a.localeCompare(b));

                const isDateFilterActive = exportDateFilterMode !== 'all' && Boolean(
                    (exportDateFilterMode === 'month' && exportMonthFilter) ||
                    (exportDateFilterMode === 'date' && exportSingleDateFilter) ||
                    (exportDateFilterMode === 'range' && (exportStartDateFilter || exportEndDateFilter))
                );
                const isExportFilterActive = Boolean(
                    exportCustomerFilter.trim() ||
                    exportCityFilter.trim() ||
                    exportItemTypeFilter.trim() ||
                    isDateFilterActive
                );

                const clearAllExportFilters = () => {
                    setExportCustomerFilter('');
                    setExportCityFilter('');
                    setExportAddressFilter('');
                    setExportItemTypeFilter('');
                    setExportDateFilterMode('all');
                    setExportMonthFilter('');
                    setExportSingleDateFilter('');
                    setExportStartDateFilter('');
                    setExportEndDateFilter('');
                };

                const totalTargetRecords = combinedTargetItems.length;
                const totalRawRecords = combinedRawItems.length;
                const totalTargetExportRows = selectedReportTypes.reduce((sum, type) => sum + getExportRowRecords(type).length, 0);

                // Check if any selected type has 0 columns selected
                const typesWithoutColumns = selectedReportTypes.filter(type => (selectedColumnsByType[type] || []).length === 0);
                const isAnyColumnEmpty = typesWithoutColumns.length > 0;

                return (
                    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                        <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-xl overflow-hidden flex flex-col animate-fadeIn">
                            {/* Modal Header */}
                            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/80 shrink-0">
                                <div>
                                    <h2 className="text-lg font-bold text-gray-800 flex items-center space-x-2">
                                        <SlidersHorizontal size={20} className="text-primary" />
                                        <span>Custom Report & Column Export</span>
                                    </h2>
                                    <p className="text-xs text-gray-500 mt-0.5">Select multiple document types, customize columns for each type, and export a single combined PDF, Word, or Excel document.</p>
                                </div>
                                <button onClick={() => setIsExportModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100">
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
                                {/* 1. Report Type Multi-Selection with Checkboxes */}
                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                                            1. Select Document Types ({selectedReportTypes.length} Selected)
                                        </label>
                                        <div className="flex items-center space-x-2 text-[11px]">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedReportTypes(['invoices', 'received-invoices', 'quotations', 'orders'])}
                                                className="text-primary hover:underline font-bold cursor-pointer"
                                            >
                                                Select All 4 Types
                                            </button>
                                            <span className="text-gray-300">|</span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedReportTypes(['invoices']);
                                                    setActiveColumnConfigType('invoices');
                                                }}
                                                className="text-gray-500 hover:underline font-bold cursor-pointer"
                                            >
                                                Reset to Sales Only
                                            </button>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                        {[
                                            { key: 'invoices', label: 'Sales Invoices', icon: FileText, count: invoices.length, activeBg: 'bg-primary/10 border-primary text-primary' },
                                            { key: 'received-invoices', label: 'Received Invoices', icon: FileUp, count: receivedInvoices.length, activeBg: 'bg-purple-100 border-purple-600 text-purple-800' },
                                            { key: 'quotations', label: 'Quotations', icon: FileCheck, count: quotations.length, activeBg: 'bg-blue-100 border-blue-600 text-blue-800' },
                                            { key: 'orders', label: 'Order Forms', icon: ShoppingBag, count: orders.length, activeBg: 'bg-amber-100 border-amber-600 text-amber-800' }
                                        ].map(item => {
                                            const isChecked = selectedReportTypes.includes(item.key);
                                            const colsCount = (selectedColumnsByType[item.key] || []).length;
                                            const Icon = item.icon;
                                            return (
                                                <div
                                                    key={item.key}
                                                    onClick={() => toggleReportType(item.key)}
                                                    className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer select-none group relative ${isChecked ? `${item.activeBg} font-bold shadow-xs` : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                                                        }`}
                                                >
                                                    <div className="flex items-start justify-between">
                                                        <Icon size={18} className="mb-1.5" />
                                                        <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${isChecked ? 'bg-primary border-primary text-white' : 'border-gray-300 bg-white'}`}>
                                                            {isChecked && <Check size={12} strokeWidth={3} />}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-xs">{item.label}</div>
                                                        <div className="text-[10px] opacity-75 font-normal">({item.count} total)</div>
                                                    </div>
                                                    <div className="mt-2 pt-1.5 border-t border-black/10 flex items-center justify-between text-[10px]">
                                                        <span className="font-semibold">{colsCount} cols</span>
                                                        {isChecked && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setActiveColumnConfigType(item.key);
                                                                }}
                                                                className={`text-[10px] font-bold underline cursor-pointer hover:opacity-80 ${activeColumnConfigType === item.key ? 'text-primary' : 'text-gray-500'}`}
                                                            >
                                                                {activeColumnConfigType === item.key ? 'Active' : 'Edit Cols'}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* 2. Filter by Date or Month */}
                                <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-3">
                                    <div className="flex flex-wrap justify-between items-center gap-2">
                                        <label className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center space-x-1.5">
                                            <Calendar size={14} className="text-primary" />
                                            <span>2. Filter by Date or Month (Optional)</span>
                                        </label>
                                        {isDateFilterActive && (
                                            <div className="flex items-center space-x-2">
                                                <span className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                                                    {exportDateFilterMode === 'month' && exportMonthFilter && `Month: ${formatMonthYear(exportMonthFilter)}`}
                                                    {exportDateFilterMode === 'date' && exportSingleDateFilter && `Date: ${formatDate(exportSingleDateFilter)}`}
                                                    {exportDateFilterMode === 'range' && (exportStartDateFilter || exportEndDateFilter) && `Range: ${formatDate(exportStartDateFilter) || 'Start'} to ${formatDate(exportEndDateFilter) || 'End'}`}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setExportDateFilterMode('all');
                                                        setExportMonthFilter('');
                                                        setExportSingleDateFilter('');
                                                        setExportStartDateFilter('');
                                                        setExportEndDateFilter('');
                                                    }}
                                                    className="text-[11px] text-rose-600 hover:text-rose-800 font-bold flex items-center space-x-1 hover:underline cursor-pointer"
                                                    title="Reset date/month filter"
                                                >
                                                    <RotateCcw size={12} />
                                                    <span>Reset Date/Month</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Mode Selector Tabs */}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-white rounded-xl border border-gray-200">
                                        <button
                                            type="button"
                                            onClick={() => setExportDateFilterMode('all')}
                                            className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all text-center cursor-pointer ${
                                                exportDateFilterMode === 'all'
                                                    ? 'bg-primary text-white shadow-xs'
                                                    : 'text-gray-600 hover:bg-gray-100'
                                            }`}
                                        >
                                            All Dates
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setExportDateFilterMode('month');
                                                if (!exportMonthFilter && uniqueMonths.length > 0) {
                                                    setExportMonthFilter(uniqueMonths[0]);
                                                }
                                            }}
                                            className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all text-center cursor-pointer flex items-center justify-center space-x-1 ${
                                                exportDateFilterMode === 'month'
                                                    ? 'bg-primary text-white shadow-xs'
                                                    : 'text-gray-600 hover:bg-gray-100'
                                            }`}
                                        >
                                            <Calendar size={12} />
                                            <span>By Month</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setExportDateFilterMode('date');
                                                if (!exportSingleDateFilter && uniqueDates.length > 0) {
                                                    setExportSingleDateFilter(uniqueDates[0]);
                                                }
                                            }}
                                            className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all text-center cursor-pointer flex items-center justify-center space-x-1 ${
                                                exportDateFilterMode === 'date'
                                                    ? 'bg-primary text-white shadow-xs'
                                                    : 'text-gray-600 hover:bg-gray-100'
                                            }`}
                                        >
                                            <Calendar size={12} />
                                            <span>Particular Date</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setExportDateFilterMode('range')}
                                            className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all text-center cursor-pointer flex items-center justify-center space-x-1 ${
                                                exportDateFilterMode === 'range'
                                                    ? 'bg-primary text-white shadow-xs'
                                                    : 'text-gray-600 hover:bg-gray-100'
                                            }`}
                                        >
                                            <span>Date Range</span>
                                        </button>
                                    </div>

                                    {/* Mode 1: Month Filter View */}
                                    {exportDateFilterMode === 'month' && (
                                        <div className="space-y-2 pt-1 animate-fadeIn">
                                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                                <div className="flex-1">
                                                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Select Month:</label>
                                                    <input
                                                        type="month"
                                                        value={exportMonthFilter}
                                                        onChange={(e) => setExportMonthFilter(e.target.value)}
                                                        className="w-full bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary shadow-xs"
                                                    />
                                                </div>
                                                {exportMonthFilter && (
                                                    <div className="sm:self-end pb-0.5">
                                                        <span className="text-[11px] bg-blue-100 text-blue-800 px-2.5 py-1.5 rounded-lg font-bold border border-blue-200 block text-center">
                                                            {formatMonthYear(exportMonthFilter)}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Quick Month Pills from available records */}
                                            {uniqueMonths.length > 0 && (
                                                <div>
                                                    <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                                                        Available Months in Records:
                                                    </div>
                                                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                                                        {uniqueMonths.map((ym) => {
                                                            const count = monthCounts.get(ym) || 0;
                                                            const isSelected = exportMonthFilter === ym;
                                                            return (
                                                                <button
                                                                    key={ym}
                                                                    type="button"
                                                                    onClick={() => setExportMonthFilter(ym)}
                                                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer flex items-center space-x-1 ${
                                                                        isSelected
                                                                            ? 'bg-blue-600 text-white font-bold shadow-xs'
                                                                            : 'bg-white border border-gray-200 text-gray-700 hover:bg-blue-50'
                                                                    }`}
                                                                >
                                                                    <span>{formatMonthYear(ym)}</span>
                                                                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-white/20' : 'bg-gray-100 text-gray-600'}`}>
                                                                        {count}
                                                                    </span>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Mode 2: Particular Date Filter View */}
                                    {exportDateFilterMode === 'date' && (
                                        <div className="space-y-2 pt-1 animate-fadeIn">
                                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                                <div className="flex-1">
                                                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Select Particular Date:</label>
                                                    <input
                                                        type="date"
                                                        value={exportSingleDateFilter}
                                                        onChange={(e) => setExportSingleDateFilter(e.target.value)}
                                                        className="w-full bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary shadow-xs"
                                                    />
                                                </div>
                                                <div className="sm:self-end flex items-center gap-1.5 pb-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setExportSingleDateFilter(getTodayDateString())}
                                                        className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[11px] font-bold border border-gray-200 transition-all cursor-pointer"
                                                    >
                                                        Today
                                                    </button>
                                                    {exportSingleDateFilter && (
                                                        <span className="text-[11px] bg-blue-100 text-blue-800 px-2.5 py-1.5 rounded-lg font-bold border border-blue-200">
                                                            {formatDate(exportSingleDateFilter)}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Quick Date Pills from available records */}
                                            {uniqueDates.length > 0 && (
                                                <div>
                                                    <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                                                        Recent Dates in Records:
                                                    </div>
                                                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                                                        {uniqueDates.slice(0, 10).map((dStr) => {
                                                            const count = dateCounts.get(dStr) || 0;
                                                            const isSelected = exportSingleDateFilter === dStr;
                                                            return (
                                                                <button
                                                                    key={dStr}
                                                                    type="button"
                                                                    onClick={() => setExportSingleDateFilter(dStr)}
                                                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer flex items-center space-x-1 ${
                                                                        isSelected
                                                                            ? 'bg-blue-600 text-white font-bold shadow-xs'
                                                                            : 'bg-white border border-gray-200 text-gray-700 hover:bg-blue-50'
                                                                    }`}
                                                                >
                                                                    <span>{formatDate(dStr)}</span>
                                                                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-white/20' : 'bg-gray-100 text-gray-600'}`}>
                                                                        {count}
                                                                    </span>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Mode 3: Date Range Filter View */}
                                    {exportDateFilterMode === 'range' && (
                                        <div className="space-y-2 pt-1 animate-fadeIn">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-[11px] font-bold text-gray-700 mb-1">From Date:</label>
                                                    <input
                                                        type="date"
                                                        value={exportStartDateFilter}
                                                        onChange={(e) => setExportStartDateFilter(e.target.value)}
                                                        className="w-full bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary shadow-xs"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-bold text-gray-700 mb-1">To Date:</label>
                                                    <input
                                                        type="date"
                                                        value={exportEndDateFilter}
                                                        onChange={(e) => setExportEndDateFilter(e.target.value)}
                                                        className="w-full bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary shadow-xs"
                                                    />
                                                </div>
                                            </div>
                                            {/* Quick shortcuts for Range */}
                                            <div className="flex flex-wrap gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const today = getTodayDateString();
                                                        setExportStartDateFilter(today);
                                                        setExportEndDateFilter(today);
                                                    }}
                                                    className="px-2 py-0.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 rounded text-[10px] font-medium cursor-pointer"
                                                >
                                                    Today
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const now = new Date();
                                                        const y = now.getFullYear();
                                                        const m = String(now.getMonth() + 1).padStart(2, '0');
                                                        const start = `${y}-${m}-01`;
                                                        const endDay = new Date(y, now.getMonth() + 1, 0).getDate();
                                                        const end = `${y}-${m}-${String(endDay).padStart(2, '0')}`;
                                                        setExportStartDateFilter(start);
                                                        setExportEndDateFilter(end);
                                                    }}
                                                    className="px-2 py-0.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 rounded text-[10px] font-medium cursor-pointer"
                                                >
                                                    This Month
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const now = new Date();
                                                        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                                                        const y = lastMonth.getFullYear();
                                                        const m = String(lastMonth.getMonth() + 1).padStart(2, '0');
                                                        const start = `${y}-${m}-01`;
                                                        const endDay = new Date(y, lastMonth.getMonth() + 1, 0).getDate();
                                                        const end = `${y}-${m}-${String(endDay).padStart(2, '0')}`;
                                                        setExportStartDateFilter(start);
                                                        setExportEndDateFilter(end);
                                                    }}
                                                    className="px-2 py-0.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 rounded text-[10px] font-medium cursor-pointer"
                                                >
                                                    Last Month
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const now = new Date();
                                                        const end = getTodayDateString();
                                                        const past = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
                                                        const start = toYYYYMMDD(past);
                                                        setExportStartDateFilter(start);
                                                        setExportEndDateFilter(end);
                                                    }}
                                                    className="px-2 py-0.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 rounded text-[10px] font-medium cursor-pointer"
                                                >
                                                    Last 30 Days
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* 3. Filter with respect to City or Party */}
                                <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 space-y-3">
                                    <div className="flex flex-wrap justify-between items-center gap-2">
                                        <label className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center space-x-1.5">
                                            <Filter size={14} className="text-primary" />
                                            <span>3. Filter with Respect to City or Party (Optional)</span>
                                        </label>
                                        <div className="flex items-center space-x-2">
                                            <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${totalTargetRecords === 0
                                                ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                                : isExportFilterActive
                                                    ? 'bg-primary text-white shadow-xs'
                                                    : 'bg-gray-200 text-gray-700'
                                                }`}>
                                                {totalTargetRecords} of {totalRawRecords} records matching
                                            </span>
                                            {isExportFilterActive && (
                                                <button
                                                    type="button"
                                                    onClick={clearAllExportFilters}
                                                    className="text-[11px] text-rose-600 hover:text-rose-800 font-bold flex items-center space-x-1 hover:underline cursor-pointer"
                                                    title="Reset all filters"
                                                >
                                                    <RotateCcw size={12} />
                                                    <span>Clear All Filters</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Quick City Pills if cities are detected */}
                                    {uniqueCities.length > 0 && (
                                        <div>
                                            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
                                                <Building2 size={12} className="text-primary" />
                                                <span>Quick Select City:</span>
                                            </div>
                                            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                                                <button
                                                    type="button"
                                                    onClick={() => setExportCityFilter('')}
                                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${!exportCityFilter ? 'bg-primary text-white font-bold shadow-xs' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-100'
                                                        }`}
                                                >
                                                    All Cities ({totalRawRecords})
                                                </button>
                                                {uniqueCities.map((cityName, idx) => {
                                                    const count = combinedRawItems.filter(({ item, type }) => {
                                                        const c = getItemCity(item, type).toLowerCase();
                                                        const a = getItemAddress(item, type).toLowerCase();
                                                        return c.includes(cityName.toLowerCase()) || a.includes(cityName.toLowerCase());
                                                    }).length;
                                                    const isSelected = exportCityFilter.trim().toLowerCase() === cityName.toLowerCase();
                                                    return (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            onClick={() => setExportCityFilter(cityName)}
                                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer flex items-center space-x-1 ${isSelected ? 'bg-indigo-600 text-white font-bold shadow-xs' : 'bg-white border border-gray-200 text-gray-700 hover:bg-indigo-50'
                                                                }`}
                                                        >
                                                            <span>{cityName}</span>
                                                            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-white/20' : 'bg-gray-100 text-gray-600'}`}>{count}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {/* 1. City Filter Input */}
                                        <div>
                                            <label className="block text-[11px] font-bold text-gray-700 mb-1 flex items-center space-x-1">
                                                <Building2 size={13} className="text-indigo-600" />
                                                <span>Filter by City</span>
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    list="export-city-options"
                                                    value={exportCityFilter}
                                                    onChange={(e) => setExportCityFilter(e.target.value)}
                                                    placeholder="Type or select city..."
                                                    className="w-full bg-white border border-gray-300 rounded-lg pl-3 pr-7 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary shadow-xs"
                                                />
                                                {exportCityFilter && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setExportCityFilter('')}
                                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 rounded cursor-pointer"
                                                        title="Clear city"
                                                    >
                                                        <X size={13} />
                                                    </button>
                                                )}
                                            </div>
                                            <datalist id="export-city-options">
                                                {uniqueCities.map((cityName, i) => (
                                                    <option key={i} value={cityName} />
                                                ))}
                                            </datalist>
                                        </div>

                                        {/* 2. Customer / Party input */}
                                        <div>
                                            <label className="block text-[11px] font-bold text-gray-700 mb-1 flex items-center space-x-1">
                                                <User size={13} className="text-indigo-600" />
                                                <span>Filter by Party / Customer / Vendor</span>
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    list="export-customer-options"
                                                    value={exportCustomerFilter}
                                                    onChange={(e) => setExportCustomerFilter(e.target.value)}
                                                    placeholder="Type or select party/customer/vendor..."
                                                    className="w-full bg-white border border-gray-300 rounded-lg pl-3 pr-7 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary shadow-xs"
                                                />
                                                {exportCustomerFilter && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setExportCustomerFilter('')}
                                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 rounded cursor-pointer"
                                                        title="Clear party filter"
                                                    >
                                                        <X size={13} />
                                                    </button>
                                                )}
                                            </div>
                                            <datalist id="export-customer-options">
                                                {uniquePartyNames.map((name, i) => (
                                                    <option key={i} value={name} />
                                                ))}
                                            </datalist>
                                        </div>
                                    </div>

                                    {/* Item Type / Category Filter & Multi-Item Row Mode (for Order Forms & Quotations) */}
                                    {hasItemTypeCapableDocs && (
                                        <div className="pt-2.5 border-t border-indigo-200/70 space-y-2.5">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <label className="text-[11px] font-bold text-gray-700 flex items-center space-x-1">
                                                    <Tag size={13} className="text-amber-600" />
                                                    <span>Filter by Item Type (Order Forms & Quotations)</span>
                                                </label>
                                                <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-gray-200">
                                                    <button
                                                        type="button"
                                                        onClick={() => setExportItemSplitMode('per_item')}
                                                        className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${exportItemSplitMode === 'per_item'
                                                            ? 'bg-primary text-white shadow-2xs'
                                                            : 'text-gray-600 hover:bg-gray-100'
                                                            }`}
                                                        title="Expand multi-item orders into separate rows for each item type"
                                                    >
                                                        Item-wise (1 Row / Item)
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setExportItemSplitMode('combined')}
                                                        className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${exportItemSplitMode === 'combined'
                                                            ? 'bg-amber-600 text-white shadow-2xs'
                                                            : 'text-gray-600 hover:bg-gray-100'
                                                            }`}
                                                        title="Show 1 row per order with all item types listed together"
                                                    >
                                                        Combined (1 Row / Order)
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap gap-1.5">
                                                {[
                                                    { key: '', label: 'All Item Types' },
                                                    { key: 'Daily Calendar', label: 'Daily Calendar' },
                                                    { key: 'Monthly Calendar', label: 'Monthly Calendar' },
                                                    { key: 'Dairy', label: 'Dairy' },
                                                    { key: 'Other', label: 'Others' }
                                                ].map(cat => {
                                                    const itemEligible = combinedRawItems.filter(({ type }) => type === 'orders' || type === 'quotations');
                                                    const count = cat.key === ''
                                                        ? itemEligible.length
                                                        : itemEligible.filter(({ item }) => doesOrderMatchCategory(item, cat.key)).length;
                                                    const isSelected = exportItemTypeFilter.trim().toLowerCase() === cat.key.toLowerCase();
                                                    return (
                                                        <button
                                                            key={cat.key || 'ALL'}
                                                            type="button"
                                                            onClick={() => setExportItemTypeFilter(cat.key)}
                                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer flex items-center space-x-1 ${isSelected
                                                                ? 'bg-amber-600 text-white font-bold shadow-xs'
                                                                : 'bg-white border border-gray-200 text-gray-700 hover:bg-amber-50'
                                                                }`}
                                                        >
                                                            <span>{cat.label}</span>
                                                            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>
                                                                {count}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    list="export-item-type-options"
                                                    value={exportItemTypeFilter}
                                                    onChange={(e) => setExportItemTypeFilter(e.target.value)}
                                                    placeholder="Or type/select specific item type (e.g. Daily Calendar, Monthly Calendar, Dairy, Pamphlet...)"
                                                    className="w-full bg-white border border-gray-300 rounded-lg pl-3 pr-7 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary shadow-xs"
                                                />
                                                {exportItemTypeFilter && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setExportItemTypeFilter('')}
                                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 rounded cursor-pointer"
                                                        title="Clear item type filter"
                                                    >
                                                        <X size={13} />
                                                    </button>
                                                )}
                                                <datalist id="export-item-type-options">
                                                    {uniqueItemTypes.map((itName, i) => (
                                                        <option key={i} value={itName} />
                                                    ))}
                                                </datalist>
                                            </div>
                                        </div>
                                    )}

                                    {totalTargetRecords === 0 && (
                                        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-[11px] p-2.5 rounded-lg flex items-center space-x-2">
                                            <AlertCircle size={14} className="shrink-0 text-amber-600" />
                                            <span>No records match the selected date, month, city, party, or item type filters across the selected document types. Change or clear filters to view and export records.</span>
                                        </div>
                                    )}
                                </div>

                                {/* 4. Column Selection with Document Type Sub-Tabs */}
                                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                        <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                                            4. Choose Columns for Document Types
                                        </label>
                                        <div className="flex space-x-2 text-[11px]">
                                            <button
                                                type="button"
                                                onClick={() => selectAllColumnsForType(activeColumnConfigType)}
                                                className="text-primary hover:underline font-bold cursor-pointer"
                                            >
                                                Select All ({TYPE_LABELS[activeColumnConfigType]})
                                            </button>
                                            <span className="text-gray-300">|</span>
                                            <button
                                                type="button"
                                                onClick={() => deselectAllColumnsForType(activeColumnConfigType)}
                                                className="text-gray-500 hover:underline font-bold cursor-pointer"
                                            >
                                                Deselect All
                                            </button>
                                        </div>
                                    </div>

                                    {/* Document Type Switcher Tabs for column config */}
                                    {selectedReportTypes.length > 1 && (
                                        <div className="flex flex-wrap gap-1.5 p-1 bg-white rounded-xl border border-gray-200">
                                            {selectedReportTypes.map(type => {
                                                const isCurrentTab = activeColumnConfigType === type;
                                                const colCount = (selectedColumnsByType[type] || []).length;
                                                return (
                                                    <button
                                                        key={type}
                                                        type="button"
                                                        onClick={() => setActiveColumnConfigType(type)}
                                                        className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${isCurrentTab
                                                            ? 'bg-primary text-white shadow-xs'
                                                            : 'text-gray-600 hover:bg-gray-100'
                                                            }`}
                                                    >
                                                        <span>{TYPE_LABELS[type]}</span>
                                                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${isCurrentTab ? 'bg-white/20 text-white' : 'bg-gray-150 text-gray-600'}`}>
                                                            {colCount} cols
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Active type configuration status */}
                                    <div className="flex items-center justify-between text-[11px] font-bold text-gray-600 px-1">
                                        <span>Selecting columns for: <strong className="text-primary">{TYPE_LABELS[activeColumnConfigType]}</strong></span>
                                        <span className="text-gray-400 font-normal">({(selectedColumnsByType[activeColumnConfigType] || []).length} columns active)</span>
                                    </div>

                                    {/* Column checkboxes for activeColumnConfigType */}
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-white p-3.5 rounded-lg border border-gray-200 max-h-52 overflow-y-auto">
                                        {(COLUMN_CONFIGS[activeColumnConfigType] || []).map(col => {
                                            const currentCols = selectedColumnsByType[activeColumnConfigType] || [];
                                            const isChecked = currentCols.includes(col.key);
                                            return (
                                                <label key={col.key} className="flex items-center space-x-2 text-xs text-gray-800 cursor-pointer hover:bg-gray-50 p-1.5 rounded-md transition-colors">
                                                    <input
                                                        type="checkbox"
                                                        checked={isChecked}
                                                        onChange={() => toggleColumnForType(activeColumnConfigType, col.key)}
                                                        className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
                                                    />
                                                    <span className={isChecked ? 'font-bold text-gray-900' : 'text-gray-600'}>{col.label}</span>
                                                </label>
                                            );
                                        })}
                                    </div>

                                    {isAnyColumnEmpty && (
                                        <div className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2 font-medium">
                                            ⚠️ Please select at least one column for: <strong>{typesWithoutColumns.map(t => TYPE_LABELS[t]).join(', ')}</strong>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Modal Footer / Action Buttons */}
                            <div className="p-4 border-t border-gray-100 bg-gray-50/80 flex flex-col sm:flex-row justify-between items-center gap-3 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setIsExportModalOpen(false)}
                                    className="w-full sm:w-auto px-4 py-2 text-xs font-bold text-gray-600 hover:text-gray-800 transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>

                                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                                    {/* Export Excel Button */}
                                    <button
                                        type="button"
                                        onClick={handleRunExportExcel}
                                        disabled={isAnyColumnEmpty || totalTargetExportRows === 0}
                                        className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 shadow-sm transition-all disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                                        title="Download as single formatted Excel spreadsheet (.xls)"
                                    >
                                        <FileSpreadsheet size={16} />
                                        <span>Download Excel ({totalTargetExportRows})</span>
                                    </button>

                                    {/* Export Word Button */}
                                    <button
                                        type="button"
                                        onClick={handleRunExportWord}
                                        disabled={isAnyColumnEmpty || totalTargetExportRows === 0}
                                        className="flex-1 sm:flex-initial bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 shadow-sm transition-all disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                                        title="Download as single Microsoft Word document (.doc)"
                                    >
                                        <FileText size={16} />
                                        <span>Download Word ({totalTargetExportRows})</span>
                                    </button>

                                    {/* Export PDF Button */}
                                    <button
                                        type="button"
                                        onClick={handleRunExportPDF}
                                        disabled={generatingPdf || isAnyColumnEmpty || totalTargetExportRows === 0}
                                        className="flex-1 sm:flex-initial bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 shadow-sm transition-all disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                                        title="Download as single combined PDF Report (.pdf)"
                                    >
                                        {generatingPdf ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                                        <span>Download PDF ({totalTargetExportRows})</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
};

export default Dashboard;
