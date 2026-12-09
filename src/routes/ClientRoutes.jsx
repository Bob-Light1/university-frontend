import { Navigate, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Loader from '../components/Loader';
import Contact from '../client/components/contact/Contact';
import { SHOWCASE_PREVIEW } from '../config/showcaseConstants';

// Lazy layouts & pages
const loadClient      = () => import('../client/Client');
const loadHome        = () => import('../client/components/home/Home');
const loadLogin       = () => import('../client/components/login/Login');
const Client          = lazy(loadClient);
const Home            = lazy(loadHome);
const Login           = lazy(loadLogin);

/*
 * The public entry pages sit under the shell's own lazy layout, so `lazy()`
 * alone fetches them in sequence: the page chunk is requested only once the
 * shell has downloaded, run and rendered its outlet. On the landing URL both
 * fetches start together, as soon as this bundle runs — the module cache
 * hands `lazy()` the same promises. Measured with scripts/home-perf-qa.cjs.
 */
const ENTRY_PRELOADS = Object.freeze({ '/': loadHome, '/login': loadLogin });
const preloadEntry = typeof window === 'undefined' ? null : ENTRY_PRELOADS[window.location.pathname];
if (preloadEntry) {
  // One task later: the translation requests i18n.js starts while this bundle
  // runs leave in a microtask, so they go first instead of queuing behind the
  // ~40 chunk requests (common.json waited 4 s on "Fast 3G"). A failed preload
  // is reported where it matters: by `lazy()`, on render.
  setTimeout(() => {
    loadClient().catch(() => {});
    preloadEntry().catch(() => {});
  }, 0);
}
const PreRegistration = lazy(() => import('../client/components/preRegistration/PreRegistration'));
// Framed by the ADMIN showcase screen; renders the public shell itself.
const ShowcasePreview = lazy(() => import('../client/components/home/ShowcasePreview'));

export const clientRoutes = (
  <>
    {/* Live preview of the home page, framed by /admin/showcase. Outside the
        "/" layout: it renders the shell around its own preview payload. */}
    <Route
      path={SHOWCASE_PREVIEW.PATH}
      element={
        <Suspense fallback={<Loader />}>
          <ShowcasePreview />
        </Suspense>
      }
    />

    <Route
      path="/"
      element={
        <Suspense fallback={<Loader />}>
          <Client />
        </Suspense>
      }
    >
      <Route
        index
        element={
          <Suspense fallback={<Loader />}>
            <Home />
          </Suspense>
        }
      />
      <Route
        path="login"
        element={
          <Suspense fallback={<Loader />}>
            <Login />
          </Suspense>
        }
      />
      
      {/* The campus list now lives on the home page, with its portal links. */}
      <Route path="allcampus" element={<Navigate to="/#campuses" replace />} />

      <Route
        path="contact"
        element={
          <Suspense fallback={<Loader />}>
            <Contact />
          </Suspense>
        }
      />

      {/* Legacy partner pre-registration — /register?ref=PARTNER_CODE now
          redirects to the public portal short link /r/{CODE} (funnel consolidated). */}
      <Route
        path="register"
        element={
          <Suspense fallback={<Loader />}>
            <PreRegistration />
          </Suspense>
        }
      />
    </Route>
  </>
);
