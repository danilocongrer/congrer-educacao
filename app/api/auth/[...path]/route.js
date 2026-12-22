import { auth } from '@/lib/authServer';

export const { GET, POST, PUT, PATCH, DELETE } = auth.handler();
