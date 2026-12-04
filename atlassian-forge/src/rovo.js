import api from '@forge/api';
import { retrieveResearch } from './research';

export async function researchAction(payload) {
  return retrieveResearch(payload, (url) => api.fetch(url));
}