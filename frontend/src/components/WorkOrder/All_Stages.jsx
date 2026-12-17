import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, Layers } from "lucide-react";
import { useGetAllStagesQuery, useWorkOrderAccess } from "../../features/WorkOrder/workOrderSlice";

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

const StatusBadge = ({ status }) =>
  status === "Completed" ? (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
      <CheckCircle2 size={13} /> Completed
    </span>
  ) : (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
      <Clock size={13} /> Pending
    </span>
  );

// Phone hai ya nahi (480px se kam chaudai) — CSS classes pe depend nahi
const usePhone = () => {
  const q = "(max-width: 479px)";
  const [isPhone, setIsPhone] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setIsPhone(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return isPhone;
};

// =====================================================
// ALL STAGES
// Project Data ki saari stages · J = Done → Completed, baaki Pending
// =====================================================
const All_Stages = () => {
  const allowed = useWorkOrderAccess("allStages");
  const isPhone = usePhone();
  const { data: rows = [], isLoading, isError, refetch, isFetching } = useGetAllStagesQuery(undefined, { skip: !allowed });

  const [workFilter, setWorkFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState(""); // "", Completed, Pending

  const workItems = useMemo(() => [...new Set(rows.map((r) => r.workItem).filter(Boolean))], [rows]);
  const byWork = useMemo(() => (workFilter ? rows.filter((r) => r.workItem === workFilter) : rows), [rows, workFilter]);
  const shown = useMemo(() => (statusFilter ? byWork.filter((r) => r.status === statusFilter) : byWork), [byWork, statusFilter]);

  // Summary (Work Item filter ke hisaab se)
  const summary = useMemo(() => {
    const s = { total: 0, totalAmt: 0, done: 0, doneAmt: 0, pending: 0, pendingAmt: 0 };
    byWork.forEach((r) => {
      const a = toNum(r.stageAmount);
      s.total += 1; s.totalAmt += a;
      if (r.status === "Completed") { s.done += 1; s.doneAmt += a; } else { s.pending += 1; s.pendingAmt += a; }
    });
    return s;
  }, [byWork]);
  const pct = summary.totalAmt ? Math.round((summary.doneAmt / summary.totalAmt) * 1000) / 10 : 0;

  if (!allowed) {
    return <div className="max-w-xl mx-auto mt-16 p-6 text-center bg-white rounded-2xl border text-gray-600">Aapko yeh page dekhne ki permission nahi hai.</div>;
  }

  const Card = ({ icon: Icon, label, count, amount, tone, iconTone, active, onClick }) => (
    <button onClick={onClick}
      className={`flex items-center gap-3 rounded-xl border bg-white px-3 py-2.5 text-left shadow-sm transition ${active ? "ring-2 ring-indigo-400 border-indigo-300" : "border-gray-200 hover:shadow-md"}`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconTone}`}><Icon size={20} /></span>
      <span className="min-w-0">
        <span className="block text-[11px] font-bold uppercase tracking-wide text-gray-500 truncate">{label}</span>
        <span className={`block text-xl font-black leading-tight ${tone}`}>{count}</span>
        <span className="block text-xs font-semibold text-gray-600 truncate">Rs. {inr(amount)}</span>
      </span>
    </button>
  );

  return (
    <div className="bg-gray-50 pt-2 px-2 pb-8">
      {/* Summary: screen ke hisaab se apne aap 1 / 2 / 4 cards ek line me */}
      <div className="mb-3 grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}>
        <Card icon={Layers} label="Total Stages" count={summary.total} amount={summary.totalAmt}
          tone="text-slate-800" iconTone="bg-slate-100 text-slate-600"
          active={!statusFilter} onClick={() => setStatusFilter("")} />
        <Card icon={CheckCircle2} label="Completed (paise aa gaye)" count={summary.done} amount={summary.doneAmt}
          tone="text-emerald-700" iconTone="bg-emerald-100 text-emerald-700"
          active={statusFilter === "Completed"} onClick={() => setStatusFilter(statusFilter === "Completed" ? "" : "Completed")} />
        <Card icon={Clock} label="Pending" count={summary.pending} amount={summary.pendingAmt}
          tone="text-amber-700" iconTone="bg-amber-100 text-amber-700"
          active={statusFilter === "Pending"} onClick={() => setStatusFilter(statusFilter === "Pending" ? "" : "Pending")} />
        <div className="flex flex-col justify-center rounded-xl border border-gray-200 bg-white px-3 py-2.5 shadow-sm">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Amount Completed</span>
            <span className="text-xl font-black text-emerald-700">{pct}%</span>
          </div>
          <div style={{ marginTop: 8, height: 8, width: "100%", overflow: "hidden", borderRadius: 9999, background: "#f3f4f6" }}>
            <div style={{ height: "100%", width: `${pct}%`, background: "#10b981", transition: "width .3s" }} />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select value={workFilter} onChange={(e) => setWorkFilter(e.target.value)}
          style={{ width: isPhone ? "100%" : 280 }}
          className="rounded-lg border-2 border-indigo-300 bg-white px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-200">
          <option value="">Sab Work Item ({rows.length})</option>
          {workItems.map((w) => (
            <option key={w} value={w}>{w} ({rows.filter((r) => r.workItem === w).length})</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border-2 border-indigo-300 bg-white px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-200">
          <option value="">All Status</option>
          <option value="Completed">Completed</option>
          <option value="Pending">Pending</option>
        </select>
        {(workFilter || statusFilter) && (
          <button onClick={() => { setWorkFilter(""); setStatusFilter(""); }} className="text-sm font-bold text-indigo-700 underline">Clear</button>
        )}
        <button onClick={refetch} disabled={isFetching}
          style={{ marginLeft: "auto" }}
          className="rounded-lg bg-white border border-gray-300 px-3 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100 disabled:opacity-60">
          {isFetching ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Sirf phone (480px se kam chaudai): har stage ek chhota card */}
      {isPhone && (
      <div className="space-y-2">
        {isLoading ? (
          <p className="py-10 text-center text-gray-500">Loading...</p>
        ) : isError ? (
          <p className="py-10 text-center text-red-600">Error! <button onClick={refetch} className="underline font-bold">Retry</button></p>
        ) : !shown.length ? (
          <p className="py-10 text-center text-gray-600">Koi stage nahi mili</p>
        ) : shown.map((r) => (
          <div key={r.uid} className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-indigo-700">{r.uid} · <span className="text-gray-700">{r.workItem}</span></p>
                <p className="mt-0.5 text-sm font-semibold text-gray-900">{r.stageDescription}</p>
                {r.part && <p className="mt-0.5 text-xs text-gray-500">{r.part}</p>}
              </div>
              <StatusBadge status={r.status} />
            </div>
            <div className="mt-2 flex justify-between border-t border-gray-100 pt-2 text-sm">
              <span className="text-gray-600">Stage {r.stagePercent || "-"}</span>
              <span className="font-bold text-emerald-700">Rs. {r.stageAmount || "-"}</span>
            </div>
          </div>
        ))}
      </div>

      )}

      {/* Baaki sab screen (laptop / computer / tablet): table */}
      {!isPhone && (
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-200">
        <div className="overflow-auto max-h-[calc(100vh-300px)]">
          <table className="w-full min-w-[800px] border-collapse">
            <thead>
              <tr>
                <Th>Work Item</Th>
                <Th>UID</Th>
                <Th>Part / Road / Zone</Th>
                <Th>Stage Description</Th>
                <Th className="text-right">Stage %</Th>
                <Th className="text-right">Basic Stage Amount (Rs.)</Th>
                <Th className="text-center">Status</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-16 text-gray-500">Loading...</td></tr>
              ) : isError ? (
                <tr><td colSpan={7} className="text-center py-16 text-red-600">Error! <button onClick={refetch} className="underline font-bold">Retry</button></td></tr>
              ) : !shown.length ? (
                <tr><td colSpan={7} className="text-center py-16 text-gray-600">Koi stage nahi mili</td></tr>
              ) : shown.map((r, i) => (
                <tr key={r.uid} className={i % 2 ? "bg-slate-50" : "bg-white"}>
                  <Td className="font-semibold">{r.workItem}</Td>
                  <Td className="font-bold text-indigo-700">{r.uid}</Td>
                  <Td>{r.part}</Td>
                  <Td>{r.stageDescription}</Td>
                  <Td className="text-right">{r.stagePercent}</Td>
                  <Td className="text-right font-bold text-emerald-700">{r.stageAmount}</Td>
                  <td className="border border-gray-200 px-3 py-2.5 text-center"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  );
};

export default All_Stages;
