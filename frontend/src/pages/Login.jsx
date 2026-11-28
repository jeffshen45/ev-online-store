
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'

import '../styles/auth.css'


function Login() {

    const { login } = useAuth()

    const navigate = useNavigate()
    const location = useLocation()

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')

    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)


    const success = location.state?.success || ''


    async function handleSubmit(event) {

        event.preventDefault()

        setError('')
        setSubmitting(true)

        try {

            await login({
                email,
                password
            })

            // Return to the page the customer originally requested.
            const destination =
                location.state?.from?.pathname || '/'

            navigate(destination, {
                replace: true
            })

        } catch (err) {

            setError(err.message)

        } finally {

            setSubmitting(false)

        }

    }


    return (

        <main className="page-container auth-page">

            <div className="auth-card">

                <div className="auth-heading">

                    <p className="eyebrow">WELCOME BACK</p>

                    <h1>Sign In</h1>

                    <p>
                        Sign in to access your EV Store account.
                    </p>

                </div>


                {success && (

                    <div className="auth-success">
                        {success}
                    </div>

                )}


                {error && (

                    <div className="auth-error">
                        {error}
                    </div>

                )}


                <form onSubmit={handleSubmit}>

                    <div className="auth-field">

                        <label htmlFor="email">
                            Email Address
                        </label>

                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={event => setEmail(event.target.value)}
                            placeholder="Enter your email"
                            autoComplete="email"
                            required
                        />

                    </div>


                    <div className="auth-field">

                        <label htmlFor="password">
                            Password
                        </label>

                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={event => setPassword(event.target.value)}
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            required
                        />

                    </div>


                    <button
                        type="submit"
                        className="button button-primary auth-submit"
                        disabled={submitting}
                    >
                        {submitting ? 'Signing In...' : 'Sign In'}
                    </button>

                </form>


                <div className="auth-footer">

                    <p>
                        Don't have an account?
                        {' '}
                        <Link to="/register">
                            Create an account
                        </Link>
                    </p>

                    <Link to="/" className="auth-back-link">
                        Back to Store
                    </Link>

                </div>

            </div>

        </main>

    )

}

export default Login
