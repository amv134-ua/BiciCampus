import { render, screen } from '@testing-library/react';
import { it, expect } from 'vitest';

it('Vitest renderiza un componente', () => {
  render(<h1>BiciCampus</h1>);
  expect(screen.getByRole('heading', { name: 'BiciCampus' })).toBeInTheDocument();
});
