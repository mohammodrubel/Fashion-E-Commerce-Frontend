import { baseApi } from "@/redux/api/baseApi";
import { tagTypes } from "@/redux/tagTypes";
import type { CouponPayload } from "@/lib/coupon-form";

export interface CouponQueryParams {
  page?: number;
  limit?: number;
  searchTerm?: string;
  status?: "active" | "inactive";
  expiry?: "current" | "expired" | "scheduled";
}

export const couponApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCouponAnnouncements: builder.query({
      query: () => ({
        url: `/coupon/active`,
        method: "GET",
      }),
      providesTags: [tagTypes.coupon],
    }),
    getAllCoupons: builder.query({
      query: (params: CouponQueryParams) => ({
        url: `/coupon`,
        method: "GET",
        params,
      }),
      providesTags: [tagTypes.coupon],
    }),
    getCouponStats: builder.query({
      query: () => ({
        url: `/coupon/stats`,
        method: "GET",
      }),
      providesTags: [tagTypes.coupon],
    }),
    getSingleCoupon: builder.query({
      query: (id: string) => ({
        url: `/coupon/${id}`,
        method: "GET",
      }),
      providesTags: [tagTypes.coupon],
    }),
    createCoupon: builder.mutation({
      query: (data: CouponPayload) => ({
        url: `/coupon`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: [tagTypes.coupon],
    }),
    updateCoupon: builder.mutation({
      query: ({ id, data }: { id: string; data: CouponPayload }) => ({
        url: `/coupon/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [tagTypes.coupon],
    }),
    setCouponStatus: builder.mutation({
      query: ({ id, isActive }: { id: string; isActive: boolean }) => ({
        url: `/coupon/${id}/status`,
        method: "PATCH",
        body: { isActive },
      }),
      invalidatesTags: [tagTypes.coupon],
    }),
    deleteCoupon: builder.mutation({
      query: (id: string) => ({
        url: `/coupon/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [tagTypes.coupon],
    }),
  }),
});

export const {
  useGetCouponAnnouncementsQuery,
  useGetAllCouponsQuery,
  useGetCouponStatsQuery,
  useGetSingleCouponQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useSetCouponStatusMutation,
  useDeleteCouponMutation,
} = couponApi;
