import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders RemapCRM title', () => {
  render(<App />);
  const titleElement = screen.getByText(/RemapCRM/i);
  expect(titleElement).toBeInTheDocument();
});

test('renders navigation links', () => {
  render(<App />);
  const homeLink = screen.getByText(/Home/i);
  const contactsLink = screen.getByText(/Contacts/i);
  
  expect(homeLink).toBeInTheDocument();
  expect(contactsLink).toBeInTheDocument();
});
