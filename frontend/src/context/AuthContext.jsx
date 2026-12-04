import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState
} from 'react'

import { apiRequest } from '../services/api'


const AuthContext = createContext(null)




export function AuthProvider({ children }) {

    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)


    // Check whether a customer already has an active session.
    const refreshUser = useCallback(async () => {

        try {

            const result = await apiRequest('/api/auth/status')

            const currentUser = result.loggedIn
                ? {
                    id: result.id,
                    username: result.username,
                    email: result.email,
					admin: result.admin === true
                }
                : null

            setUser(currentUser)

            return currentUser

        } catch {

            setUser(null)

            return null

        } finally {

            setLoading(false)

        }

    }, [])


    // Check authentication when the application first opens.
    useEffect(() => {

        refreshUser()

    }, [refreshUser])


    // Log in using the existing Spring Boot authentication endpoint.
    const login = useCallback(async (credentials) => {

		
        await apiRequest('/api/auth/login', {

            method: 'POST',

            body: JSON.stringify(credentials)

        })

        return await refreshUser()

    }, [refreshUser])


    // Register a new customer.
    const register = useCallback(async (details) => {

        return await apiRequest('/api/auth/register', {

            method: 'POST',

            body: JSON.stringify(details)

        })

    }, [])


    // Log out and invalidate the current session.
    const logout = useCallback(async () => {

        await apiRequest('/api/auth/logout', {
            method: 'POST'
        })

        setUser(null)

    }, [])


    return (

        <AuthContext.Provider value={{

            user,
            loading,

            login,
            register,
            logout,

            refreshUser

        }}>

            {children}

        </AuthContext.Provider>

    )

}


// Allows components to access authentication information.
export function useAuth() {

    return useContext(AuthContext)

}

