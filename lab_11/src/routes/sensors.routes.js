import { Router } from 'express';
import sensors from '../data/sensors.js';

const router = Router();
let nextId = Math.max(0, ...sensors.map(sensor => sensor.id)) + 1;

function validSensor(data) {
    return data && typeof data === 'object' && !Array.isArray(data) &&
        typeof data.name === 'string' && data.name.trim() !== '' &&
        typeof data.district === 'string' && data.district.trim() !== '' &&
        typeof data.noiseLevel === 'number' && Number.isFinite(data.noiseLevel) &&
        data.noiseLevel >= 0 && data.noiseLevel <= 120 &&
        ['active', 'inactive'].includes(data.status);
}
function parseId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}
function sensorFields(data) {
    return {
        name: data.name.trim(),
        district: data.district.trim(),
        noiseLevel: data.noiseLevel,
        status: data.status
    };
}

router.get('/', (req, res) => {
    const { status, district } = req.query;
    let result = sensors;
    if (status !== undefined) result = result.filter(sensor => sensor.status === status);
    if (district !== undefined) result = result.filter(sensor => sensor.district === district);
    res.json(result);
});

router.get('/stats', (req, res) => {
    const total = sensors.length;
    const active = sensors.filter(sensor => sensor.status === 'active').length;
    const averageNoiseLevel = total
        ? sensors.reduce((sum, sensor) => sum + sensor.noiseLevel, 0) / total
        : 0;
    res.json({ total, active, inactive: total - active, averageNoiseLevel });
});

router.get('/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ message: 'Invalid sensor ID' });
    const sensor = sensors.find(item => item.id === id);
    if (!sensor) return res.status(404).json({ message: 'Sensor not found' });
    res.json(sensor);
});

router.post('/', (req, res) => {
    if (!validSensor(req.body)) return res.status(400).json({ message: 'Invalid sensor data' });
    const sensor = { id: nextId++, ...sensorFields(req.body) };
    sensors.push(sensor);
    res.status(201).json(sensor);
});

router.put('/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ message: 'Invalid sensor ID' });
    const sensor = sensors.find(item => item.id === id);
    if (!sensor) return res.status(404).json({ message: 'Sensor not found' });
    if (!validSensor(req.body)) return res.status(400).json({ message: 'Invalid sensor data' });
    Object.assign(sensor, sensorFields(req.body));
    res.json(sensor);
});

router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ message: 'Invalid sensor ID' });
    const index = sensors.findIndex(item => item.id === id);
    if (index === -1) return res.status(404).json({ message: 'Sensor not found' });
    sensors.splice(index, 1);
    res.status(204).send();
});

export default router;
