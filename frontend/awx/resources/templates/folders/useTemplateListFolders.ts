import { IFilterState, IPageAction } from '@ansible/ansible-ui-framework';
import { useGet } from '@ansible/common-ui/crud/useGet';
import { SetStateAction, useCallback, useMemo, useState } from 'react';
import { AwxItemsResponse } from '../../../common/AwxItemsResponse';
import { awxAPI } from '../../../common/api/awx-utils';
import { IAwxView } from '../../../common/useAwxView';
import { TemplateFolder } from '../../../interfaces/TemplateFolder';
import { useTemplateFolderActions } from './hooks/useTemplateFolderActions';
import {
  actionsForItemsOfKind,
  isTemplateFolderItem,
  isTemplateItem,
  TemplateListItem,
  templateListItemKey,
  TemplateListTemplate,
} from './templateListItems';

/** Query string keys the view uses for paging and sorting; every other key is a filter. */
const VIEW_QUERY_STRING_KEYS = ['page', 'perPage', 'sort'];

function hasFilterValues(filterState: IFilterState) {
  return Object.values(filterState).some((values) => Boolean(values?.length));
}

function getFolderQuery(
  folder: TemplateFolder | undefined,
  showFolderRows: boolean
): Record<string, string> {
  if (folder) return { folders: folder.id.toString() };
  if (showFolderRows) return { folders__isnull: 'true' };
  return {};
}

/**
 * Decides which templates the list shows when it browses folders.
 * In a folder: the templates placed in it. At the top level: the templates in no folder,
 * unless the user searches, then all matching templates.
 */
export function useTemplateFolderScope(options: {
  folder?: TemplateFolder;
  showFolders?: boolean;
}) {
  const { folder, showFolders } = options;
  // Filters come from the browser query string when the list opens and from the toolbar afterwards.
  const [isSearching, setIsSearching] = useState(() =>
    [...new URLSearchParams(window.location.search).entries()].some(
      ([key, value]) => value && !VIEW_QUERY_STRING_KEYS.includes(key)
    )
  );
  const showFolderRows = Boolean(showFolders) && !isSearching;
  return {
    showFolderRows,
    setIsSearching,
    folderQuery: getFolderQuery(folder, showFolderRows),
  };
}

/**
 * Puts the folders of the current level as rows above the templates of the view.
 * Folder rows cannot be selected and get the folder actions; template rows keep theirs.
 */
export function useTemplateFolderRows(options: {
  view: IAwxView<TemplateListTemplate>;
  folder?: TemplateFolder;
  showFolderRows: boolean;
  setIsSearching: (isSearching: boolean) => void;
  templateRowActions: IPageAction<TemplateListTemplate>[];
}) {
  const { view, folder, showFolderRows, setIsSearching, templateRowActions } = options;
  const {
    data: folderData,
    error: folderError,
    refresh: refreshFolders,
  } = useGet<AwxItemsResponse<TemplateFolder>>(
    showFolderRows ? awxAPI`/template_folders/` : undefined,
    {
      ...(folder ? { parent: folder.id } : { parent__isnull: true }),
      order_by: 'name',
      page_size: 200,
    }
  );

  const onFolderDeleted = useCallback(() => void refreshFolders(), [refreshFolders]);
  const folderRowActions = useTemplateFolderActions(onFolderDeleted);
  const rowActions = useMemo(
    () => [
      ...actionsForItemsOfKind(templateRowActions, isTemplateItem),
      ...actionsForItemsOfKind(folderRowActions, isTemplateFolderItem),
    ],
    [folderRowActions, templateRowActions]
  );

  const folderRows = useMemo(
    () => (showFolderRows && view.page === 1 ? (folderData?.results ?? []) : []),
    [folderData, showFolderRows, view.page]
  );
  const isLoadingFolders = showFolderRows && !folderData && !folderError;
  const pageItems = useMemo<TemplateListItem[] | undefined>(
    () => (view.pageItems && !isLoadingFolders ? [...folderRows, ...view.pageItems] : undefined),
    [folderRows, isLoadingFolders, view.pageItems]
  );

  const { isSelected, selectItem, unselectItem, selectItems } = view;
  const { filterState, setFilterState, clearAllFilters } = view;
  const tableProps = useMemo(
    () => ({
      keyFn: templateListItemKey,
      pageItems,
      itemCount: view.itemCount === 0 && folderRows.length > 0 ? folderRows.length : view.itemCount,
      // Folder rows only render in the table view
      disableListView: folderRows.length > 0,
      disableCardView: folderRows.length > 0,
      isSelectable: isTemplateItem,
      isSelected: (item: TemplateListItem) => isTemplateItem(item) && isSelected(item),
      selectItem: (item: TemplateListItem) => {
        if (isTemplateItem(item)) selectItem(item);
      },
      unselectItem: (item: TemplateListItem) => {
        if (isTemplateItem(item)) unselectItem(item);
      },
      selectItems: (items: TemplateListItem[]) => selectItems(items.filter(isTemplateItem)),
      setFilterState: (value: SetStateAction<IFilterState>) => {
        const next = typeof value === 'function' ? value(filterState) : value;
        setIsSearching(hasFilterValues(next));
        setFilterState(next);
      },
      clearAllFilters: () => {
        setIsSearching(false);
        clearAllFilters();
      },
    }),
    [
      clearAllFilters,
      filterState,
      folderRows.length,
      isSelected,
      pageItems,
      selectItem,
      selectItems,
      setFilterState,
      setIsSearching,
      unselectItem,
      view.itemCount,
    ]
  );

  return { tableProps, rowActions };
}
