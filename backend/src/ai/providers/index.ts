import { createAIProvider } from './factory.js';

export const aiProviderSelection = createAIProvider();
export const aiProvider = aiProviderSelection.activeProvider;
