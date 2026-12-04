import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// only admin can open page. Takes users without permission back.

function RequireAdmin({ children }) {
    const { user, loading } = useAuth()
    const location = useLocation()

    if (loading) {
        return (
            <main className="page-container">
                <p>Checking your session...</p>
            </main>
        )
    }

    if (!user) {
        return (
            <Navigate
                to="/login"
                state={{ from: location }}
                replace
            />
        )
    }

    if (!user.admin) {
        return (
            <main className="page-container">
                <h1>Administrator access required</h1>
                <p>Your account is not allowed to manage the store.</p>
                <Link to="/" className="button button-secondary">
                    Back to Home
                </Link>
            </main>
        )
    }

    return children
}

export default RequireAdmin
