import {useKeycloak} from '@react-keycloak/web';
import {Outlet} from 'react-router';
import {useEffect} from 'react';

export default function ProtectedRoute() {
    const {keycloak, initialized} = useKeycloak();

    useEffect(() => {
        if (initialized && !keycloak.authenticated) {
            keycloak.login();
        }
    }, [initialized, keycloak.authenticated, keycloak]);

    if (!initialized) {
        return <div className="flex items-center justify-center h-screen">
            <div className="text-lg">Loading...</div>
        </div>;
    }

    if (!keycloak.authenticated) {
        return <div className="flex items-center justify-center h-screen">
            <div className="text-lg">Redirecting to login...</div>
        </div>;
    }

    return <Outlet/>;
} 