import { ITableColumn, TextCell, useGetPageUrl } from '@ansible/ansible-ui-framework';
import { useDescriptionColumn, useOrganizationNameColumn } from '@ansible/common-ui/columns';
import { FolderIcon } from '@patternfly/react-icons';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { TemplateFolder } from '../../../../interfaces/TemplateFolder';
import { AwxRoute } from '../../../../main/AwxRoutes';
import { getTemplateFolderPath } from '../templateFolderUtils';

export function useTemplateFolderColumns(options?: {
  disableLinks?: boolean;
  disableSort?: boolean;
}) {
  const { t } = useTranslation();
  const getPageUrl = useGetPageUrl();
  const descriptionColumn = useDescriptionColumn<TemplateFolder>();
  const organizationColumn = useOrganizationNameColumn(AwxRoute.OrganizationDetails, options);
  return useMemo<ITableColumn<TemplateFolder>[]>(
    () => [
      {
        header: t('Name'),
        cell: (folder) => (
          <TextCell
            icon={<FolderIcon />}
            text={getTemplateFolderPath(folder)}
            to={
              options?.disableLinks
                ? undefined
                : getPageUrl(AwxRoute.TemplateFolder, { params: { folderId: folder.id } })
            }
          />
        ),
        value: (folder) => getTemplateFolderPath(folder),
        card: 'name',
        list: 'name',
        sort: options?.disableSort ? undefined : 'name',
      },
      organizationColumn,
      descriptionColumn,
    ],
    [
      t,
      getPageUrl,
      organizationColumn,
      descriptionColumn,
      options?.disableLinks,
      options?.disableSort,
    ]
  );
}
