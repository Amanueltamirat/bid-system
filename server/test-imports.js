// Quick test to verify all imports work
import { login, getMe, logout } from './controllers/auth.controller.js';

console.log('login type:', typeof login);
console.log('getMe type:', typeof getMe);
console.log('logout type:', typeof logout);

// Should all say "function"