import { PageDetail, useGetPageUrl } from '@ansible/ansible-ui-framework';
import { Label, LabelGroup } from '@patternfly/react-core';
import { FolderIcon } from '@patternfly/react-icons';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { TemplateFolderSummary } from '../../../interfaces/TemplateFolder';
import { AwxRoute } from '../../../main/AwxRoutes';

/** Detail row that lists the folders a template is placed in, linking to each folder. */
export function TemplateFoldersDetail(props: Readonly<{ folders?: TemplateFolderSummary[] }>) {
  const { t } = useTranslation();
  const getPageUrl = useGetPageUrl();
  const folders = props.folders ?? [];
  return (
    <PageDetail
      label={t('Folders')}
      isEmpty={folders.length === 0}
      helpText={t('The folders this template is organized in.')}
    >
      <LabelGroup>
        {folders.map((folder) => (
          <Label
            key={folder.id}
            icon={<FolderIcon />}
            variant="outline"
            render={({ className, content }) => (
              <Link
                to={getPageUrl(AwxRoute.TemplateFolder, { params: { folderId: folder.id } })}
                className={className}
              >
                {content}
              </Link>
            )}
          >
            {folder.name}
          </Label>
        ))}
      </LabelGroup>
    </PageDetail>
  );
}
