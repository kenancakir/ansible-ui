import { useMemo } from 'react';
import { FieldPath, FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { PageFormMultiSelectAwxResource } from '../../../common/PageFormMultiSelectAwxResource';
import { awxAPI } from '../../../common/api/awx-utils';
import { TemplateFolder } from '../../../interfaces/TemplateFolder';
import { useTemplateFolderColumns } from './hooks/useTemplateFolderColumns';
import { useTemplateFolderFilters } from './hooks/useTemplateFolderFilters';
import { getTemplateFolderPath } from './templateFolderUtils';

function compareFolders(a: { id: number }, b: { id: number }) {
  return a.id === b.id;
}

/** Form input to place a template into any number of folders. */
export function PageFormTemplateFolderSelect<
  TFieldValues extends FieldValues = FieldValues,
  TFieldName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(props: Readonly<{ name: TFieldName; organizationId?: number | null }>) {
  const { t } = useTranslation();
  const tableColumns = useTemplateFolderColumns({ disableLinks: true });
  const toolbarFilters = useTemplateFolderFilters();
  const queryParams = useMemo<Record<string, string> | undefined>(
    () => (props.organizationId ? { organization: props.organizationId.toString() } : undefined),
    [props.organizationId]
  );
  return (
    <PageFormMultiSelectAwxResource<TemplateFolder, TFieldValues, TFieldName>
      name={props.name}
      id="folders"
      label={t('Folders')}
      labelHelp={t(
        'Folders organize templates. A template can be in several folders of its organization. Folders do not grant permissions.'
      )}
      placeholder={t('Select folders')}
      queryPlaceholder={t('Loading folders...')}
      queryErrorText={t('Error loading folders')}
      url={awxAPI`/template_folders/`}
      queryParams={queryParams}
      tableColumns={tableColumns}
      toolbarFilters={toolbarFilters}
      formatLabel={getTemplateFolderPath}
      compareOptionValues={compareFolders}
    />
  );
}
