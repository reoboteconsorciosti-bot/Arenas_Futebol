const { MongoClient } = require('mongodb');
const { v4: uuidv4 } = require('uuid');

const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'arena_scheduler';

async function seed() {
  console.log('🌱 Iniciando seed do banco de dados...');
  
  const client = await MongoClient.connect(MONGO_URL);
  const db = client.db(DB_NAME);

  // Limpar cole\u00e7\u00f5es existentes
  try {
    await db.collection('users').deleteMany({});
    await db.collection('arenas').deleteMany({});
    await db.collection('reservations').deleteMany({});
    console.log('✅ Cole\u00e7\u00f5es limpas');
  } catch (err) {
    console.log('⚠️  Cole\u00e7\u00f5es ainda n\u00e3o existiam');
  }

  // Criar usu\u00e1rios
  const adminUser = {
    id: uuidv4(),
    email: 'admin@arena.com',
    password: 'admin123',
    name: 'Administrador',
    role: 'admin',
    createdAt: new Date().toISOString()
  };

  const ownerUser = {
    id: uuidv4(),
    email: 'dono@arena.com',
    password: 'dono123',
    name: 'Carlos Silva',
    role: 'owner',
    createdAt: new Date().toISOString()
  };

  const clientUser = {
    id: uuidv4(),
    email: 'cliente@arena.com',
    password: 'cliente123',
    name: 'Jo\u00e3o Santos',
    role: 'client',
    createdAt: new Date().toISOString()
  };

  await db.collection('users').insertMany([adminUser, ownerUser, clientUser]);
  console.log('✅ Usu\u00e1rios criados');
  console.log('   - Admin: admin@arena.com / admin123');
  console.log('   - Dono: dono@arena.com / dono123');
  console.log('   - Cliente: cliente@arena.com / cliente123');

  // Criar arenas em Campo Grande - MS
  const arenas = [
    {
      id: uuidv4(),
      ownerId: ownerUser.id,
      name: 'Arena Central Sport',
      address: 'Rua 14 de Julho, 2500 - Centro',
      city: 'Campo Grande',
      fieldType: 'society',
      pricePerHour: 120,
      images: [],
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      ownerId: ownerUser.id,
      name: 'Arena Guanandi',
      address: 'Av. Gury Marques, 1800 - Guanandi',
      city: 'Campo Grande',
      fieldType: 'society',
      pricePerHour: 100,
      images: [],
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      ownerId: ownerUser.id,
      name: 'Arena Aero Rancho',
      address: 'Rua das Am\u00e9ricas, 450 - Aero Rancho',
      city: 'Campo Grande',
      fieldType: 'futsal',
      pricePerHour: 90,
      images: [],
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      ownerId: ownerUser.id,
      name: 'Arena Jardim dos Estados',
      address: 'Av. Afonso Pena, 3800 - Jardim dos Estados',
      city: 'Campo Grande',
      fieldType: 'society',
      pricePerHour: 150,
      images: [],
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      ownerId: ownerUser.id,
      name: 'Arena Vila Nasser',
      address: 'Rua Maracaju, 1200 - Vila Nasser',
      city: 'Campo Grande',
      fieldType: '7',
      pricePerHour: 180,
      images: [],
      active: true,
      createdAt: new Date().toISOString()
    }
  ];

  await db.collection('arenas').insertMany(arenas);
  console.log('✅ 5 arenas criadas em Campo Grande - MS');

  // Criar algumas reservas de exemplo
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  const reservations = [
    {
      id: uuidv4(),
      userId: clientUser.id,
      arenaId: arenas[0].id,
      date: tomorrow.toISOString().split('T')[0],
      startTime: '18:00',
      duration: 2,
      totalPrice: 240,
      status: 'confirmed',
      paymentMethod: 'pix',
      createdAt: new Date().toISOString(),
      confirmedAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      userId: clientUser.id,
      arenaId: arenas[1].id,
      date: today.toISOString().split('T')[0],
      startTime: '20:00',
      duration: 1,
      totalPrice: 100,
      status: 'confirmed',
      paymentMethod: 'card',
      createdAt: new Date().toISOString(),
      confirmedAt: new Date().toISOString()
    }
  ];

  await db.collection('reservations').insertMany(reservations);
  console.log('✅ Reservas de exemplo criadas');

  await client.close();
  console.log('🎉 Seed conclu\u00eddo com sucesso!');
  console.log('');
  console.log('📋 Resumo:');
  console.log('   - 3 usu\u00e1rios (admin, dono, cliente)');
  console.log('   - 5 arenas em Campo Grande - MS');
  console.log('   - 2 reservas de exemplo');
  console.log('');
  console.log('🔗 Acesse: http://localhost:3000');
}

seed().catch(console.error);
