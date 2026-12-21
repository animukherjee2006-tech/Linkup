const { generateLinkupResponse } = require('../services/aiAssistant/aiAssistant.service');

exports.chat = async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    const result = await generateLinkupResponse({ prompt: message, history });
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'AI request failed' });
  }
};

exports.generatePost = async (req, res) => {
  try {
    const { topic, tone = 'engaging' } = req.body;
    const prompt = `Create a ${tone} Linkup social media post about: ${topic}. Return clean, copy-ready text.`;
    const result = await generateLinkupResponse({ prompt });
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to generate post' });
  }
};

exports.generateCaption = async (req, res) => {
  try {
    const { content, tone = 'casual', length = 'medium' } = req.body;
    const prompt = `Generate a ${length}, ${tone} Linkup caption for this post idea: ${content}. Return clean, copy-ready text.`;
    const result = await generateLinkupResponse({ prompt });
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to generate caption' });
  }
};

exports.generateHashtags = async (req, res) => {
  try {
    const { content } = req.body;
    const prompt = `Suggest 5 to 8 relevant, clean hashtags for this Linkup post: ${content}`;
    const result = await generateLinkupResponse({ prompt });
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to generate hashtags' });
  }
};

exports.improveContent = async (req, res) => {
  try {
    const { content, tone = 'engaging' } = req.body;
    const prompt = `Improve grammar, readability, and engagement of this Linkup post draft in a ${tone} tone. Return the improved copy-ready version:\n\n${content}`;
    const result = await generateLinkupResponse({ prompt });
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to improve content' });
  }
};

exports.generateComment = async (req, res) => {
  try {
    const { postContent, tone = 'friendly' } = req.body;
    const prompt = `Suggest a ${tone}, meaningful comment or reply for this Linkup post: ${postContent}`;
    const result = await generateLinkupResponse({ prompt });
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to generate comment' });
  }
};
