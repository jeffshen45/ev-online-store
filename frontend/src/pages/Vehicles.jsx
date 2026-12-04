
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { apiRequest, getVehicles } from '../services/api'
import '../styles/vehicles.css'


//	only two vehicles can be compared
const COMPARE_LIMIT = 2


const EMPTY_FILTERS = {
    make: '',
    model: '',
    colour: '',

    condition: '',
    transmission: '',
    fuelType: '',
    availability: '',

    minYear: '',
    maxYear: '',

    minPrice: '',
    maxPrice: '',

    minMileage: '',
    maxMileage: '',

    minHorsepower: '',
    maxHorsepower: '',

    minSeatingCapacity: '',
    maxSeatingCapacity: '',

    sort: 'price',
    dir: 'asc'
}


function formatCurrency(value) {

    const amount = Number(value)

    if (!Number.isFinite(amount)) {
        return '—'
    }

    return new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD',
        maximumFractionDigits: 0
    }).format(amount)
}


function formatMileage(value) {

    return Number(value || 0).toLocaleString('en-CA') + ' km'

}


function Vehicles() {

	const navigate = useNavigate()
	
    const [vehicles, setVehicles] = useState([])

    const [filters, setFilters] = useState(EMPTY_FILTERS)

	//	IDs of cars selected for comparison
	const [selectedIds, setSelectedIds] = useState([])
	
    const [activeFilters, setActiveFilters] = useState({
        sort: 'price',
        dir: 'asc'
    })

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')


    // Retrieve vehicles from Spring Boot.
    const loadVehicles = useCallback(async (criteria) => {

        setLoading(true)
        setError('')

        try {

            const result = await getVehicles(criteria)

			const list = Array.isArray(result) ? result : []

			setVehicles(list)
			setSelectedIds(current =>
			    current.filter(id => list.some(v => v.id === id))
			)

        } catch (err) {

            setError(err.message)
            setVehicles([])

        } finally {

            setLoading(false)

        }

    }, [])


    // Load the inventory when the page first opens.
    useEffect(() => {

        loadVehicles({
            sort: 'price',
            dir: 'asc'
        })

    }, [loadVehicles])


    // Update individual filter inputs.
    function handleChange(event) {

        const { name, value } = event.target

        setFilters(current => ({
            ...current,
            [name]: value
        }))

    }


    // Apply filters.
    function handleSubmit(event) {

        event.preventDefault()

        const selectedFilters = { ...filters }

        setActiveFilters(selectedFilters)

        loadVehicles(selectedFilters)

    }


    // Remove all filters.
    function handleClear() {

        setFilters({ ...EMPTY_FILTERS })

        const defaults = {
            sort: 'price',
            dir: 'asc'
        }

        setActiveFilters(defaults)

        loadVehicles(defaults)

    }

	
	//	Select / unselect car (for comparison)
	function handleToggleCompare(vehicleId) {

	    setSelectedIds(current => {

	        if (current.includes(vehicleId)) {
	            return current.filter(id => id !== vehicleId)
	        }

	        //	Ignore extra selections once two vehicles are chosen
	        if (current.length >= COMPARE_LIMIT) {
	            return current
	        }

	        return [...current, vehicleId]

	    })

	}


	//	Open car comparison page
	function handleCompare() {

	    if (selectedIds.length !== COMPARE_LIMIT) {
	        return
	    }

	    navigate(`/vehicles/compare?ids=${selectedIds.join(',')}`)
	}
	

    // Delete an existing vehicle.
    async function handleDelete(vehicle) {

        const confirmed = window.confirm(
            `Are you sure you want to delete the ${vehicle.make} ${vehicle.model}?`
        )

        if (!confirmed) {
            return
        }

        try {

            await apiRequest(
                `/api/admin/vehicles/${vehicle.id}`,
                { method: 'DELETE' }
            )

			//	Deleted vehicle cannot be compared
			setSelectedIds(current =>
			    current.filter(id => id !== vehicle.id)
			)
			
            loadVehicles(activeFilters)

        } catch (err) {

            setError(err.message)

        }

    }


    return (

        <main className="page-container inventory-page">

            <div className="inventory-header">

                <div>
                    <p className="eyebrow">OUR COLLECTION</p>

                    <h1>Vehicle Inventory</h1>

                    <p className="inventory-description">
                        Browse our available electric and hybrid vehicles.
                        Use the filters to find your ideal vehicle.
                    </p>
                </div>

                <Link
                    to="/vehicles/new"
                    className="button button-primary"
                >
                    + Add Vehicle
                </Link>

            </div>


            {/* FILTER FORM */}

            <form className="filter-panel" onSubmit={handleSubmit}>

                <div className="filter-heading">
                    <h2>Filter Vehicles</h2>

                    <button
                        type="button"
                        className="text-button"
                        onClick={handleClear}
                    >
                        Clear all
                    </button>
                </div>


                <div className="filter-section">

                    <h3>General Information</h3>

                    <div className="filter-grid">

                        <div className="filter-field">
                            <label htmlFor="make">Make</label>

                            <input
                                id="make"
                                name="make"
                                value={filters.make}
                                onChange={handleChange}
                                placeholder="e.g. Tesla"
                            />
                        </div>

                        <div className="filter-field">
                            <label htmlFor="model">Model</label>

                            <input
                                id="model"
                                name="model"
                                value={filters.model}
                                onChange={handleChange}
                                placeholder="e.g. Model 3"
                            />
                        </div>

                        <div className="filter-field">
                            <label htmlFor="colour">Colour</label>

                            <input
                                id="colour"
                                name="colour"
                                value={filters.colour}
                                onChange={handleChange}
                                placeholder="e.g. Black"
                            />
                        </div>

                    </div>

                </div>


                <div className="filter-section">

                    <h3>Vehicle Specifications</h3>

                    <div className="filter-grid">

                        <div className="filter-field">
                            <label htmlFor="condition">Condition</label>

                            <select
                                id="condition"
                                name="condition"
                                value={filters.condition}
                                onChange={handleChange}
                            >
                                <option value="">Any condition</option>
                                <option value="FACTORY_NEW">Factory New</option>
                                <option value="LIGHTLY_USED">Lightly Used</option>
                                <option value="USED">Used</option>
                            </select>
                        </div>


                        <div className="filter-field">
                            <label htmlFor="transmission">Transmission</label>

                            <select
                                id="transmission"
                                name="transmission"
                                value={filters.transmission}
                                onChange={handleChange}
                            >
                                <option value="">Any transmission</option>
                                <option value="AUTOMATIC">Automatic</option>
                                <option value="MANUAL">Manual</option>
                            </select>
                        </div>


                        <div className="filter-field">
                            <label htmlFor="fuelType">Fuel Type</label>

                            <select
                                id="fuelType"
                                name="fuelType"
                                value={filters.fuelType}
                                onChange={handleChange}
                            >
                                <option value="">Any fuel type</option>
                                <option value="ELECTRIC">Electric</option>
                                <option value="HYBRID">Hybrid</option>
                            </select>
                        </div>


                        <div className="filter-field">
                            <label htmlFor="availability">Availability</label>

                            <select
                                id="availability"
                                name="availability"
                                value={filters.availability}
                                onChange={handleChange}
                            >
                                <option value="">Any availability</option>
                                <option value="AVAILABLE">Available</option>
                                <option value="RESERVED">Reserved</option>
                                <option value="SOLD">Sold</option>
                            </select>
                        </div>

                    </div>

                </div>


                <div className="filter-section">

                    <h3>Price and Performance Ranges</h3>

                    <div className="filter-grid">

                        {[
                            { label: 'Year', min: 'minYear', max: 'maxYear' },
                            { label: 'Price ($)', min: 'minPrice', max: 'maxPrice', step: '0.01' },
                            { label: 'Mileage (km)', min: 'minMileage', max: 'maxMileage' },
                            { label: 'Horsepower', min: 'minHorsepower', max: 'maxHorsepower', minimum: 1 },
                            { label: 'Seating Capacity', min: 'minSeatingCapacity', max: 'maxSeatingCapacity', minimum: 1 }
                        ].map(range => (

                            <div className="filter-field" key={range.min}>

                                <label>{range.label}</label>

                                <div className="range-inputs">

                                    <input
                                        aria-label={`${range.label} minimum`}
                                        type="number"
                                        name={range.min}
                                        min={range.minimum ?? 0}
                                        step={range.step ?? 1}
                                        placeholder="Min"
                                        value={filters[range.min]}
                                        onChange={handleChange}
                                    />

                                    <span>to</span>

                                    <input
                                        aria-label={`${range.label} maximum`}
                                        type="number"
                                        name={range.max}
                                        min={range.minimum ?? 0}
                                        step={range.step ?? 1}
                                        placeholder="Max"
                                        value={filters[range.max]}
                                        onChange={handleChange}
                                    />

                                </div>

                            </div>

                        ))}

                    </div>

                </div>


                <div className="filter-section">

                    <h3>Sort Results</h3>

                    <div className="filter-grid sort-grid">

                        <div className="filter-field">
                            <label htmlFor="sort">Sort by</label>

                            <select
                                id="sort"
                                name="sort"
                                value={filters.sort}
                                onChange={handleChange}
                            >
                                <option value="price">Price</option>
                                <option value="mileage">Mileage</option>
                            </select>
                        </div>


                        <div className="filter-field">
                            <label htmlFor="dir">Direction</label>

                            <select
                                id="dir"
                                name="dir"
                                value={filters.dir}
                                onChange={handleChange}
                            >
                                <option value="asc">Ascending</option>
                                <option value="desc">Descending</option>
                            </select>
                        </div>

                    </div>

                </div>


                <div className="filter-actions">

                    <button
                        type="submit"
                        className="button button-primary"
                        disabled={loading}
                    >
                        Apply Filters
                    </button>

                </div>

            </form>


            {/* INVENTORY RESULTS */}

            <section className="inventory-results">

                <div className="results-heading">

                    <div>
                        <h2>Vehicles</h2>

                        <p>
                            {loading
                                ? 'Loading vehicles...'
                                : `${vehicles.length} vehicle(s) found`}
                        </p>
                    </div>

                </div>


                {error && (
                    <div className="inventory-message error-message">
                        {error}
                    </div>
                )}


                {!loading && !error && vehicles.length === 0 && (

                    <div className="empty-state">
                        <h3>No vehicles found</h3>

                        <p>
                            Try changing your filters or clearing them
                            to see the complete inventory.
                        </p>

                        <button
                            className="button button-secondary"
                            onClick={handleClear}
                        >
                            Clear Filters
                        </button>
                    </div>

                )}
				
				
				{/* COMPARISON BAR */}

				{!loading && vehicles.length > 0 && (

				    <div className="compare-bar">

				        <p>
				            {selectedIds.length === 0
				                ? 'Tick two vehicles to compare them side by side.'
				                : `${selectedIds.length} of ${COMPARE_LIMIT} vehicles selected`}
				        </p>

				        <div className="compare-actions">

				            {selectedIds.length > 0 && (
				                <button
				                    type="button"
				                    className="text-button"
				                    onClick={() => setSelectedIds([])}
				                >
				                    Clear selection
				                </button>
				            )}

				            <button
				                type="button"
				                className="button button-primary"
				                disabled={selectedIds.length !== COMPARE_LIMIT}
				                onClick={handleCompare}
				            >
				                View Comparison
				            </button>
				        </div>
				    </div>

				)}


                {!loading && vehicles.length > 0 && (

                    <div className="table-wrapper">

                        <table className="vehicle-table">

                            <thead>
                                <tr>
                                	<th aria-label="Select for comparison"></th>    
									<th>Vehicle</th>
                                    <th>Year</th>
                                    <th>Price</th>
                                    <th>Mileage</th>
                                    <th>Availability</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>


                            <tbody>

                                {vehicles.map(vehicle => (

                                    <tr key={vehicle.id}>

										<td>
										    <input
										        type="checkbox"
										        aria-label={`Compare ${vehicle.make} ${vehicle.model}`}
										        checked={selectedIds.includes(vehicle.id)}
										        disabled={
										            !selectedIds.includes(vehicle.id) &&
										            selectedIds.length >= COMPARE_LIMIT
										        }
										        onChange={() => handleToggleCompare(vehicle.id)}
										    />
										</td>
									
                                        <td>
                                            <Link
                                                to={`/vehicles/${vehicle.id}`}
                                                className="vehicle-name"
                                            >
                                                {vehicle.make} {vehicle.model}
                                            </Link>
                                        </td>

                                        <td>{vehicle.modelYear}</td>

                                        <td className="vehicle-price">
                                            {formatCurrency(vehicle.price)}
                                        </td>

                                        <td>
                                            {formatMileage(vehicle.mileage)}
                                        </td>

                                        <td>
                                            <span className={`status status-${(vehicle.availability || 'unknown').toLowerCase()}`}>
                                                {vehicle.availability || 'Not specified'}
                                            </span>
                                        </td>

                                        <td>
                                            <button
                                                type="button"
                                                className="button-small button-danger"
                                                onClick={() => handleDelete(vehicle)}
                                            >
                                                Delete
                                            </button>
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </section>

        </main>

    )

}

export default Vehicles
