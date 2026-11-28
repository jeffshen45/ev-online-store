
/*
 * Shared HTTP communication with the Spring Boot backend.
 * Credentials are included so session-based authentication works.
 */

export async function apiRequest(path, options = {}) {

    const response = await fetch(path, {
        ...options,

        credentials: 'include',

        headers: {
            ...(options.body
                ? { 'Content-Type': 'application/json' }
                : {}),

            ...(options.headers || {})
        }
    })

    const responseText = await response.text()

    let data = null

    if (responseText) {
        try {
            data = JSON.parse(responseText)
        } catch {
            data = responseText
        }
    }

    if (!response.ok) {
        const message =
            typeof data === 'object' && data !== null
                ? data.error || data.message
                : null

        throw new Error(
            message || `Request failed (${response.status})`
        )
    }

    return data
}


/*
 * Retrieves vehicles using any combination of filters.
 */
export async function getVehicles(filters = {}) {

    const params = new URLSearchParams()

    Object.entries(filters).forEach(([key, value]) => {

        if (value !== '' && value !== null && value !== undefined) {
            params.set(key, value)
        }

    })

    return apiRequest(`/api/vehicles/search?${params.toString()}`)
}
