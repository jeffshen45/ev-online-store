
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { apiRequest } from '../services/api'
import '../styles/store-pages.css'
import '../styles/compare.css'


//	Code reuse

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


const SPECIFICATIONS = [

    { label: 'Make', field: 'make', display: v => v.make },
    { label: 'Model', field: 'model', display: v => v.model },
    { label: 'Year', field: 'modelYear', display: v => v.modelYear },
    { label: 'Mileage', field: 'mileage', display: v => formatMileage(v.mileage) },
    { label: 'Condition', field: 'condition', display: v => formatEnum(v.condition) },
    { label: 'Transmission', field: 'transmission', display: v => formatEnum(v.transmission) },
    { label: 'Fuel Type', field: 'fuelType', display: v => formatEnum(v.fuelType) },
    { label: 'Colour', field: 'colour', display: v => v.colour },
    { label: 'Horsepower', field: 'horsepower', display: v => v.horsepower ? `${v.horsepower} hp` : null },
    { label: 'Seating Capacity', field: 'seatingCapacity', display: v => v.seatingCapacity ? `${v.seatingCapacity} seats` : null },
    { label: 'Availability', field: 'availability', display: v => formatEnum(v.availability) }
]


function VehicleCompare() {

    const [searchParams] = useSearchParams()

    const ids = searchParams.get('ids') || ''

    const [vehicles, setVehicles] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')


    //	Get chosen (2) vehicles "/vehicles/compare?ids=1,2"
    useEffect(() => {

        async function loadComparison() {

            setLoading(true)
            setError('')

            try {
                const result = await apiRequest(
                    `/api/vehicles/compare?ids=${encodeURIComponent(ids)}`
                )
                setVehicles(Array.isArray(result) ? result : [])

            } catch (err) {
                setError(err.message)
                setVehicles([])

            } finally {
                setLoading(false)

            }
        }
        loadComparison()

    }, [ids])

    if (loading) {

        return (
            <main className="page-container">
                <p>Loading comparison...</p>
            </main>
        )

    }

    if (error || vehicles.length !== 2) {

        return (
            <main className="page-container">

                <h1>Unable to compare vehicles</h1>

                <p>{error || 'Select two vehicles to compare.'}</p>

                <Link to="/vehicles" className="button button-secondary">
                    Back to Inventory
                </Link>
            </main>
        )
    }


    const [first, second] = vehicles

    //	Price diff in header
    const priceDifference = Math.abs(
        Number(first.price || 0) - Number(second.price || 0)
    )

	
    return (

        <main className="page-container details-page">

            <Link to="/vehicles" className="back-link">
                ← Back to Inventory
            </Link>

            <div className="details-header">

                <div>
                    <p className="eyebrow">VEHICLE COMPARISON</p>

                    <h1>
                        {first.make} {first.model} vs {second.make} {second.model}
                    </h1>

                    <p className="details-subtitle">
                        Highlight specification differences.
                    </p>
                </div>

                <div className="details-price">
                    <span>Price difference</span>
                    <strong>{formatCurrency(priceDifference)}</strong>
                </div>
            </div>

            <div className="details-layout compare-layout">

                {vehicles.map(vehicle => (
                    <section
                        className="details-card compare-card"
                        key={vehicle.id}
                    >
                        <div className="compare-card-header">
                            <h2>
                                {vehicle.modelYear} {vehicle.make} {vehicle.model}
                            </h2>

                            <div className="compare-card-price">
                                <span>Starting price</span>
                                <strong>{formatCurrency(vehicle.price)}</strong>
                            </div>
                        </div>

                        <div className="spec-grid">

                            {SPECIFICATIONS.map(spec => {

                                const differs =
                                    first[spec.field] !== second[spec.field]

                                return (
                                    <div
                                        className={differs
                                            ? 'spec-item spec-different'
                                            : 'spec-item'}
                                        key={spec.label}
                                    >
                                        <span>{spec.label}</span>

                                        <strong>
                                            {spec.display(vehicle) || 'Not specified'}
                                        </strong>
                                    </div>
                                )
                            })}
                        </div>

                        <Link
                            to={`/vehicles/${vehicle.id}`}
                            className="button button-secondary compare-details-link"
                        >
                            View details and customize
                        </Link>
                    </section>
                ))}
            </div>
        </main>
    )
}

export default VehicleCompare
