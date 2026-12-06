import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLog } from "@/components/admin/admin-log";
import { AccessDenied, AdminHeader, AdminUnavailable } from "@/components/admin/admin-shell";
import { StatsDashboard } from "@/components/admin/stats-dashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { accountsEnabled } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Administration", robots: { index: false } };

export default function AdminPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[640px]" />}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  if (!accountsEnabled()) return <AccessDenied />;
  const admin = await import("@/lib/admin/service.server");
  const staff = await admin.getStaff();
  if (!staff) return <AccessDenied />;

  let data;
  try {
    data = await Promise.all([admin.getSiteStats(), admin.listAdminActions()]);
  } catch (err) {
    console.error("admin stats", err);
    return (
      <>
        <AdminHeader active="/admin" roles={staff.roles} />
        <AdminUnavailable />
      </>
    );
  }
  const [stats, log] = data;
  return (
    <>
      <AdminHeader active="/admin" roles={staff.roles} />
      <StatsDashboard stats={stats} />
      <section className="mt-8 space-y-3" aria-labelledby="log-title">
        <h2 id="log-title" className="text-base font-semibold">Journal des actions</h2>
        <AdminLog entries={log} />
      </section>
    </>
  );
}
