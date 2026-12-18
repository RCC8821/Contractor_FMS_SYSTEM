import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import {
  useGetWorkOrderProjectDataQuery,
  usePostRequirementReceivedMutation,
  useWorkOrderAccess,
} from "../../features/WorkOrder/workOrderSlice";

// =====================================================
// Searchable dropdown (isi file me) — type karo, match upar aata hai
// =====================================================
const SearchSelect = ({ label, value, onChange, options, placeholder, disabled }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) { setOpen(false); setQuery(""); }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    const starts = options.filter((o) => o.toLowerCase().startsWith(q));
    const contains = options.filter((o) => !o.toLowerCase().startsWith(q) && o.toLowerCase().includes(q));
    return [...starts, ...contains];
  }, [options, query]);

  useEffect(() => setActive(0), [query, open]);

  const pick = (v) => { onChange(v); setOpen(false); setQuery(""); };

  const onKeyDown = (e) => {
    if (!open) { if (e.key === "ArrowDown" || e.key === "Enter") { e.preventDefault(); setOpen(true); } return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, filtered.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); if (filtered[active] !== undefined) pick(filtered[active]); }
    else if (e.key === "Escape" || e.key === "Tab") { setOpen(false); setQuery(""); }
  };

  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1.5">{label}</label>
      <div ref={wrapRef} className="relative">
        <input
          type="text"
          disabled={disabled}
          autoComplete="off"
          value={open ? query : value}
          placeholder={open && value ? value : placeholder}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onKeyDown={onKeyDown}
          className="w-full px-3 py-2.5 pr-8 border border-gray-300 rounded-xl bg-slate-50 focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        {value && !open && !disabled && (
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 px-1" title="Clear">×</button>
        )}
        {open && (
          <ul className="absolute z-50 mt-1 w-full max-h-60 overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg text-sm">
            {!filtered.length ? (
              <li className="px-3 py-2 text-gray-400">Koi match nahi mila</li>
            ) : filtered.map((o, i) => (
              <li key={o} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)} onMouseEnter={() => setActive(i)}
                className={`px-3 py-2 cursor-pointer ${i === active ? "bg-blue-50" : ""} ${o === value ? "font-semibold text-blue-700" : ""}`}>
                {o}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

const unique = (arr) => [...new Set(arr.filter(Boolean))];

const Th = ({ children, className = "" }) => (
  <th className={`border border-gray-300 px-3 py-3 text-left font-bold uppercase text-xs tracking-wide sticky top-0 z-10 bg-gray-800 text-white ${className}`}>
    {children}
  </th>
);
const Td = ({ children, className = "" }) => (
  <td className={`border border-gray-200 px-3 py-2.5 align-top text-sm ${className}`}>{children || "-"}</td>
);

// =====================================================
// REQUIREMENT RECEIVED (Mohit)
// =====================================================
const Requirement_Received = () => {
  const allowed = useWorkOrderAccess("requirementReceived");
  const { data = { rows: [], sentUids: [] }, isLoading, isError, refetch } = useGetWorkOrderProjectDataQuery(undefined, { skip: !allowed });
  const [sendRow] = usePostRequirementReceivedMutation();

  const [project, setProject] = useState("");
  const [workItem, setWorkItem] = useState("");
  const [part, setPart] = useState("");
  const [stage, setStage] = useState("");
  const [sendingUid, setSendingUid] = useState("");

  const rows = data.rows;
  const sent = useMemo(() => new Set(data.sentUids.map((u) => u.toLowerCase())), [data.sentUids]);

  // Project badla → Work Item se niche sab reset
  useEffect(() => { setWorkItem(""); }, [project]);
  // Work Item badla → niche wale reset
  useEffect(() => { setPart(""); setStage(""); }, [workItem]);
  useEffect(() => { setStage(""); }, [part]);

  // Sabse pehle Project Name, uske hisaab se Work Item
  const projects = useMemo(() => unique(rows.map((r) => r.projectName)), [rows]);
  const projectRows = useMemo(() => rows.filter((r) => r.projectName === project), [rows, project]);
  const workItems = useMemo(() => unique(projectRows.map((r) => r.workItem)), [projectRows]);
  const itemRows = useMemo(() => projectRows.filter((r) => r.workItem === workItem), [projectRows, workItem]);
  const parts = useMemo(() => unique(itemRows.map((r) => r.part)), [itemRows]);
  const hasParts = parts.length > 0;

  // Part ho to pehle Part chuno, uske hisaab se Stage
  const partRows = useMemo(() => (hasParts && part ? itemRows.filter((r) => r.part === part) : itemRows), [itemRows, hasParts, part]);
  const stages = useMemo(() => unique(partRows.map((r) => r.stageDescription)), [partRows]);

  const tableRows = useMemo(() => {
    if (!workItem) return [];
    return partRows.filter((r) => !stage || r.stageDescription === stage);
  }, [workItem, partRows, stage]);

  const handleSend = async (r) => {
    const ok = window.confirm(
      `Payment Schedule me bhejna hai?\n\n${r.uid} · ${r.workItem}${r.part ? ` · ${r.part}` : ""}\n${r.stageDescription} · ${r.stagePercent} · Rs. ${r.stageAmount}${r.projectName ? `\nProject: ${r.projectName}` : ""}`
    );
    if (!ok) return;
    setSendingUid(r.uid);
    try {
      await sendRow({ uid: r.uid }).unwrap();
    } catch (err) {
      alert("Nahi bheja gaya: " + (err?.data?.error || "Dobara try karo"));
    } finally {
      setSendingUid("");
    }
  };

  if (!allowed) {
    return <div className="max-w-xl mx-auto mt-16 p-6 text-center bg-white rounded-2xl border text-gray-600">Aapko yeh page dekhne ki permission nahi hai.</div>;
  }

  return (
    <div className="max-w-7xl mx-auto pb-10 px-2">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200">
        <div className="bg-slate-900 px-6 py-4 rounded-t-2xl">
          <h2 className="text-xl font-bold text-white">Requirement Received</h2>
          <p className="text-slate-400 text-sm mt-1">Project → Work Item chuno → row ke aage ➜ dabao to Payment Schedule me chali jayegi</p>
        </div>

        <div className="p-6 space-y-6">
          {isError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
              Project Data load nahi hua. <button onClick={refetch} className="underline font-bold">Retry</button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <SearchSelect label="Project Name *" value={project} onChange={setProject} options={projects}
              placeholder={isLoading ? "Loading..." : "Select Project"} disabled={isLoading} />
            <SearchSelect label="Work Item *" value={workItem} onChange={setWorkItem} options={workItems}
              placeholder={project ? "Select Work Item" : "Pehle Project chuno"} disabled={!project} />
            {hasParts && (
              <SearchSelect label="Part / Road / Zone" value={part} onChange={setPart} options={parts}
                placeholder="Select Part / Road / Zone" disabled={!workItem} />
            )}
            <SearchSelect label="Stage Description" value={stage} onChange={setStage} options={stages}
              placeholder={hasParts && !part ? "Pehle Part chuno" : "Select Stage"} disabled={!workItem || (hasParts && !part)} />
          </div>

          {workItem && (
            <div className="overflow-auto max-h-[calc(100vh-320px)] border border-gray-200 rounded-xl">
              <table className="w-full min-w-[1050px] border-collapse">
                <thead>
                  <tr>
                    <Th>UID</Th>
                    <Th>Work Item</Th>
                    <Th>Part / Road / Zone</Th>
                    <Th>Stage Description</Th>
                    <Th className="text-right">Stage %</Th>
                    <Th className="text-right">Basic Stage Amount (Rs.)</Th>
                    <Th>Project Name</Th>
                    <Th className="!bg-indigo-800 text-center w-24">Action</Th>
                  </tr>
                </thead>
                <tbody>
                  {!tableRows.length ? (
                    <tr><td colSpan={8} className="text-center py-10 text-gray-500">Koi row nahi mili</td></tr>
                  ) : tableRows.map((r, i) => {
                    const isSent = sent.has(r.uid.toLowerCase());
                    return (
                      <tr key={r.uid} className={`${i % 2 ? "bg-slate-50" : "bg-white"} hover:bg-indigo-50/70`}>
                        <Td className="font-bold text-indigo-700">{r.uid}</Td>
                        <Td>{r.workItem}</Td>
                        <Td>{r.part}</Td>
                        <Td>{r.stageDescription}</Td>
                        <Td className="text-right font-semibold">{r.stagePercent}</Td>
                        <Td className="text-right font-bold text-emerald-700">{r.stageAmount}</Td>
                        <Td>{r.projectName}</Td>
                        <td className="border border-gray-200 px-3 py-2 text-center">
                          {isSent ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700"><CheckCircle2 size={16} /> Sent</span>
                          ) : (
                            <button onClick={() => handleSend(r)} disabled={!!sendingUid}
                              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
                              title="Payment Schedule me bhejo">
                              {sendingUid === r.uid ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={18} />}
                            </button>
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
      </div>
    </div>
  );
};

export default Requirement_Received;
