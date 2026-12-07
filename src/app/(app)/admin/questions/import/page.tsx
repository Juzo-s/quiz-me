import type { Metadata } from "next";
import { Suspense } from "react";
import { AccessDenied, AdminHeader, AdminUnavailable } from "@/components/admin/admin-shell";
import { QuestionImport } from "@/components/admin/question-import";
import { Skeleton } from "@/components/ui/skeleton";
import { mayDo } from "@/lib/admin/permissions";
import { accountsEnabled } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Administration · Import de questions", robots: { index: false } };

export default function ImportPage({ searchParams }: PageProps<"/admin/questions/import">) {
  return (
    <Suspense fallback={<Skeleton className="h-[640px]" />}>
      <ImportContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ImportContent({ searchParams }: { searchParams: PageProps<"/admin/questions/import">["searchParams"] }) {
  if (!accountsEnabled()) return <AccessDenied />;
  const admin = await import("@/lib/admin/service.server");
  const staff = await admin.getStaff();
  if (!staff || !mayDo(staff.roles, "manage_questions")) return <AccessDenied />;
  const sp = await searchParams;
  const qs = await import("@/lib/admin/questions.server");
  let themes;
  try {
    themes = await qs.listAdminThemes();
  } catch (err) {
    console.error("admin themes", err);
    return (<><AdminHeader active="/admin/questions" roles={staff.roles} /><AdminUnavailable /></>);
  }
  const theme = themes.find((t) => t.id === sp.theme) ?? themes[0];
  return (
    <>
      <AdminHeader active="/admin/questions" roles={staff.roles} />
      {theme ? <QuestionImport themeId={theme.id} themeName={theme.name} /> : <p className="text-sm text-muted">Aucun thème en base.</p>}
    </>
  );
}
