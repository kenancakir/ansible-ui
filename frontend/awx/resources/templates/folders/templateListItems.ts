import { IPageAction, PageActionSelection, PageActionType } from '@ansible/ansible-ui-framework';
import { JobTemplate } from '../../../interfaces/JobTemplate';
import { TemplateFolder } from '../../../interfaces/TemplateFolder';
import { WorkflowJobTemplate } from '../../../interfaces/WorkflowJobTemplate';

export type TemplateListTemplate = JobTemplate | WorkflowJobTemplate;

/** A row of the templates list: a folder or a template. */
export type TemplateListItem = TemplateListTemplate | TemplateFolder;

export function isTemplateFolderItem(item: TemplateListItem): item is TemplateFolder {
  return item.type === 'template_folder';
}

export function isTemplateItem(item: TemplateListItem): item is TemplateListTemplate {
  return !isTemplateFolderItem(item);
}

/** Folders and templates can share an id, so the key includes the type. */
export function templateListItemKey(item: TemplateListItem) {
  return `${item.type}-${item.id}`;
}

/**
 * Makes actions written for one kind of row usable in a list that mixes kinds of rows.
 * Single item actions are hidden on rows of the other kind; multiple item actions
 * only receive the rows of their kind.
 */
export function actionsForItemsOfKind<Base extends object, Kind extends Base>(
  actions: IPageAction<Kind>[],
  isKind: (item: Base) => item is Kind
): IPageAction<Base>[] {
  return actions.map((action) => actionForItemsOfKind(action, isKind));
}

function actionForItemsOfKind<Base extends object, Kind extends Base>(
  action: IPageAction<Kind>,
  isKind: (item: Base) => item is Kind
): IPageAction<Base> {
  if (action.type === PageActionType.Seperator) return action;

  if (action.selection === PageActionSelection.None) {
    if (action.type === PageActionType.Dropdown) {
      return { ...action, actions: actionsForItemsOfKind(action.actions, isKind) };
    }
    return action;
  }

  if (action.selection === PageActionSelection.Multiple) {
    const { isDisabled } = action;
    const kindDisabled =
      typeof isDisabled === 'function'
        ? (items: Base[]) => isDisabled(items.filter(isKind))
        : isDisabled;
    if (action.type === PageActionType.Dropdown) {
      return {
        ...action,
        isDisabled: kindDisabled,
        actions: actionsForItemsOfKind(action.actions, isKind),
      };
    }
    const { onClick } = action;
    return {
      ...action,
      isDisabled: kindDisabled,
      onClick: (items: Base[]) => onClick(items.filter(isKind)),
    };
  }

  const { isHidden, isDisabled } = action;
  const single = {
    isHidden: (item: Base) => !isKind(item) || (isHidden?.(item) ?? false),
    isDisabled:
      typeof isDisabled === 'function'
        ? (item: Base) => (isKind(item) ? isDisabled(item) : undefined)
        : isDisabled,
  };
  switch (action.type) {
    case PageActionType.Button: {
      const { onClick } = action;
      return {
        ...action,
        ...single,
        onClick: (item: Base) => (isKind(item) ? onClick(item) : undefined),
      };
    }
    case PageActionType.Link: {
      const { href } = action;
      return { ...action, ...single, href: (item: Base) => (isKind(item) ? href(item) : '') };
    }
    case PageActionType.Switch: {
      const { onToggle, isSwitchOn } = action;
      return {
        ...action,
        ...single,
        onToggle: (item: Base, enable: boolean) =>
          isKind(item) ? onToggle(item, enable) : undefined,
        isSwitchOn: (item: Base) => isKind(item) && isSwitchOn(item),
      };
    }
    case PageActionType.Dropdown:
      return { ...action, ...single, actions: actionsForItemsOfKind(action.actions, isKind) };
  }
}
