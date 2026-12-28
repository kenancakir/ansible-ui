import {
  PageHeader,
  PageLayout,
  useGetPageUrl,
  usePageNavigate,
} from '@ansible/ansible-ui-framework';
import { LoadingPage } from '@ansible/ansible-ui-framework/components/LoadingPage';
import { PageFormTextArea } from '@ansible/ansible-ui-framework/PageForm/Inputs/PageFormTextArea';
import { PageFormTextInput } from '@ansible/ansible-ui-framework/PageForm/Inputs/PageFormTextInput';
import { PageFormSubmitHandler } from '@ansible/ansible-ui-framework/PageForm/PageForm';
import { useGet } from '@ansible/common-ui/crud/useGet';
import { usePatchRequest } from '@ansible/common-ui/crud/usePatchRequest';
import { usePostRequest } from '@ansible/common-ui/crud/usePostRequest';
import { useClearCache } from '@ansible/common-ui/useInvalidateCache/useInvalidateCache';
import { useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PageFormSelectOrganization } from '../../../access/organizations/components/PageFormOrganizationSelect';
import { AwxError } from '../../../common/AwxError';
import { AwxPageForm } from '../../../common/AwxPageForm';
import { PageFormSingleSelectAwxResource } from '../../../common/PageFormSingleSelectAwxResource';
import { awxAPI } from '../../../common/api/awx-utils';
import { TemplateFolder } from '../../../interfaces/TemplateFolder';
import { AwxRoute } from '../../../main/AwxRoutes';
import { useTemplateFolderColumns } from './hooks/useTemplateFolderColumns';
import { useTemplateFolderFilters } from './hooks/useTemplateFolderFilters';
import { getTemplateFolderPath } from './templateFolderUtils';

export interface TemplateFolderFormValues {
  name: string;
  description: string;
  organization?: number;
  parent?: number | null;
}

function useFolderBreadcrumbs(folder: TemplateFolder | undefined, label: string) {
  const { t } = useTranslation();
  const getPageUrl = useGetPageUrl();
  return useMemo(() => {
    const folderCrumbs = folder
      ? [...folder.summary_fields.ancestors, { id: folder.id, name: folder.name }].map((crumb) => ({
          label: crumb.name,
          to: getPageUrl(AwxRoute.TemplateFolder, { params: { folderId: crumb.id } }),
        }))
      : [];
    return [
      { label: t('Templates'), to: getPageUrl(AwxRoute.Templates) },
      ...folderCrumbs,
      { label },
    ];
  }, [folder, getPageUrl, label, t]);
}

export function CreateTemplateFolder() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const pageNavigate = usePageNavigate();
  const [searchParams] = useSearchParams();
  const parentId = Number(searchParams.get('parent')) || undefined;
  const {
    data: parent,
    error,
    refresh,
    isLoading,
  } = useGet<TemplateFolder>(
    parentId ? awxAPI`/template_folders/${parentId.toString()}/` : undefined
  );
  const postRequest = usePostRequest<TemplateFolderFormValues, TemplateFolder>();
  const { clearCacheByKey } = useClearCache();
  const breadcrumbs = useFolderBreadcrumbs(parent, t('Create folder'));

  const defaultValue = useMemo<Partial<TemplateFolderFormValues>>(
    () => ({
      name: '',
      description: '',
      organization: parent?.organization,
      parent: parent?.id ?? null,
    }),
    [parent]
  );

  const onSubmit: PageFormSubmitHandler<TemplateFolderFormValues> = async (values) => {
    const folder = await postRequest(awxAPI`/template_folders/`, {
      ...values,
      parent: values.parent ?? null,
    });
    clearCacheByKey(awxAPI`/template_folders/`);
    pageNavigate(AwxRoute.TemplateFolder, { params: { folderId: folder.id } });
  };

  if (error instanceof Error) return <AwxError error={error} handleRefresh={refresh} />;
  if (parentId && (isLoading || !parent)) return <LoadingPage />;

  return (
    <PageLayout>
      <PageHeader title={t('Create folder')} breadcrumbs={breadcrumbs} />
      <AwxPageForm<TemplateFolderFormValues>
        submitText={t('Create folder')}
        onSubmit={onSubmit}
        onCancel={() => void navigate(-1)}
        defaultValue={defaultValue}
        optionsUrl={awxAPI`/template_folders/`}
      >
        <TemplateFolderInputs isOrganizationLocked={Boolean(parent)} />
      </AwxPageForm>
    </PageLayout>
  );
}

export function EditTemplateFolder() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const pageNavigate = usePageNavigate();
  const params = useParams<{ folderId: string }>();
  const folderId = Number(params.folderId);
  const {
    data: folder,
    error,
    refresh,
  } = useGet<TemplateFolder>(awxAPI`/template_folders/${folderId.toString()}/`);
  const patchRequest = usePatchRequest<TemplateFolderFormValues, TemplateFolder>();
  const { clearCacheByKey } = useClearCache();
  const breadcrumbs = useFolderBreadcrumbs(folder, t('Edit folder'));

  const defaultValue = useMemo<Partial<TemplateFolderFormValues> | undefined>(
    () =>
      folder
        ? {
            name: folder.name,
            description: folder.description,
            organization: folder.organization,
            parent: folder.parent,
          }
        : undefined,
    [folder]
  );

  const onSubmit: PageFormSubmitHandler<TemplateFolderFormValues> = async (values) => {
    await patchRequest(awxAPI`/template_folders/${folderId.toString()}/`, {
      ...values,
      parent: values.parent ?? null,
    });
    clearCacheByKey(awxAPI`/template_folders/`);
    pageNavigate(AwxRoute.TemplateFolder, { params: { folderId } });
  };

  if (error instanceof Error) return <AwxError error={error} handleRefresh={refresh} />;
  if (!folder) return <LoadingPage />;

  return (
    <PageLayout>
      <PageHeader
        title={t('Edit {{folderName}}', { folderName: getTemplateFolderPath(folder) })}
        breadcrumbs={breadcrumbs}
      />
      <AwxPageForm<TemplateFolderFormValues>
        submitText={t('Save folder')}
        onSubmit={onSubmit}
        onCancel={() => void navigate(-1)}
        defaultValue={defaultValue}
        optionsUrl={awxAPI`/template_folders/`}
      >
        <TemplateFolderInputs
          folderId={folder.id}
          isOrganizationLocked={
            !(
              folder.summary_fields.counts.children === 0 &&
              folder.summary_fields.counts.templates === 0
            )
          }
        />
      </AwxPageForm>
    </PageLayout>
  );
}

function TemplateFolderInputs(
  props: Readonly<{ folderId?: number; isOrganizationLocked: boolean }>
) {
  const { t } = useTranslation();
  const organization = useWatch<TemplateFolderFormValues, 'organization'>({ name: 'organization' });
  const tableColumns = useTemplateFolderColumns({ disableLinks: true });
  const toolbarFilters = useTemplateFolderFilters();
  const parentQueryParams = useMemo(() => {
    const queryParams: Record<string, string> = {};
    if (organization) queryParams.organization = organization.toString();
    if (props.folderId) queryParams.not__id = props.folderId.toString();
    return queryParams;
  }, [organization, props.folderId]);

  return (
    <>
      <PageFormTextInput<TemplateFolderFormValues>
        name="name"
        label={t('Name')}
        placeholder={t('Enter name')}
        isRequired
        maxLength={512}
      />
      <PageFormSelectOrganization<TemplateFolderFormValues>
        name="organization"
        isRequired
        isDisabled={
          props.isOrganizationLocked
            ? t('The organization is set by the parent folder or by the contents of this folder.')
            : undefined
        }
      />
      <PageFormSingleSelectAwxResource<TemplateFolder, TemplateFolderFormValues>
        name="parent"
        id="parent"
        label={t('Parent folder')}
        placeholder={t('Top level')}
        queryPlaceholder={t('Loading folders...')}
        queryErrorText={t('Error loading folders')}
        helperText={t('Leave empty to create a top level folder.')}
        url={awxAPI`/template_folders/`}
        queryParams={parentQueryParams}
        tableColumns={tableColumns}
        toolbarFilters={toolbarFilters}
        isDisabled={organization ? undefined : t('Select an organization first.')}
      />
      <PageFormTextArea<TemplateFolderFormValues>
        name="description"
        label={t('Description')}
        placeholder={t('Enter description')}
      />
    </>
  );
}
