import { TutorialVideo } from '../types';

export type DurationFilter = 'all' | 'short' | 'medium' | 'long';
export type PopularityFilter = 'all' | 'popular' | 'established';
export type TutorialSortOption = 'relevance' | 'popularity' | 'duration_asc' | 'duration_desc';

export interface TutorialFilterState {
  duration: DurationFilter;
  popularity: PopularityFilter;
  sortBy: TutorialSortOption;
}

export const DEFAULT_TUTORIAL_FILTERS: TutorialFilterState = {
  duration: 'all',
  popularity: 'all',
  sortBy: 'relevance',
};

export function parseDurationToSeconds(video: TutorialVideo): number | null {
  if (
    typeof video.durationSeconds === 'number' &&
    Number.isFinite(video.durationSeconds) &&
    video.durationSeconds > 0
  ) {
    return video.durationSeconds;
  }

  if (!video.duration || typeof video.duration !== 'string') {
    return null;
  }

  const parts = video.duration
    .trim()
    .split(':')
    .map((part) => Number(part));

  if (parts.some((n) => !Number.isFinite(n) || n < 0)) {
    return null;
  }

  if (parts.length === 2) {
    const [minutes, seconds] = parts;
    return minutes * 60 + seconds;
  }
  if (parts.length === 3) {
    const [hours, minutes, seconds] = parts;
    return hours * 3600 + minutes * 60 + seconds;
  }

  return null;
}

export function getChannelPopularityScore(video: TutorialVideo): number | null {
  if (
    typeof video.channelSubscriberCount === 'number' &&
    Number.isFinite(video.channelSubscriberCount) &&
    video.channelSubscriberCount >= 0
  ) {
    return video.channelSubscriberCount;
  }
  return null;
}

export function formatCompactCount(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '';
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `${millions >= 10 ? Math.round(millions) : Number(millions.toFixed(1))}M`;
  }
  if (value >= 1_000) {
    const thousands = value / 1_000;
    return `${thousands >= 100 ? Math.round(thousands) : Number(thousands.toFixed(1))}K`;
  }
  return String(Math.round(value));
}

export function matchesDurationFilter(video: TutorialVideo, filter: DurationFilter): boolean {
  if (filter === 'all') return true;
  const seconds = parseDurationToSeconds(video);
  if (seconds === null) return false;

  if (filter === 'short') return seconds < 600;
  if (filter === 'medium') return seconds >= 600 && seconds <= 1500;
  if (filter === 'long') return seconds > 1500;
  return true;
}

export function matchesPopularityFilter(video: TutorialVideo, filter: PopularityFilter): boolean {
  if (filter === 'all') return true;
  const subs = getChannelPopularityScore(video);
  const views =
    typeof video.viewCount === 'number' && Number.isFinite(video.viewCount)
      ? video.viewCount
      : null;

  if (filter === 'popular') {
    return (subs !== null && subs >= 10_000) || (views !== null && views >= 50_000);
  }
  if (filter === 'established') {
    return (subs !== null && subs >= 100_000) || (views !== null && views >= 250_000);
  }
  return true;
}

export function filterAndSortTutorials(
  videos: TutorialVideo[],
  filters: TutorialFilterState,
): TutorialVideo[] {
  const filtered = videos.filter(
    (video) =>
      matchesDurationFilter(video, filters.duration) &&
      matchesPopularityFilter(video, filters.popularity),
  );

  if (filters.sortBy === 'relevance') {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'popularity') {
      const aSubs = getChannelPopularityScore(a);
      const bSubs = getChannelPopularityScore(b);
      if (aSubs !== null || bSubs !== null) {
        if (aSubs === null) return 1;
        if (bSubs === null) return -1;
        if (bSubs !== aSubs) return bSubs - aSubs;
      }

      const aViews = typeof a.viewCount === 'number' ? a.viewCount : null;
      const bViews = typeof b.viewCount === 'number' ? b.viewCount : null;
      if (aViews === null && bViews === null) return 0;
      if (aViews === null) return 1;
      if (bViews === null) return -1;
      return bViews - aViews;
    }

    const aDuration = parseDurationToSeconds(a);
    const bDuration = parseDurationToSeconds(b);
    if (aDuration === null && bDuration === null) return 0;
    if (aDuration === null) return 1;
    if (bDuration === null) return -1;

    return filters.sortBy === 'duration_asc' ? aDuration - bDuration : bDuration - aDuration;
  });
}
