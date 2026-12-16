import { Suspense } from "react";
import { Caricamento } from "@/components/ui";
import { Navigazione } from "./navigazione";

export default function LayoutAreaRiservata({ children }: LayoutProps<"/area-riservata">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-12 animate-pulse rounded-xl bg-slate-200" />}>
        <Navigazione />
      </Suspense>
      <Suspense fallback={<Caricamento />}>{children}</Suspense>
    </div>
  );
}
