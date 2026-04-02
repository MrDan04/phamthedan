import express from 'express';
import { 
  getPosts, 
  getFeed, 
  createPost, 
  getPostById, 
  toggleLike, 
  deletePost 
} from '../controllers/postController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getPosts);
router.get('/feed', protect, getFeed);
router.post('/', protect, createPost);
router.get('/:id', getPostById);
router.put('/:id/like', protect, toggleLike);
router.delete('/:id', protect, deletePost);

export default router;
