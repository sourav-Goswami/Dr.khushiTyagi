import { Link, isRouteErrorResponse, useRouteError } from 'react-router';
import { Button } from '@/components/ui/Button';
import { useMessages } from '@/i18n';

export function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  const m = useMessages().routeError;
  return (
    <div className="grain grid min-h-screen place-items-center bg-ink px-6 text-center text-paper">
      <div>
        <div className="font-display text-[96px] leading-none text-brass">{notFound ? '404' : m.oops}</div>
        <p className="mt-4 text-paper/70">{notFound ? m.notFound : m.error}</p>
        <Link to="/" className="mt-8 inline-block">
          <Button variant="brass">{m.back}</Button>
        </Link>
      </div>
    </div>
  );
}
