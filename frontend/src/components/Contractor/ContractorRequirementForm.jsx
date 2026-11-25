






// import React, { useEffect, useMemo, useRef, useState } from 'react';
// import {
//   useGetProjectDropdownsQuery,
//   useSubmitContractorFormMutation,
// } from '../../features/api/apiSlice';

// // =====================================================
// // Searchable Dropdown (isi file me)
// // =====================================================
// /**
//  * Searchable dropdown — type karo, matching options upar aa jaate hain.
//  * <select> ki jagah drop-in: onChange ko { target: { name, value } } milta hai,
//  * isliye purane handleChange(e) handlers waise hi chalte hain.
//  *
//  * Keyboard: ↑ ↓ chalane ke liye · Enter select · Esc band
//  */
// const SearchableSelect = ({
//   name,
//   value,
//   onChange,
//   options = [],
//   placeholder = 'Select',
//   loading = false,
//   className = '',
// }) => {
//   const [open, setOpen] = useState(false);
//   const [query, setQuery] = useState('');
//   const [active, setActive] = useState(0);
//   const wrapRef = useRef(null);
//   const inputRef = useRef(null);
//   const listRef = useRef(null);

//   const close = () => {
//     setOpen(false);
//     setQuery('');
//   };

//   // Bahar click karne par band
//   useEffect(() => {
//     if (!open) return;
//     const onDown = (e) => {
//       if (wrapRef.current && !wrapRef.current.contains(e.target)) close();
//     };
//     document.addEventListener('mousedown', onDown);
//     return () => document.removeEventListener('mousedown', onDown);
//   }, [open]);

//   // Filter: pehle jo shuru me match kare, fir jo beech me match kare
//   const filtered = useMemo(() => {
//     const q = query.trim().toLowerCase();
//     if (!q) return options;
//     const starts = [];
//     const contains = [];
//     for (const o of options) {
//       const label = String(o).toLowerCase();
//       if (label.startsWith(q)) starts.push(o);
//       else if (label.includes(q)) contains.push(o);
//     }
//     return [...starts, ...contains];
//   }, [options, query]);

//   useEffect(() => setActive(0), [query, open]);

//   // Active option ko dikhte hisse me rakho
//   useEffect(() => {
//     if (!open || !listRef.current) return;
//     const el = listRef.current.children[active];
//     if (el) el.scrollIntoView({ block: 'nearest' });
//   }, [active, open]);

//   const select = (opt) => {
//     onChange?.({ target: { name, value: opt } });
//     close();
//   };

//   const onKeyDown = (e) => {
//     if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
//       e.preventDefault();
//       setOpen(true);
//       return;
//     }
//     if (!open) return;
//     if (e.key === 'ArrowDown') {
//       e.preventDefault();
//       setActive((a) => Math.min(a + 1, filtered.length - 1));
//     } else if (e.key === 'ArrowUp') {
//       e.preventDefault();
//       setActive((a) => Math.max(a - 1, 0));
//     } else if (e.key === 'Enter') {
//       e.preventDefault(); // form submit na ho
//       if (filtered[active] !== undefined) select(filtered[active]);
//     } else if (e.key === 'Escape') {
//       e.preventDefault();
//       close();
//     } else if (e.key === 'Tab') {
//       close();
//     }
//   };

//   // Match wala hissa bold
//   const highlight = (text) => {
//     const q = query.trim();
//     if (!q) return text;
//     const idx = String(text).toLowerCase().indexOf(q.toLowerCase());
//     if (idx < 0) return text;
//     const s = String(text);
//     return (
//       <>
//         {s.slice(0, idx)}
//         <b className="text-blue-700">{s.slice(idx, idx + q.length)}</b>
//         {s.slice(idx + q.length)}
//       </>
//     );
//   };

//   return (
//     <div ref={wrapRef} className="relative">
//       <input
//         ref={inputRef}
//         type="text"
//         name={name}
//         autoComplete="off"
//         value={open ? query : value || ''}
//         placeholder={loading ? 'Loading...' : open && value ? value : placeholder}
//         onFocus={() => setOpen(true)}
//         onClick={() => setOpen(true)}
//         onChange={(e) => {
//           setQuery(e.target.value);
//           setOpen(true);
//         }}
//         onKeyDown={onKeyDown}
//         className={`w-full pr-14 cursor-pointer ${className}`}
//       />

//       {/* Clear + arrow */}
//       <div className="absolute inset-y-0 right-2 flex items-center gap-1">
//         {value && !open && (
//           <button
//             type="button"
//             tabIndex={-1}
//             onMouseDown={(e) => e.preventDefault()}
//             onClick={() => select('')}
//             className="text-gray-400 hover:text-red-500 text-base leading-none px-1"
//             title="Clear"
//           >
//             ×
//           </button>
//         )}
//         <button
//           type="button"
//           tabIndex={-1}
//           onMouseDown={(e) => e.preventDefault()}
//           onClick={() => {
//             if (open) close();
//             else {
//               setOpen(true);
//               inputRef.current?.focus();
//             }
//           }}
//           className="text-gray-400 px-1"
//         >
//           <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" className={open ? 'rotate-180' : ''}>
//             <path d="M5.3 7.3a1 1 0 011.4 0L10 10.6l3.3-3.3a1 1 0 111.4 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 010-1.4z" />
//           </svg>
//         </button>
//       </div>

//       {open && (
//         <ul
//           ref={listRef}
//           className="absolute z-50 mt-1 w-full max-h-60 overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg text-sm"
//         >
//           {loading ? (
//             <li className="px-3 py-2 text-gray-400">Loading...</li>
//           ) : !filtered.length ? (
//             <li className="px-3 py-2 text-gray-400">Koi match nahi mila</li>
//           ) : (
//             filtered.map((opt, i) => (
//               <li
//                 key={`${opt}-${i}`}
//                 onMouseDown={(e) => e.preventDefault()}
//                 onClick={() => select(opt)}
//                 onMouseEnter={() => setActive(i)}
//                 className={`px-3 py-2 cursor-pointer ${
//                   i === active ? 'bg-blue-50' : ''
//                 } ${opt === value ? 'font-semibold text-blue-700' : 'text-gray-800'}`}
//               >
//                 {highlight(opt)}
//               </li>
//             ))
//           )}
//         </ul>
//       )}
//     </div>
//   );
// };

// const fileToBase64 = (file) =>
//   new Promise((resolve, reject) => {
//     const reader = new FileReader();
//     reader.onload = () => resolve(reader.result);
//     reader.onerror = reject;
//     reader.readAsDataURL(file);
//   });

// // Stable keys (index key se remove karne par file input galat jagah dikhta hai)
// let _uid = 0;
// const newId = () => `k${++_uid}`;

// const emptyQuotation = () => ({
//   _id: newId(),
//   Work_Category_3: '',
//   Work_Description_3: '',
//   Estimated_Area_Qty_3: '',
//   Unit_3: '',
//   Rate_3: '',
//   Total_Value_3: '',
// });

// const emptyContractor = () => ({
//   _id: newId(),
//   Contractor_Name_2: '',
//   Contractor_Firm_Name_2: '',
//   Contractor_Contact_No_2: '',
//   Contractor_Type_2: '',
//   GST_Certificate_2: '',
//   Basic_Turn_Over_2: '',
//   No_Of_Project_2: '',
//   No_Of_Current_Project_2: '',
//   quotations: [emptyQuotation()],
//   // Ek hi Quotation File sabhi quotations ke liye
//   Quotation_Pdf_Base64: '',
//   Quotation_File_Name: '',
//   _fileName: '',
// });

// const emptyProject = () => ({
//   Project_Name_1: '',
//   Project_Location_1: '',
//   Project_Type_1: '',
//   Work_Rate_Type_1: '',
// });

// const WORK_RATE_TYPES = ['LABOUR RATE', 'WITH MATERIAL RATE'];

// const ContractorRequirementForm = () => {
//   const {
//     data: dropdowns = {
//       projectNames: [],
//       projectTypes: [],
//       workCategories: [],
//       contractorTypes: [],
//       units: [],
//     },
//     isLoading: loadingDropdowns,
//     isError: dropdownError,
//   } = useGetProjectDropdownsQuery();

//   const [submitForm, { isLoading: submitting }] = useSubmitContractorFormMutation();

//   const [projectData, setProjectData] = useState(emptyProject());
//   const [contractors, setContractors] = useState([emptyContractor()]);

//   // ---------- Project ----------
//   const handleProjectChange = (e) => {
//     setProjectData({ ...projectData, [e.target.name]: e.target.value });
//   };

//   // ---------- Contractor ----------
//   const handleContractorChange = (ci, e) => {
//     const { name, value } = e.target;
//     setContractors((prev) =>
//       prev.map((c, i) => (i === ci ? { ...c, [name]: value } : c))
//     );
//   };

//   // ---------- Quotation (multiple per contractor) ----------
//   const updateQuotation = (ci, qi, updater) => {
//     setContractors((prev) =>
//       prev.map((c, i) =>
//         i !== ci
//           ? c
//           : { ...c, quotations: c.quotations.map((q, j) => (j === qi ? updater(q) : q)) }
//       )
//     );
//   };

//   const handleQuotationChange = (ci, qi, e) => {
//     const { name, value } = e.target;
//     updateQuotation(ci, qi, (q) => {
//       const next = { ...q, [name]: value };
//       // Auto Calculation: Qty * Rate
//       if (name === 'Estimated_Area_Qty_3' || name === 'Rate_3') {
//         const qty = parseFloat(next.Estimated_Area_Qty_3) || 0;
//         const rate = parseFloat(next.Rate_3) || 0;
//         next.Total_Value_3 = qty && rate ? (qty * rate).toFixed(2) : '';
//       }
//       return next;
//     });
//   };

//   const addQuotation = (ci) => {
//     setContractors((prev) =>
//       prev.map((c, i) => (i === ci ? { ...c, quotations: [...c.quotations, emptyQuotation()] } : c))
//     );
//   };

//   const removeQuotation = (ci, qi) => {
//     setContractors((prev) =>
//       prev.map((c, i) =>
//         i === ci ? { ...c, quotations: c.quotations.filter((_, j) => j !== qi) } : c
//       )
//     );
//   };

//   const handleFileSelect = async (ci, e) => {
//     const file = e.target.files?.[0];
//     if (!file) return;

//     const allowed = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
//     if (!allowed.includes(file.type)) {
//       alert('Only PDF or Image (JPG/PNG/WEBP) allowed');
//       e.target.value = '';
//       return;
//     }
//     if (file.size > 10 * 1024 * 1024) {
//       alert('File must be under 10MB');
//       e.target.value = '';
//       return;
//     }

//     try {
//       const base64 = await fileToBase64(file);
//       setContractors((prev) =>
//         prev.map((c, i) =>
//           i === ci
//             ? { ...c, Quotation_Pdf_Base64: base64, Quotation_File_Name: file.name, _fileName: file.name }
//             : c
//         )
//       );
//     } catch (err) {
//       console.error(err);
//       alert('Failed to read file');
//       e.target.value = '';
//     }
//   };

//   const clearFile = (ci) => {
//     setContractors((prev) =>
//       prev.map((c, i) =>
//         i === ci ? { ...c, Quotation_Pdf_Base64: '', Quotation_File_Name: '', _fileName: '' } : c
//       )
//     );
//   };

//   // ---------- Validation ----------
//   const validateAll = () => {
//     if (!projectData.Project_Name_1.trim()) return 'Project Name is required';
//     if (!projectData.Project_Type_1.trim()) return 'Project Type is required';
//     if (!projectData.Project_Location_1.trim()) return 'Project Location is required';
//     if (!projectData.Work_Rate_Type_1) return 'Work Rate Type is required';

//     for (let i = 0; i < contractors.length; i++) {
//       const c = contractors[i];
//       const n = i + 1;

//       if (!c.Contractor_Name_2.trim()) return `Contractor ${n}: Name is required`;
//       if (!c.Contractor_Firm_Name_2.trim()) return `Contractor ${n}: Firm Name is required`;
//       if (!/^\d{10}$/.test(c.Contractor_Contact_No_2)) return `Contractor ${n}: Valid 10-digit Contact No is required`;
//       if (!c.Contractor_Type_2.trim()) return `Contractor ${n}: Contractor Type is required`;
//       if (!c.GST_Certificate_2.trim()) return `Contractor ${n}: GST Certificate is required`;
//       if (!c.Basic_Turn_Over_2.toString().trim()) return `Contractor ${n}: Turnover is required`;
//       if (!c.No_Of_Project_2.toString().trim()) return `Contractor ${n}: No. of Projects Done is required`;
//       if (!c.No_Of_Current_Project_2.toString().trim()) return `Contractor ${n}: Current Running Projects is required`;
//       if (!c.quotations.length) return `Contractor ${n}: Kam se kam ek Quotation add karo`;

//       for (let j = 0; j < c.quotations.length; j++) {
//         const q = c.quotations[j];
//         const t = `Contractor ${n} · Quotation ${j + 1}`;
//         if (!q.Work_Category_3.trim()) return `${t}: Work Category is required`;
//         if (!q.Work_Description_3.trim()) return `${t}: Work Description is required`;
//         if (!q.Estimated_Area_Qty_3.toString().trim()) return `${t}: Est. Area/Qty is required`;
//         if (!q.Unit_3.trim()) return `${t}: Unit is required`;
//         if (!q.Rate_3.toString().trim()) return `${t}: Rate is required`;
//         if (!q.Total_Value_3.toString().trim()) return `${t}: Total Value is required`;
//       }

//       if (!c.Quotation_Pdf_Base64) return 'Quotation File (PDF/Photo) is required';
//     }
//     return null;
//   };

//   // ---------- Submit ----------
//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     const error = validateAll();
//     if (error) {
//       alert(error);
//       return;
//     }

//     // Har (contractor × quotation) = sheet ki ek row
//     // File sirf pehli row ke saath jaati hai — backend ek baar upload karke
//     // wahi link sabhi rows ke Quotation_Pdf_Url_3 me daal deta hai
//     const payload = contractors.flatMap(
//       ({ _id, _fileName, quotations, Quotation_Pdf_Base64, Quotation_File_Name, ...contractor }) =>
//         quotations.map(({ _id: _qid, ...q }, j) => ({
//           ...projectData,
//           ...contractor,
//           ...q,
//           ...(j === 0 ? { Quotation_Pdf_Base64, Quotation_File_Name } : {}),
//         }))
//     );

//     try {
//       const res = await submitForm(payload).unwrap();
//       const summary = (res?.rows || [])
//         .map((r) => `${r.uid} · ${r.workCategory} / ${r.workDescription} → Quotation No. ${r.quotationNo}`)
//         .join('\n');
//       alert(`Form submitted successfully!\n\n${summary}`);
//       setProjectData(emptyProject());
//       setContractors([emptyContractor()]);
//     } catch (err) {
//       console.error(err);
//       alert(err?.data?.message || 'Submit failed');
//     }
//   };

//   const req = <span className="text-red-500">*</span>;
//   const totalRows = contractors.reduce((s, c) => s + c.quotations.length, 0);

//   return (
//     <div className="max-w-7xl mx-auto pb-10">
//       <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
//         <div className="bg-slate-900 px-6 py-4">
//           <h2 className="text-xl font-bold text-white">Contractor Requirement Form</h2>
//           <p className="text-slate-400 text-sm mt-1">Sab fields required hain</p>
//         </div>

//         <form onSubmit={handleSubmit} className="p-6 space-y-8" noValidate>
//           {/* ================= 1. PROJECT ================= */}
//           <div className="space-y-4">
//             <h3 className="text-lg font-bold text-blue-600 border-b border-blue-100 pb-2 flex items-center gap-2">
//               <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-sm">1</span>
//               Project Information
//             </h3>

//             {dropdownError && (
//               <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
//                 Dropdown load fail. Check: <b>GET /api/project-dropdowns</b>
//               </div>
//             )}

//             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 mb-1.5">Project Name {req}</label>
//                 <SearchableSelect name="Project_Name_1" value={projectData.Project_Name_1} onChange={handleProjectChange} options={dropdowns.projectNames} placeholder="Select Project" loading={loadingDropdowns} className="px-3 py-2.5 border border-gray-300 rounded-xl bg-slate-50 focus:ring-2 focus:ring-blue-500" />
//               </div>

//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 mb-1.5">Project Location {req}</label>
//                 <input type="text" name="Project_Location_1" value={projectData.Project_Location_1} onChange={handleProjectChange} required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500" placeholder="Enter location" />
//               </div>

//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 mb-1.5">Project Type {req}</label>
//                 <SearchableSelect name="Project_Type_1" value={projectData.Project_Type_1} onChange={handleProjectChange} options={dropdowns.projectTypes} placeholder="Select Type" className="px-3 py-2.5 border border-gray-300 rounded-xl bg-slate-50 focus:ring-2 focus:ring-blue-500" />
//               </div>

//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 mb-1.5">Work Rate Type {req}</label>
//                 <SearchableSelect name="Work_Rate_Type_1" value={projectData.Work_Rate_Type_1} onChange={handleProjectChange} options={WORK_RATE_TYPES} placeholder="Select Rate Type" className="px-3 py-2.5 border border-gray-300 rounded-xl bg-slate-50 focus:ring-2 focus:ring-blue-500" />
//               </div>
//             </div>
//           </div>

//           {/* ================= 2. CONTRACTORS ================= */}
//           <div className="space-y-6">
//             <h3 className="text-lg font-bold text-emerald-600 border-b border-emerald-100 pb-2 flex items-center gap-2">
//               <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-sm">2</span>
//               Contractor & Quotation Details
//             </h3>

//             {contractors.map((contractor, ci) => (
//               <div key={contractor._id} className="bg-slate-50 border border-slate-200 rounded-2xl p-5 relative">
//                 <h4 className="font-bold text-slate-700 mb-4">Contractor Details</h4>

//                 <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
//                   <div>
//                     <label className="block text-xs font-semibold text-gray-600 mb-1">Contractor Name {req}</label>
//                     <input type="text" name="Contractor_Name_2" value={contractor.Contractor_Name_2} onChange={(e) => handleContractorChange(ci, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
//                   </div>
//                   <div>
//                     <label className="block text-xs font-semibold text-gray-600 mb-1">Firm Name {req}</label>
//                     <input type="text" name="Contractor_Firm_Name_2" value={contractor.Contractor_Firm_Name_2} onChange={(e) => handleContractorChange(ci, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
//                   </div>
//                   <div>
//                     <label className="block text-xs font-semibold text-gray-600 mb-1">Contact No {req}</label>
//                     <input type="tel" maxLength="10" name="Contractor_Contact_No_2" value={contractor.Contractor_Contact_No_2} onChange={(e) => handleContractorChange(ci, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
//                   </div>
//                   <div>
//                     <label className="block text-xs font-semibold text-gray-600 mb-1">Contractor Type {req}</label>
//                     <SearchableSelect name="Contractor_Type_2" value={contractor.Contractor_Type_2} onChange={(e) => handleContractorChange(ci, e)} options={dropdowns.contractorTypes} placeholder="Select Type" className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white" />
//                   </div>
//                   <div>
//                     <label className="block text-xs font-semibold text-gray-600 mb-1">GST Certificate {req}</label>
//                     <SearchableSelect name="GST_Certificate_2" value={contractor.GST_Certificate_2} onChange={(e) => handleContractorChange(ci, e)} options={['Yes', 'No']} placeholder="Select" className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white" />
//                   </div>
//                   <div>
//                     <label className="block text-xs font-semibold text-gray-600 mb-1">Turnover {req}</label>
//                     <input type="text" name="Basic_Turn_Over_2" value={contractor.Basic_Turn_Over_2} onChange={(e) => handleContractorChange(ci, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
//                   </div>
//                   <div>
//                     <label className="block text-xs font-semibold text-gray-600 mb-1">Projects Done {req}</label>
//                     <input type="number" name="No_Of_Project_2" value={contractor.No_Of_Project_2} onChange={(e) => handleContractorChange(ci, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
//                   </div>
//                   <div>
//                     <label className="block text-xs font-semibold text-gray-600 mb-1">Current Projects {req}</label>
//                     <input type="number" name="No_Of_Current_Project_2" value={contractor.No_Of_Current_Project_2} onChange={(e) => handleContractorChange(ci, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
//                   </div>
//                 </div>

//                 {/* ====== ESTIMATION & QUOTATION (MULTIPLE) ====== */}
//                 <div className="space-y-4">
//                   <div className="flex items-center justify-between">
//                     <div>
//                       <h5 className="text-sm font-bold text-slate-600">Estimation & Quotation</h5>
//                       <p className="text-[10px] text-gray-400 mt-0.5">
//                         Quotation No. backend pe auto · Same Project + Location + Work Category + Work Description par 1, 2, 3…
//                       </p>
//                     </div>
//                   </div>

//                   {contractor.quotations.map((q, qi) => (
//                     <div key={q._id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
//                       <div className="md:col-span-2 lg:col-span-4 flex items-center justify-between border-b pb-2">
//                         <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">Quotation {qi + 1}</span>
//                         {contractor.quotations.length > 1 && (
//                           <button type="button" onClick={() => removeQuotation(ci, qi)} className="text-xs text-red-600 font-bold hover:underline">Remove</button>
//                         )}
//                       </div>

//                       <div>
//                         <label className="block text-xs font-semibold text-gray-600 mb-1">Work Category {req}</label>
//                         <SearchableSelect name="Work_Category_3" value={q.Work_Category_3} onChange={(e) => handleQuotationChange(ci, qi, e)} options={dropdowns.workCategories} placeholder="Select Category" className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white" />
//                       </div>

//                       <div className="lg:col-span-3">
//                         <label className="block text-xs font-semibold text-gray-600 mb-1">Work Description {req}</label>
//                         <SearchableSelect name="Work_Description_3" value={q.Work_Description_3} onChange={(e) => handleQuotationChange(ci, qi, e)} options={dropdowns.contractorTypes} placeholder="Select Description" className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white" />
//                       </div>

//                       <div>
//                         <label className="block text-xs font-semibold text-gray-600 mb-1">Est. Area/Qty {req}</label>
//                         <input type="number" step="any" name="Estimated_Area_Qty_3" value={q.Estimated_Area_Qty_3} onChange={(e) => handleQuotationChange(ci, qi, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
//                       </div>

//                       <div>
//                         <label className="block text-xs font-semibold text-gray-600 mb-1">Unit {req}</label>
//                         <SearchableSelect name="Unit_3" value={q.Unit_3} onChange={(e) => handleQuotationChange(ci, qi, e)} options={dropdowns.units || []} placeholder="Select Unit" className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white" />
//                       </div>

//                       <div>
//                         <label className="block text-xs font-semibold text-gray-600 mb-1">Rate {req}</label>
//                         <input type="number" step="any" name="Rate_3" value={q.Rate_3} onChange={(e) => handleQuotationChange(ci, qi, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
//                       </div>

//                       <div>
//                         <label className="block text-xs font-bold text-emerald-600 mb-1">Total Value {req}</label>
//                         <input type="text" readOnly value={q.Total_Value_3} placeholder="Auto" className="w-full px-3 py-2 border border-emerald-200 bg-emerald-50 rounded-lg text-sm font-bold text-emerald-700" />
//                       </div>
//                     </div>
//                   ))}

//                   <button type="button" onClick={() => addQuotation(ci)} className="w-full border-2 border-dashed border-blue-300 text-blue-600 font-semibold text-sm py-2.5 rounded-xl hover:bg-blue-50">
//                     + Add Quotation
//                   </button>

//                   {/* ====== QUOTATION FILE — sirf ek baar, sabhi quotations ke liye ====== */}
//                   <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
//                     <label className="block text-xs font-semibold text-gray-600 mb-1">Quotation File (PDF / Photo) {req}</label>
//                     <p className="text-[10px] text-gray-400 mb-2">Ek hi file sabhi quotations ke liye lagegi</p>
//                     {!contractor._fileName ? (
//                       <input type="file" accept=".pdf,image/jpeg,image/png,image/jpg,image/webp" onChange={(e) => handleFileSelect(ci, e)} required className="w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-semibold hover:file:bg-blue-100 border border-gray-300 rounded-lg cursor-pointer" />
//                     ) : (
//                       <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
//                         <span className="text-xs text-green-700 font-medium truncate flex-1">✅ {contractor._fileName}</span>
//                         <button type="button" onClick={() => clearFile(ci)} className="text-xs text-red-600 font-bold">Remove</button>
//                       </div>
//                     )}
//                   </div>
//                 </div>
//               </div>
//             ))}
//           </div>

//           <div className="pt-6 border-t border-gray-200 flex flex-col md:flex-row md:items-center gap-4">
//             <button type="submit" disabled={submitting} className={`w-full md:w-auto px-10 py-3.5 rounded-xl font-bold text-white text-lg shadow-lg ${submitting ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}>
//               {submitting ? 'Uploading & Saving...' : 'Submit Form Data'}
//             </button>
//             <span className="text-sm text-gray-500">Sheet me {totalRows} row{totalRows > 1 ? 's' : ''} add hongi</span>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// };

// export default ContractorRequirementForm;







import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  useGetProjectDropdownsQuery,
  useSubmitContractorFormMutation,
} from '../../features/api/apiSlice';

// =====================================================
// Searchable Dropdown (isi file me)
// =====================================================
/**
 * Searchable dropdown — type karo, matching options upar aa jaate hain.
 * <select> ki jagah drop-in: onChange ko { target: { name, value } } milta hai,
 * isliye purane handleChange(e) handlers waise hi chalte hain.
 *
 * Keyboard: ↑ ↓ chalane ke liye · Enter select · Esc band
 */
const SearchableSelect = ({
  name,
  value,
  onChange,
  options = [],
  placeholder = 'Select',
  loading = false,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  // Bahar click karne par band
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) close();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // Filter: pehle jo shuru me match kare, fir jo beech me match kare
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    const starts = [];
    const contains = [];
    for (const o of options) {
      const label = String(o).toLowerCase();
      if (label.startsWith(q)) starts.push(o);
      else if (label.includes(q)) contains.push(o);
    }
    return [...starts, ...contains];
  }, [options, query]);

  useEffect(() => setActive(0), [query, open]);

  // Active option ko dikhte hisse me rakho
  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.children[active];
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const select = (opt) => {
    onChange?.({ target: { name, value: opt } });
    close();
  };

  const onKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault(); // form submit na ho
      if (filtered[active] !== undefined) select(filtered[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      close();
    }
  };

  // Match wala hissa bold
  const highlight = (text) => {
    const q = query.trim();
    if (!q) return text;
    const idx = String(text).toLowerCase().indexOf(q.toLowerCase());
    if (idx < 0) return text;
    const s = String(text);
    return (
      <>
        {s.slice(0, idx)}
        <b className="text-blue-700">{s.slice(idx, idx + q.length)}</b>
        {s.slice(idx + q.length)}
      </>
    );
  };

  return (
    <div ref={wrapRef} className="relative">
      <input
        ref={inputRef}
        type="text"
        name={name}
        autoComplete="off"
        value={open ? query : value || ''}
        placeholder={loading ? 'Loading...' : open && value ? value : placeholder}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className={`w-full pr-14 cursor-pointer ${className}`}
      />

      {/* Clear + arrow */}
      <div className="absolute inset-y-0 right-2 flex items-center gap-1">
        {value && !open && (
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => select('')}
            className="text-gray-400 hover:text-red-500 text-base leading-none px-1"
            title="Clear"
          >
            ×
          </button>
        )}
        <button
          type="button"
          tabIndex={-1}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (open) close();
            else {
              setOpen(true);
              inputRef.current?.focus();
            }
          }}
          className="text-gray-400 px-1"
        >
          <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" className={open ? 'rotate-180' : ''}>
            <path d="M5.3 7.3a1 1 0 011.4 0L10 10.6l3.3-3.3a1 1 0 111.4 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 010-1.4z" />
          </svg>
        </button>
      </div>

      {open && (
        <ul
          ref={listRef}
          className="absolute z-50 mt-1 w-full max-h-60 overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg text-sm"
        >
          {loading ? (
            <li className="px-3 py-2 text-gray-400">Loading...</li>
          ) : !filtered.length ? (
            <li className="px-3 py-2 text-gray-400">Koi match nahi mila</li>
          ) : (
            filtered.map((opt, i) => (
              <li
                key={`${opt}-${i}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => select(opt)}
                onMouseEnter={() => setActive(i)}
                className={`px-3 py-2 cursor-pointer ${
                  i === active ? 'bg-blue-50' : ''
                } ${opt === value ? 'font-semibold text-blue-700' : 'text-gray-800'}`}
              >
                {highlight(opt)}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

// Stable keys (index key se remove karne par file input galat jagah dikhta hai)
let _uid = 0;
const newId = () => `k${++_uid}`;

const emptyQuotation = () => ({
  _id: newId(),
  Work_Category_3: '',
  Work_Description_3: '',
  Estimated_Area_Qty_3: '',
  Unit_3: '',
  Rate_3: '',
  Total_Value_3: '',
  Quotation_Remark_3: '', // optional → sheet column G
});

const emptyContractor = () => ({
  _id: newId(),
  Contractor_Name_2: '',
  Contractor_Firm_Name_2: '',
  Contractor_Contact_No_2: '',
  Contractor_Type_2: '',
  GST_Certificate_2: '',
  Basic_Turn_Over_2: '',
  No_Of_Project_2: '',
  No_Of_Current_Project_2: '',
  quotations: [emptyQuotation()],
  // Ek hi Quotation File sabhi quotations ke liye
  Quotation_Pdf_Base64: '',
  Quotation_File_Name: '',
  _fileName: '',
});

const emptyProject = () => ({
  Project_Name_1: '',
  Project_Location_1: '',
  Project_Type_1: '',
  Work_Rate_Type_1: '',
});

const WORK_RATE_TYPES = ['LABOUR RATE', 'WITH MATERIAL RATE'];

const ContractorRequirementForm = () => {
  const {
    data: dropdowns = {
      projectNames: [],
      projectTypes: [],
      workCategories: [],
      contractorTypes: [],
      units: [],
    },
    isLoading: loadingDropdowns,
    isError: dropdownError,
  } = useGetProjectDropdownsQuery();

  const [submitForm, { isLoading: submitting }] = useSubmitContractorFormMutation();

  const [projectData, setProjectData] = useState(emptyProject());
  const [contractors, setContractors] = useState([emptyContractor()]);

  // ---------- Project ----------
  const handleProjectChange = (e) => {
    setProjectData({ ...projectData, [e.target.name]: e.target.value });
  };

  // ---------- Contractor ----------
  const handleContractorChange = (ci, e) => {
    const { name, value } = e.target;
    setContractors((prev) =>
      prev.map((c, i) => (i === ci ? { ...c, [name]: value } : c))
    );
  };

  // ---------- Quotation (multiple per contractor) ----------
  const updateQuotation = (ci, qi, updater) => {
    setContractors((prev) =>
      prev.map((c, i) =>
        i !== ci
          ? c
          : { ...c, quotations: c.quotations.map((q, j) => (j === qi ? updater(q) : q)) }
      )
    );
  };

  const handleQuotationChange = (ci, qi, e) => {
    const { name, value } = e.target;
    updateQuotation(ci, qi, (q) => {
      const next = { ...q, [name]: value };
      // Auto Calculation: Qty * Rate
      if (name === 'Estimated_Area_Qty_3' || name === 'Rate_3') {
        const qty = parseFloat(next.Estimated_Area_Qty_3) || 0;
        const rate = parseFloat(next.Rate_3) || 0;
        next.Total_Value_3 = qty && rate ? (qty * rate).toFixed(2) : '';
      }
      return next;
    });
  };

  const addQuotation = (ci) => {
    setContractors((prev) =>
      prev.map((c, i) => (i === ci ? { ...c, quotations: [...c.quotations, emptyQuotation()] } : c))
    );
  };

  const removeQuotation = (ci, qi) => {
    setContractors((prev) =>
      prev.map((c, i) =>
        i === ci ? { ...c, quotations: c.quotations.filter((_, j) => j !== qi) } : c
      )
    );
  };

  const handleFileSelect = async (ci, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      alert('Only PDF or Image (JPG/PNG/WEBP) allowed');
      e.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('File must be under 10MB');
      e.target.value = '';
      return;
    }

    try {
      const base64 = await fileToBase64(file);
      setContractors((prev) =>
        prev.map((c, i) =>
          i === ci
            ? { ...c, Quotation_Pdf_Base64: base64, Quotation_File_Name: file.name, _fileName: file.name }
            : c
        )
      );
    } catch (err) {
      console.error(err);
      alert('Failed to read file');
      e.target.value = '';
    }
  };

  const clearFile = (ci) => {
    setContractors((prev) =>
      prev.map((c, i) =>
        i === ci ? { ...c, Quotation_Pdf_Base64: '', Quotation_File_Name: '', _fileName: '' } : c
      )
    );
  };

  // ---------- Validation ----------
  const validateAll = () => {
    if (!projectData.Project_Name_1.trim()) return 'Project Name is required';
    if (!projectData.Project_Type_1.trim()) return 'Project Type is required';
    if (!projectData.Project_Location_1.trim()) return 'Project Location is required';
    if (!projectData.Work_Rate_Type_1) return 'Work Rate Type is required';

    for (let i = 0; i < contractors.length; i++) {
      const c = contractors[i];
      const n = i + 1;

      if (!c.Contractor_Name_2.trim()) return `Contractor ${n}: Name is required`;
      if (!c.Contractor_Firm_Name_2.trim()) return `Contractor ${n}: Firm Name is required`;
      if (!/^\d{10}$/.test(c.Contractor_Contact_No_2)) return `Contractor ${n}: Valid 10-digit Contact No is required`;
      if (!c.Contractor_Type_2.trim()) return `Contractor ${n}: Contractor Type is required`;
      if (!c.GST_Certificate_2.trim()) return `Contractor ${n}: GST Certificate is required`;
      if (!c.Basic_Turn_Over_2.toString().trim()) return `Contractor ${n}: Turnover is required`;
      if (!c.No_Of_Project_2.toString().trim()) return `Contractor ${n}: No. of Projects Done is required`;
      if (!c.No_Of_Current_Project_2.toString().trim()) return `Contractor ${n}: Current Running Projects is required`;
      if (!c.quotations.length) return `Contractor ${n}: Kam se kam ek Quotation add karo`;

      for (let j = 0; j < c.quotations.length; j++) {
        const q = c.quotations[j];
        const t = `Contractor ${n} · Quotation ${j + 1}`;
        if (!q.Work_Category_3.trim()) return `${t}: Work Category is required`;
        if (!q.Work_Description_3.trim()) return `${t}: Work Description is required`;
        if (!q.Estimated_Area_Qty_3.toString().trim()) return `${t}: Est. Area/Qty is required`;
        if (!q.Unit_3.trim()) return `${t}: Unit is required`;
        if (!q.Rate_3.toString().trim()) return `${t}: Rate is required`;
        if (!q.Total_Value_3.toString().trim()) return `${t}: Total Value is required`;
      }

      if (!c.Quotation_Pdf_Base64) return 'Quotation File (PDF/Photo) is required';
    }
    return null;
  };

  // ---------- Submit ----------
  const handleSubmit = async (e) => {
    e.preventDefault();

    const error = validateAll();
    if (error) {
      alert(error);
      return;
    }

    // Har (contractor × quotation) = sheet ki ek row
    // File sirf pehli row ke saath jaati hai — backend ek baar upload karke
    // wahi link sabhi rows ke Quotation_Pdf_Url_3 me daal deta hai
    const payload = contractors.flatMap(
      ({ _id, _fileName, quotations, Quotation_Pdf_Base64, Quotation_File_Name, ...contractor }) =>
        quotations.map(({ _id: _qid, ...q }, j) => ({
          ...projectData,
          ...contractor,
          ...q,
          ...(j === 0 ? { Quotation_Pdf_Base64, Quotation_File_Name } : {}),
        }))
    );

    try {
      const res = await submitForm(payload).unwrap();
      const summary = (res?.rows || [])
        .map((r) => `${r.uid} · ${r.workCategory} / ${r.workDescription} → Quotation No. ${r.quotationNo}`)
        .join('\n');
      alert(`Form submitted successfully!\n\n${summary}`);
      setProjectData(emptyProject());
      setContractors([emptyContractor()]);
    } catch (err) {
      console.error(err);
      alert(err?.data?.message || 'Submit failed');
    }
  };

  const req = <span className="text-red-500">*</span>;
  const totalRows = contractors.reduce((s, c) => s + c.quotations.length, 0);

  return (
    <div className="max-w-7xl mx-auto pb-10">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-slate-900 px-6 py-4">
          <h2 className="text-xl font-bold text-white">Contractor Requirement Form</h2>
          <p className="text-slate-400 text-sm mt-1">Sab fields required · Sirf Remark optional</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-8" noValidate>
          {/* ================= 1. PROJECT ================= */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-blue-600 border-b border-blue-100 pb-2 flex items-center gap-2">
              <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-sm">1</span>
              Project Information
            </h3>

            {dropdownError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
                Dropdown load fail. Check: <b>GET /api/project-dropdowns</b>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Project Name {req}</label>
                <SearchableSelect name="Project_Name_1" value={projectData.Project_Name_1} onChange={handleProjectChange} options={dropdowns.projectNames} placeholder="Select Project" loading={loadingDropdowns} className="px-3 py-2.5 border border-gray-300 rounded-xl bg-slate-50 focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Project Location {req}</label>
                <input type="text" name="Project_Location_1" value={projectData.Project_Location_1} onChange={handleProjectChange} required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500" placeholder="Enter location" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Project Type {req}</label>
                <SearchableSelect name="Project_Type_1" value={projectData.Project_Type_1} onChange={handleProjectChange} options={dropdowns.projectTypes} placeholder="Select Type" className="px-3 py-2.5 border border-gray-300 rounded-xl bg-slate-50 focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Work Rate Type {req}</label>
                <SearchableSelect name="Work_Rate_Type_1" value={projectData.Work_Rate_Type_1} onChange={handleProjectChange} options={WORK_RATE_TYPES} placeholder="Select Rate Type" className="px-3 py-2.5 border border-gray-300 rounded-xl bg-slate-50 focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
          </div>

          {/* ================= 2. CONTRACTORS ================= */}
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-emerald-600 border-b border-emerald-100 pb-2 flex items-center gap-2">
              <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-sm">2</span>
              Contractor & Quotation Details
            </h3>

            {contractors.map((contractor, ci) => (
              <div key={contractor._id} className="bg-slate-50 border border-slate-200 rounded-2xl p-5 relative">
                <h4 className="font-bold text-slate-700 mb-4">Contractor Details</h4>

                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Contractor Name {req}</label>
                    <input type="text" name="Contractor_Name_2" value={contractor.Contractor_Name_2} onChange={(e) => handleContractorChange(ci, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Firm Name {req}</label>
                    <input type="text" name="Contractor_Firm_Name_2" value={contractor.Contractor_Firm_Name_2} onChange={(e) => handleContractorChange(ci, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Contact No {req}</label>
                    <input type="tel" maxLength="10" name="Contractor_Contact_No_2" value={contractor.Contractor_Contact_No_2} onChange={(e) => handleContractorChange(ci, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Contractor Type {req}</label>
                    <SearchableSelect name="Contractor_Type_2" value={contractor.Contractor_Type_2} onChange={(e) => handleContractorChange(ci, e)} options={dropdowns.contractorTypes} placeholder="Select Type" className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">GST Certificate {req}</label>
                    <SearchableSelect name="GST_Certificate_2" value={contractor.GST_Certificate_2} onChange={(e) => handleContractorChange(ci, e)} options={['Yes', 'No']} placeholder="Select" className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Turnover {req}</label>
                    <input type="text" name="Basic_Turn_Over_2" value={contractor.Basic_Turn_Over_2} onChange={(e) => handleContractorChange(ci, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Projects Done {req}</label>
                    <input type="number" name="No_Of_Project_2" value={contractor.No_Of_Project_2} onChange={(e) => handleContractorChange(ci, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Current Projects {req}</label>
                    <input type="number" name="No_Of_Current_Project_2" value={contractor.No_Of_Current_Project_2} onChange={(e) => handleContractorChange(ci, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                </div>

                {/* ====== ESTIMATION & QUOTATION (MULTIPLE) ====== */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="text-sm font-bold text-slate-600">Estimation & Quotation</h5>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        Quotation No. backend pe auto · Same Project + Location + Work Category + Work Description par 1, 2, 3…
                      </p>
                    </div>
                  </div>

                  {contractor.quotations.map((q, qi) => (
                    <div key={q._id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="md:col-span-2 lg:col-span-4 flex items-center justify-between border-b pb-2">
                        <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">Quotation {qi + 1}</span>
                        {contractor.quotations.length > 1 && (
                          <button type="button" onClick={() => removeQuotation(ci, qi)} className="text-xs text-red-600 font-bold hover:underline">Remove</button>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Work Category {req}</label>
                        <SearchableSelect name="Work_Category_3" value={q.Work_Category_3} onChange={(e) => handleQuotationChange(ci, qi, e)} options={dropdowns.workCategories} placeholder="Select Category" className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white" />
                      </div>

                      <div className="lg:col-span-3">
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Work Description {req}</label>
                        <SearchableSelect name="Work_Description_3" value={q.Work_Description_3} onChange={(e) => handleQuotationChange(ci, qi, e)} options={dropdowns.contractorTypes} placeholder="Select Description" className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white" />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Est. Area/Qty {req}</label>
                        <input type="number" step="any" name="Estimated_Area_Qty_3" value={q.Estimated_Area_Qty_3} onChange={(e) => handleQuotationChange(ci, qi, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Unit {req}</label>
                        <SearchableSelect name="Unit_3" value={q.Unit_3} onChange={(e) => handleQuotationChange(ci, qi, e)} options={dropdowns.units || []} placeholder="Select Unit" className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white" />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Rate {req}</label>
                        <input type="number" step="any" name="Rate_3" value={q.Rate_3} onChange={(e) => handleQuotationChange(ci, qi, e)} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-emerald-600 mb-1">Total Value {req}</label>
                        <input type="text" readOnly value={q.Total_Value_3} placeholder="Auto" className="w-full px-3 py-2 border border-emerald-200 bg-emerald-50 rounded-lg text-sm font-bold text-emerald-700" />
                      </div>

                      <div className="md:col-span-2 lg:col-span-4">
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Remark <span className="text-gray-400 font-normal">(optional)</span></label>
                        <textarea name="Quotation_Remark_3" value={q.Quotation_Remark_3} onChange={(e) => handleQuotationChange(ci, qi, e)} rows={2} placeholder="Is quotation ke baare me remark..." className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none" />
                      </div>
                    </div>
                  ))}

                  <button type="button" onClick={() => addQuotation(ci)} className="w-full border-2 border-dashed border-blue-300 text-blue-600 font-semibold text-sm py-2.5 rounded-xl hover:bg-blue-50">
                    + Add Quotation
                  </button>

                  {/* ====== QUOTATION FILE — sirf ek baar, sabhi quotations ke liye ====== */}
                  <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Quotation File (PDF / Photo) {req}</label>
                    <p className="text-[10px] text-gray-400 mb-2">Ek hi file sabhi quotations ke liye lagegi</p>
                    {!contractor._fileName ? (
                      <input type="file" accept=".pdf,image/jpeg,image/png,image/jpg,image/webp" onChange={(e) => handleFileSelect(ci, e)} required className="w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-semibold hover:file:bg-blue-100 border border-gray-300 rounded-lg cursor-pointer" />
                    ) : (
                      <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                        <span className="text-xs text-green-700 font-medium truncate flex-1">✅ {contractor._fileName}</span>
                        <button type="button" onClick={() => clearFile(ci)} className="text-xs text-red-600 font-bold">Remove</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-6 border-t border-gray-200 flex flex-col md:flex-row md:items-center gap-4">
            <button type="submit" disabled={submitting} className={`w-full md:w-auto px-10 py-3.5 rounded-xl font-bold text-white text-lg shadow-lg ${submitting ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}>
              {submitting ? 'Uploading & Saving...' : 'Submit Form Data'}
            </button>
            <span className="text-sm text-gray-500">Sheet me {totalRows} row{totalRows > 1 ? 's' : ''} add hongi</span>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ContractorRequirementForm;
