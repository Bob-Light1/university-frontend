import { Navigate, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Loader from '../components/Loader';
import Contact from '../client/components/contact/Contact';
import { SHOWCASE_PREVIEW } from '../config/showcaseConstants';

// Lazy layouts & pages
const Client          = lazy(() => import('../client/Client'));
const Home            = lazy(() => import('../client/components/home/Home'));
const Login           = lazy(() => import('../client/components/login/Login'));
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
