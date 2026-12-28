import { SummaryFieldsByUser } from './summary-fields/summary-fields';

/** A folder entry as it appears in a template's summary_fields.folders */
export interface TemplateFolderSummary {
  id: number;
  name: string;
  parent: number | null;
}

export interface TemplateFolder {
  id: number;
  type: 'template_folder';
  url: string;
  name: string;
  description: string;
  organization: number;
  parent: number | null;
  created: string;
  modified: string;
  related: {
    organization: string;
    parent?: string;
    children: string;
    templates: string;
    activity_stream: string;
  };
  summary_fields: {
    organization?: { id: number; name: string; description: string };
    ancestors: { id: number; name: string }[];
    counts: { children: number; templates: number; failing?: number };
    user_capabilities: { edit: boolean; delete: boolean };
    created_by?: SummaryFieldsByUser;
    modified_by?: SummaryFieldsByUser;
  };
}
