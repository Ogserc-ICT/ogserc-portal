// Light and dark themes (D-129, D-135).

/**
 * On since the redesign's last slice (D-145). The site is dark by default, whatever the device's
 * setting (owner, D-146): the server renders `data-theme="dark"`, so it is dark without JavaScript
 * too; the theme script applies a saved "light" before the first paint; the switch sits in the
 * header bar. Setting it to false makes the site light for everyone again (no script, no switch),
 * a quick way back if a dark page ever turns out unreadable.
 */
export const DARK_THEME_LIVE = true

/** The visitor's choice, kept in localStorage: 'light' or 'dark'. No entry means the default, dark (D-146). */
export const THEME_STORAGE_KEY = 'ogserc-theme'

export type Theme = 'light' | 'dark'

export const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark'

/**
 * Runs in <head> before the first paint, so a saved choice never flashes the other theme. A fixed
 * string with no user input; it joins the splash script on Step 12's CSP list (D-038). Storage is
 * read inside try/catch: if it is blocked, the site simply stays dark.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}})()`
