import { notFound } from "next/navigation";
import { RecordForm } from "../../../../../../components/RecordForm";
import { canModify } from "../../../../../../lib/permissions";
import { isEditable } from "../../../../../../services/records";
import { loadRecord } from "../../load";

export default async function EditPage({ params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource: key, id } = await params;
  const { user, resource, settings, record } = await loadRecord(key, id);
  if (!canModify(user, resource.key, "edit", record as never) || !isEditable(resource, record)) notFound();
  return (
    <>
      <h1>Edit {resource.singular.toLowerCase()}</h1>
      <RecordForm user={user} resource={resource} record={record} settings={settings} />
    </>
  );
}
