
import { Navigate, useLocation } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'


function RequireAuth({ children }) {

    const { user, loading } = useAuth()

    const location = useLocation()


    // Wait until the initial session check finishes.
    if (loading) {

        return (
            <main className="page-container">
                <p>Checking your session...</p>
            </main>
        )

    }


    // Redirect unauthenticated customers to login.
    if (!user) {

        return (

            <Navigate
                to="/login"
                state={{ from: location }}
                replace
            />

        )

    }


    return children

}

export default RequireAuth
