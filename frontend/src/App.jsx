import { Link, Routes, Route } from 'react-router-dom'

import Navbar from './components/Navbar'
import RequireAuth from './components/RequireAuth'
import RequireAdmin from './components/RequireAdmin'
import ChatWidget from './components/ChatWidget'

import Vehicles from './pages/Vehicles'
import VehicleForm from './pages/VehicleForm'
import VehicleDetails from './pages/VehicleDetails'
import VehicleCompare from './pages/VehicleCompare'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Purchases from './pages/Purchases'

import Login from './pages/Login'
import Register from './pages/Register'

import './App.css'
import TestDrive from './pages/TestDrive.jsx'
import LoanCalculator from './pages/LoanCalculator.jsx'
import AdminReports from './pages/AdminReports.jsx'
import AdminInventory from './pages/AdminInventory.jsx'

import { Elements } from '@stripe/react-stripe-js'
import { stripePromise } from './stripe'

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
                        Browse available vehicles and filter by price,
                        mileage, condition, and specifications.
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
                        Estimate monthly payments and explore
                        different financing options.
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
            <Navbar />

            <Routes>
                <Route path="/" element={<Home />} />

                {/* Vehicle pages */}
                <Route path="/vehicles" element={<Vehicles />} />
				<Route
				    path="/vehicles/new"
				    element={
				        <RequireAdmin>
				            <VehicleForm />
				        </RequireAdmin>
				    }
				/>
                <Route path="/vehicles/:id" element={<VehicleDetails />} />

				<Route path="/vehicles/compare" element={<VehicleCompare />} />
				

                {/* Authentication pages */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Customer pages that require authentication */}
                <Route
                    path="/testdrive"
                    element={
                        <RequireAuth>
                            <TestDrive />
                        </RequireAuth>
                    }
                />

                <Route path="/cart" element={<Cart />} />

                <Route
                    path="/checkout"
                    element={
                        <RequireAuth>
							<Elements stripe={stripePromise}>
						    	<Checkout />
							</Elements>
                        </RequireAuth>
                    }
                />

                <Route
                    path="/purchases"
                    element={
                        <RequireAuth>
                            <Purchases />
                        </RequireAuth>
                    }
                />

                {/* Additional features */}
                <Route
                    path="/loan-calculator"
                    element={<LoanCalculator />}
                />

				<Route
				    path="/admin/reports"
				    element={
				        <RequireAdmin>
				            <AdminReports />
				        </RequireAdmin>
				    }
				/>

				<Route
				    path="/admin/inventory"
				    element={
				        <RequireAdmin>
				            <AdminInventory />
				        </RequireAdmin>
				    }
				/>
				
                <Route
                    path="*"
                    element={<PlaceholderPage title="Page Not Found" />}
                />
            </Routes>

            <ChatWidget />

			
            <footer className="site-footer">
                <p>EV Store © 2026. All rights reserved.</p>
            </footer>
        </div>
    )
}

export default App
