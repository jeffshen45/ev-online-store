
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'

import '../styles/auth.css'


function Register() {

    const { register } = useAuth()

    const navigate = useNavigate()


    const [form, setForm] = useState({

        username: '',
        email: '',
        password: '',
        address: ''

    })


    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)


    function handleChange(event) {

        const { name, value } = event.target

        setForm(current => ({
            ...current,
            [name]: value
        }))

    }


    async function handleSubmit(event) {

        event.preventDefault()

        setError('')
        setSubmitting(true)

        try {

            const result = await register(form)

            // Registration does not automatically log the customer in.
            navigate('/login', {

                replace: true,

                state: {
                    success: result.message ||
                        'Registration successful! Please sign in.'
                }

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

                    <p className="eyebrow">JOIN EV STORE</p>

                    <h1>Create Account</h1>

                    <p>
                        Create an account to purchase vehicles
                        and schedule test drives.
                    </p>

                </div>


                {error && (

                    <div className="auth-error">
                        {error}
                    </div>

                )}


                <form onSubmit={handleSubmit}>


                    <div className="auth-field">

                        <label htmlFor="username">
                            Username
                        </label>

                        <input
                            id="username"
                            name="username"
                            type="text"
                            value={form.username}
                            onChange={handleChange}
                            placeholder="Choose a username"
                            autoComplete="username"
                            required
                        />

                    </div>


                    <div className="auth-field">

                        <label htmlFor="email">
                            Email Address
                        </label>

                        <input
                            id="email"
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={handleChange}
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
                            name="password"
                            type="password"
                            value={form.password}
                            onChange={handleChange}
                            placeholder="Create a password"
                            autoComplete="new-password"
                            required
                        />

                    </div>


                    <div className="auth-field">

                        <label htmlFor="address">
                            Address
                            <span className="optional-label">
                                Optional
                            </span>
                        </label>

                        <input
                            id="address"
                            name="address"
                            type="text"
                            value={form.address}
                            onChange={handleChange}
                            placeholder="Enter your address"
                            autoComplete="street-address"
                        />

                        <small>
                            Your address can be used for at-home
                            test-drive bookings.
                        </small>

                    </div>


                    <button
                        type="submit"
                        className="button button-primary auth-submit"
                        disabled={submitting}
                    >
                        {submitting ? 'Creating Account...' : 'Create Account'}
                    </button>

                </form>


                <div className="auth-footer">

                    <p>
                        Already have an account?
                        {' '}
                        <Link to="/login">
                            Sign In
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

export default Register
