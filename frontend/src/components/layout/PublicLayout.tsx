import { Outlet } from 'react-router';
import { PublicNav } from './PublicNav';
import { PublicFooter } from './PublicFooter';
import { SmoothScroll } from './SmoothScroll';

export function PublicLayout() {
  return (
    <>
      <SmoothScroll />
      <PublicNav />
      {/* Holds the footer below the fold while a page loads, so it never jumps into view. */}
      <main className="min-h-svh">
        <Outlet />
      </main>
      <PublicFooter />
    </>
  );
}
