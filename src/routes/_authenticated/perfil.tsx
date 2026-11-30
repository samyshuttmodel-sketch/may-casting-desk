import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useSession } from "@/lib/use-session";
import { myModelQuery } from "@/lib/queries";
import { MODEL_STATUS } from "@/lib/constants";
import { ModelForm } from "@/components/app/model-form";
import { MediaManager, DocumentManager } from "@/components/app/media-docs";
import { PageHeader, Tag, statusTone, Restricted } from "@/components/app/ui-bits";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({ meta: [{ title: "Meu perfil — MAY CASTING DESK" }, { name: "description", content: "Dados, materiais e documentos." }, { property: "og:title", content: "Meu perfil — MAY CASTING DESK" }, { property: "og:description", content: "Dados, materiais e documentos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Perfil,
});

function Perfil() {
  const s = useSession();
  const { data: model } = useSuspenseQuery(myModelQuery(s.userId));
  if (s.isStaff) return <Restricted />;
  return (
    <>
      <PageHeader eyebrow="Meu perfil" title={model ? model.artistic_name || model.full_name : "Cadastro de modelo"}
        description={model ? "Alterações em medidas, categorias ou foto de um perfil aprovado passam por revisão da agência." : "Preencha seus dados. Seu cadastro inicia como pendente de aprovação."}>
        {model && <Tag tone={statusTone(model.status)}>{MODEL_STATUS[model.status]}</Tag>}
      </PageHeader>
      {!model ? (
        <ModelForm model={null} mode="self" userId={s.userId} onSaved={() => undefined} />
      ) : (
        <Tabs defaultValue="dados">
          <TabsList className="mb-8">
            <TabsTrigger value="dados">Dados</TabsTrigger>
            <TabsTrigger value="materiais">Materiais</TabsTrigger>
            <TabsTrigger value="documentos">Documentos</TabsTrigger>
          </TabsList>
          <TabsContent value="dados"><ModelForm model={model} mode="self" userId={s.userId} onSaved={() => undefined} /></TabsContent>
          <TabsContent value="materiais"><MediaManager modelId={model.id} /></TabsContent>
          <TabsContent value="documentos"><DocumentManager modelId={model.id} staff={false} /></TabsContent>
        </Tabs>
      )}
    </>
  );
}
