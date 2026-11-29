// Penalties and warnings as a family's choice (docs/design.md, "Penalties and warnings: a
// family's choice"): unticked at setup, off hides them, Settings → Family brings them back.
const { test, expect, startFamily, signInAs, card, goTab, openFold, fold } = require('./fixtures');

const WARN = /⚠/;
const label = 'Use penalties and warnings';

test('E2E-252 setup shows the box unticked, and a family made that way has no penalties or warnings', async ({
  page,
}) => {
  await signInAs(page, 'Alice');
  await expect(page.getByLabel(label)).not.toBeChecked();
  await expect(page.getByText('you can turn them on later in Settings')).toBeVisible();
  await page.getByLabel('Family name').fill('The Testers');
  await page.getByLabel("First child's name").fill('Kid');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.locator('header b')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Earn points' })).toBeVisible();
  await expect(page.getByRole('button', { name: '+', exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: WARN })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Penalties' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '-50', exact: true })).toHaveCount(0);
  await goTab(page, 'Settings');
  await expect(fold(page, 'target')).toBeVisible();
  await expect(fold(page, 'penalty')).toHaveCount(0);
});

test('E2E-253 ticking the box in Settings → Family brings warnings and penalties back, and it survives a reload', async ({
  page,
}) => {
  await startFamily(page, { penalties: false });
  await expect(page.getByRole('button', { name: WARN })).toHaveCount(0);
  await goTab(page, 'Settings');
  const fam = await openFold(page, 'fam');
  await expect(fam.getByLabel(label)).not.toBeChecked();
  await fam.getByLabel(label).check();
  await fam.getByRole('button', { name: 'Save' }).click();
  await expect(fold(page, 'penalty')).toBeVisible();
  await goTab(page, 'Today');
  await expect(page.getByRole('heading', { name: 'Penalties' })).toBeVisible();
  await expect(page.getByRole('button', { name: WARN }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Penalties' })).toBeVisible();
  // And off again: gone, with the list kept for later.
  await goTab(page, 'Settings');
  const again = await openFold(page, 'fam');
  await again.getByLabel(label).uncheck();
  await again.getByRole('button', { name: 'Save' }).click();
  await expect(fold(page, 'penalty')).toHaveCount(0);
  await goTab(page, 'Today');
  await expect(page.getByRole('heading', { name: 'Penalties' })).toHaveCount(0);
});

test('E2E-254 the weekly review shows points lost and warnings when on, and still for a week that had some after turning off', async ({
  page,
}) => {
  await startFamily(page, { child: 'Robin', penalties: true });
  await card(page, 'Tidy room').getByRole('button', { name: '+', exact: true }).click();
  await card(page, 'Tidy room').getByRole('button', { name: WARN }).click();
  await expect(card(page, 'Tidy room').getByRole('button', { name: '⚠1/2' })).toBeVisible();
  const open = async () => {
    await goTab(page, 'Week');
    await page.getByRole('button', { name: 'Weekly review' }).click();
    await expect(page.getByRole('heading', { name: 'Weekly review: Robin' })).toBeVisible();
  };
  await open();
  await expect(page.getByText('Points lost (penalties)')).toBeVisible();
  await expect(page.getByText('Warnings', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Warnings for' })).toBeVisible();
  await expect(page.locator('.rv-table thead th')).toHaveCount(5);
  await page.getByRole('button', { name: 'Back to the week' }).click();
  await goTab(page, 'Settings');
  const fam = await openFold(page, 'fam');
  await fam.getByLabel(label).uncheck();
  await fam.getByRole('button', { name: 'Save' }).click();
  await open();
  // This week had a warning before the switch went off, so the review still shows it in full.
  await expect(page.getByText('Points earned')).toBeVisible();
  await expect(page.getByText('Points lost (penalties)')).toBeVisible();
  await expect(page.getByText('Warnings', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Warnings for' })).toBeVisible();
  await expect(page.locator('.rv-table thead th')).toHaveCount(5);
});

test('E2E-256 the weekly review of a family without penalties and warnings leaves them out', async ({
  page,
}) => {
  await startFamily(page, { child: 'Robin', penalties: false });
  await card(page, 'Tidy room').getByRole('button', { name: '+', exact: true }).click();
  await goTab(page, 'Week');
  await page.getByRole('button', { name: 'Weekly review' }).click();
  await expect(page.getByRole('heading', { name: 'Weekly review: Robin' })).toBeVisible();
  await expect(page.getByText('Points earned')).toBeVisible();
  await expect(page.getByText('Points lost (penalties)')).toHaveCount(0);
  await expect(page.getByText('Warnings', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Warnings for' })).toHaveCount(0);
  await expect(page.locator('.rv-table thead th')).toHaveCount(3);
});

test('E2E-255 the parent tour skips the warning and penalty steps while off', async ({ page }) => {
  await startFamily(page, { penalties: false });
  await page
    .getByRole('region', { name: 'Tour offer' })
    .getByRole('button', { name: 'Take the tour' })
    .click();
  const caption = page.locator('.tour-caption');
  const titles = [];
  for (let n = 1; n <= 6; n++) {
    await expect(caption).toContainText(`Step ${n} of 6`);
    titles.push(await caption.locator('h3').textContent());
    if (n < 6) await caption.getByRole('button', { name: 'Next' }).click();
  }
  expect(titles).toEqual([
    'Earning points',
    'Weekly challenges',
    'Rewards',
    'History and undo',
    'Settings',
    "Your child's phone",
  ]);
});
