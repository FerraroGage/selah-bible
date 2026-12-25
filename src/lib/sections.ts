import type { Section } from './store.ts';

export const SECTIONS: { id: Section; label: string; icon: string }[] = [
  { id: 'today', label: 'Today', icon: 'today' },
  { id: 'read', label: 'Bible', icon: 'read' },
  { id: 'stories', label: 'Stories', icon: 'stories' },
  { id: 'traits', label: 'Traits', icon: 'heart' },
  { id: 'plans', label: 'Plans', icon: 'plans' },
  { id: 'saved', label: 'Saved', icon: 'saved' },
  { id: 'library', label: 'Library', icon: 'library' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];
