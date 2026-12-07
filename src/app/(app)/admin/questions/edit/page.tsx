import type { Metadata } from "next";
import { Suspense } from "react";
import { AccessDenied, AdminHeader, AdminUnavailable } from "@/components/admin/admin-shell";
import { QuestionForm } from "@/components/admin/question-form";
import { ResultLine } from "@/components/admin/question-controls";
import { Skeleton } from "@/components/ui/skeleton";
import { mayDo } from "@/lib/admin/permissions";
import type { QuestionDraft } from "@/lib/admin/questions";
import { accountsEnabled } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Administration · Question", robots: { index: false } };

export default function EditQuestionPage({ searchParams }: PageProps<"/admin/questions/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-[640px]" />}>
      <EditContent searchParams={searchParams} />
    </Suspense>
  );
}

async function EditContent({ searchParams }: { searchParams: PageProps<"/admin/questions/edit">["searchParams"] }) {
  if (!accountsEnabled()) return <AccessDenied />;
  const admin = await import("@/lib/admin/service.server");
  const staff = await admin.getStaff();
  if (!staff || !mayDo(staff.roles, "manage_questions")) return <AccessDenied />;
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id.slice(0, 100) : "";
  const themeParam = typeof sp.theme === "string" ? sp.theme : "";

  const qs = await import("@/lib/admin/questions.server");
  let data;
  try {
    data = await Promise.all([qs.listAdminThemes(), id ? qs.getQuestion(id) : Promise.resolve(null)]);
  } catch (err) {
    console.error("admin question", err);
    return (<><AdminHeader active="/admin/questions" roles={staff.roles} /><AdminUnavailable /></>);
  }
  const [themes, question] = data;
  const header = <AdminHeader active="/admin/questions" roles={staff.roles} />;
  if (id && !question) return (<>{header}<p className="text-sm text-muted">Question introuvable.</p></>);
  const themeId = themes.find((t) => t.id === themeParam)?.id ?? themes[0]?.id;
  if (!themeId && !question) return (<>{header}<p className="text-sm text-muted">Aucun thème en base.</p></>);

  const initial: QuestionDraft = question ?? {
    themeId: themeId!,
    prompt: "",
    options: ["", "", "", ""],
    correctIndex: 0,
    difficulty: "medium",
    explanation: "",
    source: "",
    subcategory: "",
    status: "draft",
  };
  return (
    <>
      {header}
      {sp.created === "1" && <div className="mb-4"><ResultLine result={{ ok: true, message: "Question créée" }} /></div>}
      <QuestionForm key={question?.id ?? "new"} initial={initial} themes={themes} version={question?.version ?? null} />
    </>
  );
}
