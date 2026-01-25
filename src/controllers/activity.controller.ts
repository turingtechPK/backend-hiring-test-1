import { Request, Response } from 'express';
import Call from '../models/Call';

export const getCallLogs = async (req: Request, res: Response) => {
    try {
        const calls = await Call.findAll({
            order: [['createdAt', 'DESC']],
        });
        res.json(calls);
    } catch (err) {
        console.error('Error fetching call logs:', err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};
