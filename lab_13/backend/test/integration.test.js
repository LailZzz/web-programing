const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const app = require('../src/app');
const Sensor = require('../src/models/sensor.model');
const {seedIfEmpty} = require('../src/services/seed');
const uri = process.env.MONGODB_TEST_URI;
test('HTTP + MongoDB integration (isolated local test database)', {skip: !uri}, async t => {
  if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/[^?]*)?(\?.*)?$/.test(uri))
    throw new Error('Use a local MongoDB URI for integration tests.');
  const dbName = 'acoustic_lab_test_' + require('node:crypto').randomUUID().replaceAll('-','');
  await mongoose.connect(uri, {dbName, serverSelectionTimeoutMS: 5000});
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = async (path, status=200, method='GET', body) => {
    const response = await fetch(base + path, {method, ...(body ? {headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
    assert.equal(response.status, status, path);
    return response.status === 204 ? null : await response.json();
  };
  const api='/api/sensors';
  await t.test('seed and health', async () => {
    await Sensor.init(); assert.equal(await seedIfEmpty(),30); assert.equal(await seedIfEmpty(),0);
    assert.equal((await request('/health')).database,'connected');
    assert.equal((await request(api)).length,30);
  });
  await t.test('filters, pagination, sorting, text and bounds', async () => {
    assert.equal((await request(api+'?location='+encodeURIComponent('Львів'))).length,6);
    assert.equal((await request(api+'?isOnline=true')).length,15);
    const p=await request(api+'/search?page=2&limit=5&sort=batteryLevel&order=asc');
    assert.deepEqual(p.pagination,{page:2,limit:5,total:30,totalPages:6});
    assert.equal(p.data.length,5);
    assert.ok(p.data.every((x,i,a)=>i===0||x.batteryLevel>=a[i-1].batteryLevel));
    assert.equal((await request(api+'/search?search=Sensor-001')).pagination.total,1);
    assert.equal((await request(api+'/search?search=no-sensor-matches')).pagination.total,0);
    await request(api+'?minBattery=101',400);
    await request(api+'?page=0',400);
    await request(api+'?status=wrong',400);
  });
  await t.test('summary, groups, low battery and top noise',async()=>{
    const s=await request(api+'/statistics/summary');
    assert.equal(s.total,30);
    const rows=await Sensor.find().lean();
    assert.equal(s.active, rows.filter(x=>x.status==='active').length);
    assert.equal(s.lowBattery,rows.filter(x=>x.batteryLevel<20).length);
    assert.equal(s.maxNoise,Math.max(...rows.map(x=>x.noiseLevel)));
    assert.equal((await request(api+'/statistics/by-location')).reduce((n,x)=>n+x.total,0),30);
    assert.equal((await request(api+'/statistics/by-status')).reduce((n,x)=>n+x.total,0),30);
    assert.ok((await request(api+'/statistics/low-battery')).every(x=>x.batteryLevel<20 && x.isCritical));
    const top=await request(api+'/statistics/top-noise?limit=5');
    assert.equal(top.length,5);assert.equal(top[0].noiseLevel,s.maxNoise);
    await request(api+'/statistics/top-noise?limit=0',400);
  });
  await t.test('create, read, update, validation and delete',async()=>{
    const body={name:'Тестовий сенсор',location:'Львів',district:'Центр',status:'active',batteryLevel:75,noiseLevel:55,isOnline:true};
    const created=await request(api,201,'POST',body);
    const endpoint=api+'/'+created._id;
    assert.equal((await request(endpoint)).name,body.name);
    assert.equal((await request(endpoint,200,'PATCH',{batteryLevel:40})).batteryLevel,40);
    assert.equal((await request(endpoint,200,'PUT',{noiseLevel:60})).noiseLevel,60);
    await request(api,400,'POST',{...body,batteryLevel:101});
    await request(endpoint,400,'PATCH',{noiseLevel:141});
    await request(endpoint,400,'PATCH',{wrong:1});
    await request(api+'/not-an-id',400);
    await request(endpoint,204,'DELETE');
    await request(endpoint,404);
    await request(endpoint,404,'DELETE');
    assert.equal((await request(api+'/statistics/summary')).total,30);
  });
});
