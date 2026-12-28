import { usePageDialog } from '@ansible/ansible-ui-framework';
import { SingleSelectDialog } from '@ansible/ansible-ui-framework/PageDialogs/SingleSelectDialog';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { awxAPI } from '../../../../common/api/awx-utils';
import { useAwxView } from '../../../../common/useAwxView';
import { TemplateFolder } from '../../../../interfaces/TemplateFolder';
import { useTemplateFolderColumns } from './useTemplateFolderColumns';
import { useTemplateFolderFilters } from './useTemplateFolderFilters';

function SelectTemplateFolder(
  props: Readonly<{
    title: string;
    onSelect: (folder: TemplateFolder) => void;
  }>
) {
  const { t } = useTranslation();
  const toolbarFilters = useTemplateFolderFilters();
  const tableColumns = useTemplateFolderColumns({ disableLinks: true });
  const view = useAwxView<TemplateFolder>({
    url: awxAPI`/template_folders/`,
    toolbarFilters,
    tableColumns,
    disableQueryString: true,
  });
  return (
    <SingleSelectDialog<TemplateFolder>
      title={props.title}
      onSelect={props.onSelect}
      toolbarFilters={toolbarFilters}
      tableColumns={tableColumns}
      view={view}
      confirmText={t('Select')}
      emptyStateTitle={t('No folders yet')}
    />
  );
}

/** Opens a dialog to pick a single template folder. */
export function useSelectTemplateFolder() {
  const [_, setDialog] = usePageDialog();
  return useCallback(
    (title: string, onSelect: (folder: TemplateFolder) => void) => {
      setDialog(<SelectTemplateFolder title={title} onSelect={onSelect} />);
    },
    [setDialog]
  );
}
