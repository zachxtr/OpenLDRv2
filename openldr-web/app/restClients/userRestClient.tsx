export async function createUser(user, token) {

    user['temporaryPassword'] = 12345

    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/user/create`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(user),
        });

        if (!response.ok) {
            throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
        }

        return await response.text();
    } catch (error) {
        console.error(`REST client error: ${error}`);
        throw error;
    }
}

export async function getAllUsers(token) {
    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/user`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            }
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

export async function updateUser(userId, user, token) {

    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/user/update/${userId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(user),
        });

        if (!response.ok) {
            throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
        }

        return await response.text();
    } catch (error) {
        console.error(`REST client error: ${error}`);
        throw error;
    }
}

export async function deleteUser(userId, token) {

    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/user/delete/${userId}`, {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
        }

        return await response.text();
    } catch (error) {
        console.error(`REST client error: ${error}`);
        throw error;
    }
}