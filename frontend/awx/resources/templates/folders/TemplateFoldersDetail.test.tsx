import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { TemplateFoldersDetail } from './TemplateFoldersDetail';

describe('TemplateFoldersDetail', () => {
  it('links every folder of a template', () => {
    render(
      <MemoryRouter>
        <TemplateFoldersDetail
          folders={[
            { id: 1, name: 'Linux', parent: null },
            { id: 2, name: 'Patching', parent: 1 },
          ]}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Folders')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Linux' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Patching' })).toBeInTheDocument();
  });

  it('renders no links when the template is in no folder', () => {
    render(
      <MemoryRouter>
        <TemplateFoldersDetail folders={[]} />
      </MemoryRouter>
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
