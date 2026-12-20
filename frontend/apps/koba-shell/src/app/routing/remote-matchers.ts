import { UrlMatcher } from '@angular/router';

/**
 * Matches a URL whose first segment is one of `segments`, without consuming it: the remote's own routes keep
 * declaring the full path (`wallet`, `operation`...), so the public URLs are the same as before the split and
 * the remote is only downloaded when one of its URLs is visited.
 */
export function remoteOwns(...segments: readonly string[]): UrlMatcher {
  return (url) => (url.length > 0 && segments.includes(url[0].path) ? { consumed: [] } : null);
}
