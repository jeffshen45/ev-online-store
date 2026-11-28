
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { apiRequest } from '../services/api'
import '../styles/store-pages.css'


function formatCurrency(value) {

    return new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD'
    }).format(Number(value || 0))

}


function Cart() {

    const [items, setItems] = useState([])
    const [total, setTotal] = useState(0)

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [removing, setRemoving] = useState(null)


    // Retrieve the current session's cart.
    const loadCart = useCallback(async () => {

        setLoading(true)
        setError('')

        try {

            const result = await apiRequest('/api/cart')

            setItems(result.items || [])
            setTotal(result.total || 0)

        } catch (err) {

            setError(err.message)

        } finally {

            setLoading(false)

        }

    }, [])


    useEffect(() => {

        loadCart()

    }, [loadCart])


    // Remove an individual cart item.
    async function handleRemove(itemId) {

        setRemoving(itemId)
        setError('')

        try {

            await apiRequest(`/api/cart/items/${itemId}`, {
                method: 'DELETE'
            })

            await loadCart()

        } catch (err) {

            setError(err.message)

        } finally {

            setRemoving(null)

        }

    }


    if (loading) {

        return (
            <main className="page-container">
                <p>Loading shopping cart...</p>
            </main>
        )

    }


    return (

        <main className="page-container cart-page">

            <div className="cart-header">

                <div>
                    <p className="eyebrow">YOUR SELECTIONS</p>
                    <h1>Shopping Cart</h1>

                    <p>
                        Review your selected vehicles and configurations.
                    </p>
                </div>

                <Link to="/vehicles" className="button button-secondary">
                    Continue Shopping
                </Link>

            </div>


            {error && (
                <div className="inventory-message error-message">
                    {error}
                </div>
            )}


            {items.length === 0 ? (

                <div className="empty-state">

                    <h2>Your cart is empty</h2>

                    <p>
                        You haven't added any vehicles to your cart yet.
                        Browse our inventory to find your next vehicle.
                    </p>

                    <Link to="/vehicles" className="button button-primary">
                        Browse Vehicles
                    </Link>

                </div>

            ) : (

                <div className="cart-layout">


                    {/* CART ITEMS */}

                    <section className="cart-items">

                        <h2>Selected Vehicles ({items.length})</h2>

                        {items.map(item => (

                            <article className="cart-item" key={item.id}>

                                <div className="cart-item-main">

                                    <div>

                                        <h3>
                                            {item.modelYear} {item.make} {item.model}
                                        </h3>

                                        <p className="cart-item-subtitle">
                                            Vehicle ID: {item.vehicleId}
                                        </p>

                                    </div>

                                    <strong className="cart-item-price">
                                        {formatCurrency(item.unitPrice)}
                                    </strong>

                                </div>


                                {Object.keys(item.selections || {}).length > 0 && (

                                    <div className="cart-selections">

                                        <h4>Selected Specifications</h4>

                                        {Object.entries(item.selections).map(
                                            ([category, value]) => (

                                                <div
                                                    className="selection-row"
                                                    key={category}
                                                >
                                                    <span>{category}</span>
                                                    <strong>{value}</strong>
                                                </div>

                                            )
                                        )}

                                    </div>

                                )}


                                <div className="cart-item-actions">

                                    <button
                                        type="button"
                                        className="button-small button-danger"
                                        onClick={() => handleRemove(item.id)}
                                        disabled={removing === item.id}
                                    >
                                        {removing === item.id
                                            ? 'Removing...'
                                            : 'Remove'}
                                    </button>

                                </div>

                            </article>

                        ))}

                    </section>


                    {/* ORDER SUMMARY */}

                    <aside className="cart-summary">

                        <h2>Order Summary</h2>

                        <div className="summary-row">
                            <span>Vehicles</span>
                            <strong>{items.length}</strong>
                        </div>

                        <div className="summary-row">
                            <span>Subtotal</span>
                            <strong>{formatCurrency(total)}</strong>
                        </div>

                        <div className="summary-total">
                            <span>Total</span>
                            <strong>{formatCurrency(total)}</strong>
                        </div>

                        <Link
                            to="/checkout"
                            className="button button-primary checkout-button"
                        >
                            Proceed to Checkout
                        </Link>

                        <p className="summary-note">
                            Taxes and any applicable fees will be
                            calculated during checkout.
                        </p>

                    </aside>

                </div>

            )}

        </main>

    )

}

export default Cart
