"use client";

import { useEffect, useState } from "react";
import {
  attendanceRecords,
  customers,
  expenses,
  orders,
  payments,
  products,
  serviceOptions,
  users,
  type AppUser,
  type AttendanceRecord,
  type Customer,
  type ExpenseRecord,
  type LaundryOrder,
  type PaymentRecord,
  type Product,
  type ServiceOption,
} from "@/lib/data";

export type ClientBootstrapData = {
  source: "database" | "mock";
  customers: Customer[];
  products: Product[];
  serviceOptions: ServiceOption[];
  users: AppUser[];
  orders: LaundryOrder[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  attendanceRecords: AttendanceRecord[];
};

export const fallbackBootstrapData: ClientBootstrapData = {
  source: "mock",
  customers,
  products,
  serviceOptions,
  users,
  orders,
  payments,
  expenses,
  attendanceRecords,
};

export function useBootstrapData() {
  const [data, setData] = useState<ClientBootstrapData>(fallbackBootstrapData);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    fetch("/api/bootstrap", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load bootstrap data");
        }

        return response.json() as Promise<ClientBootstrapData>;
      })
      .then((nextData) => {
        if (isMounted) {
          setData(nextData);
        }
      })
      .catch(() => {
        if (isMounted) {
          setData(fallbackBootstrapData);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return { data, isLoading };
}
