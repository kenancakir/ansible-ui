import {
  IPageAction,
  PageActionSelection,
  PageActionType,
  useGetPageUrl,
} from '@ansible/ansible-ui-framework';
import { cannotDeleteResource, cannotEditResource } from '@ansible/common-ui/utils/RBAChelpers';
import { ButtonVariant } from '@patternfly/react-core';
import { PencilAltIcon, PlusCircleIcon, TrashIcon } from '@patternfly/react-icons';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { TemplateFolder } from '../../../../interfaces/TemplateFolder';
import { AwxRoute } from '../../../../main/AwxRoutes';
import { useDeleteTemplateFolder } from './useDeleteTemplateFolder';

export function useTemplateFolderActions(onFolderDeleted: (folders: TemplateFolder[]) => void) {
  const { t } = useTranslation();
  const getPageUrl = useGetPageUrl();
  const deleteFolder = useDeleteTemplateFolder(onFolderDeleted);
  return useMemo<IPageAction<TemplateFolder>[]>(
    () => [
      {
        type: PageActionType.Link,
        selection: PageActionSelection.Single,
        variant: ButtonVariant.primary,
        isPinned: true,
        icon: PencilAltIcon,
        label: t('Edit folder'),
        isDisabled: (folder) => cannotEditResource(folder, t),
        href: (folder) =>
          getPageUrl(AwxRoute.EditTemplateFolder, { params: { folderId: folder.id } }),
      },
      {
        type: PageActionType.Link,
        selection: PageActionSelection.Single,
        icon: PlusCircleIcon,
        label: t('Create sub folder'),
        isDisabled: (folder) => cannotEditResource(folder, t),
        href: (folder) =>
          getPageUrl(AwxRoute.CreateTemplateFolder, { query: { parent: folder.id } }),
      },
      { type: PageActionType.Seperator },
      {
        type: PageActionType.Button,
        selection: PageActionSelection.Single,
        icon: TrashIcon,
        label: t('Delete folder'),
        isDisabled: (folder) => cannotDeleteResource(folder, t),
        onClick: deleteFolder,
        isDanger: true,
      },
    ],
    [deleteFolder, getPageUrl, t]
  );
}
