import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { toast } from "sonner";
import { tagTypesList } from "../tagTypes";
import { RootState } from "../store";
import { API_URL } from "@/lib/api-url";


const baseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  prepareHeaders: (headers, { getState }) => {
    const state = getState() as RootState;
    const token = state.auth?.token;

    if (token) {
      headers.set("authorization", `Bearer ${token}`);
    }

    return headers;
  },
  credentials: "include",
});

// A 401 for a request that carried a token means the session is no longer valid.
const baseQueryWithSession: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions
) => {
  const sentToken = (api.getState() as RootState).auth?.token;
  const result = await baseQuery(args, api, extraOptions);

  if (
    result.error?.status === 401 &&
    sentToken &&
    (api.getState() as RootState).auth?.token === sentToken
  ) {
    // Same action the auth slice's logout() creates; importing it here would be circular.
    api.dispatch({ type: "auth/logout" });
    toast.error("Your session has expired. Please sign in again.", { id: "session-expired" });
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "baseApi",
  baseQuery: baseQueryWithSession,
  endpoints: () => ({}),
  tagTypes: tagTypesList,
  // Keep cached responses in memory for 10 minutes after last subscriber
  // unmounts. Prevents the home page from re-hitting /products*,
  // /new-products, /fetchers-products, etc. on every navigation back.
  keepUnusedDataFor: 600,
  // Do not auto-refetch on window focus / network reconnect. Data
  // invalidation is already handled by RTK Query tag-based invalidation
  // after mutations (invalidatesTags on create/update/delete).
  refetchOnFocus: false,
  refetchOnReconnect: false,
  refetchOnMountOrArgChange: false,
});