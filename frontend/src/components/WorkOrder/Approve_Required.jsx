import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Pencil, X, CheckCircle, MessageCircle } from "lucide-react";
import {
  useGetApproveRequiredQuery,
  usePostApproveRequiredMutation,
  useWorkOrderAccess,
} from "../../features/WorkOrder/workOrderSlice";

const Th = ({ children, className = "" }) => (
  <th className={`border border-gray-300 px-3 py-3 text-left font-bold uppercase text-xs tracking-wide sticky top-0 z-10 bg-gray-800 text-white ${className}`}>
    {children}
  </th>
);
const Td = ({ children, className = "" }) => (
  <td className={`border border-gray-200 px-3 py-2.5 align-top text-sm ${className}`}>{children || "-"}</td>
);

// =====================================================
// APPROVE REQUIRED (Ashok Sir)
// J (PLANNED_12) bhara + K (ACTUAL_12) khali wali rows
// =====================================================
const Approve_Required = () => {
  const allowed = useWorkOrderAccess("approveRequired");
  const { data: rows = [], isLoading, isError, refetch } = useGetApproveRequiredQuery(undefined, { skip: !allowed });
  const [save, { isLoading: isSaving }] = usePostApproveRequiredMutation();


  // Work Name filter
  const [workFilter, setWorkFilter] = useState("");
  const workNames = useMemo(
    () => [...new Set(rows.map((r) => r.workName).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [rows]
  );
  const shownRows = useMemo(() => (workFilter ? rows.filter((r) => r.workName === workFilter) : rows), [rows, workFilter]);
  const onFilterChange = (v) => setWorkFilter(v);

  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState("");
  const [remark, setRemark] = useState("");

  const openModal = (r) => {
    setSelected(r);
    setStatus("");
    setRemark(r.remark12 || "");
  };
  const closeModal = () => setSelected(null);

  const handleSave = async () => {
    if (!status) return alert("Status chuno");
    try {
      await save({ uid: selected.uid, status, remark: remark.trim() }).unwrap();
      alert(`${selected.uid} → ${status}`);
      closeModal();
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

      <div className="max-w-full mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
        <div className="overflow-auto max-h-[calc(100vh-220px)]">
          <table className="w-full min-w-[1000px] border-collapse">
            <thead>
              <tr>
                <Th>Planned</Th>
                <Th>UID</Th>
                <Th>Work Name</Th>
                <Th>Part / Road / Zone</Th>
                <Th>Stage Description</Th>
                <Th className="text-right">Stage %</Th>
                <Th className="text-right">Value Of Item</Th>
                <Th>Status</Th>
                <Th className="!bg-indigo-800 text-center">Action</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={colCount} className="text-center py-16 text-gray-500">Loading...</td></tr>
              ) : isError ? (
                <tr><td colSpan={colCount} className="text-center py-16 text-red-600">Error! <button onClick={refetch} className="underline font-bold">Retry</button></td></tr>
              ) : !rows.length ? (
                <tr><td colSpan={colCount} className="text-center py-16 text-gray-600">Koi pending approval nahi hai</td></tr>
              ) : !shownRows.length ? (
                <tr><td colSpan={colCount} className="text-center py-16 text-gray-600">Is Work Name me koi entry nahi hai</td></tr>
              ) : shownRows.map((r, i) => (
                <tr key={r.uid} className={`${i % 2 ? "bg-slate-50" : "bg-white"} hover:bg-indigo-50/70`}>
                  <Td className="font-mono text-xs text-purple-700">{r.planned12}</Td>
                  <Td className="font-bold text-indigo-700">{r.uid}</Td>
                  <Td className="font-semibold">{r.workName}</Td>
                  <Td>{r.part}</Td>
                  <Td>{r.stageDescription}</Td>
                  <Td className="text-right">{r.percent}</Td>
                  <Td className="text-right font-bold text-emerald-700">{r.value}</Td>
                  <Td>
                    {r.status12 ? (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-xs font-bold">{r.status12}</span>
                    ) : "Pending"}
                  </Td>
                  <td className="border border-gray-200 px-3 py-2 text-center bg-indigo-50">
                    <button onClick={() => openModal(r)}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white hover:scale-110">
                      <Pencil size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border-2 border-indigo-500 overflow-hidden">
            <div className="shrink-0 bg-indigo-600 text-white px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold">Approval</h2>
                <p className="text-xs text-indigo-100 truncate">
                  <b className="text-white">{selected.uid}</b> · {selected.workName}{selected.part ? ` · ${selected.part}` : ""}
                </p>
              </div>
              <button onClick={closeModal} className="rounded-lg p-1.5 hover:bg-white/20"><X size={22} /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-gray-600">
                {selected.stageDescription} · <b>{selected.percent}</b> · <b className="text-emerald-700">Rs. {selected.value}</b>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700"><CheckCircle size={14} /> Status *</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-lg border-2 border-indigo-400 px-3 py-2.5 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-200">
                  <option value="">----- Select -----</option>
                  <option value="Done">✅ Done</option>
                  <option value="Hold">⏸ Hold</option>
                </select>
                {status === "Hold" && <p className="text-[11px] text-amber-700 mt-1">Hold par row isi list me rahegi</p>}
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700"><MessageCircle size={14} /> Remark</label>
                <textarea value={remark} onChange={(e) => setRemark(e.target.value)} rows={3} placeholder="Enter remark..."
                  className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
              </div>
            </div>

            <div className="shrink-0 flex justify-end gap-2 border-t border-gray-200 bg-gray-50 px-4 py-3">
              <button onClick={closeModal} className="rounded-lg bg-gray-600 px-4 py-2 text-sm font-bold text-white hover:bg-gray-700">Cancel</button>
              <button onClick={handleSave} disabled={isSaving || !status}
                className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed">
                {isSaving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Approve_Required;
