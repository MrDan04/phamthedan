import User from '../models/User.js';
import Notification from '../models/Notification.js';

// @desc    Get user profile by username or ID
// @route   GET /api/users/:username
// @access  Public
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findOne({ 
      $or: [{ username: req.params.username }, { _id: req.params.username }] 
    })
    .select('-password')
    .populate('followers', 'username avatar')
    .populate('following', 'username avatar')
    .populate('posts', 'content image likes createdAt');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Follow/Unfollow user
// @route   PUT /api/users/:id/follow
// @access  Private
export const toggleFollow = async (req, res) => {
  try {
    const userToFollow = await User.findById(req.params.id);

    if (!userToFollow) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (userToFollow._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot follow yourself' });
    }

    const followingIndex = req.user.following.indexOf(userToFollow._id);
    const followerIndex = userToFollow.followers.indexOf(req.user._id);

    if (followingIndex > -1) {
      // Unfollow
      req.user.following.splice(followingIndex, 1);
      userToFollow.followers.splice(followerIndex, 1);
    } else {
      // Follow
      req.user.following.push(userToFollow._id);
      userToFollow.followers.push(req.user._id);

      // Create notification
      await Notification.create({
        recipient: userToFollow._id,
        sender: req.user._id,
        type: 'follow'
      });
    }

    await req.user.save();
    await userToFollow.save();

    const updatedUser = await User.findById(userToFollow._id)
      .select('-password')
      .populate('followers', 'username avatar')
      .populate('following', 'username avatar');

    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Search users
// @route   GET /api/users/search?q=query
// @access  Public
export const searchUsers = async (req, res) => {
  try {
    const query = req.query.q || '';
    
    const users = await User.find({
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } }
      ]
    })
    .select('username avatar bio followers following')
    .limit(20);

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get suggested users to follow
// @route   GET /api/users/suggestions
// @access  Private
export const getSuggestedUsers = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const followingIds = user.following;

    // Get users not followed by current user
    const suggestions = await User.find({
      _id: { $nin: [...followingIds, req.user._id] }
    })
    .select('username avatar bio followers')
    .sort({ followers: -1 })
    .limit(10);

    res.json(suggestions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
