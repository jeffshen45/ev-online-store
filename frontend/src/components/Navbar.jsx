
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'


function Navbar() {

    const { user, logout } = useAuth()

    const navigate = useNavigate()

    const [error, setError] = useState('')


    async function handleLogout() {

        setError('')

        try {

            await logout()

            navigate('/')

        } catch (err) {

            setError(err.message)

        }

    }


    const navigation = [

        { name: 'Home', path: '/' },
        { name: 'Vehicles', path: '/vehicles' },
		
        { name: 'Test Drives', path: '/testdrive' },
        { name: 'Loan Calculator', path: '/loan-calculator' },
        { name: 'Cart', path: '/cart' }

    ]


    if (user) {

        navigation.push({
            name: 'Purchases',
            path: '/purchases'
        })

        navigation.push({
            name: 'Analytics',
            path: '/admin/reports'
        })

    }

	
	//	Accessing car inventory and analytics is admin-only
	if (user && user.admin) {

	    navigation.push({
	        name: 'Inventory',
	        path: '/admin/inventory'
	    })

	    navigation.push({
	        name: 'Analytics',
	        path: '/admin/reports'
	    })
	}
	

    return (

        <header className="site-header">

            <div className="navbar">

                <Link to="/" className="brand">
                    EV Store
                </Link>


                <nav className="navigation">

                    {navigation.map(item => (

                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === '/'}
                            className={({ isActive }) =>
                                isActive ? 'nav-link active' : 'nav-link'
                            }
                        >
                            {item.name}
                        </NavLink>

                    ))}

                </nav>


                <div className="account-links">

                    {user ? (

                        <>

                            <span className="welcome-user">
                                {user.username}
                            </span>

                            <button
                                className="button button-secondary"
                                onClick={handleLogout}
                            >
                                Sign Out
                            </button>

                        </>

                    ) : (

                        <>

                            <Link to="/login" className="sign-in-link">
                                Sign In
                            </Link>

                            <Link
                                to="/register"
                                className="button button-primary"
                            >
                                Register
                            </Link>

                        </>

                    )}

                </div>

            </div>

			

            {error && (
                <div className="navbar-error">
                    {error}
                </div>
            )}

        </header>

    )

}

export default Navbar
