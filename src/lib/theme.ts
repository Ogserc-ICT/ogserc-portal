// Light and dark themes (D-129, D-135).

/**
 * Off until the redesign has moved every page onto the theme roles (docs/redesign-plan.md). While
 * false, the site is light for everyone: no theme script, no `theme-auto` class, no switch in the
 * header, so a dark device setting cannot show half-converted pages. /design-system still previews
 * both themes and the switch. Turn on in the redesign's last slice.
 */
export const DARK_THEME_LIVE = false

/** The visitor's choice, kept in localStorage: 'light' or 'dark'. No entry means "follow the device". */
export const THEME_STORAGE_KEY = 'ogserc-theme'

export type Theme = 'light' | 'dark'

export const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark'

/**
 * Runs in <head> before the first paint, so a saved choice never flashes the other theme. A fixed
 * string with no user input; it joins the splash script on Step 12's CSP list (D-038). Storage is
 * read inside try/catch: if it is blocked, the site simply follows the device setting.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}})()`
