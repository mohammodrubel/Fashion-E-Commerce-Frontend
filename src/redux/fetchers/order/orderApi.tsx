import { baseApi } from "@/redux/api/baseApi";
import { tagTypes } from "@/redux/tagTypes";
import type { CartItemPayload, OrderPayload } from "@/lib/checkout";
import type { OrderStatus } from "@/lib/order";

export interface QuoteArgs {
  items: CartItemPayload[];
  couponCode?: string;
  shippingMethodId?: string;
  // Cache key only (never sent): prices are re-asked after sign-in.
  signedIn?: boolean;
}

export interface OrderQueryParams {
  page?: number;
  limit?: number;
  searchTerm?: string;
  status?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  userId?: string;
  needsAttention?: "true";
}

// Orders move stock and coupon usage, so those caches refresh with them.
const afterOrderChange = [tagTypes.order, tagTypes.product, tagTypes.coupon];

export const orderApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCheckoutQuote: builder.query({
      query: (args: QuoteArgs) => ({
        url: `/checkout/quote`,
        method: "POST",
        body: {
          items: args.items,
          couponCode: args.couponCode,
          shippingMethodId: args.shippingMethodId,
        },
      }),
      providesTags: [tagTypes.product, tagTypes.coupon, tagTypes.shipping],
    }),
    createOrder: builder.mutation({
      query: (data: OrderPayload) => ({
        url: `/order`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: afterOrderChange,
    }),
    getMyOrders: builder.query({
      query: (params: { page?: number; limit?: number }) => ({
        url: `/order/my`,
        method: "GET",
        params,
      }),
      providesTags: [tagTypes.order],
    }),
    getMyOrder: builder.query({
      query: (id: string) => ({
        url: `/order/my/${id}`,
        method: "GET",
      }),
      providesTags: [tagTypes.order],
    }),
    cancelMyOrder: builder.mutation({
      query: ({ id, reason }: { id: string; reason?: string }) => ({
        url: `/order/my/${id}/cancel`,
        method: "PATCH",
        body: { reason },
      }),
      invalidatesTags: afterOrderChange,
    }),
    retryPayment: builder.mutation({
      query: (orderId: string) => ({
        url: `/payment/eps/retry/${orderId}`,
        method: "POST",
      }),
      invalidatesTags: [tagTypes.order],
    }),
    verifyPayment: builder.mutation({
      query: (orderId: string) => ({
        url: `/payment/eps/verify/${orderId}`,
        method: "POST",
      }),
      invalidatesTags: afterOrderChange,
    }),
    getAllOrders: builder.query({
      query: (params: OrderQueryParams) => ({
        url: `/order`,
        method: "GET",
        params,
      }),
      providesTags: [tagTypes.order],
    }),
    getOrderStats: builder.query({
      query: () => ({
        url: `/order/stats`,
        method: "GET",
      }),
      providesTags: [tagTypes.order],
    }),
    getSingleOrder: builder.query({
      query: (id: string) => ({
        url: `/order/${id}`,
        method: "GET",
      }),
      providesTags: [tagTypes.order],
    }),
    updateOrderStatus: builder.mutation({
      query: ({
        id,
        ...body
      }: {
        id: string;
        status: OrderStatus;
        note?: string;
        restock?: boolean;
      }) => ({
        url: `/order/${id}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: afterOrderChange,
    }),
    markOrderPaid: builder.mutation({
      query: (id: string) => ({
        url: `/order/${id}/payment-status`,
        method: "PATCH",
        body: { paymentStatus: "PAID" },
      }),
      invalidatesTags: [tagTypes.order],
    }),
    refundOrder: builder.mutation({
      query: ({
        id,
        ...body
      }: {
        id: string;
        amount: number;
        reason?: string;
        reference?: string;
      }) => ({
        url: `/order/${id}/refund`,
        method: "POST",
        body,
      }),
      invalidatesTags: [tagTypes.order],
    }),
  }),
});

export const {
  useGetCheckoutQuoteQuery,
  useCreateOrderMutation,
  useGetMyOrdersQuery,
  useGetMyOrderQuery,
  useCancelMyOrderMutation,
  useRetryPaymentMutation,
  useVerifyPaymentMutation,
  useGetAllOrdersQuery,
  useGetOrderStatsQuery,
  useGetSingleOrderQuery,
  useUpdateOrderStatusMutation,
  useMarkOrderPaidMutation,
  useRefundOrderMutation,
} = orderApi;
