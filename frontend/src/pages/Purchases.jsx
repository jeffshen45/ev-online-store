
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { apiRequest } from '../services/api'
import '../styles/store-pages.css'
import '../styles/purchases.css'


function formatCurrency(value) {

    return new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD'
    }).format(Number(value || 0))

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

    const location = useLocation()

    const [purchases, setPurchases] = useState([])

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const successMessage = location.state?.success || ''


    // Retrieve purchase history.
    useEffect(() => {

        async function loadPurchases() {

            setLoading(true)
            setError('')

            try {

                const result = await apiRequest('/api/purchases')

                setPurchases(Array.isArray(result) ? result : [])

            } catch (err) {

                setError(err.message)

            } finally {

                setLoading(false)

            }

        }

        loadPurchases()

    }, [])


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
                        View your previously purchased vehicles
                        and their payment details.
                    </p>
                </div>

                <Link
                    to="/vehicles"
                    className="button button-secondary"
                >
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


            {!error && purchases.length === 0 && (

                <div className="empty-state">

                    <h2>No purchases yet</h2>

                    <p>
                        Once you purchase a vehicle,
                        it will appear here.
                    </p>

                    <Link
                        to="/vehicles"
                        className="button button-primary"
                    >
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

                        {purchases.map(purchase => (

                            <article
                                className="purchase-card"
                                key={purchase.id}
                            >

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
                                        <strong>
                                            {formatDate(purchase.purchasedAt)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Mileage</span>
                                        <strong>
                                            {Number(purchase.mileage || 0).toLocaleString('en-CA')} km
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Payment Method</span>
                                        <strong>
                                            {purchase.paymentType === 'LOAN'
                                                ? 'Loan Financing'
                                                : 'Paid in Full'}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Payment Details</span>

                                        <strong>

                                            {purchase.paymentType === 'LOAN'
                                                ? `${formatCurrency(purchase.monthlyPayment)} / month`
                                                : 'Full payment'}
                                        </strong>

                                    </div>

                                </div>


                                {purchase.paymentType === 'LOAN' && (

                                    <div className="purchase-loan-details">

                                        <h3>Financing Information</h3>

                                        <div className="purchase-specs-grid">

                                            <div>
                                                <span>Down Payment</span>
                                                <strong>
                                                    {formatCurrency(purchase.downPayment)}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Interest Rate</span>
                                                <strong>
                                                    {purchase.annualRate}%
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Loan Term</span>
                                                <strong>
                                                    {purchase.loanMonths} months
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Monthly Payment</span>
                                                <strong>
                                                    {formatCurrency(purchase.monthlyPayment)}
                                                </strong>
                                            </div>

                                        </div>

                                    </div>

                                )}


                                {Object.keys(purchase.selections || {}).length > 0 && (

                                    <div className="purchase-selections">

                                        <h3>Vehicle Specifications</h3>

                                        {Object.entries(purchase.selections).map(
                                            ([category, value]) => (

                                                <div
                                                    className="purchase-selection-row"
                                                    key={category}
                                                >
                                                    <span>{category}</span>
                                                    <strong>{value}</strong>
                                                </div>

                                            )
                                        )}

                                    </div>

                                )}

                            </article>

                        ))}

                    </div>

                </>

            )}

        </main>

    )

}

export default Purchases
