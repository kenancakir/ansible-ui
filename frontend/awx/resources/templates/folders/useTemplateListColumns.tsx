import { ITableColumn, TextCell, useGetPageUrl } from '@ansible/ansible-ui-framework';
import { Flex, FlexItem, Label } from '@patternfly/react-core';
import { ExclamationCircleIcon, FolderIcon } from '@patternfly/react-icons';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { TemplateFolder } from '../../../interfaces/TemplateFolder';
import { AwxRoute } from '../../../main/AwxRoutes';
import { isTemplateItem, TemplateListItem, TemplateListTemplate } from './templateListItems';

const FolderName = styled(Link)`
  font-weight: var(--pf-t--global--font--weight--body--bold);
`;

const FolderCounts = styled.span`
  color: var(--pf-t--global--text--color--subtle);
  font-size: var(--pf-t--global--font--size--body--sm);
`;

/** The name cell of a folder row: icon, name, what it contains and how much of it fails. */
export function TemplateFolderNameCell(props: Readonly<{ folder: TemplateFolder }>) {
  const { folder } = props;
  const { t } = useTranslation();
  const getPageUrl = useGetPageUrl();
  const { templates, children, failing } = folder.summary_fields.counts;
  const counts = [t('{{count}} templates', { count: templates })];
  if (children > 0) counts.push(t('{{count}} folders', { count: children }));
  return (
    <Flex
      spaceItems={{ default: 'spaceItemsSm' }}
      alignItems={{ default: 'alignItemsCenter' }}
      flexWrap={{ default: 'nowrap' }}
    >
      <FlexItem>
        <FolderIcon aria-hidden />
      </FlexItem>
      <FlexItem>
        <FolderName to={getPageUrl(AwxRoute.TemplateFolder, { params: { folderId: folder.id } })}>
          {folder.name}
        </FolderName>
      </FlexItem>
      <FlexItem>
        <FolderCounts>{counts.join(' · ')}</FolderCounts>
      </FlexItem>
      {failing ? (
        <FlexItem>
          <Label color="red" isCompact icon={<ExclamationCircleIcon />}>
            {t('{{count}} failing', { count: failing })}
          </Label>
        </FlexItem>
      ) : null}
    </Flex>
  );
}

/**
 * Turns the template columns into columns for a list of folders and templates.
 * The name column shows folders with their contents; all other columns stay empty for folders.
 */
export function useTemplateListColumns(
  templateColumns: ITableColumn<TemplateListTemplate>[]
): ITableColumn<TemplateListItem>[] {
  return useMemo(
    () =>
      templateColumns.map((column) =>
        column.card === 'name' ? nameColumn(column) : columnForTemplates(column)
      ),
    [templateColumns]
  );
}

function nameColumn(column: ITableColumn<TemplateListTemplate>): ITableColumn<TemplateListItem> {
  const to = column.type === 'text' ? column.to : undefined;
  return {
    id: column.id,
    header: column.header,
    sort: column.sort,
    defaultSort: column.defaultSort,
    defaultSortDirection: column.defaultSortDirection,
    card: column.card,
    list: column.list,
    table: column.table,
    modal: column.modal,
    dashboard: column.dashboard,
    value: (item) => item.name,
    cell: (item) =>
      isTemplateItem(item) ? (
        <TextCell text={item.name} to={to?.(item)} />
      ) : (
        <TemplateFolderNameCell folder={item} />
      ),
  };
}

function columnForTemplates(
  column: ITableColumn<TemplateListTemplate>
): ITableColumn<TemplateListItem> {
  const { icon } = column;
  const templateIcon = icon
    ? (item: TemplateListItem) => (isTemplateItem(item) ? icon(item) : undefined)
    : undefined;
  switch (column.type) {
    case 'text': {
      const { value, to } = column;
      return {
        ...column,
        icon: templateIcon,
        value: (item) => (isTemplateItem(item) ? value(item) : undefined),
        to: to
          ? (item: TemplateListItem) => (isTemplateItem(item) ? to(item) : undefined)
          : undefined,
      };
    }
    case 'description': {
      const { value } = column;
      return {
        ...column,
        icon: templateIcon,
        value: (item) => (isTemplateItem(item) ? value(item) : undefined),
      };
    }
    case 'datetime': {
      const { value } = column;
      return {
        ...column,
        icon: templateIcon,
        value: (item) => (isTemplateItem(item) ? value(item) : undefined),
      };
    }
    case 'labels': {
      const { value } = column;
      return {
        ...column,
        icon: templateIcon,
        value: (item) => (isTemplateItem(item) ? value(item) : undefined),
      };
    }
    case 'count': {
      const { value } = column;
      return {
        ...column,
        icon: templateIcon,
        value: (item) => (isTemplateItem(item) ? value(item) : undefined),
      };
    }
    default: {
      const { value, cell } = column;
      return {
        ...column,
        icon: templateIcon,
        value: value ? (item) => (isTemplateItem(item) ? value(item) : undefined) : undefined,
        cell: (item) => (isTemplateItem(item) ? cell(item) : undefined),
      };
    }
  }
}
