# 🏟️ Arena Scheduler - Sistema de Aluguel de Campos Society

Sistema SaaS completo para aluguel de campos society em Campo Grande - MS.

## 🚀 Recursos Implementados

### ✅ 3 Dashboards Completos

1. **Dashboard do Cliente** (Usuário Final)
   - Visualização de arenas disponíveis
   - Calendário interativo com horários
   - Sistema de reserva intuitivo
   - Seleção de duração (1h, 2h, 3h)
   - Pagamento simulado (Pix e Cartão)
   - Histórico de reservas
   - Cancelamento de reservas

2. **Dashboard do Dono da Arena**
   - Gerenciamento de arenas
   - Cadastro de novas arenas
   - Visualização de reservas
   - Painel financeiro
   - Estatísticas de ocupação

3. **Dashboard Administrativo** (Master)
   - Visão geral do sistema
   - Estatísticas globais
   - Gerenciamento de todas as arenas
   - Gerenciamento de usuários
   - Relatórios financeiros

### 🎨 UX/UI Excepcional

- Design moderno com Tailwind CSS + shadcn/ui
- Interface responsiva e intuitiva
- Feedback visual em tempo real
- Calendário visual com grid de horários
- Cores indicativas (verde=disponível, cinza=ocupado)
- Animações suaves e transições

### 🔐 Sistema de Autenticação

- Login e registro multi-role
- 3 tipos de usuário: Cliente, Dono, Admin
- Sistema de tokens JWT
- Proteção de rotas por role

### 📅 Sistema de Agenda Inteligente (CORE)

- Prevenção de conflitos de horários
- Grid visual de 8h às 23h
- Cálculo automático de preços (hora × duração)
- Validação de disponibilidade em tempo real
- Sistema de bloqueios

### 💳 Pagamento (Simulado)

- Simulação realista de pagamento
- Suporte a Pix e Cartão
- Confirmação instantânea
- Atualização automática de status

### 🗄️ Banco de Dados

- MongoDB com collections:
  - users (clientes, donos, admin)
  - arenas (campos disponíveis)
  - reservations (reservas)

## 🎯 Dados de Exemplo

O sistema já vem populado com:

- **5 arenas em Campo Grande - MS:**
  - Arena Central Sport (Centro)
  - Arena Guanandi
  - Arena Aero Rancho
  - Arena Jardim dos Estados
  - Arena Vila Nasser

- **3 usuários para teste:**
  ```
  Cliente: cliente@arena.com / cliente123
  Dono:    dono@arena.com / dono123
  Admin:   admin@arena.com / admin123
  ```

## 🛠️ Como Usar

### 1. Acessar a aplicação
```
URL: http://localhost:3000
ou
URL Pública: https://arena-scheduler-3.preview.emergentagent.com
```

### 2. Login como Cliente
1. Faça login com: `cliente@arena.com` / `cliente123`
2. Navegue pela lista de arenas
3. Escolha uma arena e selecione uma data
4. Veja os horários disponíveis no grid visual
5. Clique em um horário disponível
6. Escolha a duração (1h, 2h ou 3h)
7. Confirme o pagamento (Pix ou Cartão)
8. Acesse "Minhas Reservas" para ver o histórico

### 3. Login como Dono
1. Faça login com: `dono@arena.com` / `dono123`
2. Veja suas arenas cadastradas
3. Crie uma nova arena com o botão "Nova Arena"
4. Acesse "Reservas" para ver todas as reservas
5. Acesse "Financeiro" para ver estatísticas

### 4. Login como Admin
1. Faça login com: `admin@arena.com` / `admin123`
2. Veja estatísticas gerais do sistema
3. Gerencie todas as arenas
4. Gerencie todos os usuários

## 📡 API Endpoints

### Autenticação
- `POST /api/auth/register` - Registro
- `POST /api/auth/login` - Login

### Arenas (Público)
- `GET /api/arenas` - Listar arenas
- `GET /api/arenas/:id` - Detalhes da arena

### Agenda
- `GET /api/schedule/:arenaId/:date` - Horários disponíveis

### Reservas (Autenticado)
- `POST /api/reservations` - Criar reserva
- `GET /api/reservations/my` - Minhas reservas
- `PUT /api/reservations/:id/cancel` - Cancelar reserva

### Pagamento
- `POST /api/payment/confirm` - Confirmar pagamento

### Dono (Role: owner)
- `GET /api/owner/arenas` - Minhas arenas
- `POST /api/owner/arenas` - Criar arena
- `PUT /api/owner/arenas/:id` - Atualizar arena
- `GET /api/owner/reservations` - Reservas das minhas arenas

### Admin (Role: admin)
- `GET /api/admin/stats` - Estatísticas gerais
- `GET /api/admin/arenas` - Todas as arenas
- `GET /api/admin/users` - Todos os usuários
- `DELETE /api/admin/arenas/:id` - Deletar arena

## 🔄 Repopular Dados

Se precisar resetar o banco de dados:
```bash
cd /app
node scripts/seed.js
```

## 🎯 Fluxo Completo do Cliente

1. **Descoberta**: Usuário vê lista de arenas com fotos, preços e localização
2. **Seleção**: Escolhe arena e data
3. **Agenda**: Visualiza grid de horários disponíveis
4. **Reserva**: Seleciona horário e duração
5. **Pagamento**: Escolhe Pix ou Cartão e confirma
6. **Confirmação**: Recebe confirmação instantânea
7. **Gestão**: Pode ver histórico e cancelar reservas

## 🏗️ Tecnologias

- **Frontend**: Next.js 14 + React
- **Backend**: Next.js API Routes
- **Database**: MongoDB
- **UI**: Tailwind CSS + shadcn/ui
- **Icons**: Lucide React
- **Autenticação**: JWT (Base64)
- **Pagamento**: Simulado (mock realista)

## 🎨 Design System

- **Cores**: Verde (primary) para ações principais
- **Componentes**: shadcn/ui para consistência
- **Layout**: Responsivo mobile-first
- **Feedback**: Alerts, badges e toasts
- **Ícones**: Lucide React

## 📊 Próximos Passos (Melhorias Futuras)

1. **Autenticação real**: Integrar Google/Facebook OAuth
2. **Pagamento real**: Integrar MercadoPago
3. **Notificações**: Email/SMS para confirmação
4. **Upload de fotos**: Sistema de upload para arenas
5. **Filtros avançados**: Busca por preço, tipo, localização
6. **Avaliações**: Sistema de reviews e ratings
7. **Mapa**: Integração com Google Maps
8. **Relatórios**: Dashboard analytics avançado
9. **WhatsApp**: Integração para notificações
10. **Recorrência**: Reservas recorrentes semanais

## 🎉 Status

✅ **MVP Completo e Funcional!**

Todos os 3 dashboards implementados com UX excepcional, sistema de agenda inteligente funcionando perfeitamente, e dados de exemplo para demonstração imediata.

---

**Desenvolvido com foco em UX e velocidade de entrega!** 🚀
