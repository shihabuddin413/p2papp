const express = require('express');
const db = require('../database/db');
const { authenticateUserOrAdmin, JWT_SECRET } = require('../middleware/auth');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Helper to optionally authenticate user or admin
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      if (decoded.isAdmin) {
        req.admin = decoded;
        req.user = { id: null, username: `${decoded.username} (Admin)`, isAdmin: true };
      } else {
        req.user = decoded;
      }
    } catch (e) {}
  }
  next();
}

// -------------------------------------------------------------
// PUBLIC & COMMUNITY USER / ADMIN BLOG ENDPOINTS
// -------------------------------------------------------------

// Get published blog posts with reaction counts & user reaction state
router.get('/posts', optionalAuth, (req, res) => {
  try {
    const userId = req.user ? req.user.id : null;

    const posts = db.prepare(`
      SELECT 
        bp.*,
        (SELECT COUNT(*) FROM post_reactions WHERE post_id = bp.id AND reaction_type = 'LIKE') AS likes_count,
        (SELECT COUNT(*) FROM post_reactions WHERE post_id = bp.id AND reaction_type = 'FIRE') AS fire_count,
        (SELECT COUNT(*) FROM post_reactions WHERE post_id = bp.id AND reaction_type = 'ROCKET') AS rocket_count
      FROM blog_posts bp
      WHERE bp.status = 'PUBLISHED'
      ORDER BY bp.id DESC
    `).all();

    // Attach user's active reactions if logged in
    const postsWithReactions = posts.map(post => {
      let userReactions = [];
      if (userId) {
        const reactions = db.prepare(`
          SELECT reaction_type FROM post_reactions WHERE post_id = ? AND user_id = ?
        `).all(post.id, userId);
        userReactions = reactions.map(r => r.reaction_type);
      }
      return {
        ...post,
        userReactions
      };
    });

    return res.json({ success: true, posts: postsWithReactions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Get single blog post by ID (and increment view counter)
router.get('/posts/:id', optionalAuth, (req, res) => {
  const postId = req.params.id;
  const userId = req.user ? req.user.id : null;

  try {
    const post = db.prepare(`
      SELECT 
        bp.*,
        (SELECT COUNT(*) FROM post_reactions WHERE post_id = bp.id AND reaction_type = 'LIKE') AS likes_count,
        (SELECT COUNT(*) FROM post_reactions WHERE post_id = bp.id AND reaction_type = 'FIRE') AS fire_count,
        (SELECT COUNT(*) FROM post_reactions WHERE post_id = bp.id AND reaction_type = 'ROCKET') AS rocket_count
      FROM blog_posts bp
      WHERE bp.id = ?
    `).get(postId);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Blog post not found' });
    }

    // Increment views counter
    db.prepare('UPDATE blog_posts SET views = views + 1 WHERE id = ?').run(postId);

    let userReactions = [];
    if (userId) {
      const reactions = db.prepare(`
        SELECT reaction_type FROM post_reactions WHERE post_id = ? AND user_id = ?
      `).all(postId, userId);
      userReactions = reactions.map(r => r.reaction_type);
    }

    return res.json({
      success: true,
      post: {
        ...post,
        views: post.views + 1,
        userReactions
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Create a new post (User or Admin)
router.post('/posts', authenticateUserOrAdmin, (req, res) => {
  const { title, summary, content, cover_image } = req.body;

  if (!title || !summary || !content) {
    return res.status(400).json({ success: false, message: 'Title, summary, and content are required' });
  }

  try {
    const authorName = req.admin ? `${req.admin.username} (Admin)` : req.user.username;
    const userId = req.admin ? null : req.user.id;

    const stmt = db.prepare(`
      INSERT INTO blog_posts (user_id, author_username, title, summary, content, cover_image, status)
      VALUES (?, ?, ?, ?, ?, ?, 'PUBLISHED')
    `);
    const result = stmt.run(userId, authorName, title.trim(), summary.trim(), content.trim(), cover_image || '');

    return res.json({
      success: true,
      message: 'Post created successfully',
      postId: result.lastInsertRowid
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Edit / Update an existing post (User author or Admin)
router.put('/posts/:id', authenticateUserOrAdmin, (req, res) => {
  const postId = req.params.id;
  const { title, summary, content, cover_image } = req.body;

  if (!title || !summary || !content) {
    return res.status(400).json({ success: false, message: 'Title, summary, and content are required' });
  }

  const post = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(postId);
  if (!post) {
    return res.status(404).json({ success: false, message: 'Post not found' });
  }

  // Check if current user is author or admin
  const isAuthor = req.user && post.user_id === req.user.id;
  const isAdmin = !!req.admin || (req.user && req.user.isAdmin);

  if (!isAuthor && !isAdmin) {
    return res.status(403).json({ success: false, message: 'Unauthorized to edit this post' });
  }

  try {
    const isoNow = new Date().toISOString();
    db.prepare(`
      UPDATE blog_posts 
      SET title = ?, summary = ?, content = ?, cover_image = ?, updated_at = ?
      WHERE id = ?
    `).run(title.trim(), summary.trim(), content.trim(), cover_image || '', isoNow, postId);

    return res.json({ success: true, message: 'Post updated successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Delete a post (User author or Admin)
router.delete('/posts/:id', authenticateUserOrAdmin, (req, res) => {
  const postId = req.params.id;

  const post = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(postId);
  if (!post) {
    return res.status(404).json({ success: false, message: 'Post not found' });
  }

  const isAuthor = req.user && post.user_id === req.user.id;
  const isAdmin = !!req.admin || (req.user && req.user.isAdmin);

  if (!isAuthor && !isAdmin) {
    return res.status(403).json({ success: false, message: 'Unauthorized to delete this post' });
  }

  try {
    db.prepare('DELETE FROM blog_posts WHERE id = ?').run(postId);
    return res.json({ success: true, message: 'Post deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Toggle reaction on a post (LIKE, FIRE, ROCKET)
router.post('/posts/:id/react', authenticateUserOrAdmin, (req, res) => {
  const postId = req.params.id;
  const { reaction_type } = req.body;

  const validReactions = ['LIKE', 'FIRE', 'ROCKET'];
  if (!validReactions.includes(reaction_type)) {
    return res.status(400).json({ success: false, message: 'Invalid reaction type' });
  }

  const post = db.prepare('SELECT id FROM blog_posts WHERE id = ?').get(postId);
  if (!post) {
    return res.status(404).json({ success: false, message: 'Post not found' });
  }

  const actorUserId = req.user ? (req.user.id || 999999) : 999999;

  try {
    const existing = db.prepare(`
      SELECT id FROM post_reactions WHERE post_id = ? AND user_id = ? AND reaction_type = ?
    `).get(postId, actorUserId, reaction_type);

    if (existing) {
      // Toggle off
      db.prepare(`
        DELETE FROM post_reactions WHERE post_id = ? AND user_id = ? AND reaction_type = ?
      `).run(postId, actorUserId, reaction_type);

      return res.json({ success: true, action: 'removed', reaction_type });
    } else {
      // Add reaction
      db.prepare(`
        INSERT INTO post_reactions (post_id, user_id, reaction_type)
        VALUES (?, ?, ?)
      `).run(postId, actorUserId, reaction_type);

      return res.json({ success: true, action: 'added', reaction_type });
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
