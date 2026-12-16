import { expect, test, type Page } from '@playwright/test'

// Each journey reads the site through its accessibility tree, the way an
// agent does: roles, names and structure, never pixels. The snapshots are
// partial on purpose: they pin the structure an agent relies on, not content
// that changes with every article or release. A failure names its journey
// and shows the part of the tree that differs.

const browserErrors = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  // The reader counts are a file the server refreshes (ADR-014): the dev
  // server has none, and a 404 would count as a browser error.
  await page.route('**/stats/readers.json', (route) =>
    route.fulfill({ json: { updatedAt: '2026-01-01T00:00:00Z', readers: {} } }),
  )
  const errors: string[] = []
  browserErrors.set(page, errors)
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
})

test.afterEach(({ page }) => {
  expect(browserErrors.get(page), 'browser errors during the journey').toEqual(
    [],
  )
})

test.describe('journey: home page', () => {
  test('shows the navigation, the identity and the overview', async ({
    page,
  }) => {
    await page.goto('/')

    await expect(page.getByRole('banner'), 'home: top bar')
      .toMatchAriaSnapshot(`
      - navigation "Navigation principale":
        - list:
          - listitem:
            - link "Accueil"
          - listitem:
            - link "Projets"
          - listitem:
            - link "Écrits"
          - listitem:
            - link "À propos"
          - listitem:
            - link "Contact"
      - button "Changer de langue"
      - button "Demander le CV complet"
    `)
    await expect(page.getByRole('main'), 'home: identity and overview')
      .toMatchAriaSnapshot(`
      - region /[Qq]uentin [Ll]ecoq/:
        - heading /[Qq]uentin [Ll]ecoq/ [level=1]
        - navigation "Raccourcis":
          - link "Voir les projets"
          - link "Lire les écrits"
          - link "En apprendre plus sur moi"
      - region "Aperçu du portfolio"
      - region "Contact"
    `)
    await expect(page.getByRole('contentinfo'), 'home: footer')
      .toMatchAriaSnapshot(`
      - navigation "Informations légales"
      - navigation "Liens externes"
    `)
  })
})

test.describe('journey: switch from French to English', () => {
  test('offers both languages and lands on the English home', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Changer de langue' }).click()

    await expect(
      page.getByRole('listbox', { name: 'Changer de langue' }),
      'language: menu',
    ).toMatchAriaSnapshot(`
      - listbox "Changer de langue":
        - listitem:
          - option "Français" [selected]
        - listitem:
          - option "English"
    `)

    await page.getByRole('option', { name: 'English' }).click()
    await expect(page, 'language: English URL').toHaveURL(/\/en\/$/)
    await expect(page.locator('html'), 'language: document').toHaveAttribute(
      'lang',
      'en-US',
    )
    await expect(page.getByRole('banner'), 'language: English top bar')
      .toMatchAriaSnapshot(`
      - navigation "Main navigation"
      - button "Change language"
      - button "Request the full résumé"
    `)
  })
})

test.describe('journey: blog index', () => {
  test('offers search, filters and sort, and shows an empty search', async ({
    page,
  }) => {
    await page.goto('/blog/')

    await expect(page.getByRole('main'), 'blog index: structure')
      .toMatchAriaSnapshot(`
      - heading "Écrits" [level=1]
      - region "Tous les articles":
        - search:
          - group "Filtrer par type"
          - searchbox "Rechercher un article"
          - button /^Trier par date de publication/
        - list "Catalogue des écrits":
          - listitem
    `)

    await page
      .getByRole('searchbox', { name: 'Rechercher un article' })
      .fill('zzz-no-article-matches-this')
    await expect(
      page.getByText('Aucun article ne correspond à ces critères.'),
      'blog index: empty search result',
    ).toBeVisible()
    await expect(
      page.getByRole('list', { name: 'Catalogue des écrits' }),
    ).toHaveCount(0)
  })
})

test.describe('journey: read an article', () => {
  test('opens an article from the catalogue', async ({ page }) => {
    await page.goto('/blog/')
    await page
      .getByRole('list', { name: 'Catalogue des écrits' })
      .getByRole('link')
      .first()
      .click()

    await expect(page, 'article: URL').toHaveURL(/\/blog\/[^/]+\/$/)
    await expect(page.getByRole('main'), 'article: structure')
      .toMatchAriaSnapshot(`
      - article:
        - heading [level=1]
        - heading [level=2]
        - navigation "Navigation entre les articles"
    `)
  })
})

test.describe('journey: projects index', () => {
  test('lists the projects and their latest releases', async ({ page }) => {
    await page.goto('/projects/')

    await expect(page.getByRole('main'), 'projects index: structure')
      .toMatchAriaSnapshot(`
      - heading "Projets" [level=1]
      - region "Tous les projets":
        - list "Catalogue des projets":
          - listitem
      - region /sorties d.atelier/:
        - table "Dernières sorties publiques"
    `)
  })
})

test.describe('journey: project sheet', () => {
  test('walks through the choices of a project', async ({ page }) => {
    await page.goto('/projects/qbit-ops/')

    const choices = page.getByRole('group', { name: 'Les choix' })
    const previous = choices.getByRole('button', { name: 'Choix précédent' })
    const next = choices.getByRole('button', { name: 'Choix suivant' })
    await expect(previous, 'choices: the first one shows').toBeDisabled()
    const total = await choices
      .locator('[aria-roledescription="slide"]')
      .count()
    for (let index = 2; index <= total; index += 1) {
      await next.click()
      await expect(
        choices.locator(`[aria-label="${index} sur ${total}"]`),
        `choices: the choice ${index} shows`,
      ).toBeInViewport({ ratio: 0.9 })
    }
    await expect(previous, 'choices: a way back').toBeEnabled()
    await expect(next, 'choices: the end of the track').toBeDisabled()
    await expect(next, 'choices: the focus stays on the paddle').toBeFocused()
  })
})

test.describe('journey: activity page', () => {
  test('lists every public release with a way back', async ({ page }) => {
    await page.goto('/activity/')

    await expect(page.getByRole('main'), 'activity: structure')
      .toMatchAriaSnapshot(`
      - link "Retour aux projets"
      - heading /Sorties d.atelier/ [level=1]
      - region "Toutes les sorties publiques":
        - search:
          - group "Filtrer par projet"
        - table "Catalogue des sorties"
    `)
  })
})

test.describe('journey: résumé request', () => {
  test('opens the request form and closes it without sending', async ({
    page,
  }) => {
    await page.goto('/')
    const trigger = page.getByRole('button', { name: 'Demander le CV complet' })
    await trigger.click()

    const dialog = page.getByRole('dialog', { name: 'Recevoir le CV complet' })
    await expect(dialog, 'résumé request: form').toMatchAriaSnapshot(`
      - dialog "Recevoir le CV complet":
        - heading "Recevoir le CV complet" [level=2]
        - button "Fermer le formulaire"
        - textbox "Nom ou organisation (facultatif)"
        - textbox "E-mail de réponse *"
        - textbox "Pourquoi souhaitez-vous le recevoir ? *"
        - paragraph:
          - link "Confidentialité"
        - button "Préparer la demande"
    `)

    await dialog.getByRole('button', { name: 'Fermer le formulaire' }).click()
    await expect(dialog, 'résumé request: closed').toBeHidden()
    await expect(
      trigger,
      'résumé request: focus back on the trigger',
    ).toBeFocused()
  })
})
