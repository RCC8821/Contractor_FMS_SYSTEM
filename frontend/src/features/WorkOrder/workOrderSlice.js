import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { useSelector } from 'react-redux';

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5001';

// =====================================================
// Kaun sa userType kaun sa Work Order page dekh sakta hai
// (naam chhote-bade akshar / space ka farak ignore karke match hote hain)
// =====================================================
export const WORK_ORDER_ACCESS = {
  requirementReceived: ['Mohit Mishra'],   // REQUIREMENT RECEIVED
  approveRequired: ['Ashok Sir'],          // APPROVE REQUIRED
  accountant: ['Ramprasad', 'Mohit Mishra'],               // ACCOUNTANT (Payment Tally wale)
  allStages: ['Mohit Mishra', 'Ashok Sir', 'Ramprasad'], // ALL STAGES (teeno dekhenge)
};
const ADMIN_TYPES = ['admin', 'administrator']; // admin ko sab dikhega

const norm = (v) => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

// Login user ka userType (authSlice: state.auth.userType, sessionStorage me bhi save hota hai)
export const readUserType = (auth) =>
  String(auth?.userType || sessionStorage.getItem('userType') || '');

export const canAccessWorkOrder = (key, userType) => {
  const u = norm(userType);
  if (ADMIN_TYPES.includes(u)) return true;
  return (WORK_ORDER_ACCESS[key] || []).map(norm).includes(u);
};

// Page ke andar: const allowed = useWorkOrderAccess('accountant');
export const useWorkOrderAccess = (key) => {
  const auth = useSelector((state) => state.auth);
  return canAccessWorkOrder(key, readUserType(auth));
};

// Navbar ke liye: dropdown ke items (sirf jo user dekh sakta hai woh dikhao)
export const WORK_ORDER_MENU = [
  { key: 'requirementReceived', id: 'WO_Requirement_Received', label: 'Requirement Received', path: '/dashboard/WO_Requirement_Received' },
  { key: 'approveRequired', id: 'WO_Approve_Required', label: 'Approve Required', path: '/dashboard/WO_Approve_Required' },
  { key: 'accountant', id: 'WO_Accountant', label: 'Accountant', path: '/dashboard/WO_Accountant' },
  { key: 'allStages', id: 'WO_All_Stages', label: 'All Stages', path: '/dashboard/WO_All_Stages' },
];

// =====================================================
// Amount calculation (backend bhi yahi karta hai)
// Wastage = Basic × 8% (3% + 5%) · GST = (Basic + Wastage) × 18%
// =====================================================
const round2 = (n) => Math.round(n * 100) / 100;
export const calcBill = (basic) => {
  const b = round2(parseFloat(String(basic ?? '').replace(/[,₹\s]/g, '')) || 0);
  const wastage = round2(b * 0.08);
  const gst = round2((b + wastage) * 0.18);
  return { basic: b, wastage, gst, total: round2(b + wastage + gst) };
};

// =====================================================
// API
// =====================================================
export const workOrderApi = createApi({
  reducerPath: 'workOrderApi',
  baseQuery: fetchBaseQuery({
    baseUrl: BASE_URL,
    prepareHeaders: (headers) => {
      const token = sessionStorage.getItem('token');
      if (token) headers.set('authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['WOProjectData', 'WOApprove', 'WOAccountant', 'WOBills', 'WOAllStages'],
  endpoints: (builder) => ({
    // 1) REQUIREMENT RECEIVED
    getWorkOrderProjectData: builder.query({
      query: () => '/api/work-order/project-data',
      providesTags: ['WOProjectData'],
      transformResponse: (r) => (r?.success ? { rows: r.rows || [], sentUids: r.sentUids || [] } : { rows: [], sentUids: [] }),
    }),
    postRequirementReceived: builder.mutation({
      query: ({ uid }) => ({ url: '/api/work-order/requirement-received', method: 'POST', body: { uid } }),
      invalidatesTags: ['WOProjectData', 'WOApprove'],
    }),

    // 2) APPROVE REQUIRED
    getApproveRequired: builder.query({
      query: () => '/api/work-order/approve-required',
      providesTags: ['WOApprove'],
      transformResponse: (r) => (r?.success ? r.data || [] : []),
    }),
    postApproveRequired: builder.mutation({
      query: ({ uid, status, remark }) => ({
        url: '/api/work-order/approve-required',
        method: 'POST',
        body: { uid, status, remark },
      }),
      invalidatesTags: ['WOApprove', 'WOAccountant'],
    }),

    // ALL STAGES (Project Data + Completed/Pending)
    getAllStages: builder.query({
      query: () => '/api/work-order/all-stages',
      providesTags: ['WOAllStages'],
      transformResponse: (r) => (r?.success ? r.data || [] : []),
    }),

    // 3) ACCOUNTANT
    getAccountant: builder.query({
      query: () => '/api/work-order/accountant',
      providesTags: ['WOAccountant'],
      transformResponse: (r) => (r?.success ? r.data || [] : []),
    }),
    // Bane hue bills (PDF dekhne ke liye)
    getAccountantBills: builder.query({
      query: () => '/api/work-order/accountant/bills',
      providesTags: ['WOBills'],
      transformResponse: (r) => (r?.success ? r.data || [] : []),
    }),
    postAccountant: builder.mutation({
      // uids: ek hi Work Name ke UID (sab ka ek Bill No banega)
      query: ({ uids, basicAmount, remark }) => ({
        url: '/api/work-order/accountant',
        method: 'POST',
        body: { uids, basicAmount, remark },
      }),
      invalidatesTags: ['WOAccountant', 'WOProjectData', 'WOBills', 'WOAllStages'],
    }),
  }),
});

export const {
  useGetWorkOrderProjectDataQuery,
  usePostRequirementReceivedMutation,
  useGetApproveRequiredQuery,
  usePostApproveRequiredMutation,
  useGetAccountantQuery,
  useGetAccountantBillsQuery,
  useGetAllStagesQuery,
  usePostAccountantMutation,
} = workOrderApi;

export default workOrderApi;
