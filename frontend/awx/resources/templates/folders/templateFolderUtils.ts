import { postRequest } from '@ansible/common-ui/crud/Data';
import { awxAPI } from '../../../common/api/awx-utils';
import { getAddedAndRemoved } from '../../../common/util/getAddedAndRemoved';
import { JobTemplate } from '../../../interfaces/JobTemplate';
import { TemplateFolder } from '../../../interfaces/TemplateFolder';
import { WorkflowJobTemplate } from '../../../interfaces/WorkflowJobTemplate';

export type FolderTemplate = JobTemplate | WorkflowJobTemplate;

/** The full path of a folder, for example "Linux / Patching / Monthly". */
export function getTemplateFolderPath(folder: Pick<TemplateFolder, 'name' | 'summary_fields'>) {
  const ancestors = folder.summary_fields?.ancestors ?? [];
  return [...ancestors.map((ancestor) => ancestor.name), folder.name].join(' / ');
}

/** The endpoint that lists the folders of a template. */
export function getTemplateFoldersUrl(template: Pick<FolderTemplate, 'id' | 'type'>) {
  return template.type === 'workflow_job_template'
    ? awxAPI`/workflow_job_templates/${template.id.toString()}/folders/`
    : awxAPI`/job_templates/${template.id.toString()}/folders/`;
}

export function isTemplateFolderEmpty(folder: Pick<TemplateFolder, 'summary_fields'>) {
  const counts = folder.summary_fields?.counts;
  return !counts || (counts.children === 0 && counts.templates === 0);
}

/** Adds and removes folders of a template so that it ends up in exactly the given folders. */
export async function submitTemplateFolders(
  template: Pick<FolderTemplate, 'id' | 'type'> & {
    summary_fields?: { folders?: { id: number }[] };
  },
  folders: { id: number }[] | undefined
) {
  const { added, removed } = getAddedAndRemoved(
    template.summary_fields?.folders ?? [],
    folders ?? []
  );
  const url = getTemplateFoldersUrl(template);
  await Promise.all(
    removed.map((folder) => postRequest(url, { id: folder.id, disassociate: true }))
  );
  await Promise.all(added.map((folder) => postRequest(url, { id: folder.id })));
}
