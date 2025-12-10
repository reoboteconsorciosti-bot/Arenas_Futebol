const { MongoClient } = require('mongodb');

async function test() {
  const client = await MongoClient.connect('mongodb://localhost:27017');
  const db = client.db('arena_scheduler');
  
  console.log('Testing database connection...');
  
  const arenas = await db.collection('arenas').find({}).toArray();
  console.log(`Total arenas: ${arenas.length}`);
  
  const activeArenas = await db.collection('arenas').find({ active: true }).toArray();
  console.log(`Active arenas: ${activeArenas.length}`);
  
  if (arenas.length > 0) {
    console.log('First arena:', JSON.stringify(arenas[0], null, 2));
  }
  
  await client.close();
}

test().catch(console.error);
