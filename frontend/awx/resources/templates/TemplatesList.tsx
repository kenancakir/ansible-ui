import { ButtonVariant } from '@patternfly/react-core';
import { PlusCircleIcon, TrashIcon } from '@patternfly/react-icons';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  IPageAction,
  PageActionSelection,
  PageActionType,
  PageTable,
  useGetPageUrl,
} from '../../../../framework';
import { PageActionsPinned } from '../../../../framework/PageActions/PageActionsPinned';
import { PageLoadingTable } from '../../../../framework/PageTable/PageLoadingTable';
import { PageTableEmptyState } from '../../../../framework/PageTable/PageTableEmptyState';
import { useOptions } from '../../../common/crud/useOptions';
import { usePersistentFilters } from '../../../common/PersistentFilters';
import { awxAPI } from '../../common/api/awx-utils';
import { useDomainsStore } from '../../common/domains/useDomains';
import { useAwxView } from '../../common/useAwxView';
import { JobTemplate } from '../../interfaces/JobTemplate';
import { TemplateFolder } from '../../interfaces/TemplateFolder';
import { ActionsResponse, OptionsResponse } from '../../interfaces/OptionsResponse';
import { WorkflowJobTemplate } from '../../interfaces/WorkflowJobTemplate';
import { AwxRoute } from '../../main/AwxRoutes';
import { useTemplateFolderToolbarActions } from './folders/hooks/useTemplateFolderToolbarActions';
import {
  actionsForItemsOfKind,
  isTemplateItem,
  TemplateListItem,
} from './folders/templateListItems';
import { useTemplateFolderRows, useTemplateFolderScope } from './folders/useTemplateListFolders';
import { useTemplateListColumns } from './folders/useTemplateListColumns';
import { useDeleteTemplates } from './hooks/useDeleteTemplates';
import { useTemplateActions } from './hooks/useTemplateActions';
import { useTemplateColumns } from './hooks/useTemplateColumns';
import { useTemplateFilters } from './hooks/useTemplateFilters';

export type TemplatesListProps = {
  url?: string;
  projectId?: string;
  inventoryId?: string;
  credentialsId?: string;
  executionEnvironmentId?: string;
  /** Only show the templates placed directly in this folder */
  folder?: TemplateFolder;
  /**
   * Show folders as rows above the templates, like a file browser.
   * The top level then lists the templates that are in no folder. Searching lists all matching templates.
   */
  showFolders?: boolean;
};

export function TemplatesList(props: Readonly<TemplatesListProps>) {
  const { t } = useTranslation();
  const activeDomains = useDomainsStore((state) => state.activeDomains);
  const focusLabels = activeDomains.map((fa) => fa.labels.map((l) => l.name)).flat();
  const getPageUrl = useGetPageUrl();
  const toolbarFilters = useTemplateFilters({
    url: props.url,
    projectId: props.projectId,
    inventoryId: props.inventoryId,
    credentialsId: props.credentialsId,
    executionEnvironmentId: props.executionEnvironmentId,
  });
  const tableColumns = useTemplateColumns();
  const listColumns = useTemplateListColumns(tableColumns);
  const { showFolderRows, setIsSearching, folderQuery } = useTemplateFolderScope({
    folder: props.folder,
    showFolders: props.showFolders,
  });
  const getQueryParams = (
    projectId?: string,
    inventoryId?: string,
    credentialsId?: string,
    executionEnvironmentId?: string
  ) => {
    const templateQueryParams: { [key: string]: string } = {
      type: 'job_template,workflow_job_template',
      // order_by: '-last_job_run',
    };
    if (projectId) {
      templateQueryParams.project__id = projectId;
    }
    if (inventoryId) {
      templateQueryParams.inventory__id = inventoryId;
    }
    if (credentialsId) {
      templateQueryParams.credentials__id = credentialsId;
    }
    if (executionEnvironmentId) {
      templateQueryParams.execution_environment__id = executionEnvironmentId;
    }
    return templateQueryParams;
  };
  const view = useAwxView<JobTemplate | WorkflowJobTemplate>({
    url: props.url ? props.url : awxAPI`/unified_job_templates/`,
    queryParams: {
      ...getQueryParams(
        props.projectId,
        props.inventoryId,
        props.credentialsId,
        props.executionEnvironmentId
      ),
      or__labels__name: focusLabels,
      ...folderQuery,
    },

    toolbarFilters,
    tableColumns,
  });

  const { data: jobTemplateActions, isLoading: isLoadingJobTemplateActions } = useOptions<
    OptionsResponse<ActionsResponse>
  >(awxAPI`/job_templates/`);

  const { data: wfJobTemplateActions, isLoading: isLoadingWfJobTemplateActions } = useOptions<
    OptionsResponse<ActionsResponse>
  >(awxAPI`/workflow_job_templates/`);

  const canCreateJobTemplate = Boolean(jobTemplateActions?.actions?.['POST']);

  const canCreateWFJobTemplate = Boolean(wfJobTemplateActions?.actions?.['POST']);

  const isLoadingPermissions = isLoadingJobTemplateActions || isLoadingWfJobTemplateActions;

  usePersistentFilters('templates');
  const deleteTemplates = useDeleteTemplates(view.unselectItemsAndRefresh);
  const folderToolbarActions = useTemplateFolderToolbarActions({
    folder: props.folder,
    showFolders: props.showFolders,
    onTemplatesChanged: view.unselectItemsAndRefresh,
  });

  const templateToolbarActions = useMemo<IPageAction<JobTemplate | WorkflowJobTemplate>[]>(
    () => [
      {
        type: PageActionType.Dropdown,
        variant: ButtonVariant.primary,
        isPinned: true,
        label: t('Create template'),
        isDisabled:
          canCreateJobTemplate || canCreateWFJobTemplate
            ? undefined
            : t(
                'Job template creation requires project access. You are not currently assigned to any projects. Additionally, you do not have permissions to create a workflow job template. Please contact your organization administrator if there is an issue with your access.'
              ),
        selection: PageActionSelection.None,
        icon: PlusCircleIcon,
        actions: [
          {
            type: PageActionType.Link,
            selection: PageActionSelection.None,
            label: t('Create job template'),
            isDisabled: canCreateJobTemplate
              ? undefined
              : 'Job template creation requires project access. You are not currently assigned to any projects.',
            href: (() => {
              if (props.projectId) {
                return getPageUrl(AwxRoute.CreateJobTemplate, {
                  query: { project_id: props.projectId },
                });
              }
              if (props.inventoryId) {
                return getPageUrl(AwxRoute.CreateJobTemplate, {
                  query: { inventory_id: props.inventoryId },
                });
              }
              return getPageUrl(AwxRoute.CreateJobTemplate);
            })(),
          },
          {
            type: PageActionType.Link,
            selection: PageActionSelection.None,
            label: t('Create workflow job template'),
            isDisabled: canCreateWFJobTemplate
              ? undefined
              : 'You do not have permission to create a workflow job template. Please contact your organization administrator if there is an issue with your access.',
            href: getPageUrl(AwxRoute.CreateWorkflowJobTemplate),
          },
        ],
      },
      ...folderToolbarActions.createActions,
      ...folderToolbarActions.selectionActions,
      {
        type: PageActionType.Button,
        selection: PageActionSelection.Multiple,
        icon: TrashIcon,
        label: t('Delete templates'),
        onClick: deleteTemplates,
        isDanger: true,
      },
    ],
    [
      canCreateJobTemplate,
      canCreateWFJobTemplate,
      deleteTemplates,
      folderToolbarActions,
      getPageUrl,
      props.inventoryId,
      props.projectId,
      t,
    ]
  );

  const templateRowActions = useTemplateActions({
    onTemplatesDeleted: view.unselectItemsAndRefresh,
    onTemplateCopied: view.refresh,
  });
  const { tableProps, rowActions } = useTemplateFolderRows({
    view,
    folder: props.folder,
    showFolderRows,
    setIsSearching,
    templateRowActions,
  });
  const toolbarActions = useMemo(
    () => actionsForItemsOfKind(templateToolbarActions, isTemplateItem),
    [templateToolbarActions]
  );
  if (isLoadingPermissions) return <PageLoadingTable />;

  return (
    <PageTable<TemplateListItem>
      id="awx-job-templates-table"
      toolbarFilters={toolbarFilters}
      toolbarActions={toolbarActions}
      tableColumns={listColumns}
      rowActions={rowActions}
      errorStateTitle={t('Error loading templates')}
      emptyState={
        <TemplatesEmptyState
          isFolder={Boolean(props.folder)}
          hasActiveDomains={activeDomains.length > 0}
          canCreateTemplate={canCreateJobTemplate || canCreateWFJobTemplate}
          createActions={templateToolbarActions.slice(0, 1)}
        />
      }
      {...view}
      {...tableProps}
      defaultSubtitle={t('Template')}
    />
  );
}

function TemplatesEmptyState(
  props: Readonly<{
    isFolder: boolean;
    hasActiveDomains: boolean;
    canCreateTemplate: boolean;
    createActions: IPageAction<JobTemplate | WorkflowJobTemplate>[];
  }>
) {
  const { t } = useTranslation();
  if (props.isFolder) {
    return (
      <PageTableEmptyState
        title={t('No templates in this folder')}
        description={t(
          'Select templates in the list of all templates and use "Add to folder" to place them here.'
        )}
      />
    );
  }
  if (props.hasActiveDomains) {
    return (
      <PageTableEmptyState
        title={t('No templates match the selected domains')}
        description={t('Please select a different domain or clear the current selection.')}
      />
    );
  }
  if (props.canCreateTemplate) {
    return (
      <PageTableEmptyState
        title={t('No templates yet')}
        description={t('Create a template to populate this list.')}
      >
        <PageActionsPinned actions={props.createActions} />
      </PageTableEmptyState>
    );
  }
  return (
    <PageTableEmptyState
      title={t('No templates yet')}
      description={t(
        'Job template creation requires project access. You are not currently assigned to any projects. Additionally, you do not have permissions to create a workflow job template. Please contact your organization administrator if there is an issue with your access.'
      )}
    />
  );
}
