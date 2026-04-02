import express from 'express';
import { 
  getConversations, 
  getMessages, 
  markMessagesAsRead 
} from '../controllers/messageController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/conversations', protect, getConversations);
router.get('/:userId', protect, getMessages);
router.put('/read/:userId', protect, markMessagesAsRead);

export default router;
