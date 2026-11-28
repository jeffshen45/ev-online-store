
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { apiRequest } from '../services/api'
import '../styles/vehicles.css'
import '../styles/vehicle-form.css'


const INITIAL_FORM = {
    make: '',
    model: '',
    modelYear: '',
    price: '',
    mileage: '0',
    condition: 'FACTORY_NEW',
    transmission: 'AUTOMATIC',
    fuelType: 'ELECTRIC',
    colour: '',
    horsepower: '',
    seatingCapacity: '',
    availability: 'AVAILABLE'
}


function VehicleForm() {

    const navigate = useNavigate()

    const [form, setForm] = useState(INITIAL_FORM)

    const [error, setError] = useState('')
    const [saving, setSaving] = useState(false)


    function handleChange(event) {

        const { name, value } = event.target

        setForm(current => ({
            ...current,
            [name]: value
        }))

    }


    async function handleSubmit(event) {

        event.preventDefault()

        setError('')
        setSaving(true)

        const vehicle = {
            ...form,

            modelYear: Number(form.modelYear),
            price: Number(form.price),
            mileage: Number(form.mileage),
            horsepower: Number(form.horsepower),
            seatingCapacity: Number(form.seatingCapacity)
        }

        try {

            await apiRequest('/api/admin/vehicles', {
                method: 'POST',
                body: JSON.stringify(vehicle)
            })

            navigate('/vehicles')

        } catch (err) {

            setError(err.message)

        } finally {

            setSaving(false)

        }

    }


    return (

        <main className="page-container">

            <div className="form-page-header">

                <div>
                    <p className="eyebrow">INVENTORY MANAGEMENT</p>
                    <h1>Add Vehicle</h1>

                    <p>
                        Enter the vehicle information below
                        to add it to the store inventory.
                    </p>
                </div>

                <Link
                    to="/vehicles"
                    className="button button-secondary"
                >
                    Back to Inventory
                </Link>

            </div>


            {error && (
                <div className="inventory-message error-message">
                    {error}
                </div>
            )}


            <form className="vehicle-form" onSubmit={handleSubmit}>

                <section className="vehicle-form-section">

                    <h2>Basic Information</h2>

                    <div className="form-grid">

                        <div className="form-field">
                            <label htmlFor="make">Make</label>

                            <input
                                id="make"
                                name="make"
                                value={form.make}
                                onChange={handleChange}
                                required
                                placeholder="e.g. Tesla"
                            />
                        </div>


                        <div className="form-field">
                            <label htmlFor="model">Model</label>

                            <input
                                id="model"
                                name="model"
                                value={form.model}
                                onChange={handleChange}
                                required
                                placeholder="e.g. Model 3"
                            />
                        </div>


                        <div className="form-field">
                            <label htmlFor="modelYear">Year</label>

                            <input
                                id="modelYear"
                                name="modelYear"
                                type="number"
                                min="1900"
                                max="2100"
                                value={form.modelYear}
                                onChange={handleChange}
                                required
                            />
                        </div>


                        <div className="form-field">
                            <label htmlFor="price">Price (CAD)</label>

                            <input
                                id="price"
                                name="price"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={form.price}
                                onChange={handleChange}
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
                                value={form.mileage}
                                onChange={handleChange}
                                required
                            />
                        </div>

                    </div>

                </section>


                <section className="vehicle-form-section">

                    <h2>Additional Information</h2>

                    <div className="form-grid">

                        <div className="form-field">
                            <label htmlFor="condition">Condition</label>

                            <select
                                id="condition"
                                name="condition"
                                value={form.condition}
                                onChange={handleChange}
                                required
                            >
                                <option value="FACTORY_NEW">Factory New</option>
                                <option value="LIGHTLY_USED">Lightly Used</option>
                                <option value="USED">Used</option>
                            </select>
                        </div>


                        <div className="form-field">
                            <label htmlFor="transmission">Transmission</label>

                            <select
                                id="transmission"
                                name="transmission"
                                value={form.transmission}
                                onChange={handleChange}
                                required
                            >
                                <option value="AUTOMATIC">Automatic</option>
                                <option value="MANUAL">Manual</option>
                            </select>
                        </div>


                        <div className="form-field">
                            <label htmlFor="fuelType">Fuel Type</label>

                            <select
                                id="fuelType"
                                name="fuelType"
                                value={form.fuelType}
                                onChange={handleChange}
                                required
                            >
                                <option value="ELECTRIC">Electric</option>
                                <option value="HYBRID">Hybrid</option>
                            </select>
                        </div>


                        <div className="form-field">
                            <label htmlFor="colour">Colour</label>

                            <input
                                id="colour"
                                name="colour"
                                value={form.colour}
                                onChange={handleChange}
                                required
                                placeholder="e.g. Black"
                            />
                        </div>


                        <div className="form-field">
                            <label htmlFor="horsepower">Horsepower</label>

                            <input
                                id="horsepower"
                                name="horsepower"
                                type="number"
                                min="1"
                                value={form.horsepower}
                                onChange={handleChange}
                                required
                            />
                        </div>


                        <div className="form-field">
                            <label htmlFor="seatingCapacity">
                                Seating Capacity
                            </label>

                            <input
                                id="seatingCapacity"
                                name="seatingCapacity"
                                type="number"
                                min="1"
                                value={form.seatingCapacity}
                                onChange={handleChange}
                                required
                            />
                        </div>


                        <div className="form-field">
                            <label htmlFor="availability">Availability</label>

                            <select
                                id="availability"
                                name="availability"
                                value={form.availability}
                                onChange={handleChange}
                                required
                            >
                                <option value="AVAILABLE">Available</option>
                                <option value="RESERVED">Reserved</option>
                                <option value="SOLD">Sold</option>
                            </select>
                        </div>

                    </div>

                </section>


                <div className="form-actions">

                    <Link
                        to="/vehicles"
                        className="button button-secondary"
                    >
                        Cancel
                    </Link>

                    <button
                        type="submit"
                        className="button button-primary"
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : 'Save Vehicle'}
                    </button>

                </div>

            </form>

        </main>

    )

}

export default VehicleForm
