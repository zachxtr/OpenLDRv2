import { index, route, type RouteConfig } from '@react-router/dev/routes';

export default [
    route('/', 'routes/protected-route.tsx', [
        index('routes/dashboard.tsx'),
        route('users', 'routes/users/users-view.tsx'),
        route('users-create', 'routes/users/users-create.tsx'),
        route('data-feeds', 'routes/data-feeds/data-feeds-view.tsx'),
        route('data-feeds-create', 'routes/data-feeds/data-feeds-create.tsx'),
        route('data-entry', 'routes/data-entry.tsx'),
        route('settings', 'routes/settings.tsx'),
    ]),
    // Catch-all route for unmatched URLs (404)
    route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;

export const routes = {
    dashboard: '/',
    users: '/users',
    ['users-create']: '/users-create',
    facilities: '/settings/facilities',
    ['facilities-create']: '/facilities-create',
    plugins: '/plugins',
    ['plugins-create']: '/plugins-create',
    projects: '/settings/projects',
    ['projects-create']: '/projects-create',
    ['use-cases']: '/settings/use-cases',
    ['use-cases-create']: '/use-cases-create',
    ['data-feeds']: '/data-feeds',
    ['data-feeds-create']: '/data-feeds-create',
    dataEntry: '/data-entry',
    settings: '/settings',
} as const;