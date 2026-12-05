import { test, expect, Page } from '@playwright/test';

// Mirrors the login flow in calendar-toolbar.spec.ts: a freshly reset e2e
// database lands a new account on /welcome first, which the shared
// testHelpers `login()` does not handle.
async function login(
    page: Page,
    baseURL: string | undefined
): Promise<string> {
    const appUrl = baseURL ?? process.env.APP_URL ?? 'http://localhost:8080';
    await page.goto(`${appUrl}/login`);
    await page
        .getByTestId('login-email')
        .fill(process.env.E2E_EMAIL || 'test@tududi.com');
    await page
        .getByTestId('login-password')
        .fill(process.env.E2E_PASSWORD || 'password123');
    await page.getByTestId('login-submit').click();
    await page.waitForURL(/\/(dashboard|today|welcome)/, { timeout: 15000 });

    await page.goto(`${appUrl}/welcome`);
    const welcomeStart = page.getByTestId('welcome-start');
    if (await welcomeStart.isVisible().catch(() => false)) {
        await welcomeStart.click();
        await page.waitForURL(/\/today/, { timeout: 15000 });
    }

    return appUrl;
}

// Covers the task-size acceptance criteria end-to-end:
//  - size defaults to Unset and Unset is always a selectable option (#1)
//  - the size dropdown is editable from the tasks LIST (#2)
//  - the size dropdown is editable from the task DETAILS page (#2)
//  - a change made in one view is immediately saved and visible in the
//    other view (#3)
//
// Read-only enforcement (#5 - a view-only user can see the value but not
// edit it) is NOT exercised here: this harness seeds a single app user via
// TUDUDI_USER_EMAIL/PASSWORD and has no lightweight fixture for a second,
// ro-shared user. That criterion is covered by
// backend/tests/integration/permissions-tasks.test.js (can_edit: false +
// PATCH size -> 403) and by the component-level disabled-dropdown tests in
// frontend/components/Task/__tests__/{TaskRow,TaskModal}.test.tsx and
// frontend/components/Shared/__tests__/SizeDropdown.test.tsx.
test.describe('Task size', () => {
    test('sets the size from the list, stays in sync on the details page, and round-trips back', async ({
        page,
        baseURL,
    }) => {
        test.setTimeout(120000);
        const appUrl = await login(page, baseURL);
        const api = page.context().request;
        const csrfResponse = await api.get(`${appUrl}/api/csrf-token`);
        expect(csrfResponse.ok()).toBeTruthy();
        const { csrfToken } = await csrfResponse.json();
        const headers = { 'x-csrf-token': csrfToken };

        const suffix = `${Date.now()}-${test.info().workerIndex}`;
        const name = `Size task ${suffix}`;

        const createResponse = await api.post(`${appUrl}/api/task`, {
            headers,
            data: { name },
        });
        expect(createResponse.ok()).toBeTruthy();
        const task = await createResponse.json();
        expect(task.size).toBeNull();

        try {
            // ----- List view: unset is the default, and is selectable -----
            await page.goto(`${appUrl}/tasks`);
            await page.getByText(name, { exact: true }).click();

            const listSizeToggle = page.getByLabel('Size', { exact: true });
            await expect(listSizeToggle).toBeVisible();
            await listSizeToggle.click();

            const unsetOption = page.getByTestId('size-option-none');
            await expect(unsetOption).toBeVisible();
            await expect(unsetOption).toHaveText('Unset');
            await expect(unsetOption).toBeEnabled();

            // ----- List view: pick a size, saves immediately -----
            await page.getByTestId('size-option-L').click();
            await expect(listSizeToggle).toContainText('L');

            await expect
                .poll(async () => {
                    const res = await api.get(
                        `${appUrl}/api/task/${task.uid}`
                    );
                    return (await res.json()).size;
                })
                .toBe('L');

            // ----- Details page: the same value shows up (sync) -----
            await page.goto(`${appUrl}/task/${task.uid}/details`);
            await page.getByLabel('More actions').click();
            await page.getByText('Edit details').click();

            const detailsSizeToggle = page.getByRole('button', {
                name: /^L$/,
            });
            await expect(detailsSizeToggle).toBeVisible();

            // ----- Details page: change it, saves on submit -----
            await detailsSizeToggle.click();
            await page.getByTestId('size-option-XL').click();
            await page.getByTestId('task-save-button').click();

            await expect
                .poll(async () => {
                    const res = await api.get(
                        `${appUrl}/api/task/${task.uid}`
                    );
                    return (await res.json()).size;
                })
                .toBe('XL');

            // ----- List view: reflects the change made on the details page -----
            await page.goto(`${appUrl}/tasks`);
            await page.getByText(name, { exact: true }).click();
            await expect(
                page.getByLabel('Size', { exact: true })
            ).toContainText('XL');
        } finally {
            await api.delete(`${appUrl}/api/task/${task.uid}`, { headers });
        }
    });
});
