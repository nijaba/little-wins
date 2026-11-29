// Penalties and warnings as a family's choice (docs/design.md, "Penalties and warnings: a
// family's choice"): unticked at setup, off hides them, Settings → Family brings them back.
const { test, expect, startFamily, signInAs, card, goTab, openFold, fold } = require('./fixtures');

const WARN = /⚠/;
const PEN = 'Use penalties (they take points away)';
const WRN = 'Use warnings (a heads-up, no points)';

test('E2E-252 setup shows both boxes unticked, and a family made that way has no penalties or warnings', async ({
  page,
}) => {
  await signInAs(page, 'Alice');
  await expect(page.getByLabel(PEN)).not.toBeChecked();
  await expect(page.getByLabel(WRN)).not.toBeChecked();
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

test('E2E-253 ticking both boxes in Settings → Family brings warnings and penalties back, and it survives a reload', async ({
  page,
}) => {
  await startFamily(page, { penalties: false, warnings: false });
  await expect(page.getByRole('button', { name: WARN })).toHaveCount(0);
  await goTab(page, 'Settings');
  const fam = await openFold(page, 'fam');
  await expect(fam.getByLabel(PEN)).not.toBeChecked();
  await expect(fam.getByLabel(WRN)).not.toBeChecked();
  await fam.getByLabel(PEN).check();
  await fam.getByLabel(WRN).check();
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
  await again.getByLabel(PEN).uncheck();
  await again.getByLabel(WRN).uncheck();
  await again.getByRole('button', { name: 'Save' }).click();
  await expect(fold(page, 'penalty')).toHaveCount(0);
  await goTab(page, 'Today');
  await expect(page.getByRole('heading', { name: 'Penalties' })).toHaveCount(0);
});

test('E2E-254 the weekly review shows points lost and warnings when on, and, after turning both off, only what that week had (the warning)', async ({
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
  await fam.getByLabel(PEN).uncheck();
  await fam.getByLabel(WRN).uncheck();
  await fam.getByRole('button', { name: 'Save' }).click();
  await open();
  // This week had a warning but no penalty: only the warnings stay, and the − column is gone.
  await expect(page.getByText('Points earned')).toBeVisible();
  await expect(page.getByText('Points lost (penalties)')).toHaveCount(0);
  await expect(page.getByText('Warnings', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Warnings for' })).toBeVisible();
  await expect(page.locator('.rv-table thead th')).toHaveCount(4);
});

test('E2E-256 the weekly review of a family without penalties and warnings leaves them out', async ({
  page,
}) => {
  await startFamily(page, { child: 'Robin', penalties: false, warnings: false });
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

/** Takes the parent tour and returns the titles of its steps, checking "Step n of N". */
async function tourTitles(page, total) {
  await page
    .getByRole('region', { name: 'Tour offer' })
    .getByRole('button', { name: 'Take the tour' })
    .click();
  const caption = page.locator('.tour-caption');
  const titles = [];
  for (let n = 1; n <= total; n++) {
    await expect(caption).toContainText(`Step ${n} of ${total}`);
    titles.push(await caption.locator('h3').textContent());
    if (n < total) await caption.getByRole('button', { name: 'Next' }).click();
  }
  return titles;
}

test('E2E-255 the parent tour skips the warning and penalty steps while both are off', async ({
  page,
}) => {
  await startFamily(page, { penalties: false, warnings: false });
  expect(await tourTitles(page, 6)).toEqual([
    'Earning points',
    'Weekly challenges',
    'Rewards',
    'History and undo',
    'Settings',
    "Your child's phone",
  ]);
});

test('E2E-257 with only warnings on, Today has warning buttons and no Penalties section', async ({
  page,
}) => {
  await startFamily(page, { penalties: false, warnings: true });
  await expect(page.getByRole('button', { name: WARN }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Penalties' })).toHaveCount(0);
  await goTab(page, 'Settings');
  await expect(fold(page, 'target')).toBeVisible();
  await expect(fold(page, 'penalty')).toHaveCount(0);
  const fam = await openFold(page, 'fam');
  await expect(fam.getByLabel(PEN)).not.toBeChecked();
  await expect(fam.getByLabel(WRN)).toBeChecked();
});

test('E2E-258 with only penalties on, Today has the Penalties section and no warning buttons', async ({
  page,
}) => {
  await startFamily(page, { penalties: true, warnings: false });
  await expect(page.getByRole('heading', { name: 'Penalties' })).toBeVisible();
  await expect(page.getByRole('button', { name: WARN })).toHaveCount(0);
  await goTab(page, 'Settings');
  await expect(fold(page, 'penalty')).toBeVisible();
  const fam = await openFold(page, 'fam');
  await expect(fam.getByLabel(PEN)).toBeChecked();
  await expect(fam.getByLabel(WRN)).not.toBeChecked();
});

test('E2E-259 the parent tour has 7 steps with only warnings on: the warning step, not the penalty one', async ({
  page,
}) => {
  await startFamily(page, { penalties: false, warnings: true });
  const titles = await tourTitles(page, 7);
  expect(titles).toContain('Warnings');
  expect(titles).not.toContain('Penalties');
});

test('E2E-260 the parent tour has 7 steps with only penalties on: the penalty step, not the warning one', async ({
  page,
}) => {
  await startFamily(page, { penalties: true, warnings: false });
  const titles = await tourTitles(page, 7);
  expect(titles).toContain('Penalties');
  expect(titles).not.toContain('Warnings');
});
