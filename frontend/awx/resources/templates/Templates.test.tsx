import { render, screen, waitFor, within } from '@testing-library/react';
import { PageDialogProvider } from '@ansible/ansible-ui-framework';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { awxAPI } from '../../common/api/awx-utils';
import { Templates } from './Templates';

const mockTemplates = {
  count: 2,
  next: null,
  previous: null,
  results: [
    {
      id: 7,
      type: 'job_template',
      name: 'Demo Job Template',
      description: '',
      unified_job_type: 'job',
      summary_fields: {
        user_capabilities: { edit: true, delete: true, start: true, copy: true },
        organization: { id: 1, name: 'Default' },
      },
    },
    {
      id: 8,
      type: 'workflow_job_template',
      name: 'Demo Workflow Template',
      description: 'A workflow template',
      unified_job_type: 'workflow_job',
      summary_fields: {
        user_capabilities: { edit: true, delete: true, start: true, copy: true },
        organization: { id: 1, name: 'Default' },
      },
    },
  ],
};

const mockFolder = {
  id: 5,
  type: 'template_folder',
  name: 'Patching',
  description: 'Monthly patch runs',
  organization: 1,
  parent: 3,
  summary_fields: {
    ancestors: [{ id: 3, name: 'Linux' }],
    counts: { children: 1, templates: 1 },
    user_capabilities: { edit: true, delete: true },
  },
};

let templateQueries: URLSearchParams[] = [];
let deletedFolderUrls: string[] = [];

const server = setupServer(
  http.options(awxAPI`/unified_job_templates/`, () =>
    HttpResponse.json({ actions: { POST: {}, GET: {} } })
  ),
  http.get(awxAPI`/unified_job_templates/`, ({ request }) => {
    templateQueries.push(new URL(request.url).searchParams);
    return HttpResponse.json(mockTemplates);
  }),
  http.options(awxAPI`/template_folders/`, () => HttpResponse.json({ actions: { POST: {} } })),
  http.get(awxAPI`/template_folders/`, ({ request }) => {
    const parent = new URL(request.url).searchParams.get('parent');
    const folder =
      parent === '5'
        ? { ...mockFolder, id: 6, name: 'Kernel', parent: 5 }
        : {
            ...mockFolder,
            id: 3,
            name: 'Linux',
            parent: null,
            summary_fields: {
              ...mockFolder.summary_fields,
              counts: { children: 2, templates: 4, failing: 1 },
            },
          };
    return HttpResponse.json({ count: 1, results: [folder] });
  }),
  http.get(awxAPI`/template_folders/5/`, () => HttpResponse.json(mockFolder)),
  http.delete(awxAPI`/template_folders/5/`, ({ request }) => {
    deletedFolderUrls.push(request.url);
    return new HttpResponse(null, { status: 204 });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }));
afterEach(() => {
  server.resetHandlers();
  templateQueries = [];
  deletedFolderUrls = [];
});
afterAll(() => server.close());

describe('Templates', () => {
  it('should display templates in table', async () => {
    render(
      <MemoryRouter>
        <Templates />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Demo Job Template')).toBeInTheDocument();
    });
  });

  it('should display multiple templates', async () => {
    render(
      <MemoryRouter>
        <Templates />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Demo Job Template')).toBeInTheDocument();
      expect(screen.getByText('Demo Workflow Template')).toBeInTheDocument();
    });
  });

  it('should display error when templates fail to load', async () => {
    server.use(
      http.get(awxAPI`/unified_job_templates/`, () => HttpResponse.json({}, { status: 500 }))
    );

    render(
      <MemoryRouter>
        <Templates />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/error loading templates/i)).toBeInTheDocument();
    });
  });

  it('lists the top level folders as rows above the templates that are in no folder', async () => {
    render(
      <MemoryRouter>
        <Templates />
      </MemoryRouter>
    );

    const folderLink = await screen.findByRole('link', { name: 'Linux' });
    const folderRow = folderLink.closest('tr') as HTMLElement;
    expect(within(folderRow).getByText(/4 templates · 2 folders/)).toBeInTheDocument();
    expect(within(folderRow).getByText(/1 failing/)).toBeInTheDocument();
    expect(within(folderRow).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(await screen.findByText('Demo Job Template')).toBeInTheDocument();
    expect(templateQueries.some((query) => query.get('folders__isnull') === 'true')).toBe(true);
  });

  it('searches all templates without folder rows when a filter is set', async () => {
    // The list reads its filters from the browser query string
    window.history.pushState({}, '', '/templates?name=Demo');
    render(
      <MemoryRouter>
        <Templates />
      </MemoryRouter>
    );

    expect(await screen.findByText('Demo Job Template')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Linux' })).not.toBeInTheDocument();
    expect(templateQueries.every((query) => !query.has('folders__isnull'))).toBe(true);
    window.history.pushState({}, '', '/');
  });
});

describe('Templates in a folder', () => {
  function renderFolder() {
    render(
      <MemoryRouter initialEntries={['/templates/folders/5']}>
        <PageDialogProvider>
          <Routes>
            <Route path="/templates/folders/:folderId" element={<Templates />} />
          </Routes>
        </PageDialogProvider>
      </MemoryRouter>
    );
  }

  it('shows the folder with its path and only its templates', async () => {
    renderFolder();

    expect(await screen.findByRole('heading', { name: 'Patching' })).toBeInTheDocument();
    expect(screen.getByText('Monthly patch runs')).toBeInTheDocument();
    expect(screen.getByTestId('Linux')).toHaveTextContent('Linux');
    expect(await screen.findByRole('link', { name: 'Kernel' })).toBeInTheDocument();
    await waitFor(() => {
      expect(templateQueries.some((query) => query.get('folders') === '5')).toBe(true);
    });
  });

  it('moves the contents up when deleting a folder that is not empty', async () => {
    const user = userEvent.setup();
    renderFolder();
    await screen.findByRole('heading', { name: 'Patching' });

    // The first actions menu belongs to the page header, the others to the rows
    await user.click(screen.getAllByRole('button', { name: 'kebab dropdown toggle' })[0]);
    await user.click(await screen.findByRole('menuitem', { name: /Delete folder/ }));

    expect(await screen.findByText(/They will be moved to the parent folder/)).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: /move the contents/i }));
    await user.click(screen.getByRole('button', { name: 'Delete folder' }));

    await waitFor(() => expect(deletedFolderUrls).toHaveLength(1));
    expect(deletedFolderUrls[0]).toContain('move_contents=true');
  }, 15000);
});
