
import { NavLink, Routes, Route, Link } from 'react-router-dom'
import './App.css'

const navigation = [
    { name: 'Home', path: '/' },
    { name: 'Vehicles', path: '/vehicles' },
    { name: 'Test Drives', path: '/testdrive' },
    { name: 'Loan Calculator', path: '/loan-calculator' },
    { name: 'Cart', path: '/cart' }
]

function Home() {
    return (
        <main className="page-container">

            <section className="hero">
                <p className="eyebrow">ELECTRIC VEHICLE STORE</p>

                <h1>Find your next electric vehicle.</h1>

                <p className="hero-description">
                    Explore our selection of electric and hybrid vehicles.
                    Compare specifications, discover financing options,
                    and find the vehicle that's right for you.
                </p>

                <div className="hero-actions">
                    <Link to="/vehicles" className="button button-primary">
                        Browse Vehicles
                    </Link>

                    <Link to="/loan-calculator" className="button button-secondary">
                        Calculate Financing
                    </Link>
                </div>
            </section>

            <section className="features">

                <Link to="/vehicles" className="feature-card">
                    <h2>Vehicle Inventory</h2>
                    <p>
                        Browse our available vehicles and filter by
                        price, mileage, condition, and specifications.
                    </p>
                    <span>Explore inventory →</span>
                </Link>

                <Link to="/testdrive" className="feature-card">
                    <h2>Test Drives</h2>
                    <p>
                        Schedule a test drive at our dealership
                        or arrange home delivery.
                    </p>
                    <span>Book a test drive →</span>
                </Link>

                <Link to="/loan-calculator" className="feature-card">
                    <h2>Loan Calculator</h2>
                    <p>
                        Estimate monthly payments, total interest,
                        and your vehicle loan repayment schedule.
                    </p>
                    <span>Calculate payments →</span>
                </Link>

            </section>

        </main>
    )
}

function PlaceholderPage({ title }) {
    return (
        <main className="page-container">
            <h1>{title}</h1>
            <p>This page will be implemented next.</p>

            <Link to="/" className="button button-secondary">
                Back to Home
            </Link>
        </main>
    )
}

function App() {
    return (
        <div className="app">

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
                        <Link to="/login" className="sign-in-link">
                            Sign In
                        </Link>

                        <Link to="/register" className="button button-primary">
                            Register
                        </Link>
                    </div>

                </div>
            </header>

            <Routes>
                <Route path="/" element={<Home />} />

                <Route path="/vehicles" element={
                    <PlaceholderPage title="Vehicle Inventory" />
                } />

                <Route path="/vehicles/new" element={
                    <PlaceholderPage title="Add Vehicle" />
                } />

                <Route path="/vehicles/:id" element={
                    <PlaceholderPage title="Vehicle Details" />
                } />

                <Route path="/login" element={
                    <PlaceholderPage title="Sign In" />
                } />

                <Route path="/register" element={
                    <PlaceholderPage title="Create Account" />
                } />

                <Route path="/testdrive" element={
                    <PlaceholderPage title="Book a Test Drive" />
                } />

                <Route path="/cart" element={
                    <PlaceholderPage title="Your Cart" />
                } />

                <Route path="/checkout" element={
                    <PlaceholderPage title="Checkout" />
                } />

                <Route path="/purchases" element={
                    <PlaceholderPage title="Purchase History" />
                } />

                <Route path="/loan-calculator" element={
                    <PlaceholderPage title="Loan Calculator" />
                } />

                <Route path="*" element={
                    <PlaceholderPage title="Page Not Found" />
                } />
            </Routes>

            <footer className="site-footer">
                <p>EV Store © 2026. All rights reserved.</p>
            </footer>

        </div>
    )
}

export default App
