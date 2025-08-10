import {useKeycloak} from '@react-keycloak/web';

export function useAuthToken() {
    const {keycloak} = useKeycloak();
    
    return {
        token: keycloak.token,
        isAuthenticated: keycloak.authenticated,
        refreshToken: () => keycloak.updateToken(30),
    };
} 