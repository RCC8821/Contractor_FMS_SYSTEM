import React, { useState, useMemo, useRef } from 'react';
import {
  useGetSDAmountQuery,
  useUpdateSDAmountMutation,
  useGetBankNamesQuery,
} from '../../features/Payment/SD_Amount_Slice';
import { Search, Filter, RefreshCw, CheckSquare, Square, ArrowDown, ChevronDown } from 'lucide-react';

const SD_Amount = () => {
  const { data: apiResponse, isLoading, isError, refetch } = useGetSDAmountQuery();
  const { data: bankNames = [] } = useGetBankNamesQuery();
  const [updateSDAmount, { isLoading: isSubmitting }] = useUpdateSDAmountMutation();

  const billsData = apiResponse?.data || [];
  const uniqueVendors = apiResponse?.uniqueVendors || [];
  const uniqueSites = apiResponse?.uniqueSites || []; // Dropdown ke liye Sites

  // Filter UI state
  const [selectedVendor, setSelectedVendor] = useState('');
  const [selectedSite, setSelectedSite] = useState(''); // Ab yeh dropdown value store karega

  // Applied Filters
  const [appliedVendor, setAppliedVendor] = useState('');
  const [appliedSite, setAppliedSite] = useState('');

  // Multi-selection state
  const [selectedRowIndexes, setSelectedRowIndexes] = useState([]);
  
  // Custom Paid Amount override state for selected rows { [rowIndex]: numericPaidAmount }
  const [paidAmountOverrides, setPaidAmountOverrides] = useState({});

  // Payment Form state
  const [paymentForm, setPaymentForm] = useState({
    bankDetails: '',
    paymentMode: '',
    paymentDetails: '',
    paymentDate: new Date().toISOString().split('T')[0],
  });

  // Ref for scrolling to payment section
  const paymentSectionRef = useRef(null);

  // Scroll to Payment Section function
  const scrollToPayment = () => {
    paymentSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Filter Button Handler
  const handleApplyFilter = () => {
    setAppliedVendor(selectedVendor);
    setAppliedSite(selectedSite);
  };

  // Filter Logic (Exact match for both Dropdowns)
  const filteredData = useMemo(() => {
    return billsData.filter((item) => {
      const matchVendor = appliedVendor
        ? item.contractorName.toLowerCase() === appliedVendor.toLowerCase()
        : true;
      const matchSite = appliedSite
        ? item.siteName.toLowerCase() === appliedSite.toLowerCase() // Exact match for dropdown
        : true;
      return matchVendor && matchSite;
    });
  }, [billsData, appliedVendor, appliedSite]);

  // Toggle Row Selection
  const toggleRow = (rowIndex) => {
    setSelectedRowIndexes((prev) =>
      prev.includes(rowIndex)
        ? prev.filter((id) => id !== rowIndex)
        : [...prev, rowIndex]
    );
  };

  // Select All Toggle
  const toggleSelectAll = () => {
    if (selectedRowIndexes.length === filteredData.length && filteredData.length > 0) {
      setSelectedRowIndexes([]);
    } else {
      setSelectedRowIndexes(filteredData.map((item) => item.rowIndex));
    }
  };

  // Change Paid Amount Override
  const handlePaidAmountChange = (rowIndex, value, maxAmount) => {
    const numericVal = parseFloat(value) || 0;
    setPaidAmountOverrides((prev) => ({
      ...prev,
      [rowIndex]: Math.min(numericVal, maxAmount),
    }));
  };

  // Calculate Selected Totals
  const selectedSummary = useMemo(() => {
    let totalPayable = 0;
    let totalPaid = 0;
    let totalBalance = 0;

    selectedRowIndexes.forEach((idx) => {
      const row = billsData.find((b) => b.rowIndex === idx);
      if (row) {
        const payable = row.sdAmount;
        const paid = paidAmountOverrides[idx] !== undefined ? paidAmountOverrides[idx] : payable;
        const balance = Math.max(0, payable - paid);

        totalPayable += payable;
        totalPaid += paid;
        totalBalance += balance;
      }
    });

    return { totalPayable, totalPaid, totalBalance };
  }, [selectedRowIndexes, billsData, paidAmountOverrides]);

  // Submit Handler -> POST API
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (selectedRowIndexes.length === 0) {
      alert('Kripya kam se kam ek bill select karein!');
      return;
    }

    if (!paymentForm.bankDetails || !paymentForm.paymentMode) {
      alert('Bank Details aur Payment Mode chunna zaroori hai!');
      return;
    }

    const payload = selectedRowIndexes.map((idx) => {
      const row = billsData.find((b) => b.rowIndex === idx);
      const payable = row.sdAmount;
      const paid = paidAmountOverrides[idx] !== undefined ? paidAmountOverrides[idx] : payable;
      const balance = Math.max(0, payable - paid);

      return {
        rowIndex: row.rowIndex,
        payableAmount: payable,
        paidAmount: paid,
        balanceAmount: balance,
        bankDetails: paymentForm.bankDetails,
        paymentMode: paymentForm.paymentMode,
        paymentDetails: paymentForm.paymentDetails,
        paymentDate: paymentForm.paymentDate,
        grandTotal: paid,
      };
    });

    try {
      const res = await updateSDAmount(payload).unwrap();
      if (res?.success) {
        alert(res?.message || 'Payment successfully submit ho gaya!');
        setSelectedRowIndexes([]);
        setPaidAmountOverrides({});
        setPaymentForm({
          bankDetails: '',
          paymentMode: '',
          paymentDetails: '',
          paymentDate: new Date().toISOString().split('T')[0],
        });
        refetch();
      }
    } catch (err) {
      console.error('Submit Error:', err);
      alert('Submit karne me error aaya: ' + (err?.data?.error || err.message));
    }
  };

  if (isLoading) return <div className="p-8 text-center text-slate-600 font-semibold">SD Amount Data Load Ho Raha Hai...</div>;
  if (isError) return <div className="p-8 text-center text-red-500 font-semibold">Data Load karne me issue aaya. Page refresh karein.</div>;

  return (
    <div className="p-4 md:p-6 bg-slate-50 min-h-screen">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Contractor SD Amount Payment</h1>
          <p className="text-xs text-slate-500 font-medium">Pending SD Amount Clear Karein</p>
        </div>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 text-xs bg-white border border-slate-200 px-3 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Data
        </button>
      </div>

      {/* 🔍 FILTER SECTION */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          
          {/* Vendor Filter (Dropdown) */}
          <div className="md:col-span-5">
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Vendor</label>
            <select
              className="w-full border border-slate-200 bg-slate-50/50 rounded-xl p-3 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              value={selectedVendor}
              onChange={(e) => setSelectedVendor(e.target.value)}
            >
              <option value="">All Vendors</option>
              {uniqueVendors.map((v, i) => (
                <option key={i} value={v.vendorFirmName}>
                  {v.vendorFirmName}
                </option>
              ))}
            </select>
          </div>

          {/* Site Name Filter (Dropdown) */}
          <div className="md:col-span-5">
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Site Name</label>
            <select
              className="w-full border border-slate-200 bg-slate-50/50 rounded-xl p-3 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              value={selectedSite}
              onChange={(e) => setSelectedSite(e.target.value)}
            >
              <option value="">All Sites</option>
              {uniqueSites.map((s, i) => (
                <option key={i} value={s.siteName}>
                  {s.siteName}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Action Button */}
          <div className="md:col-span-2">
            <button
              onClick={handleApplyFilter}
              className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold p-3 rounded-xl transition-all shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 text-sm"
            >
              <Filter className="w-4 h-4" /> Filter
            </button>
          </div>
        </div>
      </div>

      {/* 📊 TABLE DATA DISPLAY */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-100 text-slate-700 font-bold text-xs">
              <tr>
                <th className="p-3.5 border-b text-center w-12">
                  <button onClick={toggleSelectAll} type="button" className="text-slate-600">
                    {selectedRowIndexes.length === filteredData.length && filteredData.length > 0 ? (
                      <CheckSquare className="w-4 h-4 text-amber-600" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="p-3.5 border-b">Date</th>
                <th className="p-3.5 border-b">Project Name</th>
                <th className="p-3.5 border-b">Contractor Firm</th>
                <th className="p-3.5 border-b">Bill No</th>
                <th className="p-3.5 border-b">Bill Date</th>
                <th className="p-3.5 border-b">Summary Sheet No</th>
                <th className="p-3.5 border-b text-right">SD Amount</th>
                <th className="p-3.5 border-b text-right w-36">Paying Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-800">
              {filteredData.map((item) => {
                const isSelected = selectedRowIndexes.includes(item.rowIndex);
                const currentPaidVal = paidAmountOverrides[item.rowIndex] !== undefined ? paidAmountOverrides[item.rowIndex] : item.sdAmount;

                return (
                  <tr
                    key={item.rowIndex}
                    className={`transition-colors cursor-pointer ${
                      isSelected ? 'bg-amber-50/80 font-semibold' : 'hover:bg-slate-50'
                    }`}
                    onClick={() => toggleRow(item.rowIndex)}
                  >
                    <td className="p-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                        checked={isSelected}
                        onChange={() => toggleRow(item.rowIndex)}
                      />
                    </td>
                    <td className="p-3.5">{item.date}</td>
                    <td className="p-3.5 font-bold text-slate-900">{item.siteName}</td>
                    <td className="p-3.5">{item.contractorName}</td>
                    <td className="p-3.5 font-mono">{item.rccBillNo}</td>
                    <td className="p-3.5">{item.billDate}</td>
                    <td className="p-3.5">{item.rccSummaryNo}</td>
                    <td className="p-3.5 text-right font-bold text-green-700 text-sm">
                      ₹{item.sdAmount.toLocaleString()}
                    </td>
                    <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      {isSelected ? (
                        <input
                          type="number"
                          className="w-28 border border-slate-300 rounded-lg p-1 text-right text-xs font-bold bg-white text-slate-800 focus:ring-2 focus:ring-amber-500"
                          value={currentPaidVal}
                          onChange={(e) => handlePaidAmountChange(item.rowIndex, e.target.value, item.sdAmount)}
                        />
                      ) : (
                        <span className="text-slate-400 font-mono">₹{item.sdAmount.toLocaleString()}</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredData.length === 0 && (
                <tr>
                  <td colSpan="9" className="p-8 text-center text-slate-400 font-medium">
                    Koi Pending SD Amount Data Nahi Mila.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 🔽 FLOATING "GO TO PAYMENT" BUTTON */}
      {selectedRowIndexes.length > 0 && (
        <div className="fixed bottom-6 right-6 z-50">
          <button
            onClick={scrollToPayment}
            className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-5 py-3 rounded-2xl shadow-xl shadow-amber-500/30 flex items-center gap-2 text-sm transition-all hover:scale-105 animate-bounce"
          >
            <ArrowDown className="w-4 h-4" />
            Go to Payment ({selectedRowIndexes.length})
          </button>
        </div>
      )}

      {/* 💳 PAYMENT SECTION — TABLE KE BAAD */}
      {selectedRowIndexes.length > 0 && (
        <div
          ref={paymentSectionRef}
          className="bg-white p-6 rounded-2xl shadow-md border-2 border-amber-400 mb-10 scroll-mt-24"
        >
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 mb-5 border-b border-slate-100 gap-3">
            <div>
              <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                <ChevronDown className="w-5 h-5 text-amber-500" />
                Selected Bills Payment ({selectedRowIndexes.length})
              </h3>
              <p className="text-xs text-slate-500 mt-1">Selected rows ke liye Bank Details aur Payment Mode bharein, phir Submit karein</p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className="bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200">
                Payable: ₹{selectedSummary.totalPayable.toLocaleString()}
              </span>
              <span className="bg-green-50 text-green-700 px-3 py-1.5 rounded-lg border border-green-200">
                Paid: ₹{selectedSummary.totalPaid.toLocaleString()}
              </span>
              {selectedSummary.totalBalance > 0 && (
                <span className="bg-red-50 text-red-700 px-3 py-1.5 rounded-lg border border-red-200">
                  Balance: ₹{selectedSummary.totalBalance.toLocaleString()}
                </span>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
              {/* Bank Details */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Bank Details *</label>
                <select
                  required
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl p-2.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  value={paymentForm.bankDetails}
                  onChange={(e) => setPaymentForm({ ...paymentForm, bankDetails: e.target.value })}
                >
                  <option value="">Select Bank</option>
                  {bankNames.map((bank, i) => (
                    <option key={i} value={bank}>{bank}</option>
                  ))}
                </select>
              </div>

              {/* Payment Mode */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Payment Mode *</label>
                <select
                  required
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl p-2.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  value={paymentForm.paymentMode}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentMode: e.target.value })}
                >
                  <option value="">Select Mode</option>
                  <option value="NEFT">NEFT</option>
                  <option value="RTGS">RTGS</option>
                  <option value="CHEQUE">CHEQUE</option>
                  
                </select>
              </div>

              {/* Payment Details */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Payment Details (UTR/Ref)</label>
                <input
                  type="text"
                  placeholder="UTR No / Ref No"
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl p-2.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  value={paymentForm.paymentDetails}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentDetails: e.target.value })}
                />
              </div>

              {/* Payment Date */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Payment Date *</label>
                <input
                  type="date"
                  required
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl p-2.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  value={paymentForm.paymentDate}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })}
                />
              </div>

              {/* Submit Button */}
              <div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-bold p-2.5 rounded-xl transition-all shadow-md shadow-green-600/20 text-xs disabled:bg-slate-300 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Updating...' : `Submit Payment (${selectedRowIndexes.length})`}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default SD_Amount;