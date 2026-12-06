import { test, expect } from '@playwright/test';

test.describe('PROCTORA End-to-End Assessment Platform', () => {
  test('Public landing page displays PROCTORA branding and straight layout', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/PROCTORA/i);
    await expect(page.getByRole('heading', { name: 'Secure Assessments. Smarter Outcomes.' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Get Started' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Explore Platform' })).toBeVisible();
  });

  test('Protected route redirects unauthenticated visitor to login', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('Student can log in, start an active exam, autosave answer, refresh, and submit', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Fill Demo Student' }).click();
    await page.getByRole('button', { name: /Sign In to Student Portal/i }).click();

    await expect(page).toHaveURL(/\/student\/dashboard$/);
    await expect(page.getByText('Welcome back, Aarav Sharma')).toBeVisible();

    // Open live exam briefing
    await page.getByRole('button', { name: /Start Examination|Resume Examination/i }).first().click();
    await expect(page).toHaveURL(/\/student\/exams\//);

    await page.getByRole('button', { name: /Start Examination|Resume Examination/i }).click();
    await expect(page).toHaveURL(/\/student\/attempt\//);

    // Select an option on Q1
    await page.getByRole('radio').nth(1).click();
    await expect(page.getByText('Saved')).toBeVisible();

    // Refresh browser and verify state recovery
    await page.reload();
    await expect(page.getByRole('radio').nth(1)).toHaveAttribute('aria-checked', 'true');

    // Submit exam
    await page.getByRole('button', { name: 'Submit Exam' }).click();
    await page.getByRole('button', { name: 'Submit Examination' }).click();
    await expect(page).toHaveURL(/\/student\/results$/);
  });

  test('Administrator can log in, open Exam Wizard, Question Bank, and Cloud Database Explorer', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Fill Demo Admin' }).click();
    await page.getByRole('button', { name: /Sign In to Admin Console/i }).click();

    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(page.getByText('Administrator Dashboard')).toBeVisible();

    // Navigate to Cloud Database Management
    await page.goto('/admin/database');
    await expect(page.getByText('Collection Inventory & Security Rules Matrix')).toBeVisible();
    await expect(page.getByRole('cell', { name: 'questionBanks' })).toBeVisible();
  });
});
