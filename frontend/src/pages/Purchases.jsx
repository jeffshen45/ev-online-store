import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { apiRequest } from '../services/api'
import '../styles/store-pages.css'
import '../styles/purchases.css'

function formatCurrency(value) {
    let numeric = 0
    if (value) {
        numeric = Number(value)
    }
    return new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD'
    }).format(numeric)
}

function formatDate(value) {
    if (!value) {
        return 'Not available'
    }

    return new Date(value).toLocaleString('en-CA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
    })
}

function Purchases() {
    const { user } = useAuth()
    const location = useLocation()

    const [purchases, setPurchases] = useState([])
    const [reminders, setReminders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    let successMessage = ''
    if (location.state && location.state.success) {
        successMessage = location.state.success
    }

    useEffect(() => {
        async function loadData() {
            setLoading(true)
            setError('')

            try {
                const purchaseData = await apiRequest('/api/purchases')
                if (Array.isArray(purchaseData)) {
                    setPurchases(purchaseData)
                } else {
                    setPurchases([])
                }

                if (user && user.id) {
                    try {
                        const reminderData = await apiRequest(`/api/maintenance/reminders/${user.id}`)
                        if (Array.isArray(reminderData)) {
                            setReminders(reminderData)
                        }
                    } catch (e) {
                        // Soft-fail for reminders so purchase history still shows
                    }
                }
            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        loadData()
    }, [user])

    // PB 19: re-check reminders every 5 seconds while the page is open,
    // so a newly due service reminder shows up without refreshing
    useEffect(() => {
        if (!user || !user.id) {
            return
        }

        const timer = setInterval(async () => {
            try {
                const reminderData = await apiRequest(`/api/maintenance/reminders/${user.id}`)
                if (Array.isArray(reminderData)) {
                    setReminders(reminderData)
                }
            } catch (e) {
                // ignore, try again on the next tick
            }
        }, 5000)

        return () => clearInterval(timer)
    }, [user])

    if (loading) {
        return (
            <main className="page-container">
                <p>Loading purchase history...</p>
            </main>
        )
    }

    return (
        <main className="page-container purchases-page">
            <div className="purchases-header">
                <div>
                    <p className="eyebrow">YOUR ACCOUNT</p>
                    <h1>Purchase History</h1>
                    <p>
                        View your previously purchased vehicles, payment details, and maintenance service alerts.
                    </p>
                </div>

                <Link to="/vehicles" className="button button-secondary">
                    Browse Vehicles
                </Link>
            </div>

            {successMessage && (
                <div className="purchase-success">
                    {successMessage}
                </div>
            )}

            {error && (
                <div className="inventory-message error-message">
                    {error}
                </div>
            )}

            {/* PB 19: Maintenance Reminders Section */}
            {reminders.length > 0 && (
                <section className="maintenance-section">
                    <h2>Scheduled Maintenance & Service Alerts</h2>
                    <p className="subtitle">
                        Service reminders for the vehicles you've purchased, based on time since purchase and mileage.
                    </p>
                    <div className="reminder-grid">
                        {reminders.map((rem, index) => {
                            // field names match MaintenanceReminderResponse on the backend
                            let badgeClass = 'status-badge status-ok'
                            if (rem.urgency === 'DUE_NOW') {
                                badgeClass = 'status-badge status-due'
                            } else if (rem.urgency === 'UPCOMING') {
                                badgeClass = 'status-badge status-upcoming'
                            }

                            return (
                                <div key={`${rem.vehicleName}-${rem.serviceType}-${index}`} className="reminder-card">
                                    <span className={badgeClass}>
                                        {String(rem.urgency || '').replace('_', ' ')}
                                    </span>
                                    <span className="reminder-car-title">
                                        {rem.vehicleName}
                                    </span>
                                    <span className="reminder-service-name">
                                        {rem.serviceType}
                                    </span>
                                    <span className="reminder-meta">
                                        {rem.recommendation}
                                    </span>
                                    <span className="reminder-meta">
                                        Mileage: {Number(rem.currentMileage || 0).toLocaleString('en-CA')} km
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                </section>
            )}

            {!error && purchases.length === 0 && (
                <div className="empty-state">
                    <h2>No purchases yet</h2>
                    <p>
                        Once you purchase a vehicle, it will appear here.
                    </p>
                    <Link to="/vehicles" className="button button-primary">
                        Browse Vehicles
                    </Link>
                </div>
            )}

            {purchases.length > 0 && (
                <>
                    <div className="purchase-count">
                        {purchases.length} purchase record(s)
                    </div>

                    <div className="purchase-list">
                        {purchases.map(purchase => {
                            let paymentTypeLabel = 'Paid in Full'
                            if (purchase.paymentType === 'LOAN') {
                                paymentTypeLabel = 'Loan Financing'
                            }

                            let paymentDetailsLabel = 'Full payment'
                            if (purchase.paymentType === 'LOAN') {
                                paymentDetailsLabel = `${formatCurrency(purchase.monthlyPayment)} / month`
                            }

                            return (
                                <article className="purchase-card" key={purchase.id}>
                                    <div className="purchase-card-header">
                                        <div>
                                            <span className="purchase-id">
                                                Purchase #{purchase.id}
                                            </span>
                                            <h2>
                                                {purchase.modelYear} {purchase.make} {purchase.model}
                                            </h2>
                                        </div>

                                        <strong className="purchase-price">
                                            {formatCurrency(purchase.finalPrice)}
                                        </strong>
                                    </div>

                                    {purchase.vehicleId && (
                                        <div className="purchase-review-link">
                                            <Link
                                                to={`/vehicles/${purchase.vehicleId}`}
                                                className="button button-secondary"
                                            >
                                                View Vehicle & Reviews
                                            </Link>
                                        </div>
                                    )}

                                    <div className="purchase-details-grid">
                                        <div>
                                            <span>Purchase Date</span>
                                            <strong>{formatDate(purchase.purchasedAt)}</strong>
                                        </div>

                                        <div>
                                            <span>Mileage</span>
                                            <strong>
                                                {Number(purchase.mileage || 0).toLocaleString('en-CA')} km
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Payment Method</span>
                                            <strong>{paymentTypeLabel}</strong>
                                        </div>

                                        <div>
                                            <span>Payment Details</span>
                                            <strong>{paymentDetailsLabel}</strong>
                                        </div>
                                    </div>

                                    {purchase.paymentType === 'LOAN' && (
                                        <div className="purchase-loan-details">
                                            <h3>Financing Information</h3>
                                            <div className="purchase-specs-grid">
                                                <div>
                                                    <span>Down Payment</span>
                                                    <strong>{formatCurrency(purchase.downPayment)}</strong>
                                                </div>

                                                <div>
                                                    <span>Interest Rate</span>
                                                    <strong>{purchase.annualRate}%</strong>
                                                </div>

                                                <div>
                                                    <span>Loan Term</span>
                                                    <strong>{purchase.loanMonths} months</strong>
                                                </div>

                                                <div>
                                                    <span>Monthly Payment</span>
                                                    <strong>{formatCurrency(purchase.monthlyPayment)}</strong>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {purchase.selections && Object.keys(purchase.selections).length > 0 && (
                                        <div className="purchase-selections">
                                            <h3>Vehicle Specifications</h3>
                                            {Object.entries(purchase.selections).map(([category, value]) => (
                                                <div className="purchase-selection-row" key={category}>
                                                    <span>{category}</span>
                                                    <strong>{value}</strong>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </article>
                            )
                        })}
                    </div>
                </>
            )}
        </main>
    )
}

export default Purchases
