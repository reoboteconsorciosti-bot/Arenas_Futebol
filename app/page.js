'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { CalendarIcon, ClockIcon, MapPinIcon, UsersIcon, TrophyIcon, CreditCardIcon, CalendarDaysIcon, BarChartIcon, PlusIcon, SettingsIcon, LogOutIcon } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Textarea } from '@/components/ui/textarea'

const App = () => {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Auth states
  const [authMode, setAuthMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState('client')

  // Client states
  const [arenas, setArenas] = useState([])
  const [selectedArena, setSelectedArena] = useState(null)
  const [selectedDate, setSelectedDate] = useState('')
  const [schedule, setSchedule] = useState([])
  const [myReservations, setMyReservations] = useState([])
  const [bookingData, setBookingData] = useState(null)
  const [showPayment, setShowPayment] = useState(false)

  // Owner states
  const [ownerArenas, setOwnerArenas] = useState([])
  const [ownerReservations, setOwnerReservations] = useState([])
  const [showCreateArena, setShowCreateArena] = useState(false)
  const [newArena, setNewArena] = useState({
    name: '',
    address: '',
    city: 'Campo Grande',
    fieldType: 'society',
    pricePerHour: 100,
    images: []
  })

  // Admin states
  const [stats, setStats] = useState({})
  const [allArenas, setAllArenas] = useState([])
  const [allUsers, setAllUsers] = useState([])

  useEffect(() => {
    // Verificar token salvo
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')
    if (token && userData) {
      setUser(JSON.parse(userData))
    }
  }, [])

  useEffect(() => {
    if (user) {
      if (user.role === 'client') {
        loadArenas()
      } else if (user.role === 'owner') {
        loadOwnerData()
      } else if (user.role === 'admin') {
        loadAdminData()
      }
    }
  }, [user])

  const apiCall = async (endpoint, options = {}) => {
    const token = localStorage.getItem('token')
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers
    }

    const response = await fetch(`/api${endpoint}`, {
      ...options,
      headers
    })

    const data = await response.json()
    if (!data.success) {
      throw new Error(data.error || 'Erro na requisição')
    }
    return data
  }

  const handleAuth = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register'
      const payload = authMode === 'login' 
        ? { email, password }
        : { email, password, name, role }

      const data = await apiCall(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      })

      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      setUser(data.user)
      setSuccess('Login realizado com sucesso!')
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    setSelectedArena(null)
    setSelectedDate('')
    setSchedule([])
  }

  // CLIENT FUNCTIONS
  const loadArenas = async () => {
    try {
      const data = await apiCall('/arenas')
      setArenas(data.arenas)
    } catch (err) {
      setError(err.message)
    }
  }

  const loadSchedule = async (arenaId, date) => {
    try {
      const data = await apiCall(`/schedule/${arenaId}/${date}`)
      setSchedule(data.schedule)
      setSelectedArena(data.arena)
      setSelectedDate(date)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleBooking = async (hour, duration) => {
    setError('')
    try {
      const startTime = hour
      const data = await apiCall('/reservations', {
        method: 'POST',
        body: JSON.stringify({
          arenaId: selectedArena.id,
          date: selectedDate,
          startTime,
          duration
        })
      })
      setBookingData(data.reservation)
      setShowPayment(true)
    } catch (err) {
      setError(err.message)
    }
  }

  const handlePayment = async (method) => {
    setIsLoading(true)
    setError('')
    try {
      await apiCall('/payment/confirm', {
        method: 'POST',
        body: JSON.stringify({
          reservationId: bookingData.id,
          paymentMethod: method
        })
      })
      setSuccess('Reserva confirmada com sucesso!')
      setShowPayment(false)
      setBookingData(null)
      loadMyReservations()
      // Recarregar schedule
      if (selectedArena && selectedDate) {
        loadSchedule(selectedArena.id, selectedDate)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const loadMyReservations = async () => {
    try {
      const data = await apiCall('/reservations/my')
      setMyReservations(data.reservations)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCancelReservation = async (reservationId) => {
    try {
      await apiCall(`/reservations/${reservationId}/cancel`, { method: 'PUT' })
      setSuccess('Reserva cancelada!')
      loadMyReservations()
    } catch (err) {
      setError(err.message)
    }
  }

  // OWNER FUNCTIONS
  const loadOwnerData = async () => {
    try {
      const [arenasData, reservationsData] = await Promise.all([
        apiCall('/owner/arenas'),
        apiCall('/owner/reservations')
      ])
      setOwnerArenas(arenasData.arenas)
      setOwnerReservations(reservationsData.reservations)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCreateArena = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    try {
      await apiCall('/owner/arenas', {
        method: 'POST',
        body: JSON.stringify(newArena)
      })
      setSuccess('Arena criada com sucesso!')
      setShowCreateArena(false)
      setNewArena({
        name: '',
        address: '',
        city: 'Campo Grande',
        fieldType: 'society',
        pricePerHour: 100,
        images: []
      })
      loadOwnerData()
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  // ADMIN FUNCTIONS
  const loadAdminData = async () => {
    try {
      const [statsData, arenasData, usersData] = await Promise.all([
        apiCall('/admin/stats'),
        apiCall('/admin/arenas'),
        apiCall('/admin/users')
      ])
      setStats(statsData.stats)
      setAllArenas(arenasData.arenas)
      setAllUsers(usersData.users)
    } catch (err) {
      setError(err.message)
    }
  }

  // AUTH VIEW
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-50">
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-md mx-auto">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-green-600 rounded-full mb-4">
                <TrophyIcon className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">Arena Scheduler</h1>
              <p className="text-gray-600">Aluguel de Campos Society em Campo Grande - MS</p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>{authMode === 'login' ? 'Login' : 'Cadastro'}</CardTitle>
                <CardDescription>
                  {authMode === 'login' ? 'Entre na sua conta' : 'Crie sua conta'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAuth} className="space-y-4">
                  {authMode === 'register' && (
                    <div className="space-y-2">
                      <Label htmlFor="name">Nome</Label>
                      <Input
                        id="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        placeholder="Seu nome"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="seu@email.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Senha</Label>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                    />
                  </div>

                  {authMode === 'register' && (
                    <div className="space-y-2">
                      <Label htmlFor="role">Tipo de Conta</Label>
                      <Select value={role} onValueChange={setRole}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="client">Cliente (Alugar campos)</SelectItem>
                          <SelectItem value="owner">Dono de Arena (Gerenciar campos)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  {success && (
                    <Alert className="border-green-500 text-green-700">
                      <AlertDescription>{success}</AlertDescription>
                    </Alert>
                  )}

                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? 'Carregando...' : authMode === 'login' ? 'Entrar' : 'Cadastrar'}
                  </Button>

                  <Button
                    type="button"
                    variant="link"
                    className="w-full"
                    onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                  >
                    {authMode === 'login' ? 'Criar conta' : 'Já tenho conta'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // CLIENT DASHBOARD
  if (user.role === 'client') {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                  <TrophyIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">Arena Scheduler</h1>
                  <p className="text-sm text-gray-500">Olá, {user.name}</p>
                </div>
              </div>
              <Button variant="outline" onClick={handleLogout}>
                <LogOutIcon className="w-4 h-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </header>

        <div className="container mx-auto px-4 py-8">
          <Tabs defaultValue="arenas" className="space-y-6">
            <TabsList>
              <TabsTrigger value="arenas">Reservar Campo</TabsTrigger>
              <TabsTrigger value="reservations" onClick={loadMyReservations}>Minhas Reservas</TabsTrigger>
            </TabsList>

            {/* Tab: Arenas */}
            <TabsContent value="arenas" className="space-y-6">
              {!selectedArena ? (
                <div>
                  <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Escolha uma Arena</h2>
                    <p className="text-gray-600">Campos disponíveis em Campo Grande - MS</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {arenas.map((arena) => (
                      <Card key={arena.id} className="hover:shadow-lg transition-shadow cursor-pointer">
                        <div className="h-48 bg-gradient-to-br from-green-400 to-green-600 rounded-t-lg" />
                        <CardHeader>
                          <CardTitle>{arena.name}</CardTitle>
                          <CardDescription className="space-y-2">
                            <div className="flex items-center gap-2">
                              <MapPinIcon className="w-4 h-4" />
                              <span>{arena.address}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <UsersIcon className="w-4 h-4" />
                              <span>Campo {arena.fieldType}</span>
                            </div>
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-2xl font-bold text-green-600">R$ {arena.pricePerHour}</p>
                              <p className="text-sm text-gray-500">por hora</p>
                            </div>
                            <div>
                              <Label htmlFor={`date-${arena.id}`} className="text-sm mb-1 block">Escolha a data</Label>
                              <Input
                                id={`date-${arena.id}`}
                                type="date"
                                min={new Date().toISOString().split('T')[0]}
                                onChange={(e) => {
                                  if (e.target.value) {
                                    loadSchedule(arena.id, e.target.value)
                                  }
                                }}
                                className="w-40"
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <Button variant="outline" onClick={() => { setSelectedArena(null); setSchedule([]); setSelectedDate('') }} className="mb-4">
                    ← Voltar
                  </Button>

                  <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">{selectedArena.name}</h2>
                    <p className="text-gray-600">{selectedArena.address}</p>
                    <div className="mt-2">
                      <Badge>{new Date(selectedDate).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</Badge>
                    </div>
                  </div>

                  {error && (
                    <Alert variant="destructive" className="mb-4">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  <Card>
                    <CardHeader>
                      <CardTitle>Horários Disponíveis</CardTitle>
                      <CardDescription>Selecione o horário e a duração</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                        {schedule.map((slot) => (
                          <Dialog key={slot.hour}>
                            <DialogTrigger asChild>
                              <Button
                                variant={slot.available ? "outline" : "secondary"}
                                disabled={!slot.available}
                                className={`h-20 ${slot.available ? 'border-green-500 hover:bg-green-50' : 'opacity-50 cursor-not-allowed'}`}
                              >
                                <div className="text-center">
                                  <ClockIcon className="w-5 h-5 mx-auto mb-1" />
                                  <div className="font-bold">{slot.hour}</div>
                                  <div className="text-xs">{slot.available ? 'Disponível' : 'Ocupado'}</div>
                                </div>
                              </Button>
                            </DialogTrigger>
                            {slot.available && (
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Confirmar Reserva</DialogTitle>
                                  <DialogDescription>
                                    {selectedArena.name} - {slot.hour}
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div>
                                    <Label>Quantas horas?</Label>
                                    <div className="grid grid-cols-3 gap-2 mt-2">
                                      {[1, 2, 3].map((duration) => (
                                        <Button
                                          key={duration}
                                          onClick={() => handleBooking(slot.hour, duration)}
                                          variant="outline"
                                          className="h-auto py-4"
                                        >
                                          <div className="text-center">
                                            <div className="text-2xl font-bold">{duration}h</div>
                                            <div className="text-sm text-green-600">R$ {slot.price * duration}</div>
                                          </div>
                                        </Button>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </DialogContent>
                            )}
                          </Dialog>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            {/* Tab: Reservations */}
            <TabsContent value="reservations">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Minhas Reservas</h2>
                <p className="text-gray-600">Histórico de reservas</p>
              </div>

              {success && (
                <Alert className="border-green-500 text-green-700 mb-4">
                  <AlertDescription>{success}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-4">
                {myReservations.map((res) => (
                  <Card key={res.id}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold">{res.arenaName}</h3>
                            <Badge variant={res.status === 'confirmed' ? 'default' : res.status === 'cancelled' ? 'destructive' : 'secondary'}>
                              {res.status === 'confirmed' ? 'Confirmada' : res.status === 'cancelled' ? 'Cancelada' : 'Pendente'}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600">{res.arenaAddress}</p>
                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-1">
                              <CalendarIcon className="w-4 h-4" />
                              <span>{new Date(res.date).toLocaleDateString('pt-BR')}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <ClockIcon className="w-4 h-4" />
                              <span>{res.startTime} ({res.duration}h)</span>
                            </div>
                          </div>
                          <div className="text-lg font-bold text-green-600">R$ {res.totalPrice}</div>
                        </div>
                        {res.status === 'confirmed' && (
                          <Button variant="outline" onClick={() => handleCancelReservation(res.id)}>
                            Cancelar
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {myReservations.length === 0 && (
                  <Card>
                    <CardContent className="p-12 text-center text-gray-500">
                      Você ainda não tem reservas
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Payment Modal */}
        <Dialog open={showPayment} onOpenChange={setShowPayment}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Pagamento</DialogTitle>
              <DialogDescription>Escolha a forma de pagamento</DialogDescription>
            </DialogHeader>
            {bookingData && (
              <div className="space-y-4">
                <Card className="bg-gray-50">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Arena:</span>
                      <span className="font-bold">{selectedArena?.name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Data:</span>
                      <span>{new Date(bookingData.date).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Horário:</span>
                      <span>{bookingData.startTime} ({bookingData.duration}h)</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="font-bold">Total:</span>
                      <span className="text-2xl font-bold text-green-600">R$ {bookingData.totalPrice}</span>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-2">
                  <Button
                    className="w-full h-16 text-lg"
                    onClick={() => handlePayment('pix')}
                    disabled={isLoading}
                  >
                    <CreditCardIcon className="w-6 h-6 mr-2" />
                    Pagar com Pix
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full h-16 text-lg"
                    onClick={() => handlePayment('card')}
                    disabled={isLoading}
                  >
                    <CreditCardIcon className="w-6 h-6 mr-2" />
                    Pagar com Cartão
                  </Button>
                </div>

                <p className="text-xs text-gray-500 text-center">
                  🔒 Pagamento 100% seguro (Simulação)
                </p>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  // OWNER DASHBOARD
  if (user.role === 'owner') {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                  <TrophyIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">Painel do Dono</h1>
                  <p className="text-sm text-gray-500">{user.name}</p>
                </div>
              </div>
              <Button variant="outline" onClick={handleLogout}>
                <LogOutIcon className="w-4 h-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </header>

        <div className="container mx-auto px-4 py-8">
          <Tabs defaultValue="arenas" className="space-y-6">
            <TabsList>
              <TabsTrigger value="arenas">Minhas Arenas</TabsTrigger>
              <TabsTrigger value="reservations">Reservas</TabsTrigger>
              <TabsTrigger value="financial">Financeiro</TabsTrigger>
            </TabsList>

            {/* Tab: Arenas */}
            <TabsContent value="arenas" className="space-y-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Minhas Arenas</h2>
                  <p className="text-gray-600">Gerencie suas arenas</p>
                </div>
                <Button onClick={() => setShowCreateArena(true)}>
                  <PlusIcon className="w-4 h-4 mr-2" />
                  Nova Arena
                </Button>
              </div>

              {success && (
                <Alert className="border-green-500 text-green-700">
                  <AlertDescription>{success}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ownerArenas.map((arena) => (
                  <Card key={arena.id}>
                    <div className="h-32 bg-gradient-to-br from-green-400 to-green-600 rounded-t-lg" />
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        {arena.name}
                        <Badge variant={arena.active ? "default" : "secondary"}>
                          {arena.active ? 'Ativa' : 'Inativa'}
                        </Badge>
                      </CardTitle>
                      <CardDescription className="space-y-1">
                        <div className="flex items-center gap-2">
                          <MapPinIcon className="w-4 h-4" />
                          <span>{arena.address}</span>
                        </div>
                        <div>Campo {arena.fieldType}</div>
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-green-600">R$ {arena.pricePerHour}/h</div>
                    </CardContent>
                  </Card>
                ))}
                {ownerArenas.length === 0 && (
                  <Card className="col-span-full">
                    <CardContent className="p-12 text-center text-gray-500">
                      Você ainda não cadastrou nenhuma arena
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            {/* Tab: Reservations */}
            <TabsContent value="reservations">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Reservas</h2>
                <p className="text-gray-600">Todas as reservas das suas arenas</p>
              </div>

              <div className="space-y-4">
                {ownerReservations.map((res) => (
                  <Card key={res.id}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold">{res.arenaName}</h3>
                            <Badge variant={res.status === 'confirmed' ? 'default' : 'secondary'}>
                              {res.status === 'confirmed' ? 'Confirmada' : res.status === 'cancelled' ? 'Cancelada' : 'Pendente'}
                            </Badge>
                          </div>
                          <div className="text-sm text-gray-600">
                            Cliente: {res.userName} ({res.userEmail})
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-1">
                              <CalendarIcon className="w-4 h-4" />
                              <span>{new Date(res.date).toLocaleDateString('pt-BR')}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <ClockIcon className="w-4 h-4" />
                              <span>{res.startTime} ({res.duration}h)</span>
                            </div>
                          </div>
                          <div className="text-lg font-bold text-green-600">R$ {res.totalPrice}</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {ownerReservations.length === 0 && (
                  <Card>
                    <CardContent className="p-12 text-center text-gray-500">
                      Nenhuma reserva ainda
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            {/* Tab: Financial */}
            <TabsContent value="financial">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Financeiro</h2>
                <p className="text-gray-600">Resumo financeiro</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Reservas Confirmadas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">
                      {ownerReservations.filter(r => r.status === 'confirmed').length}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Faturamento Total</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-green-600">
                      R$ {ownerReservations
                        .filter(r => r.status === 'confirmed')
                        .reduce((sum, r) => sum + r.totalPrice, 0)
                        .toFixed(2)}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Arenas Ativas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">
                      {ownerArenas.filter(a => a.active).length}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Create Arena Modal */}
        <Dialog open={showCreateArena} onOpenChange={setShowCreateArena}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Nova Arena</DialogTitle>
              <DialogDescription>Cadastre uma nova arena</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateArena} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome da Arena</Label>
                  <Input
                    id="name"
                    value={newArena.name}
                    onChange={(e) => setNewArena({ ...newArena, name: e.target.value })}
                    required
                    placeholder="Arena Central"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">Cidade</Label>
                  <Input
                    id="city"
                    value={newArena.city}
                    onChange={(e) => setNewArena({ ...newArena, city: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Endereço</Label>
                <Input
                  id="address"
                  value={newArena.address}
                  onChange={(e) => setNewArena({ ...newArena, address: e.target.value })}
                  required
                  placeholder="Rua exemplo, 123"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fieldType">Tipo de Campo</Label>
                  <Select
                    value={newArena.fieldType}
                    onValueChange={(value) => setNewArena({ ...newArena, fieldType: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="society">Society</SelectItem>
                      <SelectItem value="futsal">Futsal</SelectItem>
                      <SelectItem value="7">Campo 7</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pricePerHour">Preço por Hora (R$)</Label>
                  <Input
                    id="pricePerHour"
                    type="number"
                    value={newArena.pricePerHour}
                    onChange={(e) => setNewArena({ ...newArena, pricePerHour: parseInt(e.target.value) })}
                    required
                    min="1"
                  />
                </div>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="flex gap-2">
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Criando...' : 'Criar Arena'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowCreateArena(false)}>
                  Cancelar
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  // ADMIN DASHBOARD
  if (user.role === 'admin') {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                  <TrophyIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">Painel Administrativo</h1>
                  <p className="text-sm text-gray-500">{user.name}</p>
                </div>
              </div>
              <Button variant="outline" onClick={handleLogout}>
                <LogOutIcon className="w-4 h-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </header>

        <div className="container mx-auto px-4 py-8">
          <Tabs defaultValue="stats" className="space-y-6">
            <TabsList>
              <TabsTrigger value="stats">Estatísticas</TabsTrigger>
              <TabsTrigger value="arenas">Arenas</TabsTrigger>
              <TabsTrigger value="users">Usuários</TabsTrigger>
            </TabsList>

            {/* Tab: Stats */}
            <TabsContent value="stats">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Estatísticas Gerais</h2>
                <p className="text-gray-600">Visão geral do sistema</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrophyIcon className="w-5 h-5" />
                      Arenas
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold">{stats.totalArenas || 0}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <UsersIcon className="w-5 h-5" />
                      Usuários
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold">{stats.totalUsers || 0}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CalendarDaysIcon className="w-5 h-5" />
                      Reservas
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold">{stats.totalReservations || 0}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChartIcon className="w-5 h-5" />
                      Faturamento
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-green-600">
                      R$ {(stats.totalRevenue || 0).toFixed(2)}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Tab: Arenas */}
            <TabsContent value="arenas">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Todas as Arenas</h2>
                <p className="text-gray-600">Gerenciamento de arenas</p>
              </div>

              <div className="space-y-4">
                {allArenas.map((arena) => (
                  <Card key={arena.id}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold">{arena.name}</h3>
                            <Badge variant={arena.active ? "default" : "secondary"}>
                              {arena.active ? 'Ativa' : 'Inativa'}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <MapPinIcon className="w-4 h-4" />
                            <span>{arena.address}, {arena.city}</span>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <span>Tipo: {arena.fieldType}</span>
                            <span className="text-green-600 font-bold">R$ {arena.pricePerHour}/h</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* Tab: Users */}
            <TabsContent value="users">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Usuários</h2>
                <p className="text-gray-600">Todos os usuários cadastrados</p>
              </div>

              <div className="space-y-4">
                {allUsers.map((u) => (
                  <Card key={u.id}>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <h3 className="font-bold">{u.name}</h3>
                          <p className="text-sm text-gray-600">{u.email}</p>
                        </div>
                        <Badge>
                          {u.role === 'client' ? 'Cliente' : u.role === 'owner' ? 'Dono' : 'Admin'}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    )
  }

  return null
}

export default App
