/**
 * @file Client.jsx
 * @description Shared public shell with one footer and a focusable content target.
 */
import { Outlet } from 'react-router-dom';
import Navbar from './utility-components/navbar/Navbar';
import Footer from './utility-components/footer/Footer';

/**
 * Render public routes without leaking their presentation into role workspaces.
 * `children` replaces the routed page (the ADMIN live preview renders Home here).
 */
export default function Client({ children }) {
  // The shell fills the viewport so a short page (sign-in only) keeps its footer at the bottom.
  return <div className="product-shell"><Navbar /><main className="product-main" id="main-content" tabIndex={-1}>{children ?? <Outlet />}</main><Footer /></div>;
}
