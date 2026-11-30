import { baseApi } from "@/redux/api/baseApi";
import { tagTypes } from "@/redux/tagTypes";

export type ShippingPayload = {
  name?: string;
  zone?: string;
  price?: number;
  estimatedDays?: string | null;
  isActive?: boolean;
  sortOrder?: number;
};

export const shippingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllShippingMethods: builder.query({
      query: () => ({
        url: `/shipping/all`,
        method: "GET",
      }),
      providesTags: [tagTypes.shipping],
    }),
    createShippingMethod: builder.mutation({
      query: (data: ShippingPayload) => ({
        url: `/shipping`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: [tagTypes.shipping],
    }),
    updateShippingMethod: builder.mutation({
      query: ({ id, data }: { id: string; data: ShippingPayload }) => ({
        url: `/shipping/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [tagTypes.shipping],
    }),
    deleteShippingMethod: builder.mutation({
      query: (id: string) => ({
        url: `/shipping/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [tagTypes.shipping],
    }),
  }),
});

export const {
  useGetAllShippingMethodsQuery,
  useCreateShippingMethodMutation,
  useUpdateShippingMethodMutation,
  useDeleteShippingMethodMutation,
} = shippingApi;
