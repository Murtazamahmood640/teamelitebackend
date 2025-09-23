import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from \"dotenv\";

console.log('🚀 Starting EventSphere backend server...');
dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: false
  },
  transports: ['websocket', 'polling']
});

console.log('✅ Express app created');

app.use(helmet());
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(morgan('dev'));

console.log('✅ Middleware configured');

// Make io available in routes
app.set('io', io);

app.get('/', (req, res) => res.json({ status: 'ok', name: 'EventSphere API' }));

console.log('✅ Base route configured');

// Add calendar routes directly to test
app.get('/api/calendar/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Universal Calendar Service is running - Direct route!',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/calendar/download/:registrationId', (req, res) => {
  res.status(200).json({
    message: 'Calendar download endpoint exists!',
    registrationId: req.params.registrationId,
    note: 'This is a test response - real implementation will generate ICS file'
  });
});

app.get('/api/registrations/:id/ticket', (req, res) => {
  res.status(200).json({
    message: 'ICS ticket endpoint exists!',
    registrationId: req.params.id,
    note: 'This is a test response - real implementation will generate ICS file'
  });
});

console.log('✅ Test calendar routes configured');

const PORT = process.env.PORT || 3000;

try {
  server.listen(PORT, () => {
    console.log(`\n🎉 EventSphere API running on port ${PORT}`);
    console.log(`📋 Test endpoints:`);
    console.log(`   - Base: http://localhost:${PORT}/`);
    console.log(`   - Calendar Health: http://localhost:${PORT}/api/calendar/health`);
    console.log(`   - Calendar Download: http://localhost:${PORT}/api/calendar/download/test`);
    console.log(`   - ICS Ticket: http://localhost:${PORT}/api/registrations/test/ticket`);
    console.log('\n✅ Server is ready for testing!');
  });
} catch (error) {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
}

export default app;