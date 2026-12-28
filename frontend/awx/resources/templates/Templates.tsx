import {
  PageActions,
  PageHeader,
  PageLayout,
  useGetPageUrl,
  usePageNavigate,
} from '@ansible/ansible-ui-framework';
import { LoadingPage } from '@ansible/ansible-ui-framework/components/LoadingPage';
import { usePersistentFilters } from '@ansible/common-ui/PersistentFilters';
import { useGet } from '@ansible/common-ui/crud/useGet';
import { useGetDocsUrl } from '@ansible/common-ui/utils/useGetDocsUrl';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { ActivityStreamIcon } from '../../common/ActivityStreamIcon';
import { AwxError } from '../../common/AwxError';
import { awxAPI } from '../../common/api/awx-utils';
import { Domains } from '../../common/domains/Domains';
import { useAwxConfig } from '../../common/useAwxConfig';
import { TemplateFolder } from '../../interfaces/TemplateFolder';
import { AwxRoute } from '../../main/AwxRoutes';
import { TemplatesList } from './TemplatesList';
import { useTemplateFolderActions } from './folders/hooks/useTemplateFolderActions';

export function Templates() {
  const params = useParams<{ folderId?: string }>();
  const folderId = Number(params.folderId) || undefined;
  usePersistentFilters('templates');
  if (folderId) return <TemplateFolderPage folderId={folderId} />;
  return <TemplatesRoot />;
}

function TemplatesRoot() {
  const { t } = useTranslation();
  const config = useAwxConfig();
  return (
    <PageLayout>
      <PageHeader
        title={t('Automation Templates')}
        titleHelpTitle={t('Automation Templates')}
        titleHelp={[
          t(
            'Automation Templates serve as a powerful blueprint for automating and orchestrating complex IT tasks.'
          ),
          t(
            'Whether defined as a Job Template or Workflow Template, it standardizes and streamlines routine operations, enabling consistent execution across various environments.'
          ),
          t(
            'By specifying playbooks, inventory, credentials, and other configuration details, an Automation Template eliminates manual intervention, reduces errors, and accelerates task completion.'
          ),
          t(
            'It also provides flexibility by allowing the chaining of multiple tasks in a Workflow Template, supporting sophisticated automation use cases that can span across multiple systems and processes.'
          ),
          t(
            'This ensures IT teams can reliably scale automation while maintaining high efficiency and control.'
          ),
        ]}
        titleDocLink={useGetDocsUrl(config, 'templates')}
        description={t(
          'Job Templates and Workflow Templates automate and orchestrate IT tasks efficiently.'
        )}
        headerActions={
          <ActivityStreamIcon
            type={'job_template+workflow_job_template+workflow_job_template_node'}
          />
        }
      />
      <Domains />
      <TemplatesList url={awxAPI`/unified_job_templates/`} showFolders />
    </PageLayout>
  );
}

function TemplateFolderPage(props: Readonly<{ folderId: number }>) {
  const { folderId } = props;
  const { t } = useTranslation();
  const getPageUrl = useGetPageUrl();
  const pageNavigate = usePageNavigate();
  const {
    data: folder,
    error,
    refresh,
  } = useGet<TemplateFolder>(awxAPI`/template_folders/${folderId.toString()}/`);

  const onFolderDeleted = useCallback(
    (folders: TemplateFolder[]) => {
      const parent = folders[0]?.parent;
      if (parent) {
        pageNavigate(AwxRoute.TemplateFolder, { params: { folderId: parent } });
      } else {
        pageNavigate(AwxRoute.Templates);
      }
    },
    [pageNavigate]
  );
  const folderActions = useTemplateFolderActions(onFolderDeleted);

  const breadcrumbs = useMemo(
    () => [
      { label: t('Templates'), to: getPageUrl(AwxRoute.Templates) },
      ...(folder?.summary_fields.ancestors ?? []).map((ancestor) => ({
        label: ancestor.name,
        to: getPageUrl(AwxRoute.TemplateFolder, { params: { folderId: ancestor.id } }),
      })),
      { label: folder?.name ?? '' },
    ],
    [folder, getPageUrl, t]
  );

  if (error instanceof Error) return <AwxError error={error} handleRefresh={refresh} />;
  if (!folder) return <LoadingPage breadcrumbs tabs={false} />;

  return (
    <PageLayout>
      <PageHeader
        title={folder.name}
        breadcrumbs={breadcrumbs}
        description={folder.description || undefined}
        headerActions={
          <PageActions<TemplateFolder>
            actions={folderActions}
            position={'right'}
            selectedItem={folder}
          />
        }
      />
      <TemplatesList url={awxAPI`/unified_job_templates/`} folder={folder} showFolders />
    </PageLayout>
  );
}
