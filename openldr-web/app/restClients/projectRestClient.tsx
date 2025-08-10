export async function createProject(project, token) {
    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/project/create`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(project),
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

export async function getAllProjects(token, inEnabled = null) {

    let query = ''
    if(inEnabled !== null) {
        query = `?isEnabled=${inEnabled ? 1 : 0}`
    }

    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/project${query}`, {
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

export async function updateProject(projectId, project, token) {

    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/project/update/${projectId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(project),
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

export async function deleteProject(projectId, token) {

    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/v1/openldr/project/delete/${projectId}`, {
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