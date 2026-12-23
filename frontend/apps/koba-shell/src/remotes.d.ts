// Types of the modules loaded at runtime by Module Federation: the shell never reads the remotes' sources.
declare module 'mfe-wallet/Routes' {
  export const remoteRoutes: import('@angular/router').Routes;
}
declare module 'mfe-wallet/AdminRoutes' {
  export const adminRoutes: import('@angular/router').Routes;
}
declare module 'mfe-transactions/Routes' {
  export const remoteRoutes: import('@angular/router').Routes;
}
declare module 'mfe-transactions/AdminRoutes' {
  export const adminRoutes: import('@angular/router').Routes;
}
