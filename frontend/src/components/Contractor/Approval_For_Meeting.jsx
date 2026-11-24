// import React, { useState } from "react";
// import {
//   useGetApprovalForMeetingQuery,
//   usePostApprovalForMeetingMutation,
// } from "../../features/api/Approval_For_Meeting_Slice";
// import {
//   CheckCircle,
//   X,
//   Pencil,
//   MessageCircle,
//   ExternalLink,
//   Clock,
// } from "lucide-react";

// function getISTPreview() {
//   const now = new Date();
//   const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
//   const dd = String(ist.getDate()).padStart(2, "0");
//   const mm = String(ist.getMonth() + 1).padStart(2, "0");
//   const yyyy = ist.getFullYear();
//   const hh = String(ist.getHours()).padStart(2, "0");
//   const min = String(ist.getMinutes()).padStart(2, "0");
//   const ss = String(ist.getSeconds()).padStart(2, "0");
//   return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`;
// }

// const Cell = ({ children, className = "" }) => (
//   <td
//     className={`border border-gray-200 px-3 py-2.5 align-top text-sm whitespace-pre-wrap break-words ${className}`}
//     title={typeof children === "string" ? children : undefined}
//   >
//     {children === null || children === undefined || children === "" ? "-" : children}
//   </td>
// );

// const Th = ({ children, className = "" }) => (
//   <th
//     className={`border border-gray-300 px-3 py-3 text-left font-bold uppercase text-xs tracking-wide sticky top-0 z-10 bg-gray-800 text-white ${className}`}
//   >
//     {children}
//   </th>
// );

// const Approval_For_Meeting = () => {
//   const { data: meetings = [], isLoading, isError, refetch } =
//     useGetApprovalForMeetingQuery();
//   const [updateStatus, { isLoading: isSaving }] =
//     usePostApprovalForMeetingMutation();

//   const [isModalOpen, setIsModalOpen] = useState(false);
//   const [selectedMeeting, setSelectedMeeting] = useState(null);
//   const [status3, setStatus3] = useState("");
//   const [remark3, setRemark3] = useState("");

//   const openModal = (meeting) => {
//     setSelectedMeeting(meeting);
//     setStatus3("");
//     setRemark3("");
//     setIsModalOpen(true);
//   };

//   const closeModal = () => {
//     setIsModalOpen(false);
//     setSelectedMeeting(null);
//     setStatus3("");
//     setRemark3("");
//   };

//   const handleSave = async () => {
//     if (!selectedMeeting) return;
//     if (!status3 || !["Approved", "Reject"].includes(status3)) {
//       alert("Please select Status: Approved or Reject");
//       return;
//     }
//     try {
//       const res = await updateStatus({
//         uid: selectedMeeting.uid,
//         status3,
//         remark3: remark3.trim(),
//       }).unwrap();
//       alert(
//         `${selectedMeeting.projectName || selectedMeeting.uid} → ${status3}\n` +
//           `Actual: ${res?.data?.actual3 || getISTPreview()}`
//       );
//       closeModal();
//       refetch();
//     } catch (err) {
//       console.error(err);
//       alert("Failed to save: " + (err?.data?.error || "Please try again"));
//     }
//   };

//   // Actual3 / Status3 / Remark3 table se hata diye → 20 data cols + Action
//   const colCount = 21;

//   return (
//     <div className="min-h-screen bg-gray-50 pt-4 px-2 pb-12">
//       <div className="max-w-full mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
//         {/* <div className="bg-slate-900 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
//           <div>
//             <h2 className="text-xl font-bold text-white">Approval For Meeting</h2>
//             <p className="text-slate-400 text-sm">
//               Sirf Pending (Status empty) · Approved / Reject list me nahi
//             </p>
//           </div>
//           <div className="flex items-center gap-3">
//             <span className="text-xs bg-white/10 text-white px-3 py-1.5 rounded-lg font-semibold">
//               {isLoading ? "..." : `${meetings.length} pending`}
//             </span>
//             <button
//               onClick={() => refetch()}
//               className="text-sm px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl"
//             >
//               Refresh
//             </button>
//           </div>
//         </div> */}

//         <div className="overflow-auto max-h-[calc(100vh-220px)]">
//           <table className="w-max min-w-full border-collapse table-fixed">
//             <colgroup>
//               <col style={{ width: 100 }} />
//               <col style={{ width: 150 }} />
//               <col style={{ width: 180 }} />
//               <col style={{ width: 140 }} />
//               <col style={{ width: 130 }} />
//               <col style={{ width: 140 }} />
//               <col style={{ width: 260 }} />
//               <col style={{ width: 180 }} />
//               <col style={{ width: 150 }} />
//               <col style={{ width: 150 }} />
//               <col style={{ width: 120 }} />
//               <col style={{ width: 160 }} />
//               <col style={{ width: 90 }} />
//               <col style={{ width: 110 }} />
//               <col style={{ width: 90 }} />
//               <col style={{ width: 90 }} />
//               <col style={{ width: 100 }} />
//               <col style={{ width: 80 }} />
//               <col style={{ width: 90 }} />
//               <col style={{ width: 110 }} />
//               <col style={{ width: 90 }} />
//               <col style={{ width: 80 }} />
//               <col style={{ width: 90 }} />
//             </colgroup>

//             <thead>
//               <tr>
//                 <Th>UID</Th>
//                 <Th>Timestamp</Th>
//                 <Th>Project Name</Th>
//                 <Th>Location</Th>
//                 <Th>Project Type</Th>
//                 <Th>Work Category</Th>
//                 <Th>Work Description</Th>
//                 <Th>Remark (Project)</Th>
//                 <Th>Contractor Name</Th>
//                 <Th>Firm Name</Th>
//                 <Th>Contact</Th>
//                 <Th>Contractor Type</Th>
//                 <Th>GST</Th>
//                 <Th>Turnover</Th>
//                 <Th>Projects Done</Th>
//                 <Th>Current Projects</Th>
//                 <Th>Est. Qty</Th>
//                 <Th>Unit</Th>
//                 <Th>Rate</Th>
//                 <Th>Total Value</Th>
//                 <Th>Quotation No</Th>
//                 <Th>PDF</Th>
//                 <Th className="!bg-indigo-800 text-center">Action</Th>
//               </tr>
//             </thead>

//             <tbody>
//               {isLoading ? (
//                 <tr>
//                   <td colSpan={colCount} className="text-center py-16 text-gray-500">
//                     Loading...
//                   </td>
//                 </tr>
//               ) : isError ? (
//                 <tr>
//                   <td colSpan={colCount} className="text-center py-16 text-red-600">
//                     Error!{" "}
//                     <button onClick={refetch} className="underline font-bold">
//                       Retry
//                     </button>
//                   </td>
//                 </tr>
//               ) : !meetings.length ? (
//                 <tr>
//                   <td colSpan={colCount} className="text-center py-16 text-gray-600">
//                     No pending entries
//                   </td>
//                 </tr>
//               ) : (
//                 meetings.map((m, index) => (
//                   <tr
//                     key={m.uid || index}
//                     className={`${
//                       index % 2 === 0 ? "bg-white" : "bg-slate-50"
//                     } hover:bg-indigo-50/80`}
//                   >
//                     <Cell className="font-bold text-indigo-700">{m.uid}</Cell>
//                     <Cell className="font-mono text-xs">{m.timestamp}</Cell>
//                     <Cell className="font-semibold">{m.projectName}</Cell>
//                     <Cell>{m.projectLocation}</Cell>
//                     <Cell>{m.projectType}</Cell>
//                     <Cell>{m.workCategory}</Cell>
//                     <Cell className="text-xs leading-relaxed">{m.workDescription}</Cell>
//                     <Cell className="text-xs leading-relaxed">{m.remark1}</Cell>
//                     <Cell className="font-medium">{m.contractorName}</Cell>
//                     <Cell>{m.firmName}</Cell>
//                     <Cell className="font-mono">{m.contractorContact}</Cell>
//                     <Cell>{m.contractorType}</Cell>
//                     <Cell>{m.gstCertificate}</Cell>
//                     <Cell>{m.basicTurnOver}</Cell>
//                     <Cell>{m.noOfProject}</Cell>
//                     <Cell>{m.noOfCurrentProject}</Cell>
//                     <Cell>{m.estimatedQty}</Cell>
//                     <Cell>{m.unit}</Cell>
//                     <Cell>{m.rate}</Cell>
//                     <Cell className="font-bold text-emerald-700">{m.totalValue}</Cell>
//                     <Cell className="font-mono font-bold">{m.quotationNo}</Cell>
//                     <Cell className="text-center">
//                       {m.quotationPdfUrl ? (
//                         <a
//                           href={m.quotationPdfUrl}
//                           target="_blank"
//                           rel="noopener noreferrer"
//                           className="inline-flex items-center gap-1 text-blue-600 hover:underline text-xs font-bold"
//                         >
//                           View <ExternalLink size={12} />
//                         </a>
//                       ) : (
//                         "-"
//                       )}
//                     </Cell>
//                     <td className="border border-gray-200 px-3 py-2.5 text-center bg-indigo-50 align-top">
//                       <button
//                         onClick={() => openModal(m)}
//                         disabled={isSaving}
//                         className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white hover:scale-110 disabled:opacity-50"
//                         title="Approve / Reject"
//                       >
//                         <Pencil size={18} />
//                       </button>
//                     </td>
//                   </tr>
//                 ))
//               )}
//             </tbody>
//           </table>
//         </div>
//       </div>

//       {/* ===== MODAL: header hamesha dikhe, body scroll ===== */}
//       {isModalOpen && selectedMeeting && (
//         <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60">
//           <div className="w-full max-w-md max-h-[min(90vh,640px)] flex flex-col rounded-2xl bg-white shadow-2xl border-2 border-indigo-500 overflow-hidden">
//             {/* HEADER — fixed, cut nahi hoga */}
//             <div className="shrink-0 bg-indigo-600 text-white px-4 py-3 flex items-center justify-between gap-3">
//               <div className="min-w-0">
//                 <h2 className="text-base sm:text-lg font-bold leading-tight">
//                   Approval Decision
//                 </h2>
//                 <p className="text-xs text-indigo-100 mt-0.5 truncate">
//                   UID: <span className="font-bold text-white">{selectedMeeting.uid}</span>
//                 </p>
//               </div>
//               <button
//                 type="button"
//                 onClick={closeModal}
//                 className="shrink-0 rounded-lg p-1.5 hover:bg-white/20"
//                 aria-label="Close"
//               >
//                 <X size={22} />
//               </button>
//             </div>

//             {/* BODY — sirf yahan scroll */}
//             <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
//               {/* <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm space-y-1.5">
//                 <p className="break-words">
//                   <span className="text-gray-500">Project:</span>{" "}
//                   <b>{selectedMeeting.projectName || "-"}</b>
//                 </p>
//                 <p className="break-words">
//                   <span className="text-gray-500">Location:</span>{" "}
//                   {selectedMeeting.projectLocation || "-"}
//                 </p>
//                 <p>
//                   <span className="text-gray-500">Type / Category:</span>{" "}
//                   {selectedMeeting.projectType || "-"} / {selectedMeeting.workCategory || "-"}
//                 </p>
//                 <p className="break-words">
//                   <span className="text-gray-500">Contractor:</span>{" "}
//                   <b>{selectedMeeting.contractorName || "-"}</b>
//                   {selectedMeeting.firmName ? ` (${selectedMeeting.firmName})` : ""}
//                 </p>
//                 <p>
//                   <span className="text-gray-500">Contact:</span>{" "}
//                   {selectedMeeting.contractorContact || "-"}
//                 </p>
//                 <p>
//                   <span className="text-gray-500">Contractor Type:</span>{" "}
//                   {selectedMeeting.contractorType || "-"}
//                 </p>
//                 <p>
//                   <span className="text-gray-500">Total:</span>{" "}
//                   <b className="text-emerald-700">{selectedMeeting.totalValue || "-"}</b>
//                   {selectedMeeting.quotationNo
//                     ? ` · Quotation: ${selectedMeeting.quotationNo}`
//                     : ""}
//                 </p>
//                 <p className="break-words whitespace-pre-wrap text-xs text-gray-600 border-t border-slate-200 pt-1.5 mt-1">
//                   <span className="text-gray-500">Work:</span>{" "}
//                   {selectedMeeting.workDescription || "-"}
//                 </p>
//                 <p className="break-words whitespace-pre-wrap text-xs text-gray-600">
//                   <span className="text-gray-500">Project Remark:</span>{" "}
//                   {selectedMeeting.remark1 || "-"}
//                 </p>
//                 {selectedMeeting.quotationPdfUrl ? (
//                   <a
//                     href={selectedMeeting.quotationPdfUrl}
//                     target="_blank"
//                     rel="noopener noreferrer"
//                     className="inline-flex items-center gap-1 text-blue-600 text-xs font-bold underline"
//                   >
//                     View PDF <ExternalLink size={12} />
//                   </a>
//                 ) : null}
//               </div> */}

//               <div>
//                 <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700">
//                   <Clock size={14} /> Actual (auto datetime)
//                 </label>
//                 <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 font-mono text-sm font-bold text-emerald-800">
//                   {getISTPreview()}
//                 </div>
//               </div>

//               <div>
//                 <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700">
//                   <CheckCircle size={14} /> Status *
//                 </label>
//                 <select
//                   value={status3}
//                   onChange={(e) => setStatus3(e.target.value)}
//                   className="w-full rounded-lg border-2 border-indigo-400 px-3 py-2.5 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-200"
//                 >
//                   <option value="">----- Select -----</option>
//                   <option value="Approved">✅ Approved</option>
//                   <option value="Reject">❌ Reject</option>
//                 </select>
//               </div>

//               <div>
//                 <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700">
//                   <MessageCircle size={14} /> Remark
//                 </label>
//                 <textarea
//                   value={remark3}
//                   onChange={(e) => setRemark3(e.target.value)}
//                   rows={3}
//                   placeholder="Enter remark..."
//                   className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-200"
//                 />
//               </div>
//             </div>

//             {/* FOOTER — fixed neeche */}
//             <div className="shrink-0 flex justify-end gap-2 border-t border-gray-200 bg-gray-50 px-4 py-3">
//               <button
//                 type="button"
//                 onClick={closeModal}
//                 className="rounded-lg bg-gray-600 px-4 py-2 text-sm font-bold text-white hover:bg-gray-700"
//               >
//                 Cancel
//               </button>
//               <button
//                 type="button"
//                 onClick={handleSave}
//                 disabled={isSaving || !status3}
//                 className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
//               >
//                 {isSaving ? "Saving..." : "Save"}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };

// export default Approval_For_Meeting;






import React, { useState } from "react";
import {
  useGetApprovalForMeetingQuery,
  usePostApprovalForMeetingMutation,
} from "../../features/api/Approval_For_Meeting_Slice";
import {
  CheckCircle,
  X,
  Pencil,
  MessageCircle,
  ExternalLink,
  Clock,
  IndianRupee,
  Calculator,
} from "lucide-react";

function getISTPreview() {
  const now = new Date();
  const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const dd = String(ist.getDate()).padStart(2, "0");
  const mm = String(ist.getMonth() + 1).padStart(2, "0");
  const yyyy = ist.getFullYear();
  const hh = String(ist.getHours()).padStart(2, "0");
  const min = String(ist.getMinutes()).padStart(2, "0");
  const ss = String(ist.getSeconds()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`;
}

// "1,60,378.00" → 160378
const toNum = (v) => {
  const n = parseFloat(String(v ?? "").replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : NaN;
};

const Cell = ({ children, className = "" }) => (
  <td
    className={`border border-gray-200 px-3 py-2.5 align-top text-sm whitespace-pre-wrap break-words ${className}`}
    title={typeof children === "string" ? children : undefined}
  >
    {children === null || children === undefined || children === "" ? "-" : children}
  </td>
);

const Th = ({ children, className = "" }) => (
  <th
    className={`border border-gray-300 px-3 py-3 text-left font-bold uppercase text-xs tracking-wide sticky top-0 z-10 bg-gray-800 text-white ${className}`}
  >
    {children}
  </th>
);

const COLUMNS = [
  { label: "UID", width: 100 },
  { label: "Timestamp", width: 150 },
  { label: "Project Name", width: 180 },
  { label: "Location", width: 140 },
  { label: "Project Type", width: 130 },
  { label: "Work Rate Type", width: 150 },
  { label: "Contractor Name", width: 150 },
  { label: "Firm Name", width: 150 },
  { label: "Contact", width: 120 },
  { label: "Contractor Type", width: 160 },
  { label: "GST", width: 90 },
  { label: "Turnover", width: 110 },
  { label: "Projects Done", width: 90 },
  { label: "Current Projects", width: 90 },
  { label: "Work Category", width: 140 },
  { label: "Work Description", width: 180 },
  { label: "Est. Qty", width: 100 },
  { label: "Unit", width: 80 },
  { label: "Rate", width: 90 },
  { label: "Total Value", width: 120 },
  { label: "Quotation No", width: 90 },
  { label: "PDF", width: 80 },
];
const colCount = COLUMNS.length + 1; // + Action

const Approval_For_Meeting = () => {
  const { data: meetings = [], isLoading, isError, refetch } =
    useGetApprovalForMeetingQuery();
  const [updateStatus, { isLoading: isSaving }] =
    usePostApprovalForMeetingMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [status3, setStatus3] = useState("");
  const [rate3, setRate3] = useState("");
  const [remark3, setRemark3] = useState("");

  const openModal = (meeting) => {
    setSelectedMeeting(meeting);
    setStatus3("");
    // Contractor ka quoted rate pehle se bhar do — zarurat ho to badal lo
    const quoted = toNum(meeting.rate);
    setRate3(Number.isFinite(quoted) ? String(quoted) : "");
    setRemark3("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedMeeting(null);
    setStatus3("");
    setRate3("");
    setRemark3("");
  };

  const qty = toNum(selectedMeeting?.estimatedQty);
  const rateNum = toNum(rate3);
  const total3 =
    Number.isFinite(qty) && Number.isFinite(rateNum) && rateNum > 0
      ? (qty * rateNum).toFixed(2)
      : "";

  const handleSave = async () => {
    if (!selectedMeeting) return;
    if (!status3 || !["Approved", "Reject"].includes(status3)) {
      alert("Please select Status: Approved or Reject");
      return;
    }
    if (status3 === "Approved" && !(rateNum > 0)) {
      alert("Approved ke liye valid Rate daalo");
      return;
    }
    try {
      const res = await updateStatus({
        uid: selectedMeeting.uid,
        status3,
        rate3: rate3.trim(),
        totalValue3: total3, // backend khud bhi Qty × Rate calculate karta hai
        remark3: remark3.trim(),
      }).unwrap();
      alert(
        `${selectedMeeting.projectName || selectedMeeting.uid} → ${status3}\n` +
          (res?.data?.rate3 !== "" ? `Rate: ${res?.data?.rate3} · Total: ${res?.data?.totalValue3}\n` : "") +
          `Actual: ${res?.data?.actual3 || getISTPreview()}`
      );
      closeModal();
      refetch();
    } catch (err) {
      console.error(err);
      alert("Failed to save: " + (err?.data?.error || "Please try again"));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-4 px-2 pb-12">
      <div className="max-w-full mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
        <div className="overflow-auto max-h-[calc(100vh-220px)]">
          <table className="w-max min-w-full border-collapse table-fixed">
            <colgroup>
              {COLUMNS.map((c) => (
                <col key={c.label} style={{ width: c.width }} />
              ))}
              <col style={{ width: 90 }} />
            </colgroup>

            <thead>
              <tr>
                {COLUMNS.map((c) => (
                  <Th key={c.label}>{c.label}</Th>
                ))}
                <Th className="!bg-indigo-800 text-center">Action</Th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={colCount} className="text-center py-16 text-gray-500">
                    Loading...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={colCount} className="text-center py-16 text-red-600">
                    Error!{" "}
                    <button onClick={refetch} className="underline font-bold">
                      Retry
                    </button>
                  </td>
                </tr>
              ) : !meetings.length ? (
                <tr>
                  <td colSpan={colCount} className="text-center py-16 text-gray-600">
                    No pending entries
                  </td>
                </tr>
              ) : (
                meetings.map((m, index) => (
                  <tr
                    key={m.uid || index}
                    className={`${index % 2 === 0 ? "bg-white" : "bg-slate-50"} hover:bg-indigo-50/80`}
                  >
                    <Cell className="font-bold text-indigo-700">{m.uid}</Cell>
                    <Cell className="font-mono text-xs">{m.timestamp}</Cell>
                    <Cell className="font-semibold">{m.projectName}</Cell>
                    <Cell>{m.projectLocation}</Cell>
                    <Cell>{m.projectType}</Cell>
                    <Cell className="font-semibold">{m.workRateType}</Cell>
                    <Cell className="font-medium">{m.contractorName}</Cell>
                    <Cell>{m.firmName}</Cell>
                    <Cell className="font-mono">{m.contractorContact}</Cell>
                    <Cell>{m.contractorType}</Cell>
                    <Cell>{m.gstCertificate}</Cell>
                    <Cell>{m.basicTurnOver}</Cell>
                    <Cell>{m.noOfProject}</Cell>
                    <Cell>{m.noOfCurrentProject}</Cell>
                    <Cell>{m.workCategory}</Cell>
                    <Cell className="text-xs leading-relaxed">{m.workDescription}</Cell>
                    <Cell>{m.estimatedQty}</Cell>
                    <Cell>{m.unit}</Cell>
                    <Cell>{m.rate}</Cell>
                    <Cell className="font-bold text-emerald-700">{m.totalValue}</Cell>
                    <Cell className="font-mono font-bold">{m.quotationNo}</Cell>
                    <Cell className="text-center">
                      {m.quotationPdfUrl ? (
                        <a
                          href={m.quotationPdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline text-xs font-bold"
                        >
                          View <ExternalLink size={12} />
                        </a>
                      ) : (
                        "-"
                      )}
                    </Cell>
                    <td className="border border-gray-200 px-3 py-2.5 text-center bg-indigo-50 align-top">
                      <button
                        onClick={() => openModal(m)}
                        disabled={isSaving}
                        className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white hover:scale-110 disabled:opacity-50"
                        title="Approve / Reject"
                      >
                        <Pencil size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===== MODAL ===== */}
      {isModalOpen && selectedMeeting && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-md max-h-[min(90vh,680px)] flex flex-col rounded-2xl bg-white shadow-2xl border-2 border-indigo-500 overflow-hidden">
            {/* HEADER */}
            <div className="shrink-0 bg-indigo-600 text-white px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold leading-tight">Approval Decision</h2>
                <p className="text-xs text-indigo-100 mt-0.5 truncate">
                  UID: <span className="font-bold text-white">{selectedMeeting.uid}</span>
                  {selectedMeeting.workCategory ? ` · ${selectedMeeting.workCategory}` : ""}
                  {selectedMeeting.workDescription ? ` / ${selectedMeeting.workDescription}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="shrink-0 rounded-lg p-1.5 hover:bg-white/20"
                aria-label="Close"
              >
                <X size={22} />
              </button>
            </div>

            {/* BODY */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-gray-600 grid grid-cols-3 gap-2">
                <div>
                  <div className="text-gray-400">Qty</div>
                  <div className="font-bold text-gray-800">
                    {selectedMeeting.estimatedQty || "-"} {selectedMeeting.unit}
                  </div>
                </div>
                <div>
                  <div className="text-gray-400">Quoted Rate</div>
                  <div className="font-bold text-gray-800">{selectedMeeting.rate || "-"}</div>
                </div>
                <div>
                  <div className="text-gray-400">Quoted Total</div>
                  <div className="font-bold text-gray-800">{selectedMeeting.totalValue || "-"}</div>
                </div>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700">
                  <Clock size={14} /> Actual (auto datetime)
                </label>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 font-mono text-sm font-bold text-emerald-800">
                  {getISTPreview()}
                </div>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700">
                  <CheckCircle size={14} /> Status *
                </label>
                <select
                  value={status3}
                  onChange={(e) => setStatus3(e.target.value)}
                  className="w-full rounded-lg border-2 border-indigo-400 px-3 py-2.5 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-200"
                >
                  <option value="">----- Select -----</option>
                  <option value="Approved">✅ Approved</option>
                  <option value="Reject">❌ Reject</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700">
                    <IndianRupee size={14} /> Rate {status3 === "Approved" ? "*" : ""}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={rate3}
                    onChange={(e) => setRate3(e.target.value)}
                    placeholder="Final rate"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <Calculator size={14} /> Total Value (auto)
                  </label>
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800 min-h-[38px]">
                    {total3 || "-"}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700">
                  <MessageCircle size={14} /> Remark
                </label>
                <textarea
                  value={remark3}
                  onChange={(e) => setRemark3(e.target.value)}
                  rows={3}
                  placeholder="Enter remark..."
                  className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>
            </div>

            {/* FOOTER */}
            <div className="shrink-0 flex justify-end gap-2 border-t border-gray-200 bg-gray-50 px-4 py-3">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg bg-gray-600 px-4 py-2 text-sm font-bold text-white hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving || !status3}
                className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Approval_For_Meeting;
