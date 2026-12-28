import { useNameColumn } from '@ansible/common-ui/columns';
import { getItemKey, postRequest } from '@ansible/common-ui/crud/Data';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { awxAPI } from '../../../../common/api/awx-utils';
import { useAwxBulkConfirmation } from '../../../../common/useAwxBulkConfirmation';
import { TemplateFolder } from '../../../../interfaces/TemplateFolder';
import { FolderTemplate, getTemplateFolderPath } from '../templateFolderUtils';

/** Takes templates out of a folder. The templates themselves are not deleted. */
export function useRemoveTemplatesFromFolder(
  folder: TemplateFolder | undefined,
  onComplete: (templates: FolderTemplate[]) => void
) {
  const { t } = useTranslation();
  const bulkAction = useAwxBulkConfirmation<FolderTemplate>();
  const nameColumn = useNameColumn({ disableLinks: true, disableSort: true });
  const columns = useMemo(() => [nameColumn], [nameColumn]);

  return useCallback(
    (templates: FolderTemplate[]) => {
      if (!folder) return;
      bulkAction({
        title: t('Remove from folder {{folder}}', { folder: getTemplateFolderPath(folder) }),
        prompt: t('The templates stay available. They are only removed from this folder.'),
        confirmText: t(
          'Yes, I confirm that I want to remove these {{count}} templates from the folder.',
          {
            count: templates.length,
          }
        ),
        actionButtonText: t('Remove from folder'),
        items: templates,
        keyFn: getItemKey,
        confirmationColumns: columns,
        actionColumns: columns,
        onComplete,
        actionFn: (template: FolderTemplate, signal: AbortSignal) =>
          postRequest(
            awxAPI`/template_folders/${folder.id.toString()}/templates/`,
            { id: template.id, disassociate: true },
            signal
          ),
      });
    },
    [bulkAction, columns, folder, onComplete, t]
  );
}
