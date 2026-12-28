import { useNameColumn } from '@ansible/common-ui/columns';
import { getItemKey, postRequest } from '@ansible/common-ui/crud/Data';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { awxAPI } from '../../../../common/api/awx-utils';
import { useAwxBulkActionDialog } from '../../../../common/useAwxBulkActionDialog';
import { TemplateFolder } from '../../../../interfaces/TemplateFolder';
import { FolderTemplate, getTemplateFolderPath } from '../templateFolderUtils';
import { useSelectTemplateFolder } from './useSelectTemplateFolder';

/**
 * Lets the user pick a folder and adds the given templates to it.
 * A template keeps the folders it is already in.
 */
export function useAddTemplatesToFolder(onComplete: (templates: FolderTemplate[]) => void) {
  const { t } = useTranslation();
  const selectFolder = useSelectTemplateFolder();
  const bulkAction = useAwxBulkActionDialog<FolderTemplate>();
  const nameColumn = useNameColumn({ disableLinks: true, disableSort: true });
  const actionColumns = useMemo(() => [nameColumn], [nameColumn]);

  return useCallback(
    (templates: FolderTemplate[]) => {
      selectFolder(t('Add to folder'), (folder: TemplateFolder) => {
        bulkAction({
          title: t('Add to folder {{folder}}', { folder: getTemplateFolderPath(folder) }),
          keyFn: getItemKey,
          items: templates,
          actionColumns,
          processingText: t('Adding templates to folder...'),
          onComplete,
          actionFn: (template: FolderTemplate, signal: AbortSignal) =>
            postRequest(
              awxAPI`/template_folders/${folder.id.toString()}/templates/`,
              { id: template.id },
              signal
            ),
        });
      });
    },
    [actionColumns, bulkAction, onComplete, selectFolder, t]
  );
}
