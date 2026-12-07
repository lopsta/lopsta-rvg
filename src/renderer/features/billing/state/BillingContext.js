import { createContext, useContext } from "react";
export const BillingContext = createContext(null);
/** Accesses the session-only workspace state shared by the three billing views. */
export function useBilling() {
  return useContext(BillingContext);
}
