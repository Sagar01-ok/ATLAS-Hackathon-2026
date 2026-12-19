import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../src/context/ThemeContext';
import { LandingPage } from '../src/pages/LandingPage';

describe('LandingPage', () => {
  it('renders the main headline and problem-to-solution section', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByText(/Your money deserves a/i)).toBeTruthy();
    expect(screen.getByText(/The Student Spending Gap/i)).toBeTruthy();
    expect(screen.getByText(/1\. AI Expense Categorisation/i)).toBeTruthy();
  });
});
