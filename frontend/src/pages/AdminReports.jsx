import { useEffect, useState } from 'react'
import { apiRequest } from '../services/api'
import '../styles/reports.css'

function AdminReports() {
    const [report, setReport] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        async function fetchReport() {
            setLoading(true)
            setError('')
            try {
                const data = await apiRequest('/api/admin/reports/sales')
                setReport(data)
            } catch (err) {
                setError(err.message || 'Unable to load analytics report.')
            } finally {
                setLoading(false)
            }
        }

		
        fetchReport()
    }, [])

	
	
    function formatCurrency(amount) {
        if (amount === null || amount === undefined) {
            return '$0.00'
        }
        return new Intl.NumberFormat('en-CA', {
            style: 'currency',
            currency: 'CAD'
        }).format(amount)
    }

    if (loading) {
        return (
            <main className="reports-container">
                <div className="reports-status-message">
                    Loading sales and inventory analytics...
                </div>
            </main>
        )
    }

    if (error) {
        return (
            <main className="reports-container">
                <div className="reports-error-banner">
                    {error}
                </div>
            </main>
        )
    }

	
	
    let modelEntries = []
    if (report && report.salesByModel) {
        modelEntries = Object.entries(report.salesByModel)
    }

    return (
        <main className="reports-container">
            <header className="reports-header">
                <p className="eyebrow">Administrative Overview</p>
                <h1>Sales & Inventory Analytics</h1>
                <p>Live inventory turnover, unit sales volume, and total sales revenue.</p>
            </header>

            <section className="metrics-grid">
                <div className="metric-card accent">
                    <div className="metric-title">Total Revenue</div>
                    <div className="metric-value">
                        {report && formatCurrency(report.totalRevenue)}
                    </div>
                </div>

                <div className="metric-card success">
                    <div className="metric-title">Vehicles Sold</div>
                    <div className="metric-value">
                        {report && report.totalVehiclesSold}
                    </div>
                </div>

                <div className="metric-card warning">
                    <div className="metric-title">Active Inventory In Stock</div>
                    <div className="metric-value">
                        {report && report.totalVehiclesInStock}
                    </div>
                </div>
            </section>

            <section className="breakdown-card">
                <h2>Sales Volume by Vehicle Model</h2>

                {modelEntries.length === 0 && (
                    <p className="reports-status-message">
                        No sales records recorded yet.
                    </p>
                )}

                {modelEntries.length > 0 && (
                    <table className="model-table">
                        <thead>
                            <tr>
                                <th>Vehicle Model</th>
                                <th>Units Sold</th>
                            </tr>
                        </thead>
                        <tbody>
                            {modelEntries.map(function ([modelName, count]) {
                                return (
                                    <tr key={modelName}>
                                        <td><strong>{modelName}</strong></td>
                                        <td>{count}</td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                )}
            </section>
        </main>
    )
}

export default AdminReports
