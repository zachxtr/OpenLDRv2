import {isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration,} from "react-router";

import stylesheet from "./app.css?url";
import {SidebarProvider} from "./components/ui/sidebar";
import LeftNav from "./components/left-nav";
import {Toaster} from "~/components/ui/toaster";
import Keycloak from "~/keycloak";
import {ReactKeycloakProvider} from "@react-keycloak/web";

export const links = () => [
    {rel: "preconnect", href: "https://fonts.googleapis.com"},
    {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
    },
    {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
    },
    {rel: "stylesheet", href: stylesheet},
];

export function Layout({children}: { children: React.ReactNode }) {
    return (
        <html lang="en" className="light" suppressHydrationWarning>
        <head>
            <meta charSet="utf-8"/>
            <meta name="viewport" content="width=device-width, initial-scale=1"/>
            <Meta/>
            <Links/>
        </head>
        <body>
        <ReactKeycloakProvider
            authClient={Keycloak}
            initOptions={{onLoad: "login-required"}}
        >
            <SidebarProvider defaultOpen={true}>
                <LeftNav/>
                {children}
                {/* <SidebarTrigger /> */}
                <ScrollRestoration/>
                <Scripts/>
                <Toaster/>
            </SidebarProvider>
        </ReactKeycloakProvider>
        </body>
        </html>
    );
}

export default function App() {
    return <Outlet/>;
}

