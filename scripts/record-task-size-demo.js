/*
 * Records a demo video of the Task Size feature by driving the REAL running
 * app with Playwright and capturing the browser to video. Caption overlays are
 * injected into the live page to narrate the benefits.
 *
 * Prereqs: the app is running (frontend on APP_URL, default http://localhost:8080)
 * and a user exists. Playwright is already a dev dependency.
 *
 * Usage:
 *   APP_URL=http://localhost:8080 \
 *   E2E_EMAIL=you@example.com E2E_PASSWORD=yourpass \
 *   node scripts/record-task-size-demo.js
 *
 * Output: a .webm under ./demo-video/ . Encode it to mp4/gif with ffmpeg
 * (see the "Recording the demo video" section in README.md).
 */
const path = require('path');
const { chromium } = require('playwright');

const APP = process.env.APP_URL || 'http://localhost:8080';
const EMAIL = process.env.E2E_EMAIL || 'admin@example.com';
const PASSWORD = process.env.E2E_PASSWORD || 'change-me-123';
const OUT_DIR = path.resolve(process.cwd(), 'demo-video');

const W = 1280;
const H = 800;
const wait = (page, ms) => page.waitForTimeout(ms);

async function caption(page, title, sub) {
    await page.evaluate(
        ({ title, sub }) => {
            let el = document.getElementById('__demo_caption');
            if (!el) {
                el = document.createElement('div');
                el.id = '__demo_caption';
                el.style.cssText = [
                    'position:fixed',
                    'left:50%',
                    'bottom:34px',
                    'transform:translateX(-50%)',
                    'z-index:2147483647',
                    'background:rgba(20,22,27,0.92)',
                    'color:#fff',
                    'padding:14px 26px',
                    'border-radius:14px',
                    'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif',
                    'text-align:center',
                    'box-shadow:0 10px 40px rgba(0,0,0,0.35)',
                    'border:1px solid rgba(88,183,159,0.5)',
                    'max-width:80vw',
                    'pointer-events:none',
                ].join(';');
                document.body.appendChild(el);
            }
            el.style.opacity = '1';
            el.innerHTML =
                '<div style="font-size:21px;font-weight:700">' +
                title +
                '</div>' +
                (sub
                    ? '<div style="font-size:14px;margin-top:4px;color:#9fe0cf">' +
                      sub +
                      '</div>'
                    : '');
        },
        { title, sub: sub || '' }
    );
}

async function hideCaption(page) {
    await page
        .evaluate(() => {
            const el = document.getElementById('__demo_caption');
            if (el) el.remove();
        })
        .catch(() => {});
}

async function card(page, lines, ms) {
    await page.evaluate((lines) => {
        let el = document.getElementById('__demo_card');
        if (!el) {
            el = document.createElement('div');
            el.id = '__demo_card';
            document.body.appendChild(el);
        }
        el.style.cssText = [
            'position:fixed',
            'inset:0',
            'z-index:2147483647',
            'background:linear-gradient(135deg,#16181d 0%,#1c3a33 100%)',
            'color:#fff',
            'display:flex',
            'flex-direction:column',
            'align-items:center',
            'justify-content:center',
            'gap:14px',
            'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif',
            'text-align:center',
        ].join(';');
        el.innerHTML = lines
            .map((l, i) =>
                i === 0
                    ? '<div style="font-size:44px;font-weight:800">' + l + '</div>'
                    : '<div style="font-size:20px;color:#9fe0cf;max-width:60ch">' +
                      l +
                      '</div>'
            )
            .join('');
    }, lines);
    await page.waitForTimeout(ms);
}

async function removeCard(page) {
    await page.evaluate(() => {
        const el = document.getElementById('__demo_card');
        if (el) el.remove();
    });
}

(async () => {
    const browser = await chromium.launch({ slowMo: 350 });
    const context = await browser.newContext({
        viewport: { width: W, height: H },
        recordVideo: { dir: OUT_DIR, size: { width: W, height: H } },
    });
    const page = await context.newPage();

    try {
        await page.goto(`${APP}/login`);
        await page.getByTestId('login-email').fill(EMAIL);
        await page.getByTestId('login-password').fill(PASSWORD);
        await page.getByTestId('login-submit').click();
        await page.waitForURL(/\/(today|dashboard|welcome)/, { timeout: 15000 });
        await page.goto(`${APP}/welcome`).catch(() => {});
        const ws = page.getByTestId('welcome-start');
        if (await ws.isVisible().catch(() => false)) await ws.click();

        await page.goto(`${APP}/today`);
        await card(
            page,
            [
                'Task Size',
                'Estimate effort at a glance — S / M / L / XL',
                'tududi',
            ],
            2600
        );
        await removeCard(page);

        const csrf = await (
            await page.context().request.get(`${APP}/api/csrf-token`)
        ).json();
        const created = await page.context().request.post(`${APP}/api/task`, {
            headers: { 'x-csrf-token': csrf.csrfToken },
            data: { name: 'Redesign the onboarding flow' },
        });
        const task = await created.json();

        await page.goto(`${APP}/tasks`);
        await wait(page, 600);
        await caption(
            page,
            'Set size straight from the task list',
            'No need to open the task'
        );
        await wait(page, 1400);
        await page
            .getByText('Redesign the onboarding flow', { exact: true })
            .click();
        await wait(page, 600);
        await page.getByLabel('Size', { exact: true }).click();
        await wait(page, 900);
        await caption(
            page,
            'Unset is the default — always available',
            'S · M · L · XL to estimate effort'
        );
        await wait(page, 1500);
        await page.getByTestId('size-option-L').click();
        await wait(page, 700);
        await caption(page, 'Saved instantly', 'No save button — one click');
        await wait(page, 1600);

        await hideCaption(page);
        await page.getByTestId('task-row-open-panel').click();
        await wait(page, 900);
        await caption(
            page,
            'In sync across every view',
            'The details panel already shows L'
        );
        await wait(page, 1900);

        await page.getByRole('button', { name: /^L$/ }).click();
        await wait(page, 800);
        await page.getByTestId('size-option-XL').click();
        await wait(page, 500);
        await caption(page, 'Change it anywhere', 'Here from the details panel');
        await wait(page, 1100);
        await page.getByTestId('task-save-button').click();
        await wait(page, 1200);

        await hideCaption(page);
        await page.goto(`${APP}/tasks`);
        await wait(page, 700);
        await page
            .getByText('Redesign the onboarding flow', { exact: true })
            .click();
        await wait(page, 600);
        await caption(
            page,
            'The list reflects it too',
            'One source of truth — always consistent'
        );
        await wait(page, 2000);

        await hideCaption(page);
        await card(
            page,
            [
                'Plan faster',
                'Estimate effort inline · independent of priority · edit-permission aware',
            ],
            2600
        );
        await removeCard(page);

        await page.context().request.delete(`${APP}/api/task/${task.uid}`, {
            headers: { 'x-csrf-token': csrf.csrfToken },
        });
    } catch (e) {
        console.error('Demo recording error:', e.message);
        process.exitCode = 1;
    } finally {
        await context.close();
        await browser.close();
        console.log('Video written to', OUT_DIR);
    }
})();
