import { Router } from 'express';

import { generateSuggestionCards } from '../controllers/suggestion.controller.js';

export const suggestionRouter = Router();

suggestionRouter.post('/suggestion/generate', generateSuggestionCards);

