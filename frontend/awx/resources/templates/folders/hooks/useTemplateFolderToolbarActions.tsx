import {
  IPageAction,
  PageActionSelection,
  PageActionType,
  useGetPageUrl,
} from '@ansible/ansible-ui-framework';
import { useOptions } from '@ansible/common-ui/crud/useOptions';
import { ButtonVariant } from '@patternfly/react-core';
import { FolderIcon, FolderMinusIcon, FolderPlusIcon } from '@patternfly/react-icons';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { awxAPI } from '../../../../common/api/awx-utils';
import { ActionsResponse, OptionsResponse } from '../../../../interfaces/OptionsResponse';
import { TemplateFolder } from '../../../../interfaces/TemplateFolder';
import { AwxRoute } from '../../../../main/AwxRoutes';
import { TemplateListTemplate } from '../templateListItems';
import { useAddTemplatesToFolder } from './useAddTemplatesToFolder';
import { useRemoveTemplatesFromFolder } from './useRemoveTemplatesFromFolder';

/**
 * Toolbar actions of the templates list for folders: creating a folder at the current level,
 * and placing the selected templates in a folder or taking them out of the current one.
 */
export function useTemplateFolderToolbarActions(options: {
  folder?: TemplateFolder;
  showFolders?: boolean;
  onTemplatesChanged: (templates: TemplateListTemplate[]) => void;
}) {
  const { folder, showFolders, onTemplatesChanged } = options;
  const { t } = useTranslation();
  const getPageUrl = useGetPageUrl();
  const { data: folderOptions } = useOptions<OptionsResponse<ActionsResponse>>(
    awxAPI`/template_folders/`
  );
  const canCreateFolder = Boolean(folderOptions?.actions?.['POST']);
  const addTemplatesToFolder = useAddTemplatesToFolder(onTemplatesChanged);
  const removeTemplatesFromFolder = useRemoveTemplatesFromFolder(folder, onTemplatesChanged);

  const createActions = useMemo<IPageAction<TemplateListTemplate>[]>(
    () => [
      {
        type: PageActionType.Link,
        selection: PageActionSelection.None,
        variant: ButtonVariant.secondary,
        isPinned: true,
        icon: FolderIcon,
        label: t('Create folder'),
        isHidden: () => !showFolders || !canCreateFolder,
        href: getPageUrl(AwxRoute.CreateTemplateFolder, {
          query: folder ? { parent: folder.id } : undefined,
        }),
      },
    ],
    [canCreateFolder, folder, getPageUrl, showFolders, t]
  );

  const selectionActions = useMemo<IPageAction<TemplateListTemplate>[]>(
    () => [
      {
        type: PageActionType.Button,
        selection: PageActionSelection.Multiple,
        icon: FolderPlusIcon,
        label: t('Add to folder'),
        onClick: addTemplatesToFolder,
      },
      {
        type: PageActionType.Button,
        selection: PageActionSelection.Multiple,
        icon: FolderMinusIcon,
        label: t('Remove from this folder'),
        isHidden: () => !folder,
        onClick: removeTemplatesFromFolder,
      },
    ],
    [addTemplatesToFolder, folder, removeTemplatesFromFolder, t]
  );

  return { createActions, selectionActions };
}
