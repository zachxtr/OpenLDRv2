export async function createUseCase(useCase, token) {
    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/usecase/create`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(useCase),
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

export async function getAllUseCases(token, inEnabled = null) {

    let query = ''
    if(inEnabled !== null) {
        query = `?isEnabled=${inEnabled ? 1 : 0}`
    }

    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/usecase${query}`, {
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

export async function updateUseCase(useCaseId, useCase, token) {

    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/usecase/update/${useCaseId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(useCase),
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

export async function deleteUseCase(useCaseId, token) {

    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/usecase/delete/${useCaseId}`, {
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