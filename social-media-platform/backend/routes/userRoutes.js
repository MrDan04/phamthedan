import express from 'express';
import { 
  getUserProfile, 
  toggleFollow, 
  searchUsers, 
  getSuggestedUsers 
} from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/search', searchUsers);
router.get('/suggestions', protect, getSuggestedUsers);
router.get('/:username', getUserProfile);
router.put('/:id/follow', protect, toggleFollow);

export default router;
