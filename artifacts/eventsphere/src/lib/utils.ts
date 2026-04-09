import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateStr: string | Date) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(dateStr: string | Date) {
  const d = new Date(dateStr);
  return d.toLocaleString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export function getCategoryColor(category: string) {
  const colors: Record<string, string> = {
    Music: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
    Tech: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    Workshop: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
    Food: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
    Art: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
    Sports: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
    College: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300",
    Community: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300",
    Festival: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
    Business: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300",
  };
  return colors[category] || "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
}
