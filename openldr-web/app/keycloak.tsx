import Keycloak from "keycloak-js";

// Validate environment variables
const keycloakUrl = import.meta.env.VITE_KEYCLOAK_URL;
const keycloakRealm = import.meta.env.VITE_KEYCLOAK_REALM;
const keycloakClientId = import.meta.env.VITE_KEYCLOAK_CLIENT_ID;

if (!keycloakUrl || !keycloakRealm || !keycloakClientId) {
    console.error('Missing Keycloak environment variables:', {
        url: keycloakUrl,
        realm: keycloakRealm,
        clientId: keycloakClientId
    });
}

const keycloak = new Keycloak({
    url: keycloakUrl,
    realm: keycloakRealm,
    clientId: keycloakClientId,
});

export default keycloak;