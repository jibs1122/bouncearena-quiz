import { Children, isValidElement, type ReactNode } from 'react';

/** Today in Melbourne as YYYY-MM-DD. */
function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Australia/Melbourne',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** A sale with no end date stays live until the monthly run rewrites the section. */
function isLive(ends: unknown): boolean {
  if (ends === undefined) return true;
  return typeof ends === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ends) && ends >= todayIso();
}

/** One sale in the deals post. Renders nothing once its end date, if it has one, has passed. */
export function Deal({ ends, children }: { brand?: string; ends?: string; children: ReactNode }) {
  return isLive(ends) ? <>{children}</> : null;
}

/**
 * Wraps the <Deal> blocks in the deals post. Shows when the sales were checked, and says so
 * plainly when every sale has ended. The post revalidates daily, so ended sales drop off
 * within a day.
 */
export function LiveDeals({ checked, children }: { checked: string; children?: ReactNode }) {
  const live = Children.toArray(children).filter(
    (child) => isValidElement<{ ends?: unknown }>(child) && isLive(child.props.ends),
  );
  return (
    <>
      <p>We last checked brand sites on {checked} and check on the 1st of each month.</p>
      {live.length > 0 ? live : <p>No trampoline sale is running right now.</p>}
    </>
  );
}
