import { Router, Response } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { getUserAnalytics } from '../services/analyticsService.js';

export const analyticsRouter = Router();

analyticsRouter.get('/overall', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.id;
    const analytics = getUserAnalytics(userId);
    res.json({ analytics });
  } catch (err: any) {
    console.error('[Analytics] Overall error:', err);
    res.status(500).json({ error: 'Failed to compute analytics.' });
  }
});

analyticsRouter.get('/weak-areas', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.id;
    const analytics = getUserAnalytics(userId);
    res.json({
      weakestTopic: analytics.weakestTopic,
      needsAttention: analytics.needsAttentionTopics,
      allTopics: analytics.topics,
      laggingInsights: analytics.laggingInsights,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to compute weak areas.' });
  }
});
