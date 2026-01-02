import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { toNodeHandler } from 'better-auth/node';
import {auth} from './lib/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;
app.use(cors({
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
}));
app.all("/api/auth/*splat",toNodeHandler(auth));

app.use(express.json());

app.get('/api/me',(req,res)=>{
    res.send('Hello from Express server! from token page');
});

app.get('/device',async(req,res)=>{
    const {user_code}=req.query;
    res.redirect(`http://localhost:3000/device?user_code=${user_code}`);
})

app.get('/',(req,res)=>{
    res.send('Hello from Express server!');
})
app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
});