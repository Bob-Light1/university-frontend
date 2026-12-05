/**
 * @file NavItemsContext.jsx
 * @description The navigation entries a signed-in user can actually open, as
 * AppShell computed them — entitlement filtering, permission filtering, badges
 * and runtime links (first child, campus id) included.
 *
 * Pages inside the shell (the "Your space" card of the dashboards) read them
 * here instead of declaring a second list: a feature switched off for a campus
 * disappears from the card exactly when it disappears from the drawer.
 */
import { createContext, useContext, useMemo } from 'react';

const NavItemsContext = createContext([]);

/** Provided by AppShell around its routed content. */
export function NavItemsProvider({ items, children }) {
  return <NavItemsContext.Provider value={items}>{children}</NavItemsContext.Provider>;
}

/**
 * Visible regular entries, groups flattened and dividers dropped, in drawer order.
 * @returns {Array<{ link: string, label: string, icon?: Function, space?: string, badge?: string, disabled?: boolean }>}
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useVisibleNavItems() {
  const items = useContext(NavItemsContext);
  return useMemo(() => items.flatMap((item) => {
    if (item.type === 'divider') return [];
    if (item.type === 'group') return item.items ?? [];
    return [item];
  }), [items]);
}
