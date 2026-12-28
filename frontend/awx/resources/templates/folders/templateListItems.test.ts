import { IPageAction, PageActionSelection, PageActionType } from '@ansible/ansible-ui-framework';
import { describe, expect, it, vi } from 'vitest';
import { JobTemplate } from '../../../interfaces/JobTemplate';
import { TemplateFolder } from '../../../interfaces/TemplateFolder';
import {
  actionsForItemsOfKind,
  isTemplateFolderItem,
  isTemplateItem,
  TemplateListItem,
  TemplateListTemplate,
  templateListItemKey,
} from './templateListItems';

const template = { id: 3, type: 'job_template', name: 'Patch' } as JobTemplate;
const folder = { id: 3, type: 'template_folder', name: 'Linux' } as TemplateFolder;

describe('templateListItems', () => {
  it('tells folders and templates apart and keys them by type', () => {
    expect(isTemplateFolderItem(folder)).toBe(true);
    expect(isTemplateItem(template)).toBe(true);
    expect(templateListItemKey(folder)).not.toEqual(templateListItemKey(template));
  });

  it('hides single item actions on rows of the other kind', () => {
    const onClick = vi.fn();
    const actions: IPageAction<TemplateListTemplate>[] = [
      {
        type: PageActionType.Button,
        selection: PageActionSelection.Single,
        label: 'Launch',
        isDisabled: () => 'not allowed',
        onClick,
      },
    ];
    const [action] = actionsForItemsOfKind<TemplateListItem, TemplateListTemplate>(
      actions,
      isTemplateItem
    );
    if (action.type !== PageActionType.Button || action.selection !== PageActionSelection.Single) {
      throw new Error('unexpected action');
    }
    expect(action.isHidden?.(folder)).toBe(true);
    expect(action.isHidden?.(template)).toBe(false);
    expect(typeof action.isDisabled === 'function' && action.isDisabled(folder)).toBeUndefined();
    action.onClick(folder);
    expect(onClick).not.toHaveBeenCalled();
    action.onClick(template);
    expect(onClick).toHaveBeenCalledWith(template);
  });

  it('passes only rows of its kind to multiple item actions', () => {
    const onClick = vi.fn();
    const [action] = actionsForItemsOfKind<TemplateListItem, TemplateListTemplate>(
      [
        {
          type: PageActionType.Button,
          selection: PageActionSelection.Multiple,
          label: 'Delete',
          onClick,
        },
      ],
      isTemplateItem
    );
    if (
      action.type !== PageActionType.Button ||
      action.selection !== PageActionSelection.Multiple
    ) {
      throw new Error('unexpected action');
    }
    action.onClick([folder, template]);
    expect(onClick).toHaveBeenCalledWith([template]);
  });
});
