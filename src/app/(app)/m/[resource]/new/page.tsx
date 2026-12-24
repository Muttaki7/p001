import { notFound } from "next/navigation";
import { RecordForm } from "../../../../../components/RecordForm";
import { can } from "../../../../../lib/permissions";
import { loadModule } from "../load";

export default async function NewPage({ params }: { params: Promise<{ resource: string }> }) {
  const { user, resource, settings } = await loadModule((await params).resource);
  if (!can(user, resource.key, "create")) notFound();
  return (
    <>
      <h1>New {resource.singular.toLowerCase()}</h1>
      <RecordForm user={user} resource={resource} record={null} settings={settings} />
    </>
  );
}
