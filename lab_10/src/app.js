import express from 'express';
import sensors from './data/sensors.js';

const app = express();
app.use(express.json());

app.get('/', (req, res) => {
    res.json({ message: 'Acoustic Watch API is running' });
});

app.get('/api/sensors', (req, res) => {
    res.json(sensors);
});

// Додаткові GET-маршрути для перегляду стану системи.
app.get('/api/sensors/active', (req, res) => {
    res.json(sensors.filter(sensor => sensor.status === 'active'));
});

app.get('/api/sensors/stats', (req, res) => {
    const total = sensors.length;
    const active = sensors.filter(sensor => sensor.status === 'active').length;
    const averageNoiseLevel = total
        ? sensors.reduce((sum, sensor) => sum + sensor.noiseLevel, 0) / total
        : 0;
    res.json({ total, active, inactive: total - active, averageNoiseLevel });
});

app.get('/api/sensors/:id', (req, res) => {
    const id = Number(req.params.id);
    const sensor = sensors.find(item => item.id === id);
    if (!sensor) return res.status(404).json({ message: 'Sensor not found' });
    res.json(sensor);
});

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

export default app;
