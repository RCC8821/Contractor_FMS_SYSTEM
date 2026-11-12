import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5001';

export const sdAmountApi = createApi({
  reducerPath: 'sdAmountApi',
  baseQuery: fetchBaseQuery({
    baseUrl: BASE_URL,
  }),
  tagTypes: ['SDAmount', 'BankNames'],
  endpoints: (builder) => ({
    // 1. Pending SD Amount Payments GET
    getSDAmount: builder.query({
      query: () => '/api/sd-amount',
      providesTags: ['SDAmount'],
      transformResponse: (response) => {
        if (response?.success) {
          return {
            data: response.data || [],
            uniqueVendors: response.uniqueVendors || [],
            uniqueSites: response.uniqueSites || [],
            count: response.count || 0,
          };
        }
        return {
          data: [],
          uniqueVendors: [],
          uniqueSites: [],
          count: 0,
        };
      },
    }),

    // 2. Update SD Amount Payments POST
    updateSDAmount: builder.mutation({
      query: (paymentDataArray) => ({
        url: '/api/Update-SD-Amount',
        method: 'POST',
        body: paymentDataArray,
      }),
      invalidatesTags: ['SDAmount'],
    }),

    // 3. Bank Names GET (Project_Data Sheet M Column)
    getBankNames: builder.query({
      query: () => '/api/Get-Bank-Names',
      providesTags: ['BankNames'],
      transformResponse: (response) => {
        if (response?.success) {
          return response.bankNames || [];
        }
        return [];
      },
      keepUnusedDataFor: 600,
    }),
  }),
});

export const {
  useGetSDAmountQuery,
  useUpdateSDAmountMutation,
  useGetBankNamesQuery,
} = sdAmountApi;