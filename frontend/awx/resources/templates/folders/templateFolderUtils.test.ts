import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { awxAPI } from '../../../common/api/awx-utils';
import { TemplateFolder } from '../../../interfaces/TemplateFolder';
import {
  getTemplateFolderPath,
  getTemplateFoldersUrl,
  isTemplateFolderEmpty,
  submitTemplateFolders,
} from './templateFolderUtils';

const requests: { url: string; body: unknown }[] = [];

const server = setupServer(
  http.post(awxAPI`/job_templates/7/folders/`, async ({ request }) => {
    requests.push({ url: request.url, body: await request.json() });
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(awxAPI`/workflow_job_templates/8/folders/`, async ({ request }) => {
    requests.push({ url: request.url, body: await request.json() });
    return new HttpResponse(null, { status: 204 });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  requests.length = 0;
});
afterAll(() => server.close());

function folder(partial: Partial<TemplateFolder['summary_fields']> = {}) {
  return {
    name: 'Monthly',
    summary_fields: {
      ancestors: [],
      counts: { children: 0, templates: 0 },
      user_capabilities: { edit: true, delete: true },
      ...partial,
    },
  };
}

describe('templateFolderUtils', () => {
  it('builds the folder path from its ancestors', () => {
    const nested = folder({
      ancestors: [
        { id: 1, name: 'Linux' },
        { id: 2, name: 'Patching' },
      ],
    });
    expect(getTemplateFolderPath(nested)).toBe('Linux / Patching / Monthly');
    expect(getTemplateFolderPath(folder())).toBe('Monthly');
  });

  it('returns the folders endpoint for each template type', () => {
    expect(getTemplateFoldersUrl({ id: 7, type: 'job_template' })).toBe(
      awxAPI`/job_templates/7/folders/`
    );
    expect(getTemplateFoldersUrl({ id: 8, type: 'workflow_job_template' })).toBe(
      awxAPI`/workflow_job_templates/8/folders/`
    );
  });

  it('detects empty folders', () => {
    expect(isTemplateFolderEmpty(folder())).toBe(true);
    expect(isTemplateFolderEmpty(folder({ counts: { children: 1, templates: 0 } }))).toBe(false);
    expect(isTemplateFolderEmpty(folder({ counts: { children: 0, templates: 3 } }))).toBe(false);
  });

  it('only associates added and disassociates removed folders', async () => {
    await submitTemplateFolders(
      {
        id: 7,
        type: 'job_template',
        summary_fields: { folders: [{ id: 1 }, { id: 2 }] },
      },
      [{ id: 2 }, { id: 3 }]
    );
    expect(requests.map((r) => r.body)).toEqual([{ id: 1, disassociate: true }, { id: 3 }]);
  });

  it('uses the workflow endpoint for workflow job templates', async () => {
    await submitTemplateFolders({ id: 8, type: 'workflow_job_template' }, [{ id: 5 }]);
    expect(requests).toHaveLength(1);
    expect(requests[0].url).toContain('/workflow_job_templates/8/folders/');
  });

  it('sends nothing when folders did not change', async () => {
    await submitTemplateFolders(
      { id: 7, type: 'job_template', summary_fields: { folders: [{ id: 1 }] } },
      [{ id: 1 }]
    );
    expect(requests).toHaveLength(0);
  });
});
