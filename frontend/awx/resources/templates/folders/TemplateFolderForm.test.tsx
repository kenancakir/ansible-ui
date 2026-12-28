import { PageDialogProvider } from '@ansible/ansible-ui-framework';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { awxAPI } from '../../../common/api/awx-utils';
import { CreateTemplateFolder, EditTemplateFolder } from './TemplateFolderForm';

const parentFolder = {
  id: 3,
  type: 'template_folder',
  name: 'Linux',
  description: '',
  organization: 1,
  parent: null,
  summary_fields: {
    organization: { id: 1, name: 'Default', description: '' },
    ancestors: [],
    counts: { children: 0, templates: 0 },
    user_capabilities: { edit: true, delete: true },
  },
};

let postedBodies: unknown[] = [];
let patchedBodies: unknown[] = [];

const server = setupServer(
  http.options(awxAPI`/template_folders/`, () =>
    HttpResponse.json({ actions: { POST: {}, GET: {} } })
  ),
  http.get(awxAPI`/template_folders/3/`, () => HttpResponse.json(parentFolder)),
  http.get(awxAPI`/template_folders/`, () =>
    HttpResponse.json({ count: 1, results: [parentFolder] })
  ),
  http.get(awxAPI`/organizations/`, () =>
    HttpResponse.json({ count: 1, results: [{ id: 1, name: 'Default' }] })
  ),
  http.get(awxAPI`/organizations/1/`, () => HttpResponse.json({ id: 1, name: 'Default' })),
  http.post(awxAPI`/template_folders/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    postedBodies.push(body);
    return HttpResponse.json({ ...parentFolder, ...body, id: 9 }, { status: 201 });
  }),
  http.patch(awxAPI`/template_folders/3/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    patchedBodies.push(body);
    return HttpResponse.json({ ...parentFolder, ...body });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }));
afterEach(() => {
  server.resetHandlers();
  postedBodies = [];
  patchedBodies = [];
});
afterAll(() => server.close());

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <PageDialogProvider>
        <Routes>
          <Route path="/templates/folders/create" element={<CreateTemplateFolder />} />
          <Route path="/templates/folders/:folderId/edit" element={<EditTemplateFolder />} />
          <Route path="*" element={<div>navigated away</div>} />
        </Routes>
      </PageDialogProvider>
    </MemoryRouter>
  );
}

describe('TemplateFolderForm', () => {
  it('creates a sub folder in the organization of its parent', async () => {
    const user = userEvent.setup();
    renderAt('/templates/folders/create?parent=3');

    const nameInput = await screen.findByRole('textbox', { name: /Name/ });
    await user.type(nameInput, 'Patching');
    await user.click(screen.getByRole('button', { name: 'Create folder' }));

    await waitFor(() => expect(postedBodies).toHaveLength(1));
    expect(postedBodies[0]).toMatchObject({ name: 'Patching', organization: 1, parent: 3 });
  });

  it('saves changes to an existing folder', async () => {
    const user = userEvent.setup();
    renderAt('/templates/folders/3/edit');

    const nameInput = await screen.findByRole('textbox', { name: /Name/ });
    await user.clear(nameInput);
    await user.type(nameInput, 'Linux servers');
    await user.click(screen.getByRole('button', { name: 'Save folder' }));

    await waitFor(() => expect(patchedBodies).toHaveLength(1));
    expect(patchedBodies[0]).toMatchObject({
      name: 'Linux servers',
      organization: 1,
      parent: null,
    });
  });
});
