export async function manualDataEntry(body, facilityId, userId, token) {
    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/event/manual-data-entry`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
                "x-user-id": userId,
                "x-facility-id": facilityId,
            },
            body: JSON.stringify(body),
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