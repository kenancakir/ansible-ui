import { IToolbarFilter } from '@ansible/ansible-ui-framework';
import { useMemo } from 'react';
import {
  useDescriptionToolbarFilter,
  useNameToolbarFilter,
  useOrganizationToolbarFilter,
} from '../../../../common/awx-toolbar-filters';

export function useTemplateFolderFilters() {
  const nameToolbarFilter = useNameToolbarFilter();
  const descriptionToolbarFilter = useDescriptionToolbarFilter();
  const organizationToolbarFilter = useOrganizationToolbarFilter();
  return useMemo<IToolbarFilter[]>(
    () => [nameToolbarFilter, descriptionToolbarFilter, organizationToolbarFilter],
    [nameToolbarFilter, descriptionToolbarFilter, organizationToolbarFilter]
  );
}
