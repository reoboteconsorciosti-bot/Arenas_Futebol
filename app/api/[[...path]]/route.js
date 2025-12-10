import { MongoClient, ObjectId } from 'mongodb';
import { v4 as uuidv4 } from 'uuid';
import { NextResponse } from 'next/server';

const MONGO_URL = process.env.MONGO_URL;
const DB_NAME = process.env.DB_NAME || 'arena_scheduler';

let cachedClient = null;
let cachedDb = null;

async function connectToDatabase() {
  if (cachedClient && cachedDb) {
    return { client: cachedClient, db: cachedDb };
  }

  const client = await MongoClient.connect(MONGO_URL);
  const db = client.db(DB_NAME);

  cachedClient = client;
  cachedDb = db;

  return { client, db };
}

// Helper para gerar JWT simples (em produção use uma lib adequada)
function generateToken(user) {
  return Buffer.from(JSON.stringify({ id: user.id, email: user.email, role: user.role })).toString('base64');
}

function verifyToken(token) {
  try {
    return JSON.parse(Buffer.from(token, 'base64').toString());
  } catch {
    return null;
  }
}

// Middleware de autenticação
function authenticate(request) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.substring(7);
  return verifyToken(token);
}

export async function GET(request, { params }) {
  try {
    const { db } = await connectToDatabase();
    const path = params?.path || [];
    const endpoint = '/' + path.join('/');

    // Root endpoint
    if (endpoint === '/') {
      return NextResponse.json({ message: 'Arena Scheduler API', version: '1.0' });
    }

    // GET /arenas - Listar todas as arenas
    if (endpoint === '/arenas') {
      const arenas = await db.collection('arenas').find({ active: true }).toArray();
      return NextResponse.json({ success: true, arenas });
    }

    // GET /arenas/:id - Detalhes de uma arena
    if (endpoint.startsWith('/arenas/') && path.length === 2) {
      const arenaId = path[1];
      const arena = await db.collection('arenas').findOne({ id: arenaId, active: true });
      if (!arena) {
        return NextResponse.json({ success: false, error: 'Arena não encontrada' }, { status: 404 });
      }
      return NextResponse.json({ success: true, arena });
    }

    // GET /schedule/:arenaId/:date - Horários disponíveis
    if (endpoint.startsWith('/schedule/') && path.length === 3) {
      const arenaId = path[1];
      const date = path[2]; // formato YYYY-MM-DD

      const arena = await db.collection('arenas').findOne({ id: arenaId });
      if (!arena) {
        return NextResponse.json({ success: false, error: 'Arena não encontrada' }, { status: 404 });
      }

      // Buscar reservas existentes para essa data
      const reservations = await db.collection('reservations')
        .find({ arenaId, date, status: { $in: ['confirmed', 'pending'] } })
        .toArray();

      // Gerar grid de horários (8h às 23h)
      const hours = [];
      for (let h = 8; h < 23; h++) {
        const hourStr = `${h.toString().padStart(2, '0')}:00`;
        const isReserved = reservations.some(r => {
          const startHour = parseInt(r.startTime.split(':')[0]);
          const duration = r.duration;
          return h >= startHour && h < startHour + duration;
        });
        hours.push({
          hour: hourStr,
          available: !isReserved,
          price: arena.pricePerHour
        });
      }

      return NextResponse.json({ success: true, schedule: hours, arena });
    }

    // GET /reservations/my - Minhas reservas
    if (endpoint === '/reservations/my') {
      const user = authenticate(request);
      if (!user) {
        return NextResponse.json({ success: false, error: 'Não autenticado' }, { status: 401 });
      }

      const reservations = await db.collection('reservations')
        .find({ userId: user.id })
        .sort({ createdAt: -1 })
        .toArray();

      // Enriquecer com dados da arena
      for (let res of reservations) {
        const arena = await db.collection('arenas').findOne({ id: res.arenaId });
        res.arenaName = arena?.name || 'Arena';
        res.arenaAddress = arena?.address || '';
      }

      return NextResponse.json({ success: true, reservations });
    }

    // GET /owner/arenas - Arenas do dono
    if (endpoint === '/owner/arenas') {
      const user = authenticate(request);
      if (!user || user.role !== 'owner') {
        return NextResponse.json({ success: false, error: 'Acesso negado' }, { status: 403 });
      }

      const arenas = await db.collection('arenas').find({ ownerId: user.id }).toArray();
      return NextResponse.json({ success: true, arenas });
    }

    // GET /owner/reservations - Reservas das arenas do dono
    if (endpoint === '/owner/reservations') {
      const user = authenticate(request);
      if (!user || user.role !== 'owner') {
        return NextResponse.json({ success: false, error: 'Acesso negado' }, { status: 403 });
      }

      const arenas = await db.collection('arenas').find({ ownerId: user.id }).toArray();
      const arenaIds = arenas.map(a => a.id);

      const reservations = await db.collection('reservations')
        .find({ arenaId: { $in: arenaIds } })
        .sort({ createdAt: -1 })
        .toArray();

      // Enriquecer com dados
      for (let res of reservations) {
        const arena = arenas.find(a => a.id === res.arenaId);
        const user = await db.collection('users').findOne({ id: res.userId });
        res.arenaName = arena?.name || 'Arena';
        res.userName = user?.name || 'Cliente';
        res.userEmail = user?.email || '';
      }

      return NextResponse.json({ success: true, reservations });
    }

    // GET /admin/stats - Estatísticas gerais
    if (endpoint === '/admin/stats') {
      const user = authenticate(request);
      if (!user || user.role !== 'admin') {
        return NextResponse.json({ success: false, error: 'Acesso negado' }, { status: 403 });
      }

      const totalArenas = await db.collection('arenas').countDocuments();
      const totalUsers = await db.collection('users').countDocuments();
      const totalReservations = await db.collection('reservations').countDocuments();
      const totalRevenue = await db.collection('reservations')
        .aggregate([
          { $match: { status: 'confirmed' } },
          { $group: { _id: null, total: { $sum: '$totalPrice' } } }
        ])
        .toArray();

      return NextResponse.json({
        success: true,
        stats: {
          totalArenas,
          totalUsers,
          totalReservations,
          totalRevenue: totalRevenue[0]?.total || 0
        }
      });
    }

    // GET /admin/arenas - Todas as arenas (admin)
    if (endpoint === '/admin/arenas') {
      const user = authenticate(request);
      if (!user || user.role !== 'admin') {
        return NextResponse.json({ success: false, error: 'Acesso negado' }, { status: 403 });
      }

      const arenas = await db.collection('arenas').find({}).toArray();
      return NextResponse.json({ success: true, arenas });
    }

    // GET /admin/users - Todos os usuários (admin)
    if (endpoint === '/admin/users') {
      const user = authenticate(request);
      if (!user || user.role !== 'admin') {
        return NextResponse.json({ success: false, error: 'Acesso negado' }, { status: 403 });
      }

      const users = await db.collection('users').find({}).toArray();
      return NextResponse.json({ success: true, users });
    }

    return NextResponse.json({ success: false, error: 'Endpoint não encontrado' }, { status: 404 });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    const { db } = await connectToDatabase();
    const path = params?.path || [];
    const endpoint = '/' + path.join('/');
    const body = await request.json();

    // POST /auth/register - Registro de usuário
    if (endpoint === '/auth/register') {
      const { email, password, name, role } = body;

      // Verificar se já existe
      const existing = await db.collection('users').findOne({ email });
      if (existing) {
        return NextResponse.json({ success: false, error: 'Email já cadastrado' }, { status: 400 });
      }

      const user = {
        id: uuidv4(),
        email,
        password, // Em produção, use hash!
        name,
        role: role || 'client',
        createdAt: new Date().toISOString()
      };

      await db.collection('users').insertOne(user);

      const token = generateToken(user);
      return NextResponse.json({
        success: true,
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        token
      });
    }

    // POST /auth/login - Login
    if (endpoint === '/auth/login') {
      const { email, password } = body;

      const user = await db.collection('users').findOne({ email, password });
      if (!user) {
        return NextResponse.json({ success: false, error: 'Credenciais inválidas' }, { status: 401 });
      }

      const token = generateToken(user);
      return NextResponse.json({
        success: true,
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        token
      });
    }

    // POST /reservations - Criar reserva
    if (endpoint === '/reservations') {
      const user = authenticate(request);
      if (!user) {
        return NextResponse.json({ success: false, error: 'Não autenticado' }, { status: 401 });
      }

      const { arenaId, date, startTime, duration } = body;

      // Verificar disponibilidade
      const startHour = parseInt(startTime.split(':')[0]);
      const existingReservations = await db.collection('reservations')
        .find({
          arenaId,
          date,
          status: { $in: ['confirmed', 'pending'] }
        })
        .toArray();

      // Verificar conflito
      const hasConflict = existingReservations.some(r => {
        const rStartHour = parseInt(r.startTime.split(':')[0]);
        const rEndHour = rStartHour + r.duration;
        const newEndHour = startHour + duration;
        return (
          (startHour >= rStartHour && startHour < rEndHour) ||
          (newEndHour > rStartHour && newEndHour <= rEndHour) ||
          (startHour <= rStartHour && newEndHour >= rEndHour)
        );
      });

      if (hasConflict) {
        return NextResponse.json({ success: false, error: 'Horário não disponível' }, { status: 400 });
      }

      // Buscar preço da arena
      const arena = await db.collection('arenas').findOne({ id: arenaId });
      const totalPrice = arena.pricePerHour * duration;

      const reservation = {
        id: uuidv4(),
        userId: user.id,
        arenaId,
        date,
        startTime,
        duration,
        totalPrice,
        status: 'pending',
        paymentMethod: null,
        createdAt: new Date().toISOString()
      };

      await db.collection('reservations').insertOne(reservation);

      return NextResponse.json({ success: true, reservation });
    }

    // POST /payment/confirm - Confirmar pagamento (simulado)
    if (endpoint === '/payment/confirm') {
      const user = authenticate(request);
      if (!user) {
        return NextResponse.json({ success: false, error: 'Não autenticado' }, { status: 401 });
      }

      const { reservationId, paymentMethod } = body;

      const result = await db.collection('reservations').updateOne(
        { id: reservationId, userId: user.id },
        {
          $set: {
            status: 'confirmed',
            paymentMethod,
            confirmedAt: new Date().toISOString()
          }
        }
      );

      if (result.matchedCount === 0) {
        return NextResponse.json({ success: false, error: 'Reserva não encontrada' }, { status: 404 });
      }

      return NextResponse.json({ success: true, message: 'Pagamento confirmado!' });
    }

    // POST /owner/arenas - Criar arena
    if (endpoint === '/owner/arenas') {
      const user = authenticate(request);
      if (!user || user.role !== 'owner') {
        return NextResponse.json({ success: false, error: 'Acesso negado' }, { status: 403 });
      }

      const { name, address, city, fieldType, pricePerHour, images } = body;

      const arena = {
        id: uuidv4(),
        ownerId: user.id,
        name,
        address,
        city,
        fieldType,
        pricePerHour,
        images: images || [],
        active: true,
        createdAt: new Date().toISOString()
      };

      await db.collection('arenas').insertOne(arena);

      return NextResponse.json({ success: true, arena });
    }

    return NextResponse.json({ success: false, error: 'Endpoint não encontrado' }, { status: 404 });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const { db } = await connectToDatabase();
    const path = params?.path || [];
    const endpoint = '/' + path.join('/');
    
    // Only parse JSON body for endpoints that need it (not for cancellation)
    let body = null;
    if (!endpoint.endsWith('/cancel')) {
      body = await request.json();
    }

    // PUT /owner/arenas/:id - Atualizar arena
    if (endpoint.startsWith('/owner/arenas/') && path.length === 3) {
      const user = authenticate(request);
      if (!user || user.role !== 'owner') {
        return NextResponse.json({ success: false, error: 'Acesso negado' }, { status: 403 });
      }

      const arenaId = path[2];
      const { name, address, city, fieldType, pricePerHour, images, active } = body;

      const result = await db.collection('arenas').updateOne(
        { id: arenaId, ownerId: user.id },
        {
          $set: {
            ...(name && { name }),
            ...(address && { address }),
            ...(city && { city }),
            ...(fieldType && { fieldType }),
            ...(pricePerHour && { pricePerHour }),
            ...(images && { images }),
            ...(active !== undefined && { active }),
            updatedAt: new Date().toISOString()
          }
        }
      );

      if (result.matchedCount === 0) {
        return NextResponse.json({ success: false, error: 'Arena não encontrada' }, { status: 404 });
      }

      return NextResponse.json({ success: true, message: 'Arena atualizada' });
    }

    // PUT /reservations/:id/cancel - Cancelar reserva
    if (endpoint.startsWith('/reservations/') && endpoint.endsWith('/cancel')) {
      const user = authenticate(request);
      if (!user) {
        return NextResponse.json({ success: false, error: 'Não autenticado' }, { status: 401 });
      }

      const reservationId = path[1];

      const result = await db.collection('reservations').updateOne(
        { id: reservationId, userId: user.id, status: { $ne: 'cancelled' } },
        {
          $set: {
            status: 'cancelled',
            cancelledAt: new Date().toISOString()
          }
        }
      );

      if (result.matchedCount === 0) {
        return NextResponse.json({ success: false, error: 'Reserva não encontrada ou já cancelada' }, { status: 404 });
      }

      return NextResponse.json({ success: true, message: 'Reserva cancelada' });
    }

    return NextResponse.json({ success: false, error: 'Endpoint não encontrado' }, { status: 404 });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { db } = await connectToDatabase();
    const path = params?.path || [];
    const endpoint = '/' + path.join('/');

    // DELETE /admin/arenas/:id - Deletar arena (admin)
    if (endpoint.startsWith('/admin/arenas/') && path.length === 3) {
      const user = authenticate(request);
      if (!user || user.role !== 'admin') {
        return NextResponse.json({ success: false, error: 'Acesso negado' }, { status: 403 });
      }

      const arenaId = path[2];
      await db.collection('arenas').deleteOne({ id: arenaId });

      return NextResponse.json({ success: true, message: 'Arena deletada' });
    }

    return NextResponse.json({ success: false, error: 'Endpoint não encontrado' }, { status: 404 });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
