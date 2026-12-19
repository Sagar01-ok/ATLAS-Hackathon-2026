import { Router, Request, Response, NextFunction } from 'express';
import { convertAmount, getExchangeRates, SUPPORTED_CURRENCIES } from '../services/currencyService.js';

const router = Router();

router.get('/rates', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await getExchangeRates();
    res.json({
      success: true,
      supportedCurrencies: SUPPORTED_CURRENCIES,
      ...data,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/convert', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const amount = Number(req.query.amount);
    const from = String(req.query.from || 'USD');
    const to = String(req.query.to || 'INR');

    if (Number.isNaN(amount) || amount < 0) {
      res.status(400).json({ success: false, message: 'Valid non-negative amount is required.' });
      return;
    }

    const result = await convertAmount(amount, from, to);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

export default router;
