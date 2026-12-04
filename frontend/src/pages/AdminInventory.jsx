import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { apiRequest } from '../services/api'
import '../styles/vehicles.css'
import '../styles/vehicle-form.css'
import '../styles/admin-inventory.css'


const EMPTY_TYPE_FORM = {
    make: '',
    model: '',
    fuelType: 'ELECTRIC',
    transmission: 'AUTOMATIC',
    horsepower: '',
    seatingCapacity: '',
    basePrice: ''
}

const EMPTY_STOCK_FORM = {
    quantity: '1',
    modelYear: String(new Date().getFullYear()),
    price: '',
    mileage: '0',
    condition: 'FACTORY_NEW',
    colour: ''
}

const STATUS_LABELS = {
    AVAILABLE: 'Available',
    RESERVED: 'Reserved',
    SOLD: 'Sold'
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


/*
	Admin page:
	-	add / remove car types / stocks
	-	change car's status (to SOLD)
*/
function AdminInventory() {

    const [types, setTypes] = useState([])
    const [vehicles, setVehicles] = useState([])
    const [loading, setLoading] = useState(true)

    const [error, setError] = useState('')
    const [message, setMessage] = useState('')

    const [typeForm, setTypeForm] = useState(EMPTY_TYPE_FORM)
    const [savingType, setSavingType] = useState(false)

    // the type that currently has the "add stock" form open
    const [stockTypeId, setStockTypeId] = useState(null)
    const [stockForm, setStockForm] = useState(EMPTY_STOCK_FORM)
    const [savingStock, setSavingStock] = useState(false)

    const [typeFilter, setTypeFilter] = useState('')
    const [statusFilter, setStatusFilter] = useState('')


    const load = useCallback(async () => {

        try {
            const [typeData, vehicleData] = await Promise.all([
                apiRequest('/api/admin/vehicle-types'),
                apiRequest('/api/admin/vehicles')
            ])
            setTypes(typeData)
            setVehicles(vehicleData)

        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }, [])


    useEffect(() => {
        load()
    }, [load])

    function showError(text) {
        setMessage('')
        setError(text)
    }

    function showMessage(text) {
        setError('')
        setMessage(text)
    }


    //	vehicle types

    function handleTypeChange(event) {

        const { name, value } = event.target

        setTypeForm(current => ({ ...current, [name]: value }))
    }


    async function handleAddType(event) {

        event.preventDefault()

        setSavingType(true)
        setError('')
        setMessage('')

        const body = {
            ...typeForm,
            horsepower: typeForm.horsepower === '' ? null : Number(typeForm.horsepower),
            seatingCapacity: typeForm.seatingCapacity === '' ? null : Number(typeForm.seatingCapacity),
            basePrice: typeForm.basePrice === '' ? null : Number(typeForm.basePrice)
        }

        try {

            const created = await apiRequest('/api/admin/vehicle-types', {
                method: 'POST',
                body: JSON.stringify(body)
            })

            setTypeForm(EMPTY_TYPE_FORM)
            showMessage(`Added vehicle type ${created.make} ${created.model}. You can now add stock to it.`)

            await load()

        } catch (err) {
            showError(err.message)

        } finally {
            setSavingType(false)
        }
    }


    async function handleRemoveType(type) {

        const stock = type.total

        const confirmed = window.confirm(
            `Remove ${type.make} ${type.model}?\n\n` +
            (stock > 0
                ? `This also deletes its ${stock} vehicle(s) from the store. Purchase history is kept.`
                : 'It has no stock.')
        )

        if (!confirmed) {
            return
        }

        try {
            await apiRequest(`/api/admin/vehicle-types/${type.id}`, {
                method: 'DELETE'
            })
			
            if (stockTypeId === type.id) {
                setStockTypeId(null)
            }

            showMessage(`Removed vehicle type ${type.make} ${type.model}.`)

            await load()

        } catch (err) {

            showError(err.message)
        }
    }


    // 	car stock

    function openStockForm(type) {

        setStockTypeId(type.id)

        setStockForm({
            ...EMPTY_STOCK_FORM,
            price: type.basePrice != null ? String(type.basePrice) : ''
        })

        setError('')
        setMessage('')
    }


    function handleStockChange(event) {

        const { name, value } = event.target

        setStockForm(current => ({ ...current, [name]: value }))
    }


    async function handleAddStock(event) {

        event.preventDefault()

        setSavingStock(true)
        setError('')
        setMessage('')

        const body = {
            ...stockForm,
            quantity: Number(stockForm.quantity),
            modelYear: Number(stockForm.modelYear),
            price: Number(stockForm.price),
            mileage: Number(stockForm.mileage)
        }

        try {
            const created = await apiRequest(
                `/api/admin/vehicle-types/${stockTypeId}/stock`,
                {
                    method: 'POST',
                    body: JSON.stringify(body)
                }
            )

            showMessage(`Added ${created.length} vehicle(s) to stock as Available.`)

            setStockTypeId(null)

            await load()

        } catch (err) {
            showError(err.message)
			
        } finally {
            setSavingStock(false)
        }
    }


    //	Change car's status. Only allow setting to sold here.
    async function handleStatusChange(vehicle, availability) {

        if (availability === vehicle.availability) {
            return
        }

        if (availability === 'SOLD') {

            const confirmed = window.confirm(
                `Mark the ${vehicle.modelYear} ${vehicle.make} ${vehicle.model} (#${vehicle.id}) as SOLD?`
            )
            if (!confirmed) {
                return
            }
        }

        try {

            await apiRequest(`/api/admin/vehicles/${vehicle.id}/stock`, {
                method: 'PATCH',
                body: JSON.stringify({ availability })
            })

            showMessage(
                `${vehicle.make} ${vehicle.model} (#${vehicle.id}) is now ${STATUS_LABELS[availability]}.`
            )

            await load()

        } catch (err) {
            showError(err.message)
        }
    }

    async function handleDeleteVehicle(vehicle) {

        const confirmed = window.confirm(
            `Delete the ${vehicle.make} ${vehicle.model} (#${vehicle.id}) from stock?`
        )

        if (!confirmed) {
            return
        }

        try {

            await apiRequest(`/api/admin/vehicles/${vehicle.id}`, {
                method: 'DELETE'
            })

            showMessage(`Deleted ${vehicle.make} ${vehicle.model} (#${vehicle.id}).`)

            await load()

        } catch (err) {
            showError(err.message)
        }
    }


    const stockType = types.find(type => type.id === stockTypeId)

    const visibleVehicles = vehicles
        .filter(v => typeFilter === '' || String(v.vehicleTypeId) === typeFilter)
        .filter(v => statusFilter === '' || v.availability === statusFilter)
        .sort((a, b) => a.id - b.id)


    if (loading) {
        return (
            <main className="page-container">
                <p>Loading inventory...</p>
            </main>
        )
    }


    return (

        <main className="page-container admin-inventory">

            <div className="form-page-header">

                <div>
                    <p className="eyebrow">ADMINISTRATION</p>
                    <h1>Manage Inventory</h1>
                    <p>
                        Add vehicle types, add or remove stock and confirm sales.
                        A vehicle only becomes Sold when you mark it here.
                    </p>
                </div>

                <Link to="/vehicles" className="button button-secondary">
                    View Store Inventory
                </Link>

            </div>


            {error && (
                <div className="inventory-message error-message">
                    {error}
                </div>
            )}

            {message && (
                <div className="inventory-message success-message">
                    {message}
                </div>
            )}


            {/* CAR TYPES */}

            <section className="admin-section">

                <h2>Vehicle Types</h2>

                {types.length === 0 ? (

                    <div className="empty-state">
                        <h3>No vehicle types yet</h3>
                        <p>Add your first vehicle type below.</p>
                    </div>

                ) : (

                    <div className="table-wrapper">

                        <table className="vehicle-table">

                            <thead>
                                <tr>
                                    <th>Type</th>
                                    <th>Fuel</th>
                                    <th>Transmission</th>
                                    <th>HP</th>
                                    <th>Seats</th>
                                    <th>Available</th>
                                    <th>Reserved</th>
                                    <th>Sold</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {types.map(type => (

                                    <tr key={type.id}>

                                        <td className="vehicle-name">
                                            {type.make} {type.model}
                                        </td>

                                        <td>{type.fuelType || '—'}</td>
                                        <td>{type.transmission || '—'}</td>
                                        <td>{type.horsepower ?? '—'}</td>
                                        <td>{type.seatingCapacity ?? '—'}</td>
                                        <td>{type.available}</td>
                                        <td>{type.reserved}</td>
                                        <td>{type.sold}</td>

                                        <td className="row-actions">

                                            <button
                                                type="button"
                                                className="button-small button-outline"
                                                onClick={() => openStockForm(type)}
                                            >
                                                Add stock
                                            </button>

                                            <button
                                                type="button"
                                                className="button-small button-danger"
                                                onClick={() => handleRemoveType(type)}
                                            >
                                                Remove
                                            </button>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </section>


            {/* STOCK */}

            {stockType && (

                <form className="vehicle-form admin-form" onSubmit={handleAddStock}>

                    <h2>
                        Add stock: {stockType.make} {stockType.model}
                    </h2>

                    <p className="form-hint">
                        New vehicles are always added as Available.
                    </p>

                    <div className="form-grid">

                        <div className="form-field">
                            <label htmlFor="quantity">Quantity</label>
                            <input
                                id="quantity"
                                name="quantity"
                                type="number"
                                min="1"
                                max="50"
                                value={stockForm.quantity}
                                onChange={handleStockChange}
                                required
                            />
                        </div>

                        <div className="form-field">
                            <label htmlFor="modelYear">Model year</label>
                            <input
                                id="modelYear"
                                name="modelYear"
                                type="number"
                                min="1900"
                                max="2100"
                                value={stockForm.modelYear}
                                onChange={handleStockChange}
                                required
                            />
                        </div>

                        <div className="form-field">
                            <label htmlFor="price">Price each (CAD)</label>
                            <input
                                id="price"
                                name="price"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={stockForm.price}
                                onChange={handleStockChange}
                                required
                            />
                        </div>

                        <div className="form-field">
                            <label htmlFor="mileage">Mileage (km)</label>
                            <input
                                id="mileage"
                                name="mileage"
                                type="number"
                                min="0"
                                value={stockForm.mileage}
                                onChange={handleStockChange}
                                required
                            />
                        </div>

                        <div className="form-field">
                            <label htmlFor="condition">Condition</label>
                            <select
                                id="condition"
                                name="condition"
                                value={stockForm.condition}
                                onChange={handleStockChange}
                            >
                                <option value="FACTORY_NEW">Factory New</option>
                                <option value="LIGHTLY_USED">Lightly Used</option>
                                <option value="USED">Used</option>
                            </select>
                        </div>

                        <div className="form-field">
                            <label htmlFor="colour">Colour</label>
                            <input
                                id="colour"
                                name="colour"
                                value={stockForm.colour}
                                onChange={handleStockChange}
                                required
                                placeholder="e.g. Black"
                            />
                        </div>

                    </div>

                    <div className="form-actions">

                        <button
                            type="button"
                            className="button button-secondary"
                            onClick={() => setStockTypeId(null)}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="button button-primary"
                            disabled={savingStock}
                        >
                            {savingStock ? 'Adding...' : 'Add to stock'}
                        </button>

                    </div>

                </form>

            )}


            {/* ADD CAR TYPE */}

            <form className="vehicle-form admin-form" onSubmit={handleAddType}>

                <h2>Add Vehicle Type</h2>

                <div className="form-grid">

                    <div className="form-field">
                        <label htmlFor="type-make">Make</label>
                        <input
                            id="type-make"
                            name="make"
                            value={typeForm.make}
                            onChange={handleTypeChange}
                            required
                            placeholder="e.g. Kia"
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="type-model">Model</label>
                        <input
                            id="type-model"
                            name="model"
                            value={typeForm.model}
                            onChange={handleTypeChange}
                            required
                            placeholder="e.g. EV6"
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="type-fuel">Fuel type</label>
                        <select
                            id="type-fuel"
                            name="fuelType"
                            value={typeForm.fuelType}
                            onChange={handleTypeChange}
                        >
                            <option value="ELECTRIC">Electric</option>
                            <option value="HYBRID">Hybrid</option>
                        </select>
                    </div>

                    <div className="form-field">
                        <label htmlFor="type-transmission">Transmission</label>
                        <select
                            id="type-transmission"
                            name="transmission"
                            value={typeForm.transmission}
                            onChange={handleTypeChange}
                        >
                            <option value="AUTOMATIC">Automatic</option>
                            <option value="MANUAL">Manual</option>
                        </select>
                    </div>

                    <div className="form-field">
                        <label htmlFor="type-horsepower">Horsepower</label>
                        <input
                            id="type-horsepower"
                            name="horsepower"
                            type="number"
                            min="1"
                            value={typeForm.horsepower}
                            onChange={handleTypeChange}
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="type-seats">Seating capacity</label>
                        <input
                            id="type-seats"
                            name="seatingCapacity"
                            type="number"
                            min="1"
                            value={typeForm.seatingCapacity}
                            onChange={handleTypeChange}
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="type-price">Suggested price (CAD)</label>
                        <input
                            id="type-price"
                            name="basePrice"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={typeForm.basePrice}
                            onChange={handleTypeChange}
                        />
                    </div>

                </div>

                <div className="form-actions">
                    <button
                        type="submit"
                        className="button button-primary"
                        disabled={savingType}
                    >
                        {savingType ? 'Saving...' : 'Add vehicle type'}
                    </button>
                </div>

            </form>


            {/* CAR STOCK LIST */}

            <section className="admin-section">

                <div className="admin-section-header">

                    <h2>Stock ({visibleVehicles.length})</h2>

                    <div className="admin-filters">

                        <select
                            aria-label="Filter by vehicle type"
                            value={typeFilter}
                            onChange={event => setTypeFilter(event.target.value)}
                        >
                            <option value="">All types</option>
                            {types.map(type => (
                                <option key={type.id} value={String(type.id)}>
                                    {type.make} {type.model}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Filter by status"
                            value={statusFilter}
                            onChange={event => setStatusFilter(event.target.value)}
                        >
                            <option value="">All statuses</option>
                            <option value="AVAILABLE">Available</option>
                            <option value="RESERVED">Reserved</option>
                            <option value="SOLD">Sold</option>
                        </select>

                    </div>

                </div>

                {visibleVehicles.length === 0 ? (

                    <div className="empty-state">
                        <h3>No vehicles to show</h3>
                        <p>Add stock to a vehicle type, or change the filters.</p>
                    </div>

                ) : (

                    <div className="table-wrapper">

                        <table className="vehicle-table">

                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Vehicle</th>
                                    <th>Year</th>
                                    <th>Colour</th>
                                    <th>Price</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {visibleVehicles.map(vehicle => (

                                    <tr key={vehicle.id}>

                                        <td>#{vehicle.id}</td>

                                        <td className="vehicle-name">
                                            {vehicle.make} {vehicle.model}
                                        </td>

                                        <td>{vehicle.modelYear}</td>
                                        <td>{vehicle.colour || '—'}</td>
                                        <td className="vehicle-price">
                                            {formatCurrency(vehicle.price)}
                                        </td>

                                        <td>
                                            <span className={`status status-${(vehicle.availability || 'unknown').toLowerCase()}`}>
                                                {STATUS_LABELS[vehicle.availability] || 'Not specified'}
                                            </span>
                                        </td>

                                        <td className="row-actions">

                                            {vehicle.availability !== 'SOLD' && (
                                                <button
                                                    type="button"
                                                    className="button-small button-primary"
                                                    onClick={() => handleStatusChange(vehicle, 'SOLD')}
                                                >
                                                    Mark as sold
                                                </button>
                                            )}

                                            <select
                                                aria-label={`Status of vehicle ${vehicle.id}`}
                                                value={vehicle.availability || 'AVAILABLE'}
                                                onChange={event => handleStatusChange(vehicle, event.target.value)}
                                            >
                                                <option value="AVAILABLE">Available</option>
                                                <option value="RESERVED">Reserved</option>
                                                <option value="SOLD">Sold</option>
                                            </select>

                                            <button
                                                type="button"
                                                className="button-small button-danger"
                                                onClick={() => handleDeleteVehicle(vehicle)}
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

export default AdminInventory
