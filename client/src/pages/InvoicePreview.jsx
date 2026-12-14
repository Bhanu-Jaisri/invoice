import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Printer, Download, FileText, FileSpreadsheet } from 'lucide-react';
import { formatCurrency } from '../utils/numberToWords';
import { applyTheme } from '../utils/theme';
import { exportInvoiceToWord, exportReportToExcel, extractCityFromAddress, exportElementToA4Pdf } from '../utils/cityAndExportUtils';
import signatureImg from '../assets/signature.jpg?inline';

const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
};

const InvoicePreview = () => {
    const { id } = useParams();
    const location = useLocation();
    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user'));
        fetch(`${import.meta.env.VITE_API_URL}/api/invoices/${id}`, {
            headers: { 'x-user-id': user ? user.id : '' }
        })
            .then(res => res.json())
            .then(data => {
                setInvoice(data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, [id]);

    useEffect(() => {
        if (invoice && invoice.office_theme) {
            applyTheme(invoice.office_theme);
        }
        return () => {
            const user = JSON.parse(localStorage.getItem('user'));
            if (user && user.office_theme) {
                applyTheme(user.office_theme);
            } else {
                applyTheme('blue');
            }
        };
    }, [invoice]);

    const handlePrint = () => {
        window.print();
    };

    const handleDownload = async () => {
        try {
            setGenerating(true);
            const element = document.getElementById('invoice-content');

            if (!element) {
                console.error('[PDF] Element #invoice-content not found!');
                setGenerating(false);
                return;
            }

            const dateVal = invoice.invoice_date || new Date().toISOString();
            const dateObj = new Date(dateVal);
            const dayStr = String(isNaN(dateObj.getTime()) ? new Date().getDate() : dateObj.getDate()).padStart(2, '0');
            const monthStr = String(isNaN(dateObj.getTime()) ? (new Date().getMonth() + 1) : (dateObj.getMonth() + 1)).padStart(2, '0');
            const yearStr = isNaN(dateObj.getTime()) ? new Date().getFullYear() : dateObj.getFullYear();
            const dateFormatted = `${dayStr}${monthStr}${yearStr}`;

            const customerNameStr = invoice.customer_name || 'customer';
            const sanitizedCustomerName = customerNameStr
                .toLowerCase()
                .trim()
                .replace(/\s+/g, '_')
                .replace(/[^a-z0-9_]/g, '');

            const invoiceNumStr = invoice.invoice_number || 'invoice';
            const pdfFilename = `${invoiceNumStr.replace(/\//g, '_')}_${sanitizedCustomerName}_${dateFormatted}.pdf`;

            await exportElementToA4Pdf(element, pdfFilename, { forcedOrientation: 'portrait' });
            setGenerating(false);
        } catch (err) {
            console.error('[PDF] Error:', err);
            setGenerating(false);
            alert(`PDF creation failed: ${err.message}\n\nPlease try again or use Print -> Save as PDF.`);
        }
    };

    const handleDownloadWord = () => {
        if (!invoice) return;
        const user = JSON.parse(localStorage.getItem('user')) || {};
        const company = {
            name: invoice.office_name || user.office_name || 'NRG JAISRI PRINTERS',
            address: invoice.office_address || user.office_address || '',
            gstin: invoice.office_gstin || user.office_gstin || '',
            mobile: invoice.office_mobile || user.office_mobile || '',
            email: invoice.office_email || user.office_email || ''
        };
        const sanitizedCustomerName = (invoice.customer_name || 'customer').replace(/[^a-zA-Z0-9_-]/g, '_');
        const invoiceNumStr = (invoice.invoice_number || 'invoice').replace(/[\/\\]/g, '_');
        const filename = `${invoiceNumStr}_${sanitizedCustomerName}`;
        exportInvoiceToWord(invoice, invoice.items, company, filename);
    };

    const handleDownloadExcel = () => {
        if (!invoice) return;
        const user = JSON.parse(localStorage.getItem('user')) || {};
        const company = {
            name: invoice.office_name || user.office_name || 'NRG JAISRI PRINTERS',
            address: invoice.office_address || user.office_address || '',
            gstin: invoice.office_gstin || user.office_gstin || '',
            mobile: invoice.office_mobile || user.office_mobile || '',
            email: invoice.office_email || user.office_email || ''
        };
        const customerCity = extractCityFromAddress(invoice.customer_address || '');
        const headers = ['#', 'Item Description', 'HSN/SAC', 'Quantity', 'Unit', 'Price/Unit (₹)', 'Amount (₹)'];
        const rows = (invoice.items || []).map((item, idx) => [
            idx + 1,
            item.description || '-',
            item.hsn_sac || '-',
            item.quantity || 1,
            item.unit || '1',
            parseFloat(item.price_per_unit || 0).toFixed(2),
            parseFloat(item.amount || ((item.quantity || 1) * (item.price_per_unit || 0))).toFixed(2)
        ]);
        const filterNotes = [
            `Invoice #: ${invoice.invoice_number}`,
            `Date: ${formatDate(invoice.invoice_date)}`,
            `Customer: ${invoice.customer_name}`,
            customerCity ? `City: ${customerCity}` : null
        ].filter(Boolean);

        const sanitizedCustomerName = (invoice.customer_name || 'customer').replace(/[^a-zA-Z0-9_-]/g, '_');
        const invoiceNumStr = (invoice.invoice_number || 'invoice').replace(/[\/\\]/g, '_');
        const filename = `${invoiceNumStr}_${sanitizedCustomerName}`;
        exportReportToExcel({
            title: `TAX INVOICE - ${invoice.invoice_number}`,
            company,
            filterNotes,
            headers,
            rows,
            filename
        });
    };

    const autoDownloadTriggered = useRef(false);
    useEffect(() => {
        if (loading || !invoice || autoDownloadTriggered.current) return;
        const params = new URLSearchParams(window.location.search);
        const autoDownload = params.get('autoDownload') === 'true';
        const sessionKey = `pdf_done_${id}`;
        if (autoDownload && !sessionStorage.getItem(sessionKey)) {
            autoDownloadTriggered.current = true;
            sessionStorage.setItem(sessionKey, 'true');
            const newUrl = window.location.pathname;
            window.history.replaceState({}, '', newUrl);
            setTimeout(() => { handleDownload(); }, 300);
        }
    }, [loading, invoice, id]);

    if (loading) return <div className="p-8 text-center">Loading Invoice...</div>;
    if (!invoice) return <div className="p-8 text-center text-red-500">Invoice not found</div>;

    const subTotal = invoice.items.reduce((sum, item) => sum + (item.quantity * item.price_per_unit), 0);

    const officeName = invoice.office_name || 'NRG JAISRI PRINTERS';
    const officeAddress = invoice.office_address || '8/26/D, KANNA NAGAR, Pudur Sivakasi, Naranapuram,\nVirudhunagar, Tamil Nadu - 626 189.';
    const officeGstin = invoice.office_gstin || '33AGVPR1083P1ZK';
    const officeEmail = invoice.office_email || 'nrgjaisriprinters@gmail.com';
    const officeMobile = invoice.office_mobile || '9842719397';
    const officeState = invoice.office_state || 'Tamil Nadu';
    const customerCity = extractCityFromAddress(invoice.customer_address || '');

    return (
        <div className="w-[800px] max-w-full mx-auto mb-10">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6 print:hidden">
                <Link to="/" className="flex items-center text-gray-600 hover:text-primary font-bold text-xs">
                    <ArrowLeft size={18} className="mr-1.5" />
                    Back to Dashboard
                </Link>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    {/* Excel Button */}
                    <button
                        onClick={handleDownloadExcel}
                        className="flex-1 sm:flex-none items-center justify-center space-x-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex"
                        title="Download Invoice as Excel (.xls)"
                    >
                        <FileSpreadsheet size={16} className="text-emerald-600" />
                        <span>Excel</span>
                    </button>

                    {/* Word Button */}
                    <button
                        onClick={handleDownloadWord}
                        className="flex-1 sm:flex-none items-center justify-center space-x-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex"
                        title="Download Invoice as Microsoft Word Document (.doc)"
                    >
                        <FileText size={16} className="text-blue-600" />
                        <span>Word</span>
                    </button>

                    {/* PDF Button */}
                    <button
                        onClick={handleDownload}
                        disabled={generating}
                        className="flex-1 sm:flex-none items-center justify-center space-x-1.5 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs disabled:opacity-50 cursor-pointer flex"
                        title="Download Invoice as PDF (.pdf)"
                    >
                        <Download size={16} className="text-rose-600" />
                        <span>{generating ? 'Generating...' : 'PDF'}</span>
                    </button>

                    {/* Print Button */}
                    <button
                        onClick={handlePrint}
                        className="flex-1 sm:flex-none items-center justify-center space-x-1.5 bg-primary text-white hover:bg-secondary px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex"
                    >
                        <Printer size={16} />
                        <span>Print</span>
                    </button>
                </div>
            </div>

            <div className="bg-white p-6 md:p-8 rounded-xl shadow-lg border border-gray-200 flex flex-col w-[800px] max-w-full mx-auto print:p-0 print:shadow-none print:border-none" id="invoice-content" style={{ minHeight: '1050px' }}>
                {/* TOP MATTER */}
                <div className="flex-none">
                    <div className="bg-dark text-gray-900 p-4 rounded-lg relative overflow-hidden mb-2 print:p-4 print:mb-2 print:rounded-none">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-primary transform rotate-45 translate-x-32 -translate-y-32 opacity-20"></div>
                        <div className="absolute bottom-0 left-0 w-32 h-32 bg-secondary transform -rotate-45 -translate-x-16 translate-y-16 opacity-20"></div>

                        <div className="relative z-10 flex justify-between items-start">
                            <div>
                                <h1 className="text-2xl font-bold uppercase tracking-wider text-primary mb-1 print:text-xl">{officeName}</h1>
                                <div className="text-xs text-gray-700 leading-tight max-w-md">
                                    {officeAddress.split('\n').map((line, idx) => (
                                        <React.Fragment key={idx}>
                                            {line}
                                            <br />
                                        </React.Fragment>
                                    ))}
                                    Mobile: {officeMobile} | Email: {officeEmail}
                                </div>
                                <div className="mt-2 flex gap-4 text-xs">
                                    <div>
                                        <span className="text-gray-500 block text-xs uppercase">GSTIN</span>
                                        <span className="font-bold text-gray-800">{officeGstin}</span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500 block text-xs uppercase">State</span>
                                        <span>{officeState}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-row justify-between items-start mt-4 px-4 print:mt-1 print:px-0 gap-4">
                        <div className="w-1/2">
                            {invoice.status === 'Cancelled' && (
                                <div className="bg-red-100 text-red-700 px-4 py-2 rounded-lg font-bold text-center mb-4 border-2 border-red-200 uppercase tracking-widest text-sm">
                                    This Invoice is Cancelled / Void
                                </div>
                            )}
                            <h3 className="text-primary font-bold text-lg mb-2">Bill To</h3>
                            <div className="text-xl font-bold text-gray-800">{invoice.customer_name}</div>
                            <div className="text-gray-600 whitespace-pre-line text-sm">{invoice.customer_address}</div>
                            {customerCity && (
                                <div className="mt-1 text-xs font-bold text-primary flex items-center space-x-1">
                                    <span>📍 City:</span>
                                    <span className="text-gray-900">{customerCity}</span>
                                </div>
                            )}
                            <div className="mt-2 text-sm">
                                <span className="font-bold">GSTIN/UIN:</span> {invoice.gstin || 'N/A'}
                            </div>
                        </div>
                        <div className="w-1/2 text-right">
                            <h2 className="text-2xl font-bold text-gray-800 mb-2 uppercase">Tax Invoice</h2>
                            <div className="flex justify-end gap-6 text-xs text-right">
                                <div>
                                    <div className="font-bold text-gray-600 uppercase text-[10px]">Invoice No.</div>
                                    <div className="font-bold text-gray-800 text-sm">{invoice.invoice_number}</div>
                                </div>
                                <div>
                                    <div className="font-bold text-gray-600 uppercase text-[10px]">Date</div>
                                    <div className="font-bold text-gray-800 text-sm">{formatDate(invoice.invoice_date)}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Middle - Table Area */}
                <div className="flex-1 relative flex flex-col p-4 md:p-8 pt-0 main-content">
                    {/* Watermark */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
                        <div className="text-[50px] font-black text-gray-300 opacity-[0.30] -rotate-[25deg] whitespace-nowrap select-none uppercase tracking-widest">
                            {officeName}
                        </div>
                    </div>

                    <div className="relative" style={{ zIndex: 1 }}>
                        <table className="w-full text-sm border-collapse">
                            <thead>
                                <tr className="bg-dark text-gray-900 text-sm uppercase">
                                    <th className="p-2 text-left w-12">Qty</th>
                                    <th className="p-2 text-left">Item Name</th>
                                    <th className="p-2 text-center w-24">HSN/SAC</th>
                                    <th className="p-2 text-center w-20">Unit</th>
                                    <th className="p-2 text-right w-24">Price/Unit</th>
                                    <th className="p-2 text-right w-28">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="text-sm text-gray-700">
                                {invoice.items.map((item, idx) => (
                                    <tr key={idx} className="border-b border-gray-100">
                                        <td className="p-2 font-bold">{item.quantity}</td>
                                        <td className="p-2 font-medium">{item.description}</td>
                                        <td className="p-2 text-center">{item.hsn_sac}</td>
                                        <td className="p-2 text-center">{item.unit || '1'}</td>
                                        <td className="p-2 text-right">₹{parseFloat(item.price_per_unit).toFixed(2)}</td>
                                        <td className="p-2 text-right font-bold text-gray-900">₹{parseFloat(item.amount).toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* BOTTOM (TOTALS & SIGNATORY) */}
                <div className="flex-none mt-auto">
                    <div className="flex flex-row border-t-2 border-gray-100 pt-2">
                        <div className="w-[65%] border-r border-gray-100 pr-4">
                            <div className="text-[10px] text-primary font-bold uppercase mb-1">Invoice Amount In Words</div>
                            <div className="text-gray-800 text-xs font-bold italic mb-3">
                                {formatCurrency(parseFloat(invoice.total_amount))}
                            </div>

                            <div className="grid grid-cols-2 gap-4 mb-3">
                                <div>
                                    <div className="text-[10px] text-primary font-bold uppercase mb-1">Bank Details</div>
                                    <div className="text-[10px] text-gray-700 leading-tight">
                                        <strong>Bank:</strong> {invoice.bank_name || 'TAMILNAD MERCANTILE BANK'}<br />
                                        <strong>Branch:</strong> {invoice.bank_branch || 'SIVAKASI'}<br />
                                        <strong>Account Name:</strong> {invoice.account_name || officeName}<br />
                                        <strong>A/c No:</strong> {invoice.account_no || '003150050802592'}<br />
                                        <strong>IFSC:</strong> {invoice.ifsc_code || 'TMBL0000003'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[10px] text-primary font-bold uppercase mb-1">Terms And Conditions</div>
                                    <div className="text-[9px] text-gray-500 leading-tight whitespace-pre-line">
                                        {invoice.terms_conditions || (
                                            <>
                                                1. Certified that the particulars given above are true and correct<br />
                                                2. Good once sold cannot be taken back.<br />
                                                3. Our responsibility ceases at godown.<br />
                                                4. Interest at 24% p.a. for late payment.<br />
                                                5. Subject to Sivakasi Jurisidiction.
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="w-[35%] pl-4">
                            <div className="space-y-1">
                                <div className="flex justify-between text-xs text-gray-600">
                                    <span>Sub Total</span>
                                    <span className="font-bold text-gray-800">₹{parseFloat(invoice.subtotal || subTotal).toFixed(2)}</span>
                                </div>
                                {invoice.cgst_amount > 0 && (
                                    <div className="flex justify-between text-xs text-gray-600">
                                        <span>CGST ({invoice.cgst_rate}%)</span>
                                        <span className="font-bold text-gray-800">₹{parseFloat(invoice.cgst_amount).toFixed(2)}</span>
                                    </div>
                                )}
                                {invoice.sgst_amount > 0 && (
                                    <div className="flex justify-between text-xs text-gray-600">
                                        <span>SGST ({invoice.sgst_rate}%)</span>
                                        <span className="font-bold text-gray-800">₹{parseFloat(invoice.sgst_amount).toFixed(2)}</span>
                                    </div>
                                )}
                                {invoice.igst_amount > 0 && (
                                    <div className="flex justify-between text-xs text-gray-600">
                                        <span>IGST ({invoice.igst_rate}%)</span>
                                        <span className="font-bold text-gray-800">₹{parseFloat(invoice.igst_amount).toFixed(2)}</span>
                                    </div>
                                )}
                                {invoice.round_off !== 0 && (
                                    <div className="flex justify-between text-xs text-gray-600">
                                        <span>Round Off</span>
                                        <span className="font-bold text-gray-800">₹{parseFloat(invoice.round_off || 0).toFixed(2)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between p-2 bg-primary text-white rounded mt-2">
                                    <span className="font-bold text-xs uppercase">Total</span>
                                    <span className="font-bold text-lg">₹{parseFloat(invoice.total_amount).toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="mt-4">
                        <div className="flex justify-end pr-4">
                            <div className="text-center">
                                <div className="text-xs font-bold text-gray-800 mb-1 lowercase">For: <span className="uppercase">{officeName}</span></div>
                                <div className="flex justify-center my-1">
                                    <img
                                        src={signatureImg}
                                        alt="Authorized Signatory"
                                        className="h-12 w-auto object-contain mix-blend-multiply"
                                    />
                                </div>
                                <div className="text-[10px] text-gray-600">Authorized Signatory</div>
                            </div>
                        </div>
                        <div className="mt-8 text-center text-[10px] text-gray-400">
                            Powered by {officeName}
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                @media print {
                    @page { size: A4 portrait; margin: 0mm; }
                    body { margin: 0; padding: 0; background: #fff; }
                    .print\\:hidden { display: none !important; }
                    body * { visibility: hidden; -webkit-print-color-adjust: exact; }
                    #invoice-content, #invoice-content * { visibility: visible; }
                    #invoice-content {
                        position: absolute; left: 0; top: 0;
                        width: 210mm !important;
                        min-height: 297mm !important;
                        margin: 0 !important;
                        padding: 10mm !important;
                        box-sizing: border-box;
                        display: flex !important;
                        flex-direction: column !important;
                    }
                }
            `}</style>
        </div>
    );
};

export default InvoicePreview;
