export async function createFacility(facility, token) {
    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/facility/create`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: facility ? JSON.stringify(facility) : undefined,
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

export async function getAllFacilities(token) {
    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/facility`, {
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

export async function updateFacility(facilityId, facility, token) {

    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/facility/update/${facilityId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(facility),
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

export async function deleteFacility(facilityId, token) {

    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/facility/delete/${facilityId}`, {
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