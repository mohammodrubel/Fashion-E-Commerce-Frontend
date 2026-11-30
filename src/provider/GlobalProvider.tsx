"use client";

import { persistor, store } from "@/redux/store";
import { Provider } from "react-redux";
import { Toaster } from "sonner";
import { ReactNode, useEffect } from "react";

interface GlobalProviderProps {
  children: ReactNode;
}

/**
 * Redux persist rehydrates in the background, started here after the first
 * render so server and client markup agree. Wrapping children in <PersistGate loading={null}>
 * would render a blank tree until rehydration completes, causing the
 * intermittent white-screen flashes on the home page. We drop the gate and
 * let components render immediately with default state; rehydration updates
 * them a tick later.
 */
export default function GlobalProvider({ children }: GlobalProviderProps) {
  useEffect(() => {
    persistor.persist();
  }, []);

  return (
    <Provider store={store}>
      <Toaster position="top-center" visibleToasts={1} richColors />
      {children}
    </Provider>
  );
}