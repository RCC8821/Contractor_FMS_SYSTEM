import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X, MessageCircle, IndianRupee, FileText, CheckSquare, Eye, ExternalLink, CheckCircle } from "lucide-react";
import {
  useGetAccountantQuery,
  useGetAccountantBillsQuery,
  usePostAccountantMutation,
  useWorkOrderAccess,
  calcBill,
} from "../../features/WorkOrder/workOrderSlice";

const Th = ({ children, className = "" }) => (
  <th className={`border border-gray-300 px-3 py-3 text-left font-bold uppercase text-xs tracking-wide sticky top-0 z-10 bg-gray-800 text-white ${className}`}>
    {children}
  </th>
);
const Td = ({ children, className = "" }) => (
  <td className={`border border-gray-200 px-3 py-2.5 align-top text-sm ${className}`}>{children || "-"}</td>
);

const inr = (n) => Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const toNum = (v) => {
  const n = parseFloat(String(v ?? "").replace(/[,₹\s]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const norm = (v) => String(v ?? "").trim().toLowerCase();

// Drive "view" link → page ke andar dikhane wala "preview" link
const drivePreview = (url) => {
  const m = String(url || "").match(/\/file\/d\/([^/?#]+)/) || String(url || "").match(/[?&]id=([^&#]+)/);
  return m ? `https://drive.google.com/file/d/${m[1]}/preview` : url;
};

// =====================================================
// ACCOUNTANT
// Q (Planned_5) bhara + R (Actual_5) khali wali rows
// Ek baar me sirf ek hi Work Name ke UID select hote hain → sab ka ek Bill No
// =====================================================
const Accountant = () => {
  const allowed = useWorkOrderAccess("accountant");
  const { data: rows = [], isLoading, isError, refetch } = useGetAccountantQuery(undefined, { skip: !allowed });
  const [save, { isLoading: isSaving }] = usePostAccountantMutation();
  const [tab, setTab] = useState("pending"); // pending | bills
  const { data: bills = [], isLoading: billsLoading, isError: billsError, refetch: refetchBills } =
    useGetAccountantBillsQuery(undefined, { skip: !allowed || tab !== "bills" });
  const [viewer, setViewer] = useState(null); // { billNo, pdfUrl, workName, uids, total, justCreated }


  // Work Name filter
  const [workFilter, setWorkFilter] = useState("");
  const workNames = useMemo(
    () => [...new Set(rows.map((r) => r.workName).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [rows]
  );
  const shownRows = useMemo(() => (workFilter ? rows.filter((r) => r.workName === workFilter) : rows), [rows, workFilter]);

  const [checked, setChecked] = useState([]); // selected UIDs
  // Filter badalne par selection saaf
  const onFilterChange = (v) => { setWorkFilter(v); setChecked([]); };
  const [showModal, setShowModal] = useState(false);
  const [basic, setBasic] = useState("");
  const [remark, setRemark] = useState("");

  const selectedRows = useMemo(() => rows.filter((r) => checked.includes(r.uid)), [rows, checked]);
  // Jo Work Name pehle select hua, ab sirf wahi select ho sakta hai
  // (filter laga ho to wahi Work Name)
  const lockedWork = selectedRows.length ? norm(selectedRows[0].workName) : workFilter ? norm(workFilter) : null;
  const sameWorkRows = useMemo(
    () => (lockedWork ? rows.filter((r) => norm(r.workName) === lockedWork) : []),
    [rows, lockedWork]
  );
  const allSameChecked = sameWorkRows.length > 0 && sameWorkRows.every((r) => checked.includes(r.uid));

  const toggle = (r) => {
    if (lockedWork && norm(r.workName) !== lockedWork) return;
    setChecked((prev) => (prev.includes(r.uid) ? prev.filter((u) => u !== r.uid) : [...prev, r.uid]));
  };
  const toggleAllSame = () => {
    setChecked(allSameChecked ? [] : sameWorkRows.map((r) => r.uid));
  };

  const openModal = () => {
    if (!selectedRows.length) return;
    // Basic Amount: select ki gayi rows ke Value_Of_Item ka total (badal sakte ho)
    const sum = selectedRows.reduce((s, r) => s + toNum(r.value), 0);
    setBasic(sum ? String(Math.round(sum * 100) / 100) : "");
    setRemark("");
    setShowModal(true);
  };

  const amt = useMemo(() => calcBill(basic), [basic]);

  const handleSave = async () => {
    if (!(amt.basic > 0)) return alert("Basic Amount daalo");
    try {
      const res = await save({
        uids: selectedRows.map((r) => r.uid),
        basicAmount: amt.basic,
        remark: remark.trim(),
      }).unwrap();
      const d = res?.data || {};
      setShowModal(false);
      setChecked([]);
      // Bill banne ke baad PDF isi page pe dikhao
      setViewer({ ...d, justCreated: true });
    } catch (err) {
      alert("Save nahi hua: " + (err?.data?.error || "Dobara try karo"));
    }
  };

  if (!allowed) {
    return <div className="max-w-xl mx-auto mt-16 p-6 text-center bg-white rounded-2xl border text-gray-600">Aapko yeh page dekhne ki permission nahi hai.</div>;
  }

  const colCount = 9;

  return (
    <div className="min-h-screen bg-gray-50 pt-4 px-2 pb-12">
      {/* Tabs */}
      <div className="max-w-full mx-auto mb-3 inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm">
        {[["pending", `Pending (${rows.length})`], ["bills", "All Entry"]].map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`rounded-lg px-4 py-2 text-sm font-bold transition ${tab === k ? "bg-indigo-600 text-white shadow" : "text-gray-600 hover:bg-gray-100"}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === "bills" && (
        <div className="max-w-full mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
          <div className="overflow-auto max-h-[calc(100vh-260px)]">
            <table className="w-full min-w-[900px] border-collapse">
              <thead>
                <tr>
                  <Th>Bill No</Th>
                  <Th>Date</Th>
                  <Th>Work Name</Th>
                  <Th>UID</Th>
                  <Th className="text-right">Total Amount</Th>
                  <Th className="!bg-indigo-800 text-center">PDF</Th>
                </tr>
              </thead>
              <tbody>
                {billsLoading ? (
                  <tr><td colSpan={6} className="text-center py-16 text-gray-500">Loading...</td></tr>
                ) : billsError ? (
                  <tr><td colSpan={6} className="text-center py-16 text-red-600">Error! <button onClick={refetchBills} className="underline font-bold">Retry</button></td></tr>
                ) : !bills.length ? (
                  <tr><td colSpan={6} className="text-center py-16 text-gray-600">Abhi koi bill nahi bana</td></tr>
                ) : bills.map((b, i) => (
                  <tr key={b.billNo} className={i % 2 ? "bg-slate-50" : "bg-white"}>
                    <Td className="font-bold text-indigo-700">{b.billNo}</Td>
                    <Td className="font-mono text-xs">{b.date}</Td>
                    <Td className="font-semibold">{b.workName}</Td>
                    <Td className="text-xs">{b.uids.join(", ")}</Td>
                    <Td className="text-right font-bold text-emerald-700">{b.total ? `Rs. ${inr(toNum(b.total))}` : "-"}</Td>
                    <td className="border border-gray-200 px-3 py-2 text-center">
                      {b.pdfUrl ? (
                        <button onClick={() => setViewer(b)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700">
                          <Eye size={14} /> PDF Dekho
                        </button>
                      ) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "pending" && (<>
      {/* Work Name filter */}
      <div className="max-w-full mx-auto mb-3 flex flex-wrap items-center gap-3">
        <label className="text-sm font-bold text-gray-700">Work Name</label>
        <select value={workFilter} onChange={(e) => onFilterChange(e.target.value)}
          className="min-w-[240px] rounded-lg border-2 border-indigo-300 bg-white px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-200">
          <option value="">Sab Work Name ({rows.length})</option>
          {workNames.map((w) => (
            <option key={w} value={w}>{w} ({rows.filter((r) => r.workName === w).length})</option>
          ))}
        </select>
        {workFilter && (
          <button onClick={() => onFilterChange("")} className="text-sm font-bold text-indigo-700 underline">Clear</button>
        )}
      </div>

      {/* Selection bar */}
      <div className="max-w-full mx-auto mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3">
        <div className="text-sm text-indigo-900">
          {selectedRows.length ? (
            <>
              <b>{selectedRows.length}</b> UID select · Work Name: <b>{selectedRows[0].workName}</b>
            </>
          ) : (
            "UID select karo (ek baar me sirf ek hi Work Name ke)"
          )}
        </div>
        <div className="flex gap-2">
          {selectedRows.length > 0 && (
            <button onClick={() => setChecked([])} className="rounded-lg bg-white border border-gray-300 px-3 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100">
              Clear
            </button>
          )}
          <button onClick={openModal} disabled={!selectedRows.length}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed">
            <FileText size={16} /> Bill Banao
          </button>
        </div>
      </div>

      <div className="max-w-full mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
        <div className="overflow-auto max-h-[calc(100vh-280px)]">
          <table className="w-full min-w-[1000px] border-collapse">
            <thead>
              <tr>
                <Th className="!bg-indigo-800 text-center w-12">
                  <input type="checkbox" title={lockedWork ? "Is Work Name ke sab UID" : "Pehle Work Name filter ya ek UID chuno"}
                    disabled={!lockedWork} checked={allSameChecked} onChange={toggleAllSame}
                    className="w-4 h-4 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed" />
                </Th>
                <Th>Planned</Th>
                <Th>UID</Th>
                <Th>Work Name</Th>
                <Th>Part / Road / Zone</Th>
                <Th>Stage Description</Th>
                <Th className="text-right">Stage %</Th>
                <Th className="text-right">Value Of Item</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={colCount} className="text-center py-16 text-gray-500">Loading...</td></tr>
              ) : isError ? (
                <tr><td colSpan={colCount} className="text-center py-16 text-red-600">Error! <button onClick={refetch} className="underline font-bold">Retry</button></td></tr>
              ) : !rows.length ? (
                <tr><td colSpan={colCount} className="text-center py-16 text-gray-600">Koi pending entry nahi hai</td></tr>
              ) : !shownRows.length ? (
                <tr><td colSpan={colCount} className="text-center py-16 text-gray-600">Is Work Name me koi entry nahi hai</td></tr>
              ) : shownRows.map((r, i) => {
                const isChecked = checked.includes(r.uid);
                const disabled = !!lockedWork && norm(r.workName) !== lockedWork;
                return (
                  <tr key={r.uid} onClick={() => toggle(r)}
                    className={`${isChecked ? "bg-indigo-100" : i % 2 ? "bg-slate-50" : "bg-white"} ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer hover:bg-indigo-50/70"}`}>
                    <td className="border border-gray-200 px-3 py-2 text-center">
                      <input type="checkbox" checked={isChecked} disabled={disabled} readOnly
                        className="w-4 h-4 accent-indigo-600 pointer-events-none" />
                    </td>
                    <Td className="font-mono text-xs text-purple-700">{r.planned5}</Td>
                    <Td className="font-bold text-indigo-700">{r.uid}</Td>
                    <Td className="font-semibold">{r.workName}</Td>
                    <Td>{r.part}</Td>
                    <Td>{r.stageDescription}</Td>
                    <Td className="text-right">{r.percent}</Td>
                    <Td className="text-right font-bold text-emerald-700">{r.value}</Td>
                    <Td>
                      {r.status5 ? (
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-xs font-bold">{r.status5}</span>
                      ) : "Pending"}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      </>)}

      {/* PDF viewer (isi page pe) */}
      {viewer && createPortal(
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 bg-black/70">
          <div className="w-full max-w-5xl h-[92vh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="shrink-0 bg-indigo-600 text-white px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  {viewer.justCreated && <CheckCircle size={20} className="text-emerald-300" />}
                  {viewer.justCreated ? "Bill ban gaya" : "Bill PDF"} · {viewer.billNo}
                </h2>
                <p className="text-xs text-indigo-100 truncate">
                  {viewer.workName} · {(viewer.uids || []).join(", ")}
                  {viewer.total ? ` · Total Rs. ${inr(toNum(viewer.total))}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a href={viewer.pdfUrl} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25">
                  <ExternalLink size={14} /> Naye tab me
                </a>
                <button onClick={() => setViewer(null)} className="rounded-lg p-1.5 hover:bg-white/20"><X size={22} /></button>
              </div>
            </div>
            <iframe title={`PDF ${viewer.billNo}`} src={drivePreview(viewer.pdfUrl)} className="flex-1 w-full bg-gray-100" allow="autoplay" />
          </div>
        </div>,
        document.body
      )}

      {showModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border-2 border-indigo-500 overflow-hidden">
            <div className="shrink-0 bg-indigo-600 text-white px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold">Bill Banao</h2>
                <p className="text-xs text-indigo-100 truncate">
                  <b className="text-white">{selectedRows[0]?.workName}</b> · {selectedRows.length} UID
                </p>
              </div>
              <button onClick={() => setShowModal(false)} className="rounded-lg p-1.5 hover:bg-white/20"><X size={22} /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              <div>
                <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700"><CheckSquare size={14} /> Selected UID (sab me Status = Done)</p>
                <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100 text-xs">
                  {selectedRows.map((r) => (
                    <div key={r.uid} className="flex justify-between gap-3 px-3 py-1.5">
                      <span><b className="text-indigo-700">{r.uid}</b> · {r.stageDescription}</span>
                      <span className="shrink-0 font-bold text-emerald-700">{r.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700"><IndianRupee size={14} /> Basic Amount *</label>
                <input type="number" step="any" min="0" value={basic} onChange={(e) => setBasic(e.target.value)}
                  className="w-full rounded-lg border-2 border-indigo-400 px-3 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                <p className="mt-1 text-[11px] text-gray-500">Selected UID ki Value Of Item ka total bhara hai, badal sakte ho</p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 divide-y divide-emerald-100 text-sm">
                <div className="flex justify-between px-3 py-2"><span>Wastage & Misc. (3% + 5%)</span><b>Rs. {inr(amt.wastage)}</b></div>
                <div className="flex justify-between px-3 py-2"><span>Total GST (18%)</span><b>Rs. {inr(amt.gst)}</b></div>
                <div className="flex justify-between px-3 py-2.5 text-emerald-800 text-base"><span className="font-bold">Total Amount</span><b>Rs. {inr(amt.total)}</b></div>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700"><MessageCircle size={14} /> Remark</label>
                <textarea value={remark} onChange={(e) => setRemark(e.target.value)} rows={3} placeholder="Enter remark..."
                  className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
              </div>

              <p className="flex items-start gap-1.5 text-[11px] text-indigo-700">
                <FileText size={13} className="mt-0.5 shrink-0" />
                Sab UID ka ek hi Bill No banega aur PDF Drive pe save hoga. Amount aur Remark aakhri row me jayenge, upar ki rows me "-".
              </p>
            </div>

            <div className="shrink-0 flex justify-end gap-2 border-t border-gray-200 bg-gray-50 px-4 py-3">
              <button onClick={() => setShowModal(false)} className="rounded-lg bg-gray-600 px-4 py-2 text-sm font-bold text-white hover:bg-gray-700">Cancel</button>
              <button onClick={handleSave} disabled={isSaving}
                className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed">
                {isSaving ? "PDF ban raha hai..." : "Done & Bill Banao"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Accountant;
