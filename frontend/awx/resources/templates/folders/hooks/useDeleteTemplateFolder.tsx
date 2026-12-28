import { getItemKey, requestDelete } from '@ansible/common-ui/crud/Data';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { awxAPI } from '../../../../common/api/awx-utils';
import { useAwxBulkConfirmation } from '../../../../common/useAwxBulkConfirmation';
import { TemplateFolder } from '../../../../interfaces/TemplateFolder';
import { isTemplateFolderEmpty } from '../templateFolderUtils';
import { useTemplateFolderColumns } from './useTemplateFolderColumns';

/**
 * Deletes a folder. A folder that still has sub folders or templates is only deleted
 * after the user confirms that its contents move one level up. Templates are never deleted.
 */
export function useDeleteTemplateFolder(onComplete: (folders: TemplateFolder[]) => void) {
  const { t } = useTranslation();
  const bulkAction = useAwxBulkConfirmation<TemplateFolder>();
  const allColumns = useTemplateFolderColumns({ disableLinks: true, disableSort: true });
  const columns = useMemo(() => allColumns.slice(0, 1), [allColumns]);

  return useCallback(
    (folder: TemplateFolder) => {
      const isEmpty = isTemplateFolderEmpty(folder);
      const counts = folder.summary_fields?.counts ?? { children: 0, templates: 0 };
      const alertPrompts = isEmpty
        ? undefined
        : [
            t(
              'This folder contains {{children}} sub folders and {{templates}} templates. They will be moved to the parent folder. Templates are not deleted.',
              { children: counts.children, templates: counts.templates }
            ),
          ];
      bulkAction({
        title: isEmpty ? t('Permanently delete folder') : t('Delete folder and move its contents'),
        confirmText: isEmpty
          ? t('Yes, I confirm that I want to delete this folder.')
          : t('Yes, move the contents to the parent folder and delete this folder.'),
        actionButtonText: t('Delete folder'),
        items: [folder],
        keyFn: getItemKey,
        isDanger: true,
        alertPrompts,
        confirmationColumns: columns,
        actionColumns: columns,
        onComplete,
        actionFn: (item: TemplateFolder, signal: AbortSignal) =>
          requestDelete(
            isEmpty
              ? awxAPI`/template_folders/${item.id.toString()}/`
              : awxAPI`/template_folders/${item.id.toString()}/?move_contents=true`,
            signal
          ),
      });
    },
    [bulkAction, columns, onComplete, t]
  );
}
