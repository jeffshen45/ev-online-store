
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { apiRequest } from '../services/api'
import '../styles/store-pages.css'
import '../styles/checkout.css'


function formatCurrency(value) {

    return new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD'
    }).format(Number(value || 0))

}


function Checkout() {

    const navigate = useNavigate()

    const [items, setItems] = useState([])
    const [total, setTotal] = useState(0)

    const [paymentType, setPaymentType] = useState('FULL')
    const [downPercent, setDownPercent] = useState('10')
    const [months, setMonths] = useState('60')

    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)

    const [error, setError] = useState('')


    // Load checkout information.
    useEffect(() => {

        async function loadCheckout() {

            setLoading(true)
            setError('')

            try {

                const result = await apiRequest('/api/checkout')

                setItems(result.items || [])
                setTotal(result.total || 0)

            } catch (err) {

                setError(err.message)

            } finally {

                setLoading(false)

            }

        }

        loadCheckout()

    }, [])


    const downPaymentAmount =
        Number(total) * Number(downPercent) / 100

    const financedAmount =
        Number(total) - downPaymentAmount


    // Submit the order.
    async function handleSubmit(event) {

        event.preventDefault()

        setError('')
        setSubmitting(true)

        try {

            const result = await apiRequest('/api/checkout', {

                method: 'POST',

                body: JSON.stringify({

                    paymentType: paymentType,

                    downPercent: paymentType === 'LOAN'
                        ? Number(downPercent)
                        : 0,

                    months: paymentType === 'LOAN'
                        ? Number(months)
                        : 60

                })

            })

            navigate('/purchases', {
                state: {
                    success: result.message
                }
            })

        } catch (err) {

            setError(err.message)

        } finally {

            setSubmitting(false)

        }

    }


    if (loading) {

        return (
            <main className="page-container">
                <p>Loading checkout...</p>
            </main>
        )

    }


    if (error && items.length === 0) {

        return (

            <main className="page-container">

                <h1>Checkout</h1>

                <div className="inventory-message error-message">
                    {error}
                </div>

                {error.toLowerCase().includes('sign in') && (

                    <Link to="/login" className="button button-primary">
                        Sign In
                    </Link>

                )}

                <Link
                    to="/cart"
                    className="button button-secondary checkout-back-button"
                >
                    Back to Cart
                </Link>

            </main>

        )

    }


    return (

        <main className="page-container checkout-page">

            <div className="checkout-header">

                <div>
                    <p className="eyebrow">COMPLETE YOUR ORDER</p>
                    <h1>Checkout</h1>

                    <p>
                        Review your order and select your preferred
                        payment method.
                    </p>
                </div>

                <Link to="/cart" className="button button-secondary">
                    Back to Cart
                </Link>

            </div>


            {error && (
                <div className="inventory-message error-message">
                    {error}
                </div>
            )}


            <form onSubmit={handleSubmit}>

                <div className="checkout-layout">


                    {/* ORDER REVIEW */}

                    <section className="checkout-card">

                        <h2>Order Review</h2>

                        {items.map(item => (

                            <article className="checkout-item" key={item.id}>

                                <div className="checkout-item-header">

                                    <div>
                                        <h3>
                                            {item.modelYear} {item.make} {item.model}
                                        </h3>

                                        <span>
                                            Vehicle ID: {item.vehicleId}
                                        </span>
                                    </div>

                                    <strong>
                                        {formatCurrency(item.unitPrice)}
                                    </strong>

                                </div>


                                {Object.entries(item.selections || {}).map(
                                    ([category, value]) => (

                                        <div
                                            className="checkout-selection"
                                            key={category}
                                        >
                                            <span>{category}</span>
                                            <span>{value}</span>
                                        </div>

                                    )
                                )}

                            </article>

                        ))}


                        <div className="checkout-subtotal">

                            <span>Order Total</span>

                            <strong>{formatCurrency(total)}</strong>

                        </div>

                    </section>


                    {/* PAYMENT DETAILS */}

                    <section className="checkout-card">

                        <h2>Payment Method</h2>

                        <div className="payment-option">

                            <label className="payment-choice">

                                <input
                                    type="radio"
                                    name="paymentType"
                                    value="FULL"
                                    checked={paymentType === 'FULL'}
                                    onChange={event =>
                                        setPaymentType(event.target.value)
                                    }
                                />

                                <span>
                                    <strong>Pay in Full</strong>

                                    <small>
                                        Pay the entire amount upfront.
                                    </small>
                                </span>

                            </label>

                        </div>


                        <div className="payment-option">

                            <label className="payment-choice">

                                <input
                                    type="radio"
                                    name="paymentType"
                                    value="LOAN"
                                    checked={paymentType === 'LOAN'}
                                    onChange={event =>
                                        setPaymentType(event.target.value)
                                    }
                                />

                                <span>
                                    <strong>Finance with a Loan</strong>

                                    <small>
                                        Finance your vehicle at 6% annual interest.
                                    </small>
                                </span>

                            </label>

                        </div>


                        {paymentType === 'LOAN' && (

                            <div className="loan-options">

                                <h3>Loan Configuration</h3>

                                <div className="checkout-field">

                                    <label htmlFor="downPercent">
                                        Down Payment (%)
                                    </label>

                                    <input
                                        id="downPercent"
                                        type="number"
                                        min="0"
                                        max="90"
                                        step="1"
                                        required
                                        value={downPercent}
                                        onChange={event =>
                                            setDownPercent(event.target.value)
                                        }
                                    />

                                    <small>
                                        Enter a value between 0% and 90%.
                                    </small>

                                </div>


                                <div className="checkout-field">

                                    <label htmlFor="months">
                                        Loan Term
                                    </label>

                                    <select
                                        id="months"
                                        value={months}
                                        onChange={event =>
                                            setMonths(event.target.value)
                                        }
                                    >
                                        <option value="12">12 months</option>
                                        <option value="24">24 months</option>
                                        <option value="36">36 months</option>
                                        <option value="48">48 months</option>
                                        <option value="60">60 months</option>
                                        <option value="72">72 months</option>
                                        <option value="84">84 months</option>
                                    </select>

                                </div>


                                <div className="loan-preview">

                                    <div>
                                        <span>Down Payment</span>

                                        <strong>
                                            {formatCurrency(downPaymentAmount)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Financed Amount</span>

                                        <strong>
                                            {formatCurrency(financedAmount)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Annual Interest Rate</span>
                                        <strong>6%</strong>
                                    </div>

                                </div>

                                <p className="loan-note">
                                    Your final monthly payment will be
                                    calculated by the backend when your
                                    order is processed.
                                </p>

                            </div>

                        )}


                        <button
                            type="submit"
                            className="button button-primary place-order-button"
                            disabled={submitting || items.length === 0}
                        >
                            {submitting
                                ? 'Processing Order...'
                                : 'Place Order'}
                        </button>


                        <p className="checkout-disclaimer">
                            By placing your order, you confirm your
                            selected payment method and purchase details.
                        </p>

                    </section>

                </div>

            </form>

        </main>

    )

}

export default Checkout
