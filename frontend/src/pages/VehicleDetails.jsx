
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { apiRequest } from '../services/api'
import '../styles/store-pages.css'


function formatCurrency(value) {

    return new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD'
    }).format(Number(value || 0))

}


function formatEnum(value) {

    if (!value) {
        return 'Not specified'
    }

    return value
        .toLowerCase()
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')

}


function formatMileage(value) {

    return Number(value || 0).toLocaleString('en-CA') + ' km'

}


function VehicleDetails() {

    const { id } = useParams()
    const navigate = useNavigate()

    const [vehicle, setVehicle] = useState(null)
    const [options, setOptions] = useState({})
    const [selections, setSelections] = useState({})

    const [loading, setLoading] = useState(true)
    const [adding, setAdding] = useState(false)
    const [error, setError] = useState('')


    // Retrieve vehicle information and customization options.
    useEffect(() => {

        async function loadVehicle() {

            setLoading(true)
            setError('')

            try {

                const [vehicleData, optionData] = await Promise.all([

                    apiRequest(`/api/vehicles/${id}`),

                    apiRequest(`/api/vehicles/${id}/options`)

                ])

                setVehicle(vehicleData)
                setOptions(optionData)

                // Automatically select the first option in each category.
                const initialSelections = {}

                Object.entries(optionData).forEach(([category, choices]) => {

                    if (choices.length > 0) {
                        initialSelections[category] = choices[0].name
                    }

                })

                setSelections(initialSelections)

            } catch (err) {

                setError(err.message)

            } finally {

                setLoading(false)

            }

        }

        loadVehicle()

    }, [id])


    // Handle changes to customization options.
    function handleSelectionChange(category, value) {

        setSelections(current => ({
            ...current,
            [category]: value
        }))

    }


    // Calculate the displayed price, including selected options.
    const additionalPrice = Object.entries(options).reduce(
        (total, [category, choices]) => {

            const selectedOption = choices.find(
                option => option.name === selections[category]
            )

            return total + Number(selectedOption?.priceDelta || 0)

        },
        0
    )


    const totalPrice = Number(vehicle?.price || 0) + additionalPrice


    // Add the selected vehicle configuration to the cart.
    async function handleAddToCart(event) {

        event.preventDefault()

        setAdding(true)
        setError('')

        try {

            await apiRequest('/api/cart/items', {

                method: 'POST',

                body: JSON.stringify({
                    vehicleId: vehicle.id,
                    selections: selections
                })

            })

            navigate('/cart')

        } catch (err) {

            setError(err.message)

        } finally {

            setAdding(false)

        }

    }


    if (loading) {

        return (
            <main className="page-container">
                <p>Loading vehicle details...</p>
            </main>
        )

    }


    if (!vehicle) {

        return (
            <main className="page-container">

                <h1>Vehicle not found</h1>

                <p>{error || 'This vehicle could not be found.'}</p>

                <Link to="/vehicles" className="button button-secondary">
                    Back to Inventory
                </Link>

            </main>
        )

    }


    const specifications = [

        { label: 'Make', value: vehicle.make },
        { label: 'Model', value: vehicle.model },
        { label: 'Year', value: vehicle.modelYear },
        { label: 'Mileage', value: formatMileage(vehicle.mileage) },
        { label: 'Condition', value: formatEnum(vehicle.condition) },
        { label: 'Transmission', value: formatEnum(vehicle.transmission) },
        { label: 'Fuel Type', value: formatEnum(vehicle.fuelType) },
        { label: 'Colour', value: vehicle.colour },
        { label: 'Horsepower', value: vehicle.horsepower ? `${vehicle.horsepower} hp` : null },
        { label: 'Seating Capacity', value: vehicle.seatingCapacity ? `${vehicle.seatingCapacity} seats` : null },
        { label: 'Availability', value: formatEnum(vehicle.availability) }

    ]


    return (

        <main className="page-container details-page">

            <Link to="/vehicles" className="back-link">
                ← Back to Inventory
            </Link>


            <div className="details-header">

                <div>
                    <p className="eyebrow">VEHICLE DETAILS</p>

                    <h1>
                        {vehicle.modelYear} {vehicle.make} {vehicle.model}
                    </h1>

                    <p className="details-subtitle">
                        View specifications and customize your vehicle.
                    </p>
                </div>

                <div className="details-price">
                    <span>Starting price</span>
                    <strong>{formatCurrency(vehicle.price)}</strong>
                </div>

            </div>


            {error && (
                <div className="inventory-message error-message">
                    {error}
                </div>
            )}


            <div className="details-layout">


                {/* VEHICLE SPECIFICATIONS */}

                <section className="details-card">

                    <h2>Vehicle Specifications</h2>

                    <div className="spec-grid">

                        {specifications.map(spec => (

                            <div className="spec-item" key={spec.label}>

                                <span>{spec.label}</span>

                                <strong>
                                    {spec.value || 'Not specified'}
                                </strong>

                            </div>

                        ))}

                    </div>

                </section>


                {/* CUSTOMIZATION */}

                <section className="details-card customization-card">

                    <h2>Customize Your Vehicle</h2>

                    <p className="card-description">
                        Select your preferred vehicle options.
                    </p>


                    {Object.keys(options).length === 0 && (

                        <p className="no-options">
                            No customization options are currently available.
                        </p>

                    )}


                    <form onSubmit={handleAddToCart}>

                        {Object.entries(options).map(([category, choices]) => (

                            <div className="option-group" key={category}>

                                <label htmlFor={`option-${category}`}>
                                    {category}
                                </label>

                                <select
                                    id={`option-${category}`}
                                    value={selections[category] || ''}
                                    onChange={event =>
                                        handleSelectionChange(
                                            category,
                                            event.target.value
                                        )
                                    }
                                >

                                    {choices.map(option => (

                                        <option
                                            key={option.name}
                                            value={option.name}
                                        >
                                            {option.name}
                                            {' '}
                                            (+{formatCurrency(option.priceDelta)})
                                        </option>

                                    ))}

                                </select>

                            </div>

                        ))}


                        <div className="price-summary">

                            <div>
                                <span>Base Price</span>
                                <strong>{formatCurrency(vehicle.price)}</strong>
                            </div>

                            <div>
                                <span>Customization</span>
                                <strong>{formatCurrency(additionalPrice)}</strong>
                            </div>

                            <div className="final-price">
                                <span>Total Price</span>
                                <strong>{formatCurrency(totalPrice)}</strong>
                            </div>

                        </div>


                        <button
                            type="submit"
                            className="button button-primary add-cart-button"
                            disabled={
                                adding ||
                                vehicle.availability !== 'AVAILABLE'
                            }
                        >
                            {adding
                                ? 'Adding...'
                                : vehicle.availability !== 'AVAILABLE'
                                    ? 'Vehicle Unavailable'
                                    : 'Add to Cart'}
                        </button>

                    </form>

                </section>

            </div>

        </main>

    )

}

export default VehicleDetails
