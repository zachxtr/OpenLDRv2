export async function authenticateAdmin() {
    try {

        const formData = new URLSearchParams();
        formData.append("client_id", import.meta.env.VITE_KEYCLOAK_CLIENT_ID);
        formData.append("client_secret", import.meta.env.VITE_KEYCLOAK_CLIENT_SECRET);
        formData.append("grant_type", "client_credentials");

        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/auth/token`, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: formData.toString(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error(`REST client error: ${error}`);
        throw error;
    }
}